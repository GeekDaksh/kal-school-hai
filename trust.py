"""Trust check: warning signs that a forwarded notice was changed, is old, or is not for you.

It can only find signs. It cannot prove a notice is real, and the page says so.
Every sign is a plain rule (see GATES.md), so each warning can be explained to a parent.

check_trust(text, chosen_district, today) -> {
    "level": "red" | "amber" | "green",
    "signs": [{"code": "R1", "level": "red", "data": {...}}, ...],
    "found": {"office": bool, "letter_no": bool, "letter_date": "YYYY-MM-DD" | None},
}
"""
import re
from datetime import date, timedelta

from parser import MONTHS, _ISSUE, _BODY, find_dates, normalise, parse

DAYS = {
    "monday": 0, "tuesday": 1, "wednesday": 2, "thursday": 3, "friday": 4, "saturday": 5, "sunday": 6,
    "सोमवार": 0, "मंगलवार": 1, "बुधवार": 2, "गुरुवार": 3, "बृहस्पतिवार": 3, "शुक्रवार": 4, "शनिवार": 5, "रविवार": 6,
}
_DAY_RE = "|".join(sorted(DAYS, key=len, reverse=True))

# Who issues real orders: DM / Collector office, education officers, directorate, school head.
_OFFICE = (r"कार्यालय|जिलाधिकारी|जिला मजिस्ट्रेट|कलेक्टर|उपायुक्त|जिला विद्यालय निरीक्षक|बेसिक शिक्षा अधिकारी|"
           r"जिला शिक्षा अधिकारी|शिक्षा निदेशालय|निदेशक|प्रधानाचार्य|प्राचार्य|शासन|सरकार|"
           r"district magistrate|collector|deputy commissioner|district education officer|"
           r"basic shiksha adhikari|directorate of education|director|government of|govt\.? of|"
           r"office of|principal|dm office|\bdm\b|\bdeo\b|\bbsa\b|\bdios\b")
_LETTER_NO = (r"पत्रांक|पत्र सं|पत्र संख्या|आदेश सं|संख्या\s*[:\-]?\s*\S*\d|"
              r"letter no|order no|memo no|ref\.? ?no|f\.? ?no|no\.\s*[:\-]?\s*\S*\d")


def _letter_dates(t, closure):
    """Dates that belong to the letter itself (header / next to the letter number),
    not to the closure."""
    body = re.search(_BODY, t)
    body_at = body.start() if body else 0
    out = []
    for d, s, e in find_dates(t):
        if d.isoformat() in closure:
            continue
        near = t[max(0, s - 45):s]
        if s < body_at or re.search(_ISSUE, near):
            out.append(d)
    return out


def _bad_weekdays(t):
    """Weekday names written right next to a date that do not match the calendar.
    "21.12 to 24.12 (Monday to Thursday)" is checked as start=Monday, end=Thursday."""
    bad = []
    found = find_dates(t)
    for i, (d, s, e) in enumerate(found):
        pair = re.match(r"\s*[(,]?\s*(" + _DAY_RE + r")\s*(?:से|to|till|until|-|–)\s*(" + _DAY_RE + r")", t[e:e + 40])
        if pair:
            prev = found[i - 1][0] if i > 0 else None
            if prev and DAYS[pair.group(1)] != prev.weekday():
                bad.append({"date": prev.isoformat(), "written": pair.group(1)})
            if DAYS[pair.group(2)] != d.weekday():
                bad.append({"date": d.isoformat(), "written": pair.group(2)})
            continue
        after = re.match(r"\s*[(,]?\s*(" + _DAY_RE + r")", t[e:e + 22])
        before = re.search(r"(" + _DAY_RE + r")\s*[,)]?\s*(?:दिनांक\s*)?$", t[max(0, s - 24):s])
        m = after or before
        if m and DAYS[m.group(1)] != d.weekday():
            bad.append({"date": d.isoformat(), "written": m.group(1)})
    return bad


def _impossible_dates(t):
    """Dates written in the notice that do not exist on any calendar, e.g. 31.11.2026."""
    out = []
    for m in re.finditer(r"\b(\d{1,2})[./-](\d{1,2})[./-](20\d{2})\b", t):
        d, mo, y = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if 1 <= d <= 31 and 1 <= mo <= 12:
            try:
                date(y, mo, d)
            except ValueError:
                out.append(m.group(0))
    names = "|".join(sorted(MONTHS, key=len, reverse=True))
    for m in re.finditer(r"\b(\d{1,2})\s*(" + names + r")[a-z]*,?\s*(20\d{2})", t):
        try:
            date(int(m.group(3)), MONTHS[m.group(2)], int(m.group(1)))
        except ValueError:
            if 1 <= int(m.group(1)) <= 31:
                out.append(m.group(0))
    return out


def check_trust(text, chosen_district, today):
    t = normalise(text)
    p = parse(text)
    closure = p["dates"]
    ds = [date.fromisoformat(x) for x in closure]
    kind = p["date_kind"]
    signs = []

    def add(code, level, **data):
        signs.append({"code": code, "level": level, "data": data})

    letters = _letter_dates(t, set(closure))
    letter = letters[0] if letters else None
    start = ds[0] if ds else None
    end = None
    if ds:
        end = ds[1] if kind == "range" and len(ds) > 1 else (None if kind == "from" else max(ds))

    for L in letters:
        if L > today + timedelta(days=1):
            add("R1", "red", letter=L.isoformat())
            break
    if end:
        for L in letters:
            if L > end:
                add("R2", "red", letter=L.isoformat(), end=end.isoformat())
                break
    for w in _bad_weekdays(t):
        add("R3", "red", **w)
    for s in _impossible_dates(t):
        add("R4", "red", written=s)
    if start:
        for L in letters:
            if L.year <= start.year - 2:
                add("R5", "red", letter=L.isoformat(), start=start.isoformat())
                break
    if kind == "range" and len(ds) > 1:
        if ds[1] < ds[0]:
            add("R6", "red", start=ds[0].isoformat(), end=ds[1].isoformat())
        elif (ds[1] - ds[0]).days > 60:
            add("R6", "red", start=ds[0].isoformat(), end=ds[1].isoformat())

    if end and end < today:
        add("A1", "amber", end=end.isoformat())
    if kind == "from" and start and (today - start).days > 60:
        add("A4", "amber", start=start.isoformat())
    office = bool(re.search(_OFFICE, t))
    letter_no = bool(re.search(_LETTER_NO, t))
    if not office and not letter_no:
        add("A2", "amber")
    if p["district"] and chosen_district and p["district"] != chosen_district:
        add("A3", "amber", notice=p["district"], chosen=chosen_district)

    level = "red" if any(s["level"] == "red" for s in signs) else "amber" if signs else "green"
    return {
        "level": level,
        "signs": signs,
        "found": {"office": office, "letter_no": letter_no, "letter_date": letter.isoformat() if letter else None},
    }
