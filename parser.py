"""Rule-based reader for school-closure notices (Hindi, English or mixed).

It pulls out four things from the notice text:
  district, action (closed / timing), classes (min..max), dates.
Nursery / KG / pre-primary are class 0.
No AI model is used here, so the same notice always gives the same answer.
"""
import re
from datetime import date

# Devanagari digits -> normal digits
_DEV = str.maketrans("०१२३४५६७८९", "0123456789")

# District / area names. Key = the name we return, values = spellings to look for.
DISTRICTS = {
    "bareilly": ["bareilly", "बरेली"],
    "lakhimpur kheri": ["lakhimpur kheri", "lakhimpur", "लखीमपुर खीरी", "लखीमपुर"],
    "sitapur": ["sitapur", "सीतापुर"],
    "lucknow": ["lucknow", "लखनऊ"],
    "gautam buddh nagar": ["gautam buddh nagar", "gautam buddha nagar", "noida", "गौतम बुद्ध नगर", "गौतमबुद्धनगर", "नोएडा"],
    "ghaziabad": ["ghaziabad", "गाजियाबाद", "गाज़ियाबाद"],
    "patna": ["patna", "पटना"],
    "agra": ["agra", "आगरा"],
    "varanasi": ["varanasi", "वाराणसी"],
    "prayagraj": ["prayagraj", "प्रयागराज"],
    "meerut": ["meerut", "मेरठ"],
    "kanpur": ["kanpur", "कानपुर"],
    "delhi": ["delhi", "दिल्ली"],
    "ranchi": ["ranchi", "रांची", "राँची"],
    "punjab": ["punjab", "पंजाब"],
    "aligarh": ["aligarh", "अलीगढ़", "अलीगढ"],
    "mathura": ["mathura", "मथुरा"],
    "una": ["una (himachal", "una district", "उना"],
    "jalaun": ["jalaun", "जालौन"],
    "pilibhit": ["pilibhit", "पीलीभीत"],
    "gorakhpur": ["gorakhpur", "गोरखपुर"],
    "moradabad": ["moradabad", "मुरादाबाद"],
    "jhansi": ["jhansi", "झांसी", "झाँसी"],
    "ayodhya": ["ayodhya", "अयोध्या"],
    "gurugram": ["gurugram", "gurgaon", "गुरुग्राम"],
    "faridabad": ["faridabad", "फरीदाबाद"],
    "jaipur": ["jaipur", "जयपुर"],
    "chandigarh": ["chandigarh", "चंडीगढ़"],
}

MONTHS = {
    "jan": 1, "feb": 2, "mar": 3, "apr": 4, "may": 5, "jun": 6, "jul": 7, "aug": 8,
    "sep": 9, "oct": 10, "nov": 11, "dec": 12,
    "जनवरी": 1, "फरवरी": 2, "मार्च": 3, "अप्रैल": 4, "मई": 5, "जून": 6, "जुलाई": 7,
    "अगस्त": 8, "सितंबर": 9, "सितम्बर": 9, "अक्टूबर": 10, "नवंबर": 11, "नवम्बर": 11,
    "दिसंबर": 12, "दिसम्बर": 12,
}

# Words meaning "nursery / below class 1" -> class 0
_LOW = r"(?:nursery|pre[- ]?primary|pre[- ]?nursery|kg|lkg|ukg|kindergarten|नर्सरी|प्री[- ]?प्राइमरी|प्री[- ]?नर्सरी|केजी)"
_CLS = r"(?:classes|class|std\.?|standard|grade|कक्षाओं|कक्षा)"
_LOWWORD = r"(?:primary classes|primary)"
_TO = r"(?:to|till|upto|up to|-|–|—|से)"

CLOSED_WORDS = ["बंद", "बन्द", "अवकाश", "स्थगित", "closed", "shut", "holiday", "vacation", "suspended",
                "no classes", "छुट्टी", "winter break", "break", "closure"]
TIMING_WORDS = ["समय", "बजे", "timing", "timings", "a.m", " am ", " pm", "संचालित होंगे", "खुलेंगे",
                "संचालन"]
_TIME = r"(\d{1,2}(?:[:.]\d{2})?)\s*(?:am|a\.m\.?|बजे)?\s*(?:to|से|-|–)\s*(?:दोपहर|अपराह्न)?\s*(\d{1,2}(?:[:.]\d{2})?)\s*(?:pm|p\.m\.?|बजे)"


_ROMAN = {"xii": "12", "xi": "11", "x": "10", "ix": "9", "viii": "8", "vii": "7", "vi": "6",
          "v": "5", "iv": "4", "iii": "3", "ii": "2", "i": "1"}
_WORDNUM = {"first": "1", "second": "2", "third": "3", "fourth": "4", "fifth": "5", "sixth": "6",
            "seventh": "7", "eighth": "8", "ninth": "9", "tenth": "10", "eleventh": "11", "twelfth": "12"}


