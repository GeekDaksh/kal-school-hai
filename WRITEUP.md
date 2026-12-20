# Kal School Hai? (कल स्कूल है?) · Winter Hacks writeup

**Live:** https://3c7rhtbruoieftlbpaxlwl3zdi0wplgx.lambda-url.ap-south-1.on.aws/
**Repo:** https://github.com/GeekDaksh/kal-school-hai
**Demo video (2:26):** https://youtu.be/TcxllEXq9MQ
**Team:** gaavwale (Daksh Patil, Lubhana Mutha)

## Why this, and why winter
This is our own winter idea, not one of the six suggested ones (the brief says "bring a winter
idea of your own"). School closures for cold waves and fog only happen in winter, and so does
the flood of forwarded closure orders. Fake and old orders go viral every season: a fake DM
order in Pithoragarh (2022), a fake Collector's cold-wave order in Mungeli, a fake weather
closure in Shimla. News sites now tell parents to treat every forwarded "holiday" PDF as
unverified until they match it to an official district order.

## The problem
Every winter, district magistrates across North India close schools for cold waves and fog.
This week alone, Bareilly, Lakhimpur Kheri and Sitapur closed schools, each for different
classes and different dates. The orders arrive late at night as WhatsApp photos, mostly in
Hindi. Old orders and other districts' orders keep getting forwarded. A parent with a child
in Class 3 has to work out: is my district in this, is my child's class in this, is tomorrow
in this, and is this a closure or just a timing change?

## What we built
A one-page web app. The parent uploads the notice photo, picks district, class and date, and
gets one answer: **No school**, **Open with new timing**, **This notice doesn't apply to your
child**, or **Not sure**. The app also shows the exact line of the notice that proves the answer.

* The photo is read **on the parent's phone** with Tesseract.js (Hindi + English). The photo never leaves the phone.
* A rule engine reads district, classes (nursery = 0 … 12), dates, ranges, "till" dates and timing changes in Hindi and English.
* Safety first: another district, an old notice, a misread number or unclear classes all give **Not sure**, never a wrong yes or no.
* **Trust check:** the app looks for signs that a forwarded order was changed, is old, or is
  for somewhere else. RED signs: a letter date in the future, a letter dated after the closure
  ended, a weekday that does not match its date, a date that does not exist (31.11), a letter
  year two or more years before the closure, an impossible closure length. AMBER signs: the
  order is already over, no office name or letter number, a different district, an open-ended
  order that started over two months ago. It never says "genuine". It says "no warning signs
  found", and always tells the parent to confirm on the district website or with the school.
* **How sure:** every answer is marked Sure / Fairly sure / Not sure, with the reasons
  (district not named, classes unclear, photo hard to read, a warning sign).
* **No order to hand?** "Try a sample" fills a clearly labelled sample order (English or Hindi), dated from today, and checks it.
* Parents can say 👍/👎. Wrong answers are saved with the notice text so we can fix the rule.

**Accuracy (reader):** on 25 notices the rules had never seen, **22/25 (88%, 95% range 70–96%)**
were fully correct: district, closed/timing, classes and every date. Each set was run once.

**Trust check (GATES.md):** pass marks were written before the rules. We made tampered copies of
every test notice (future letter date, letter after closure, wrong weekday, old letter year,
impossible date, whole order moved back a year). On the held-out split, first run:
119/119 tampered copies flagged RED (95% range 97–100%), 24/25 old orders flagged (96%,
range 80–99%), and 0/25 clean notices flagged RED (range 0–13%). 13 real-world break tests
(weekday ranges, extension orders, same-day letters) also pass.

**Honest limits:** our test notices are written by us, modelled on real orders, and the tampered
copies come from our own script. A careful forger who keeps every date consistent will pass
as "no warning signs found". That is why the page never says "genuine".

## Where AWS fits
* **AWS Lambda** (Mumbai, function URL): serves the page and makes every decision.
* **Amazon DynamoDB**: counts how many times each notice has been checked (keyed by a text hash)
  and stores 👍/👎 feedback. That feedback is our improvement loop.
* We tried **Amazon Bedrock** (0 quota on a new account) and **Amazon Textract** (Paid plan
  only). So we moved photo reading onto the device, which is also better for privacy.

## AI tools used
Claude (Anthropic) for research, code and tests.

## Open-source used
Tesseract.js (Apache-2.0), credited in the README.
