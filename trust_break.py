"""Break tests: real-world wording that must NOT be flagged RED, and edits that MUST be."""
import os, sys
from datetime import date
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from trust import check_trust
T = date(2026, 12, 20)
cases = [
 ("weekday right (Hindi)", "कार्यालय जिलाधिकारी लखनऊ। कक्षा 1 से 8 तक के विद्यालय दिनांक 21.12.2026 (सोमवार) को बंद रहेंगे।", "lucknow", "green"),
 ("weekday right (English)", "Office of the District Magistrate, Agra. Schools for classes 1 to 8 will remain closed on Monday, 21 December 2026.", "agra", "green"),
 ("weekday range in brackets", "कार्यालय जिलाधिकारी लखनऊ। कक्षा 1 से 8 तक के विद्यालय दिनांक 21.12.2026 से 24.12.2026 (सोमवार से गुरुवार) तक बंद रहेंगे।", "lucknow", "green"),
 ("English weekday range", "Office of the DM, Agra. Classes 1 to 8 closed from 21.12.2026 to 24.12.2026 (Monday to Thursday).", "agra", "green"),
 ("letter same day as closure", "कार्यालय जिलाधिकारी लखनऊ\nपत्रांक 12/2026 दिनांक 21.12.2026\nकक्षा 1 से 8 तक के विद्यालय दिनांक 21.12.2026 से 24.12.2026 तक बंद रहेंगे।", "lucknow", "green"),
 ("extension citing old letter", "कार्यालय जिलाधिकारी लखनऊ\nपत्रांक 19/2026 दिनांक 24.12.2026\nइस कार्यालय के आदेश दिनांक 19.12.2026 के क्रम में कक्षा 1 से 8 तक के विद्यालय दिनांक 25.12.2026 से 31.12.2026 तक बंद रहेंगे।", "lucknow", "green", date(2026, 12, 24)),
 ("winter vacation (2 weeks)", "Directorate of Education, Delhi. Winter vacation for classes 1 to 12 from 01.01.2027 to 15.01.2027.", "delhi", "green"),
 ("other district (amber)", "Office of the DM, Agra. Classes 1 to 8 closed on 21.12.2026.", "lucknow", "amber"),
 ("wrong weekday (Hindi)", "कार्यालय जिलाधिकारी लखनऊ। कक्षा 1 से 8 तक के विद्यालय दिनांक 21.12.2026 (बुधवार) को बंद रहेंगे।", "lucknow", "red"),
 ("wrong weekday before date", "Office of the DM, Agra. Classes 1 to 8 closed on Friday, 21 December 2026.", "agra", "red"),
 ("year edited, letter old", "कार्यालय जिलाधिकारी लखनऊ\nपत्रांक 12/2023 दिनांक 20.12.2023\nकक्षा 1 से 8 तक के विद्यालय दिनांक 21.12.2026 से 24.12.2026 तक बंद रहेंगे।", "lucknow", "red"),
 ("weekday range wrong", "Office of the DM, Agra. Classes 1 to 8 closed from 21.12.2026 to 24.12.2026 (Tuesday to Friday).", "agra", "red"),
 ("70-day closure", "Office of the DM, Agra. Classes 1 to 8 closed from 21.12.2026 to 28.02.2027.", "agra", "red"),
]
bad = 0
for name, text, dist, want, *td in cases:
    r = check_trust(text, dist, td[0] if td else T)
    ok = r["level"] == want
    bad += not ok
    print(("ok  " if ok else "BAD ") + f"{name:28} want={want:5} got={r['level']:5} {[s['code'] for s in r['signs']]}")
print(f"\n{len(cases) - bad}/{len(cases)} break tests pass")