def normalise(text):
    t = text.translate(_DEV).lower()
    t = t.replace("\u200d", "").replace("\u200c", "")
    t = re.sub(r"\s+", " ", t)
    # 1st, 2nd, 8th -> 1, 2, 8
    t = re.sub(r"\b(\d{1,2})(?:st|nd|rd|th)\b", r"\1", t)
    # eighth standard -> 8 standard ; class xii -> class 12
    t = re.sub(r"\b(" + "|".join(_WORDNUM) + r")\b", lambda m: _WORDNUM[m.group(1)], t)
    t = re.sub(r"\b(class(?:es)?|std\.?|to|-)\s*\b(xii|xi|x|ix|viii|vii|vi|v|iv|iii|ii|i)\b",
               lambda m: m.group(1) + " " + _ROMAN[m.group(2)], t)
    return t


def find_district(t):
    best = None
    for name, spellings in DISTRICTS.items():
        for s in spellings:
            i = t.find(s)
            if i != -1 and (best is None or i < best[0]):
                best = (i, name)
    return best[1] if best else None


def _year(y):
    y = int(y)
    return y + 2000 if y < 100 else y


def find_dates(t):
    """Return a list of (date, position) in reading order."""
    out = []
    for m in re.finditer(r"(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})", t):
        try:
            out.append((date(_year(m.group(3)), int(m.group(2)), int(m.group(1))), m.start(), m.end()))
        except ValueError:
            pass
    month_names = "|".join(sorted(MONTHS, key=len, reverse=True))
    for m in re.finditer(r"(\d{1,2})\s*(" + month_names + r")[a-z]*,?\s*(\d{4})", t):
        try:
            out.append((date(int(m.group(3)), MONTHS[m.group(2)], int(m.group(1))), m.start(), m.end()))
        except ValueError:
            pass
    for m in re.finditer(r"\b(" + month_names + r")[a-z]*\.?\s+(\d{1,2}),?\s*(\d{4})", t):
        try:
            out.append((date(int(m.group(3)), MONTHS[m.group(1)], int(m.group(2))), m.start(), m.end()))
        except ValueError:
            pass
    out.sort(key=lambda x: x[1])
    return out


def find_classes(t):
    """Return (min_class, max_class) or None."""
    num = r"(\d{1,2})"
    patterns = [
        # nursery to class 8 / नर्सरी से कक्षा 8
        (rf"{_LOW}\s*(?:{_CLS}\s*)?{_TO}\s*(?:{_CLS}\s*)?{num}", lambda m: (0, int(m.group(1)))),
        # class 1 to class 8 / कक्षा 1 से कक्षा 8 / classes 1 to 12
        (rf"{_CLS}\s*{num}\s*{_TO}\s*(?:{_CLS}\s*)?{num}", lambda m: (int(m.group(1)), int(m.group(2)))),
        (rf"{_CLS}\s*\(\s*{num}\s*{_TO}\s*{num}\s*\)", lambda m: (int(m.group(1)), int(m.group(2)))),
        (rf"\(\s*{num}\s*{_TO}\s*{num}\s*\)", lambda m: (int(m.group(1)), int(m.group(2)))),
        (rf"{_CLS}\s*{_LOW}\s*{_TO}\s*{num}", lambda m: (0, int(m.group(1)))),
        # up to class 10 / कक्षा 8 तक
        (rf"(?:up ?to|upto|till)\s*{_CLS}\s*{num}", lambda m: (0, int(m.group(1)))),
        (rf"{_CLS}\s*(?:up ?to|upto|till)\s*{num}", lambda m: (0, int(m.group(1)))),
        (rf"{_CLS}\s*{num}\s*तक", lambda m: (0, int(m.group(1)))),
    ]
    for pat, fn in patterns:
        m = re.search(pat, t)
        if m:
            lo, hi = fn(m)
            if 0 <= lo <= hi <= 12:
                return lo, hi
    if re.search(r"all (?:educational institutions|schools)|समस्त शैक्षणिक संस्थान", t):
        return 0, 12
    return None


def find_action(t):
    timing = re.search(_TIME, t)
    closed = any(w in t for w in CLOSED_WORDS)
    timing_word = any(w in t for w in TIMING_WORDS)
    if timing and not closed:
        return "timing", f"{timing.group(1).replace('.', ':')}-{timing.group(2).replace('.', ':')}"
    if closed:
        return "closed", None
    if timing_word:
        m = re.search(r"(\d{1,2}(?:[:.]\d{2})?)\s*(?:am|a\.m|बजे)", t)
        return "timing", (m.group(1).replace(".", ":") if m else None)
    return None, None


_ISSUE = r"पत्रांक|पत्र सं|पत्र संख्या|आदेश सं|संख्या|letter no|ref\.?|memo|no\.|order no|dated|दिनांकित|जारी"
_BODY = r"कक्षा|class|नर्सरी|nursery|बंद|अवकाश|स्थगित|closed|shut|holiday|timing|समय"


