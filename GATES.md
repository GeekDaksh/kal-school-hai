# Trust check + certainty: gates (written 20 Dec 2026, 8:25 PM IST, before any code)

Goal: a parent gets a forwarded notice. The app answers three questions:
1. Is it for my child on that day? (existing reader)
2. How sure is the app about that reading? (certainty level + measured accuracy with a 95% range)
3. Does anything in the notice look wrong? (trust check: warning signs, never "this is genuine")

The trust check can only find signs that a notice was changed or is old.
It cannot prove a notice is real. The page must say this every time.

## Warning signs (rules, all explainable)
RED "Something looks wrong":
- R1 letter date is in the future
- R2 letter date is after the closure ends
- R3 a weekday written next to a date does not match the calendar
- R4 a date in the notice does not exist (for example 31.11.2026)
- R5 letter year is 2+ years before the closure year (old order with new dates)
- R6 closure end is before its start, or closure is longer than 60 days

AMBER "Check before you trust it":
- A1 the order is already over (all its days are before today)
- A2 no issuing office AND no letter number found
- A3 the notice names a different district from the one you chose
- A4 (added after the first test run, see results) an order with no end date that started over 60 days ago

GREEN "No warning signs found" (worded as that, never "genuine").

## Validation set (made before the rules are written)
Clean notices: all 64 labelled notices. "Today" for each = the day before its first closure date.
Tampered copies, one per clean notice where the change applies:
- T1 letter date set 20 days after today -> expect RED
- T2 letter date set 5 days after the closure ends -> expect RED
- T3 a wrong weekday written after the first closure date -> expect RED
- T4 letter dated 3 years before the closure year -> expect RED
- T5 first closure date changed to a day that does not exist -> expect RED
- T6 every year moved back by one (old order forwarded again) -> expect AMBER or RED
Dev split (rules may be tuned): notices + holdout + regression (39).
Test split (run once, after the rules are frozen): final_test + blind2 (25).

## Gates (pass marks)
| Gate | What | Pass mark |
|---|---|---|
| G1 | Reader unchanged | 64/64 notices still fully right |
| G2 | Tampered caught (test split) | T1-T5 flagged RED >= 80%; T6 flagged AMBER/RED >= 80%; Wilson 95% range reported |
| G3 | False alarms (test split) | clean notices flagged RED <= 10%; AMBER rate reported |
| G4 | Certainty | rules written down; reader accuracy on unseen notices shown with a 95% range (22/25 first run) |
| G5 | Page | both languages, no mixing, no overlaps, no errors at 320/390/768/1440; slop_scan and check_page PASS |
| G6 | Live | photo test on the live site, English and Hindi |

A gate that fails is fixed and re-run before the next step. Test-split numbers are reported from the first run.

## Results
Reader (G1): 64/64 notices still fully right after adding the trust check. PASS

Trust check, test split, FIRST RUN (rules frozen, md5 in eval/frozen.md5, output in eval/trust_test_first_run.txt):
- T1-T5 caught: 119/119 = 100% (95% range 97-100%). PASS
- T6 old order caught: 24/25 = 96% (95% range 80-99%). PASS
- Clean notices flagged RED: 0/25 = 0% (95% range 0-13%). PASS
- Clean notices flagged AMBER: 11/25 = 44%, all A2 (no office name or letter number). Our test notices are mostly the body of an order without its letterhead, so this rate is high on our set; a full photo of a real order normally shows both.
- The one miss (b2-07) was an open-ended timing order. Rule A4 was added after this run, so the test split is no longer unseen for A4.

Honest limits:
- The tampered copies are made by our own script, for the same signs the rules look for. A careful forger who keeps every date, weekday and year consistent will pass as GREEN. GREEN means "no warning signs found", never "genuine".
- The test notices are written by us, modelled on real orders. No real fake orders were available to test on.
