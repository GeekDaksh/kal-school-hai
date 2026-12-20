// Every word on the page. One language at a time: English OR Hindi, never mixed.
// (The only exception is the order's own quoted line, which stays exactly as printed.)
export type Lang = "en" | "hi";
export type Verdict = "CLOSED" | "TIMING" | "NOT_COVERED" | "NOT_SURE";

const MONTH_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTH_HI = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];
const DAY_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAY_HI = ["रविवार", "सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"];
const DEV = (n: number | string) => String(n).replace(/\d/g, (d) => "०१२३४५६७८९"[+d]);

export const pageTitle = { en: "Kal School Hai? Is there school tomorrow?", hi: "कल स्कूल है?" };

const en = {
  brand: "Kal School Hai?",
  switchTo: "हिंदी",
  switchLabel: "हिंदी में देखें",
  month: (m: number) => MONTH_EN[m],
  year: (y: number) => String(y),
  dayShort: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  dayLong: (d: Date) => DAY_EN[d.getDay()],
  num: (n: number) => String(n),
  date: (d: Date) => `${DAY_EN[d.getDay()].slice(0, 3)}, ${d.getDate()} ${MONTH_EN[d.getMonth()]}`,
  dateShort: (d: Date) => `${d.getDate()} ${MONTH_EN[d.getMonth()].slice(0, 3)}`,
  cls: (n: number) => (n === 0 ? "Nursery" : `Class ${n}`),
  district: "District",
  sentence: ["My child is in", "in", "district. Date:", "."] as readonly string[],
  labels: { cls: "Class", district: "District", date: "Date", order: "Order" },
  photoAdd: "Add the order's photo",
  photoHint: "from WhatsApp or your camera. It is read on this phone and never uploaded.",
  photoChosen: "Order photo",
  photoChange: "Change",
  pasteInstead: "or paste the text",
  sample: "No order? Try a sample",
  photoInstead: "or add a photo",
  pastePh: "Paste the order's text here, in Hindi or English",
  check: "Check the order",
  choose: "choose",
  needClass: "Choose your child's class first.",
  needDistrict: "Choose your district first.",
  stale: "Checking again for your new choice…",
  reading: (p: number) => `Reading the photo… ${p}%`,
  checking: "Checking…",
  needOrder: "Add the order's photo, or paste its text.",
  tooBig: "That photo is too big. Please use one under 20 MB.",
  noText: "No text was found in that photo. Try a sharper photo, or paste the text.",
  readFail: "That photo could not be read. Try a sharper photo, or paste the text.",
  netFail: "Could not reach the server. Check your internet and try again.",
  prevMonth: "Previous month",
  nextMonth: "Next month",
  pickDay: (d: Date) => `Choose ${DAY_EN[d.getDay()]}, ${d.getDate()} ${MONTH_EN[d.getMonth()]}`,
  closedTag: "School closed",
  closedShort: "Closed",
  timingTag: "New timing",
  timingShort: "Timing",
  yourDay: "Your date",
  holTitle: "Holidays this month",
  emptyHol: "Add an order and check it. If your child's school is closed, those days are printed in red here and on the calendar.",
  entryClosed: (lo: string, hi: string, dist: string) => `School closed · ${lo} to ${hi} · ${dist}`,
  entryTiming: (lo: string, hi: string, dist: string) => `New school timing · ${lo} to ${hi} · ${dist}`,
  range: { range: (a: string, b: string) => `${a} – ${b}`, until: (a: string) => `until ${a}`, from: (a: string) => `from ${a}`, list: (a: string) => a },
  v: {
    CLOSED: (c: string, d: string) => [`${c}: no school on ${d}.`, "No school"],
    TIMING: (c: string, d: string) => [`${c}: school is open on ${d}, at a new time.`, "New timing"],
    NOT_COVERED: (c: string, d: string) => [`${c}: this order does not close school on ${d}.`, "Not affected"],
    NOT_SURE: () => ["We are not sure about this order.", "Not sure"],
  },
  timing: (t: string) => `New school time: ${t.replace("-", " to ")}.`,
  proofTitle: "The line from the order",
  fromPhoto: "Read from your photo. If a date or class looks wrong, paste the text and check again.",
  checks: (n: number) => (n === 1 ? "Checked 1 time so far." : `Checked ${n} times so far.`),
  right: "Was this answer right?",
  yes: "Yes",
  no: "No",
  whatWrong: "What was wrong? (optional)",
  send: "Send",
  thanks: "Thank you.",
  thanksFix: "Thank you. This order was saved so the mistake can be fixed.",
  fbFail: "That could not be saved right now.",
  imprint1: "The trust check looks for warning signs only; it cannot prove an order is real. Confirm on your district's website. On 25 orders it had never seen, the reader got 22 fully right (88%).",
  imprint2: "Runs on AWS Lambda and Amazon DynamoDB · Your photo stays on your phone · Team gaavwale",
  code: "Code on GitHub",
};

