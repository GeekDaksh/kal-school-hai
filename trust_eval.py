"""Validate the trust check (see GATES.md).

Builds tampered copies of every labelled notice, runs the trust check on clean and
tampered copies, and reports catch rates and false alarms with Wilson 95% ranges.

Usage:
  python trust_eval.py dev     # notices + holdout + regression (rules may be tuned here)
  python trust_eval.py test    # final_test + blind2 (run once, after rules are frozen)
"""
import json
import math
import os
import re
import sys
from datetime import date, timedelta

HERE = os.path.dirname(__file__)
sys.path.insert(0, HERE)
from trust import check_trust  # noqa: E402

SPLITS = {
    "dev": ["test_notices.json", "test_holdout.json", "test_regression.json"],
    "test": ["test_final_test.json", "test_blind2.json"],
}
HI_DAYS = ["सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार", "रविवार"]
EN_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August",
             "September", "October", "November", "December"]
HI_MONTHS = ["जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"]
DEV = str.maketrans("०१२३४५६७८९", "0123456789")


def wilson(k, n, z=1.96):
    if n == 0:
        return (0.0, 0.0)
    p = k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return (max(0.0, c - h), min(1.0, c + h))


def hindi(text):
    return bool(re.search(r"[\u0900-\u097F]", text))


def fmt(d):
    return f"{d.day:02d}.{d.month:02d}.{d.year}"


def find_date_span(text, want):
    """Find where the date `want` is written in the raw text: (start, end, style)."""
    t = text.translate(DEV)
    for m in re.finditer(r"(\d{1,2})([./-])(\d{1,2})\2(\d{2,4})", t):
        y = int(m.group(4)); y = y + 2000 if y < 100 else y
        try:
            if date(y, int(m.group(3)), int(m.group(1))) == want:
                return m.start(), m.end(), ("num", m.group(2))
        except ValueError:
            pass
    names = EN_MONTHS + HI_MONTHS + ["दिसम्बर", "नवम्बर", "सितम्बर"]
    for m in re.finditer(r"(\d{1,2})\s*(" + "|".join(names) + r")[a-z]*,?\s*(\d{4})", t, re.I):
        nm = m.group(2).lower()
        mon = next((i + 1 for i, x in enumerate(EN_MONTHS) if x.lower() == nm), None)
        if mon is None:
            mon = {**{x: i + 1 for i, x in enumerate(HI_MONTHS)}, "दिसम्बर": 12, "नवम्बर": 11, "सितम्बर": 9}.get(m.group(2))
        try:
            if mon and date(int(m.group(3)), mon, int(m.group(1))) == want:
                return m.start(), m.end(), ("name", None)
        except ValueError:
            pass
    return None


def letterhead(text, d):
    if hindi(text):
        return f"पत्रांक: 452/शिक्षा/{d.year} दिनांक: {fmt(d)}\n" + text
    return f"Letter No. 452/Edu/{d.year} dated {fmt(d)}\n" + text


def tamper(item):
    """Yield (kind, text, today) for each change that applies to this notice."""
    text = item["text"]
    ds = [date.fromisoformat(x) for x in item["expect"]["dates"]]
    if not ds:
        return
    first, last = ds[0], ds[-1]
    if item["expect"].get("date_kind") == "until" or len(ds) == 1:
        last = ds[0]
    today = first - timedelta(days=1)
    yield "T1", letterhead(text, today + timedelta(days=20)), today
    yield "T2", letterhead(text, last + timedelta(days=5)), today
    span = find_date_span(text, first)
    if span:
        s, e, style = span
        wrong = (first.weekday() + 2) % 7
        day = HI_DAYS[wrong] if hindi(text) else EN_DAYS[wrong]
        yield "T3", text[:e] + f" ({day})" + text[e:], today
    yield "T4", letterhead(text, date(first.year - 3, first.month, min(first.day, 28))), today
    if span:
        s, e, style = span
        if style[0] == "num":
            bad = f"31{style[1]}11{style[1]}{first.year}"
        else:
            bad = f"31 November {first.year}" if not hindi(text[s:e]) else f"31 नवंबर {first.year}"
        yield "T5", text[:s] + bad + text[e:], today
    old = text
    for a, b in (("2027", "@@26"), ("२०२७", "@@२६"), ("2026", "2025"), ("२०२६", "२०२५"), ("@@26", "2026"), ("@@२६", "२०२६")):
        old = old.replace(a, b)
    if old != text:
        yield "T6", old, today


def main():
    split = sys.argv[1] if len(sys.argv) > 1 else "dev"
    items = []
    for f in SPLITS[split]:
        items += json.load(open(os.path.join(HERE, f), encoding="utf-8"))
    clean_red = clean_amber = n_clean = 0
    caught = {}
    misses = []
    for it in items:
        ds = it["expect"]["dates"]
        if not ds:
            continue
        today = date.fromisoformat(ds[0]) - timedelta(days=1)
        r = check_trust(it["text"], it["expect"]["district"], today)
        n_clean += 1
        if r["level"] == "red":
            clean_red += 1
            misses.append(f"FALSE RED {it['id']}: {[s['code'] for s in r['signs']]}")
        elif r["level"] == "amber":
            clean_amber += 1
            misses.append(f"  clean amber {it['id']}: {[s['code'] for s in r['signs']]}")
        for kind, text, td in tamper(it):
            r = check_trust(text, it["expect"]["district"], td)
            ok = r["level"] == "red" or (kind == "T6" and r["level"] == "amber")
            k, n = caught.get(kind, (0, 0))
            caught[kind] = (k + ok, n + 1)
            if not ok:
                misses.append(f"MISS {kind} {it['id']}: level={r['level']} {[s['code'] for s in r['signs']]}")
    print("\n".join(misses))
    print(f"\n== {split} split ==")
    tot_k = tot_n = 0
    for kind in sorted(caught):
        k, n = caught[kind]
        lo, hi = wilson(k, n)
        print(f"{kind}: caught {k}/{n} = {k / n:.0%}  (95% range {lo:.0%}-{hi:.0%})")
        if kind != "T6":
            tot_k += k; tot_n += n
    lo, hi = wilson(tot_k, tot_n)
    print(f"T1-T5 together: {tot_k}/{tot_n} = {tot_k / tot_n:.0%}  (95% range {lo:.0%}-{hi:.0%})")
    lo, hi = wilson(clean_red, n_clean)
    print(f"Clean notices flagged RED: {clean_red}/{n_clean} = {clean_red / n_clean:.0%}  (95% range {lo:.0%}-{hi:.0%})")
    lo, hi = wilson(clean_amber, n_clean)
    print(f"Clean notices flagged AMBER: {clean_amber}/{n_clean} = {clean_amber / n_clean:.0%}  (95% range {lo:.0%}-{hi:.0%})")


if __name__ == "__main__":
    main()