def _drop_issue_dates(t, dates):
    """Drop the date the letter was written on (next to the letter number, or
    before the notice text starts) when other dates follow it."""
    if len(dates) < 2:
        return dates
    body = re.search(_BODY, t)
    body_at = body.start() if body else 0
    keep = []
    def joined(a, b):  # "a से b" / "a to b" / "a and b"
        return b[1] - a[2] < 20 and re.search(r"से|to|till|until|-|–|एवं|और|and|,", t[a[2]:b[1]])

    for i, d in enumerate(dates):
        near = t[max(0, d[1] - 45):d[1]]
        nxt = dates[i + 1] if i + 1 < len(dates) else None
        prev = dates[i - 1] if i > 0 else None
        in_range = (nxt and joined(d, nxt)) or (prev and joined(prev, d))
        header = re.search(_ISSUE, near) or d[1] < body_at
        if header and nxt and not in_range:
            continue
        keep.append(d)
    return keep or dates


def _range_kind(t, dates):
    """Decide how the dates relate: 'range', 'list', 'until', 'from'."""
    if len(dates) >= 2:
        between = t[dates[0][2]:dates[1][1]]
        if re.search(r"से|to|till|until|-|–", between) and not re.search(r"एवं|और|and|,", between):
            return "range"
        return "list"
    if len(dates) == 1:
        before = t[max(0, dates[0][1] - 25):dates[0][1]]
        after = t[dates[0][2]:dates[0][2] + 12]
        if re.search(r"till|until|up to|upto", before) or re.match(r"\s*तक", after):
            return "until"
        if re.search(r"from|w\.?e\.?f|with effect", before) or re.match(r"\s*से", after):
            return "from"
        return "list"
    return None


def parse(text):
    t = normalise(text)
    dates = find_dates(t)
    # ignore a "reopen on" date: it is not a closure day
    dates = [d for d in dates if not re.search(r"reopen|खुलेंगे फिर|पुनः खुल", t[max(0, d[1] - 25):d[1]])]
    dates = _drop_issue_dates(t, dates)
    action, timing = find_action(t)
    classes = find_classes(t)
    if classes is None and action == "timing" and re.search(r"all educational institutions|समस्त", t):
        classes = (0, 12)
    kind = _range_kind(t, dates)
    if kind == "range":
        dates = dates[:2]
    return {
        "district": find_district(t),
        "action": action,
        "timing": timing,
        "class_min": classes[0] if classes else None,
        "class_max": classes[1] if classes else None,
        "dates": [d[0].isoformat() for d in dates],
        "date_kind": kind,
        "evidence": _evidence(text, dates),
    }


def _evidence(text, dates):
    """The part of the original notice that holds the closure dates, without the letterhead
    (office name, letter number, issue date) that photo reading often joins onto it."""
    keep = {d[0] for d in dates}
    parts = [p for p in re.split(r"(?<=[।!?])\s+|(?<=\.)\s+(?=\D)", text.strip()) if p.strip()]
    pick = next((p for p in parts if {d[0] for d in find_dates(normalise(p))} & keep), parts[0] if parts else "")
    lines = [ln for ln in pick.splitlines() if ln.strip()]
    while len(lines) > 1:
        first = normalise(lines[0])
        found = {d[0] for d in find_dates(first)}
        if re.search(_ISSUE, first) or len(first) < 30 or (found and not found & keep):
            lines.pop(0)
        else:
            break
    out = " ".join(ln.strip() for ln in lines)
    # still a letterhead in front on one line? start at the last header date before a kept date
    t = normalise(out)
    ds = find_dates(t)
    for d in ds:
        if d[0] not in keep and any(o[0] in keep and o[1] > d[1] for o in ds):
            out = out[d[2]:].lstrip(" ।.:,-")
    return out.strip()


def decide(p, district, cls, day):
    """Answer for one child. cls: 0 = nursery, 1..12. day: date object.
    Returns (verdict, reason). verdict in CLOSED, TIMING, NOT_COVERED, NOT_SURE."""
    if not p["action"] or not p["dates"]:
        return "NOT_SURE", "Could not find a clear closure or timing change with a date in this notice."
    if p["district"] and district and p["district"] != district:
        return "NOT_SURE", f"This notice looks like it is for {p['district'].title()}, not {district.title()}."
    if p["class_min"] is not None and not (p["class_min"] <= cls <= p["class_max"]):
        return "NOT_COVERED", "This notice does not include your child's class."
    ds = [date.fromisoformat(d) for d in p["dates"]]
    if all(abs((d - day).days) > 120 for d in ds):
        return "NOT_SURE", "The dates in this notice are far from your date. Please check the numbers in the notice."
    kind = p["date_kind"]
    if kind == "range":
        covered = ds[0] <= day <= ds[1]
    elif kind == "until":
        covered = day <= ds[0]
    elif kind == "from":
        covered = day >= ds[0]
    else:
        covered = day in ds
    if not covered:
        if all(day > d for d in ds) and kind != "from":
            return "NOT_COVERED", "This notice has expired for that date."
        return "NOT_COVERED", "This notice does not cover that date."
    if p["class_min"] is None:
        return "NOT_SURE", "The notice covers this date, but the classes are not clear. Check with the school."
    if p["action"] == "closed":
        return "CLOSED", "School is closed for your child's class on this date."
    return "TIMING", f"School is open with changed timing{(': ' + p['timing']) if p['timing'] else ''}."