const hi: typeof en = {
  brand: "कल स्कूल है?",
  switchTo: "English",
  switchLabel: "View in English",
  month: (m: number) => MONTH_HI[m],
  year: (y: number) => DEV(y),
  dayShort: ["रवि", "सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि"],
  dayLong: (d: Date) => DAY_HI[d.getDay()],
  num: (n: number) => DEV(n),
  date: (d: Date) => `${DAY_HI[d.getDay()]}, ${DEV(d.getDate())} ${MONTH_HI[d.getMonth()]}`,
  dateShort: (d: Date) => `${DEV(d.getDate())} ${MONTH_HI[d.getMonth()]}`,
  cls: (n: number) => (n === 0 ? "नर्सरी" : `कक्षा ${DEV(n)}`),
  district: "ज़िला",
  sentence: ["मेरा बच्चा", "में है, ज़िला", ", तारीख़", "।"] as readonly string[],
  labels: { cls: "कक्षा", district: "ज़िला", date: "तारीख़", order: "आदेश" },
  photoAdd: "आदेश की फ़ोटो जोड़ें",
  photoHint: "WhatsApp या कैमरे से। फ़ोटो इसी फ़ोन पर पढ़ी जाती है, कहीं भेजी नहीं जाती।",
  photoChosen: "आदेश की फ़ोटो",
  photoChange: "बदलें",
  pasteInstead: "या टेक्स्ट चिपकाएँ",
  sample: "आदेश नहीं है? नमूना आज़माएँ",
  photoInstead: "या फ़ोटो जोड़ें",
  pastePh: "आदेश का टेक्स्ट यहाँ चिपकाएँ, हिंदी या अंग्रेज़ी में",
  check: "आदेश जाँचें",
  choose: "चुनें",
  needClass: "पहले अपने बच्चे की कक्षा चुनें।",
  needDistrict: "पहले अपना ज़िला चुनें।",
  stale: "आपकी नई पसंद के लिए फिर से जाँच हो रही है…",
  reading: (p: number) => `फ़ोटो पढ़ी जा रही है… ${DEV(p)}%`,
  checking: "जाँच हो रही है…",
  needOrder: "आदेश की फ़ोटो जोड़ें, या उसका टेक्स्ट चिपकाएँ।",
  tooBig: "फ़ोटो बहुत बड़ी है। २० एमबी से छोटी फ़ोटो लें।",
  noText: "इस फ़ोटो में कोई टेक्स्ट नहीं मिला। साफ़ फ़ोटो लें, या टेक्स्ट चिपकाएँ।",
  readFail: "यह फ़ोटो पढ़ी नहीं जा सकी। साफ़ फ़ोटो लें, या टेक्स्ट चिपकाएँ।",
  netFail: "सर्वर से जुड़ नहीं पाए। इंटरनेट देखें और फिर कोशिश करें।",
  prevMonth: "पिछला महीना",
  nextMonth: "अगला महीना",
  pickDay: (d: Date) => `${DAY_HI[d.getDay()]}, ${DEV(d.getDate())} ${MONTH_HI[d.getMonth()]} चुनें`,
  closedTag: "स्कूल बंद",
  closedShort: "बंद",
  timingTag: "नया समय",
  timingShort: "समय",
  yourDay: "आपकी तारीख़",
  holTitle: "इस माह के अवकाश",
  emptyHol: "आदेश जोड़कर जाँचें। अगर आपके बच्चे का स्कूल बंद है, तो वे दिन यहाँ और कैलेंडर में लाल छपेंगे।",
  entryClosed: (lo: string, hi: string, dist: string) => `स्कूल बंद · ${lo} से ${hi} · ${dist}`,
  entryTiming: (lo: string, hi: string, dist: string) => `स्कूल का समय बदला · ${lo} से ${hi} · ${dist}`,
  range: { range: (a: string, b: string) => `${a} – ${b}`, until: (a: string) => `${a} तक`, from: (a: string) => `${a} से`, list: (a: string) => a },
  v: {
    CLOSED: (c: string, d: string) => [`${c}: ${d} को स्कूल नहीं है।`, "स्कूल बंद"],
    TIMING: (c: string, d: string) => [`${c}: ${d} को स्कूल खुला है, पर समय बदला है।`, "नया समय"],
    NOT_COVERED: (c: string, d: string) => [`${c}: यह आदेश ${d} को स्कूल बंद नहीं करता।`, "लागू नहीं"],
    NOT_SURE: () => ["इस आदेश के बारे में पक्का नहीं कह सकते।", "पक्का नहीं"],
  },
  timing: (t: string) => `स्कूल का नया समय: ${DEV(t.replace("-", " से "))} बजे तक।`,
  proofTitle: "आदेश की पंक्ति",
  fromPhoto: "यह आपकी फ़ोटो से पढ़ा गया है। अगर कोई तारीख़ या कक्षा ग़लत लगे, तो टेक्स्ट चिपकाकर फिर जाँचें।",
  checks: (n: number) => `अब तक ${DEV(n)} बार जाँचा गया।`,
  right: "क्या जवाब सही था?",
  yes: "हाँ",
  no: "नहीं",
  whatWrong: "क्या ग़लत था? (वैकल्पिक)",
  send: "भेजें",
  thanks: "धन्यवाद।",
  thanksFix: "धन्यवाद। यह आदेश सहेज लिया गया है ताकि ग़लती ठीक की जा सके।",
  fbFail: "अभी सहेजा नहीं जा सका।",
  imprint1: "भरोसे की जाँच केवल चेतावनी संकेत ढूँढती है; यह साबित नहीं कर सकती कि आदेश असली है। ज़िले की वेबसाइट पर पुष्टि करें। २५ ऐसे आदेशों में से, जो इसने पहले नहीं देखे थे, २२ पूरी तरह सही पढ़े गए (८८%)।",
  imprint2: "AWS Lambda और Amazon DynamoDB पर चलता है · फ़ोटो आपके फ़ोन पर ही रहती है · टीम गाँववाले",
  code: "GitHub पर कोड",
};

