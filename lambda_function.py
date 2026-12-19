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

    p = parse(text)
    verdict, reason = decide(p, district, cls, day)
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
