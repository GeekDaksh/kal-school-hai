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
  imprint1: "This app cannot tell if an order is genuine; check your district's website. On 25 orders it had never seen, it read 22 fully right (88%).",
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
  imprint1: "आदेश असली है या नहीं, यह ऐप नहीं बता सकता; ज़िले की वेबसाइट देखें। २५ ऐसे आदेशों में से, जो इसने पहले नहीं देखे थे, २२ पूरी तरह सही पढ़े गए (८८%)।",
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