export const T = { en, hi };

export const DISTRICT_HI: Record<string, string> = {
  agra: "आगरा", aligarh: "अलीगढ़", ayodhya: "अयोध्या", bareilly: "बरेली", chandigarh: "चंडीगढ़", delhi: "दिल्ली",
  faridabad: "फ़रीदाबाद", "gautam buddh nagar": "गौतम बुद्ध नगर (नोएडा)", ghaziabad: "ग़ाज़ियाबाद", gorakhpur: "गोरखपुर",
  gurugram: "गुरुग्राम", jaipur: "जयपुर", jalaun: "जालौन", jhansi: "झाँसी", kanpur: "कानपुर", "lakhimpur kheri": "लखीमपुर खीरी",
  lucknow: "लखनऊ", mathura: "मथुरा", meerut: "मेरठ", moradabad: "मुरादाबाद", patna: "पटना", pilibhit: "पीलीभीत",
  prayagraj: "प्रयागराज", punjab: "पंजाब", ranchi: "राँची", sitapur: "सीतापुर", una: "ऊना", varanasi: "वाराणसी",
};
export const districtName = (d: string, l: Lang) =>
  l === "hi" ? DISTRICT_HI[d] ?? d : d === "gautam buddh nagar" ? "Gautam Buddh Nagar (Noida)" : d.replace(/\b\w/g, (c) => c.toUpperCase());

