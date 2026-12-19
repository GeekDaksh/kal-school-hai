# Kal School Hai? (कल स्कूल है?) · Winter Hacks writeup

**Live:** https://3c7rhtbruoieftlbpaxlwl3zdi0wplgx.lambda-url.ap-south-1.on.aws/
**Repo:** https://github.com/GeekDaksh/kal-school-hai
**Team:** gaavwale (Daksh Patil, Lubhana Mutha)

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
* Parents can say 👍/👎. Wrong answers are saved with the notice text so we can fix the rule.

**Accuracy:** on 25 notices the rules had never seen, **22/25 (88%)** were fully correct.
That means district, closed/timing, classes and every date all right. Each set was run once.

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
