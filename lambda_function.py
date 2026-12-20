"""AWS Lambda entry point for Kal School Hai?

GET  /        -> the web page
POST /check    -> {text, source, district, cls, date} -> answer JSON (+ how many parents checked this notice)
POST /feedback -> {notice_id, correct, ...} -> saved in DynamoDB so wrong answers can be fixed

Photos are read on the parent's own device (Tesseract, Hindi + English), so only
the notice TEXT reaches this function. DynamoDB keeps a check count per notice
(keyed by a hash of its text) and any feedback a parent chooses to send.
No names, phone numbers or photos are stored.
"""
import base64
import hashlib
import json
import os
import time
import uuid
from datetime import date, timedelta, timezone, datetime

import boto3

from parser import DISTRICTS, decide, normalise, parse
from trust import check_trust

TABLE = os.environ.get("TABLE", "kal-school-hai")
_table = None


def table():
    global _table
    if _table is None:
        _table = boto3.resource("dynamodb").Table(TABLE)
    return _table


def count_check(text, verdict):
    """Add 1 to this notice's check counter. Never breaks the answer if DynamoDB fails."""
    nid = hashlib.sha256(normalise(text).encode("utf-8")).hexdigest()[:16]
    try:
        r = table().update_item(
            Key={"pk": "notice#" + nid},
            UpdateExpression="ADD checks :one SET last_seen = :t",
            ExpressionAttributeValues={":one": 1, ":t": int(time.time())},
            ReturnValues="UPDATED_NEW",
        )
        return nid, int(r["Attributes"]["checks"])
    except Exception:
        return nid, None

_PAGE = open(os.path.join(os.path.dirname(__file__), "index.html"), encoding="utf-8").read()
IST = timezone(timedelta(hours=5, minutes=30))


def reply(status, body, ctype="application/json"):
    return {
        "statusCode": status,
        "headers": {"Content-Type": ctype + "; charset=utf-8", "Cache-Control": "no-store"},
        "body": body if isinstance(body, str) else json.dumps(body, ensure_ascii=False),
    }


def certainty(p, verdict, trust, ocr_conf):
    """How sure the app is about its reading. Plain rules, not a probability:
    high   = every field found, text read clearly, no red warning sign
    medium = one thing is weaker (district not named, photo partly unclear, amber sign)
    low    = the answer is 'not sure', the photo was hard to read, or a red warning sign"""
    why = []
    if verdict == "NOT_SURE":
        why.append("not_sure")
    if ocr_conf is not None and ocr_conf < 55:
        why.append("photo_unclear")
    if trust["level"] == "red":
        why.append("trust_red")
    if why:
        return "low", why
    if not p["district"]:
        why.append("no_district")
    if p["class_min"] is None:
        why.append("no_classes")
    if ocr_conf is not None and ocr_conf < 75:
        why.append("photo_partly_unclear")
    if trust["level"] == "amber":
        why.append("trust_amber")
    return ("medium" if why else "high"), why


def check(req):
    district = (req.get("district") or "").strip().lower() or None
    try:
        cls = int(req.get("cls", 1))
        day = date.fromisoformat(req.get("date")) if req.get("date") else datetime.now(IST).date() + timedelta(days=1)
    except (TypeError, ValueError):
        return reply(400, {"error": "Class or date is not valid."})
    if not 0 <= cls <= 12:
        return reply(400, {"error": "Class must be Nursery (0) to 12."})

    text = (req.get("text") or "").strip()
    source = "photo, read on your device" if req.get("source") == "photo" else "pasted text"
    if not text:
        return reply(400, {"error": "Upload a notice photo or paste its text."})
    if len(text) > 20000:
        text = text[:20000]

    try:
        ocr_conf = float(req["ocr_conf"]) if req.get("ocr_conf") is not None and req.get("source") == "photo" else None
    except (TypeError, ValueError):
        ocr_conf = None
    today = datetime.now(IST).date()

    p = parse(text)
    verdict, reason = decide(p, district, cls, day)
    trust = check_trust(text, district, today)
    level, why = certainty(p, verdict, trust, ocr_conf)
    nid, checks = count_check(text, verdict)
    return reply(200, {
        "notice_id": nid,
        "checks": checks,
        "verdict": verdict,
        "reason": reason,
        "for": {"district": district, "cls": cls, "date": day.isoformat()},
        "found": {k: p[k] for k in ("district", "action", "timing", "class_min", "class_max", "dates", "date_kind")},
        "evidence": p["evidence"],
        "read_with": source,
        "trust": trust,
        "certainty": {"level": level, "why": why, "ocr_conf": round(ocr_conf) if ocr_conf is not None else None},
        "today": today.isoformat(),
        "text_preview": text[:600],
    })


def feedback(req):
    nid = str(req.get("notice_id", ""))[:16]
    if not nid.isalnum() or not isinstance(req.get("correct"), bool):
        return reply(400, {"error": "Bad feedback."})
    item = {
        "pk": "feedback#" + uuid.uuid4().hex,
        "notice_id": nid,
        "correct": req["correct"],
        "verdict": str(req.get("verdict", ""))[:20],
        "cls": str(req.get("cls", ""))[:2],
        "district": str(req.get("district", ""))[:40],
        "date": str(req.get("date", ""))[:10],
        "ts": int(time.time()),
    }
    if not req["correct"]:
        # public notice text only, so the rule that failed can be fixed
        item["text"] = str(req.get("text", ""))[:4000]
        item["note"] = str(req.get("note", ""))[:300]
    try:
        table().put_item(Item=item)
        table().update_item(Key={"pk": "notice#" + nid},
                            UpdateExpression="ADD " + ("thumbs_up" if req["correct"] else "thumbs_down") + " :one",
                            ExpressionAttributeValues={":one": 1})
    except Exception:
        return reply(503, {"error": "Could not save feedback right now."})
    return reply(200, {"saved": True})


def handler(event, context):
    http = (event.get("requestContext") or {}).get("http") or {}
    method = http.get("method", event.get("httpMethod", "GET"))
    path = event.get("rawPath") or event.get("path") or "/"

    if method == "GET" and path in ("/", "/index.html"):
        districts = sorted(DISTRICTS)
        return reply(200, _PAGE.replace("__DISTRICTS__", json.dumps(districts)), "text/html")
    if method == "POST" and path in ("/check", "/feedback"):
        body = event.get("body") or "{}"
        if len(body) > 6_000_000:
            return reply(413, {"error": "Too large."})
        if event.get("isBase64Encoded"):
            body = base64.b64decode(body).decode("utf-8")
        try:
            req = json.loads(body)
        except json.JSONDecodeError:
            return reply(400, {"error": "Bad request."})
        if not isinstance(req, dict):
            return reply(400, {"error": "Bad request."})
        return check(req) if path == "/check" else feedback(req)
    return reply(404, {"error": "Not found."})


# AWS Lambda default handler name
lambda_handler = handler