// Fixed-date national holidays, printed in red like on any wall calendar.
export const HOLIDAYS: Record<string, { en: string; hi: string }> = {
  "01-26": { en: "Republic Day", hi: "गणतंत्र दिवस" },
  "08-15": { en: "Independence Day", hi: "स्वतंत्रता दिवस" },
  "10-02": { en: "Gandhi Jayanti", hi: "गांधी जयंती" },
  "12-25": { en: "Christmas", hi: "क्रिसमस" },
};

// The server explains NOT_SURE / NOT_COVERED in English; each in both languages.
export function reasonText(r: string, l: Lang): string {
  const map: [string, string, string][] = [
    ["Could not find", "No clear closure or timing change with a date was found in this order.", "इस आदेश में तारीख़ के साथ साफ़ बंदी या समय-बदलाव नहीं मिला।"],
    ["This notice looks like it is for", "This order seems to be for a different district.", "यह आदेश किसी और ज़िले का लगता है।"],
    ["This notice does not include", "Your child's class is not in this order.", "इस आदेश में आपके बच्चे की कक्षा शामिल नहीं है।"],
    ["The dates in this notice are far", "The dates in this order are far from your date. Please check the numbers in the order.", "आदेश की तारीख़ें आपकी तारीख़ से बहुत दूर हैं। आदेश की संख्याएँ जाँचें।"],
    ["This notice has expired", "This order had already ended by your date.", "यह आदेश आपकी तारीख़ तक ख़त्म हो चुका था।"],
    ["This notice does not cover", "This order does not cover your date.", "यह आदेश आपकी तारीख़ पर लागू नहीं है।"],
    ["The notice covers this date, but the classes", "The order covers your date, but its classes are not clear. Please ask the school.", "आदेश आपकी तारीख़ पर लागू है, पर कक्षाएँ साफ़ नहीं हैं। स्कूल से पूछें।"],
  ];
  const m = map.find(([k]) => r.startsWith(k));
  return m ? (l === "en" ? m[1] : m[2]) : "";
}

// ---------- Trust check + certainty (numbers from GATES.md, test split) ----------
export type Sign = { code: string; level: "red" | "amber"; data: Record<string, string> };
const iso2d = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const WD: Record<string, number> = {
  sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6,
  "रविवार": 0, "सोमवार": 1, "मंगलवार": 2, "बुधवार": 3, "गुरुवार": 4, "बृहस्पतिवार": 4, "शुक्रवार": 5, "शनिवार": 6,
};
const full = (s: string, l: Lang) => { const d = iso2d(s); return l === "en" ? `${d.getDate()} ${MONTH_EN[d.getMonth()]} ${d.getFullYear()}` : `${DEV(d.getDate())} ${MONTH_HI[d.getMonth()]} ${DEV(d.getFullYear())}`; };
const yr = (s: string, l: Lang) => (l === "en" ? s.slice(0, 4) : DEV(s.slice(0, 4)));
const dayName = (i: number, l: Lang) => (l === "en" ? DAY_EN[i] : DAY_HI[i]);

