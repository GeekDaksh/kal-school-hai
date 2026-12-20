# Kal School Hai? · कल स्कूल है?

**Demo video:** https://youtu.be/TcxllEXq9MQ

**Live:** https://3c7rhtbruoieftlbpaxlwl3zdi0wplgx.lambda-url.ap-south-1.on.aws/

Every winter, North Indian districts close schools for cold waves and fog. The orders come
late at night, as photos forwarded on WhatsApp. Each district says something different
("nursery to class 8", "classes 1 to 12", "timing 10 am to 3 pm"), and old or other-district
orders keep circulating. Parents are left asking one question: **does my child have school tomorrow?**

Kal School Hai? answers that question for one child, from one notice:

1. The parent uploads the notice photo (or pastes the text).
2. They pick their district, their child's class and the date.
3. They get one answer: **No school**, **Open with new timing**, **This notice doesn't apply to your child**, or **Not sure**,
   plus the exact line of the notice that proves it.

**No order to hand?** Tap **"No order? Try a sample"** on the page. It fills a clearly labelled sample order (English in English mode, Hindi in Hindi mode), dated from today, and checks it.

Built for **WeMakeDevs Winter Hacks 2026** (Bharat Builds Tour) by team **gaavwale**.

## How it works

```
Parent's phone                                AWS (ap-south-1, Mumbai)
┌──────────────────────────────┐   text only  ┌────────────────────────────────────┐
│ Notice photo                 │ ───────────► │ AWS Lambda (function URL)          │
│  → Tesseract.js (eng+hin)    │              │  parser.py: district, classes,     │
│    reads it ON the device    │ ◄─────────── │  dates, closed/timing → decision   │
│ Answer + proof line          │    answer    │ Amazon DynamoDB                    │
└──────────────────────────────┘              │  check count per notice + feedback │
                                              └────────────────────────────────────┘
```

* **Photo stays on the phone.** Tesseract.js (open source, Apache-2.0) reads Hindi and English
  in the browser. Only the notice text reaches AWS.
* **AWS Lambda** serves the page and runs the decision (`lambda_function.py`, `parser.py`).
* **Amazon DynamoDB** keeps a count of checks per notice (keyed by a hash of its text) and
  the 👍/👎 feedback parents choose to send. Wrong answers come back with the notice text, so
  the rule that failed can be fixed. No names, phone numbers or photos are stored.
* **No AI model makes the decision.** Notices are formulaic, so plain rules give the same,
  testable answer every time. The rules handle Hindi and English, Devanagari digits,
  ranges ("से … तक", "from … to"), "till" dates, ordinals ("1st to 8th"), Roman numerals
  (XII), nursery/KG/pre-primary as class 0, letter issue dates, and "reopen on" dates.

### Safety rules
* A notice for another district → **Not sure**, not a wrong yes/no.
* Notice dates far from the chosen date (an old notice, or a misread digit) → **Not sure**.
* Classes unclear → **Not sure**.
* After reading a photo, the text is put in the "Paste text" box, so a parent can fix a
  misread number and check again.
* The app cannot prove a notice is genuine and says so. Parents are pointed to the district website.

### Trust check (is this forwarded order changed, old, or not for you?)
`trust.py` looks for warning signs. Every sign is a plain rule:

| Level | Sign |
|---|---|
| RED | letter date in the future; letter dated after the closure ended; a weekday that does not match its date; a date that does not exist (31.11); letter year 2+ years before the closure; closure ending before it starts or longer than 60 days |
| AMBER | order already over; no office name and no letter number; a different district; an open-ended order that started over 2 months ago |
| GREEN | "No warning signs found". Never "genuine". |

Every answer also says how sure it is (Sure / Fairly sure / Not sure) and why: district not named, classes unclear, photo hard to read (Tesseract confidence), or a warning sign.

## Results

A notice counts as correct only if **all** of these are right: district, closed/timing,
lowest class, highest class, every date (and the start hour for timing changes).

| Set | What it is | Result |
|---|---|---|
| `test_final_test.json` | 15 notices, **run once before any fix** | **14/15 (93.3%)** |
| `test_blind2.json` | 10 messy notices with letter headers, **run once before any fix** | **8/10 (80.0%)** |
| **Unseen total** | | **22/25 (88%)** |
| All 64 notices, after fixing what the blind runs found | | 64/64 |

How we kept ourselves honest: the first set was used to build the rules; each later set was
written *before* the rules saw it and run once. The reported score is the first-run score.
Fixes made after a set was seen are not counted in the reported score.

**Limits:** test notices are written by us, modelled on real 2025–26 orders in news reports
(Bareilly, Lakhimpur Kheri, Sitapur, Lucknow, Noida, Patna, Delhi…). They are not scans of
original orders. Photo reading was checked on rendered Hindi notices; blurry phone photos will do worse.

Run the tests:

```bash
python run_eval.py            # all sets
python run_eval.py test_blind2.json
```

### Trust check results
Pass marks were written before the rules ([GATES.md](GATES.md)). Tampered copies of every notice were made by `trust_eval.py`
(future letter date, letter after closure, wrong weekday, old letter year, impossible date, whole order moved back a year).
Held-out split, first run ([trust_test_first_run.txt](trust_test_first_run.txt)):

| Check | Result | 95% range |
|---|---|---|
| Tampered copies flagged RED | 119/119 | 97–100% |
| Old orders (moved back a year) flagged | 24/25 | 80–99% |
| Clean orders wrongly flagged RED | 0/25 | 0–13% |
| Real-world break tests (`trust_break.py`) | 13/13 | |

Limit: the tampered copies come from our own script. A careful forger who keeps every date consistent passes as "No warning signs found".

```
python trust_eval.py test
python trust_break.py
```

## What we tried and why we changed course
* **Amazon Bedrock (Nova Lite):** our new account had 0 tokens/minute on every model
  ("Operation not allowed"). New accounts are often held back from Bedrock.
* **Amazon Textract (reads Hindi):** needs the Paid plan; we stayed on the Free plan.
* **So:** photo reading moved to the device (also better for privacy), and the decision stays on Lambda.
* **Bug found by our own end-to-end test:** Tesseract dropped the digit "1" with `hin+eng`
  ("कक्षा 12" → "2", "16.12.2026" → "6.2.2026"). Reading with `eng+hin` (English first) fixed it.
* **Bug found in the same test:** the letter's own issue date ("पत्रांक … दिनांक 19.12.2026") was
  mixed into the closure dates and flipped the answer. Issue dates are now ignored.

## Deploy your own
1. Create a Lambda function (Python 3.12+), handler `lambda_function.lambda_handler`,
   memory 512 MB, timeout 30 s, function URL with auth `NONE`.
2. Upload `lambda_function.py`, `parser.py`, `trust.py`, `index.html` as a zip.
3. Create a DynamoDB table `kal-school-hai` with partition key `pk` (String), and allow the
   function's role `dynamodb:UpdateItem` and `dynamodb:PutItem` on it. (Without the table the app still works; it just skips the counter.)

## Credits and licences
* [Tesseract.js](https://github.com/naptha/tesseract.js) (Apache-2.0), loaded from jsDelivr, for on-device text reading.
* AI tools used: **Claude (Anthropic)** helped with research, code and tests.
* Code: MIT licence.

Team **gaavwale**: Daksh Patil, Lubhana Mutha.