export const TRUST = {
  en: {
    title: "Can you trust this order?",
    head: { red: "Something looks wrong", amber: "Check before you trust it", green: "No warning signs found" },
    banner: "Something in this order looks wrong. Read the warning below before you act on it.",
    green: "No changed dates, wrong weekdays or old letter dates were found.",
    always: "This check only looks for warning signs. It cannot prove an order is real. Confirm on your district's official website or with your school.",
    stat: "In our tests it caught all 119 orders that we had changed on purpose (95% range 97–100%), and gave no false red warning on 25 unchanged orders.",
    certTitle: "How sure is this answer?",
    cert: { high: "Sure", medium: "Fairly sure", low: "Not sure" },
    why: {
      not_sure: "The order was not clear enough to answer.",
      photo_unclear: "The photo was hard to read.",
      trust_red: "Something in the order looks wrong.",
      no_district: "The order does not name a district.",
      no_classes: "The classes are not clear.",
      photo_partly_unclear: "Parts of the photo were hard to read.",
      trust_amber: "There is one point to check (see above).",
    } as Record<string, string>,
    certAll: "Every part of the order was found clearly.",
    photoConf: (n: number) => `Photo reading quality: ${n} out of 100.`,
    measured: "On 25 orders it had never seen, it read 22 fully right: 88% (95% range 70–96%).",
  },
  hi: {
    title: "क्या इस आदेश पर भरोसा करें?",
    head: { red: "कुछ ग़लत लगता है", amber: "भरोसा करने से पहले जाँचें", green: "कोई चेतावनी संकेत नहीं मिला" },
    banner: "इस आदेश में कुछ ग़लत लगता है। कुछ करने से पहले नीचे दी गई चेतावनी पढ़ें।",
    green: "बदली हुई तारीख़, ग़लत दिन या पुरानी पत्र-तारीख़ नहीं मिली।",
    always: "यह जाँच केवल चेतावनी संकेत ढूँढती है। यह साबित नहीं कर सकती कि आदेश असली है। अपने ज़िले की आधिकारिक वेबसाइट या स्कूल से पुष्टि करें।",
    stat: "हमारी जाँच में इसने जानबूझकर बदले गए सभी ११९ आदेश पकड़े (९५% दायरा ९७–१००%), और २५ बिना बदले आदेशों पर कोई ग़लत लाल चेतावनी नहीं दी।",
    certTitle: "यह जवाब कितना पक्का है?",
    cert: { high: "पक्का", medium: "काफ़ी हद तक पक्का", low: "पक्का नहीं" },
    why: {
      not_sure: "आदेश जवाब देने लायक साफ़ नहीं था।",
      photo_unclear: "फ़ोटो पढ़ने में मुश्किल थी।",
      trust_red: "आदेश में कुछ ग़लत लगता है।",
      no_district: "आदेश में ज़िले का नाम नहीं है।",
      no_classes: "कक्षाएँ साफ़ नहीं हैं।",
      photo_partly_unclear: "फ़ोटो के कुछ हिस्से पढ़ने में मुश्किल थे।",
      trust_amber: "एक बात जाँचनी है (ऊपर देखें)।",
    } as Record<string, string>,
    certAll: "आदेश का हर हिस्सा साफ़ मिला।",
    photoConf: (n: number) => `फ़ोटो पढ़ने की गुणवत्ता: १०० में से ${DEV(n)}।`,
    measured: "जो २५ आदेश इसने पहले नहीं देखे थे, उनमें से २२ इसने पूरी तरह सही पढ़े: ८८% (९५% दायरा ७०–९६%)।",
  },
};

/** One warning sign as a sentence in the page's language. */
export function signText(s: Sign, l: Lang): string {
  const d = s.data;
  const en = l === "en";
  switch (s.code) {
    case "R1": return en ? `The letter is dated ${full(d.letter, l)}, a day that has not come yet.` : `पत्र की तारीख़ ${full(d.letter, l)} है, जो अभी आई ही नहीं है।`;
    case "R2": return en ? `The letter is dated ${full(d.letter, l)}, after the closure ended on ${full(d.end, l)}.` : `पत्र की तारीख़ ${full(d.letter, l)} है, जो छुट्टी ख़त्म होने (${full(d.end, l)}) के बाद की है।`;
    case "R3": {
      const real = dayName(iso2d(d.date).getDay(), l);
      const said = dayName(WD[d.written] ?? 0, l);
      return en ? `${full(d.date, l)} is a ${real}, but the order says ${said}.` : `${full(d.date, l)} को ${real} है, पर आदेश में ${said} लिखा है।`;
    }
    case "R4": return en ? "The order has a date that does not exist on the calendar:" : "आदेश में ऐसी तारीख़ है जो कैलेंडर में होती ही नहीं:";
    case "R5": return en ? `The letter is from ${yr(d.letter, l)}, but the closure dates are in ${yr(d.start, l)}. Old orders are often forwarded with new dates typed in.` : `पत्र ${yr(d.letter, l)} का है, पर छुट्टी की तारीख़ें ${yr(d.start, l)} की हैं। पुराने आदेश अक्सर नई तारीख़ें डालकर भेजे जाते हैं।`;
    case "R6": return d.end < d.start
      ? (en ? `The closure ends (${full(d.end, l)}) before it starts (${full(d.start, l)}).` : `छुट्टी शुरू होने (${full(d.start, l)}) से पहले ही ख़त्म (${full(d.end, l)}) हो रही है।`)
      : (en ? `The closure runs from ${full(d.start, l)} to ${full(d.end, l)}, more than 60 days.` : `छुट्टी ${full(d.start, l)} से ${full(d.end, l)} तक है, जो ${DEV(60)} दिन से ज़्यादा है।`);
    case "A1": return en ? `This order ended on ${full(d.end, l)}. It may be an old order forwarded again.` : `यह आदेश ${full(d.end, l)} को ख़त्म हो चुका है। यह दोबारा भेजा गया पुराना आदेश हो सकता है।`;
    case "A2": return en ? "No office name or letter number was found. Real orders show both. If you have only part of the order, look at the full order." : "कार्यालय का नाम या पत्रांक नहीं मिला। असली आदेश में दोनों होते हैं। अगर आपके पास आदेश का केवल एक हिस्सा है, तो पूरा आदेश देखें।";
    case "A3": return en ? `This order names ${districtName(d.notice, l)}, not ${districtName(d.chosen, l)}.` : `यह आदेश ${districtName(d.notice, l)} का है, ${districtName(d.chosen, l)} का नहीं।`;
    case "A4": return en ? `This order started on ${full(d.start, l)}, over two months ago. Check that it still applies.` : `यह आदेश ${full(d.start, l)} से लागू है, यानी दो महीने से ज़्यादा पुराना। जाँचें कि यह अब भी लागू है।`;
  }
  return "";
}

// ---------- Sample order (one tap). Dates are made from today, so it always works. ----------
const dm = (d: Date) => `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
export function sampleOrder(l: Lang, tomorrow: Date): { text: string; district: string } {
  const today = new Date(tomorrow); today.setDate(today.getDate() - 1);
  const end = new Date(tomorrow); end.setDate(end.getDate() + 2);
  const y = today.getFullYear();
  if (l === "en") {
    return {
      district: "agra",
      text: `SAMPLE ORDER, only for trying this app (not a real order)\nOffice of the District Magistrate, Agra\nLetter No. 88/Edu/${y} dated ${dm(today)}\nDue to the cold wave and dense fog, all schools in Agra district from Nursery to Class 8 will remain closed from ${dm(tomorrow)} to ${dm(end)}.`,
    };
  }
  return {
    district: "lucknow",
    text: `नमूना आदेश, केवल इस ऐप को आज़माने के लिए (असली आदेश नहीं)\nकार्यालय जिलाधिकारी, लखनऊ\nपत्रांक: 88/शिक्षा/${y} दिनांक: ${dm(today)}\nशीतलहर एवं घने कोहरे के दृष्टिगत जनपद लखनऊ के समस्त विद्यालयों में नर्सरी से कक्षा 8 तक का शिक्षण कार्य दिनांक ${dm(tomorrow)} से ${dm(end)} तक स्थगित रहेगा।`,
  };
}
