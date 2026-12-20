import { useEffect, useMemo, useRef, useState } from "react";
import Fog from "./Fog";
import { T, reasonHi, type Lang } from "./i18n";

declare global {
  interface Window {
    DISTRICTS: string[];
    Tesseract?: { recognize: (f: File, l: string, o: object) => Promise<{ data: { text: string } }> };
  }
}

type Verdict = "CLOSED" | "TIMING" | "NOT_COVERED" | "NOT_SURE";
type Result = {
  verdict: Verdict; reason: string; notice_id: string; checks: number | null; evidence: string; read_with: string;
  for: { district: string; cls: number; date: string };
  found: { district: string | null; action: string | null; timing: string | null; class_min: number | null; class_max: number | null; dates: string[]; date_kind: string | null };
};

const DISTRICT_HI: Record<string, string> = {
  agra: "आगरा", aligarh: "अलीगढ़", ayodhya: "अयोध्या", bareilly: "बरेली", chandigarh: "चंडीगढ़", delhi: "दिल्ली",
  faridabad: "फरीदाबाद", "gautam buddh nagar": "गौतम बुद्ध नगर (नोएडा)", ghaziabad: "गाज़ियाबाद", gorakhpur: "गोरखपुर",
  gurugram: "गुरुग्राम", jaipur: "जयपुर", jalaun: "जालौन", jhansi: "झाँसी", kanpur: "कानपुर", "lakhimpur kheri": "लखीमपुर खीरी",
  lucknow: "लखनऊ", mathura: "मथुरा", meerut: "मेरठ", moradabad: "मुरादाबाद", patna: "पटना", pilibhit: "पीलीभीत",
  prayagraj: "प्रयागराज", punjab: "पंजाब", ranchi: "रांची", sitapur: "सीतापुर", una: "उना", varanasi: "वाराणसी",
};
const title = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());
const districtName = (d: string, l: Lang) => (l === "hi" ? DISTRICT_HI[d] ?? title(d) : d === "gautam buddh nagar" ? "Gautam Buddh Nagar (Noida)" : title(d));
const tomorrowIST = () => new Date(Date.now() + 864e5).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const niceDate = (iso: string, l: Lang) =>
  new Date(iso + "T00:00:00").toLocaleDateString(l === "hi" ? "hi-IN" : "en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

// Lucide icons (ISC licence), one stroke weight.
const ICON: Record<Verdict, JSX.Element> = {
  CLOSED: <><circle cx="12" cy="12" r="10" /><path d="m15 9-6 6" /><path d="m9 9 6 6" /></>,
  TIMING: <><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></>,
  NOT_COVERED: <><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></>,
  NOT_SURE: <><circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /><path d="M12 17h.01" /></>,
};
const Icon = ({ v }: { v: Verdict }) => (
  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICON[v]}</svg>
);

export default function App() {
  const [lang, setLang] = useState<Lang>(() => {
    try { return (localStorage.getItem("ksh-lang") as Lang) || "en"; } catch { return "en"; }
  });
  const t = T[lang];
  useEffect(() => {
    document.documentElement.lang = lang;
    try { localStorage.setItem("ksh-lang", lang); } catch { /* storage may be blocked */ }
  }, [lang]);

  const [mode, setMode] = useState<"photo" | "text">("photo");
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [district, setDistrict] = useState("lucknow");
  const [cls, setCls] = useState(3);
  const [date, setDate] = useState(tomorrowIST);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [res, setRes] = useState<Result | null>(null);
  const [sentText, setSentText] = useState("");
  const resultRef = useRef<HTMLElement>(null);

  const districts = useMemo(() => [...window.DISTRICTS].sort((a, b) => districtName(a, lang).localeCompare(districtName(b, lang), lang)), [lang]);

  async function readPhoto(f: File): Promise<string> {
    if (!window.Tesseract) throw new Error("ocr");
    // "eng+hin": English first keeps digits like 1 and 12 correct (hin+eng dropped them in our tests).
    const { data } = await window.Tesseract.recognize(f, "eng+hin", {
      logger: (m: { status: string; progress: number }) => {
        if (m.status === "recognizing text") setBusy(T[lang].reading(Math.round(m.progress * 100)));
      },
    });
    return data.text;
  }

  async function onCheck(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    let body: Record<string, unknown> = { district, cls, date };
    if (mode === "photo") {
      if (!file) return setError(t.needPhoto);
      if (file.size > 20e6) return setError(t.tooBig);
      setBusy(t.reading(0));
      try {
        const read = await readPhoto(file);
        if (!read.trim()) { setBusy(null); return setError(t.noText); }
        setText(read);
        body = { ...body, text: read, source: "photo" };
      } catch { setBusy(null); return setError(t.readFail); }
    } else {
      if (!text.trim()) return setError(t.needText);
      body = { ...body, text: text.trim() };
    }
    setBusy(t.checking);
    try {
      const r = await fetch("check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || t.netFail);
      setSentText(body.text as string);
      setRes(j);
      requestAnimationFrame(() => resultRef.current?.focus({ preventScroll: true }));
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }));
    } catch (err) {
      setError(err instanceof TypeError ? t.netFail : (err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const clsLabel = (n: number) => (n === 0 ? t.nursery : t.classN(n));

  return (
    <>
      <header className="hero">
        <Fog />
        <div className="wrap hero-in">
          <button className="lang" type="button" onClick={() => setLang(lang === "en" ? "hi" : "en")} lang={lang === "en" ? "hi" : "en"}>
            {t.lang}
          </button>
          <h1>{t.title}</h1>
          <p className="alt" lang={lang === "en" ? "hi" : "en"}>{t.titleAlt}</p>
          <p className="lede">{t.lede}</p>
        </div>
      </header>

      <main className="wrap">
        <form className="paper" onSubmit={onCheck} noValidate>
          <fieldset>
            <legend>{t.notice}</legend>
            <div className="seg" role="tablist" aria-label={t.notice}>
              <button type="button" role="tab" aria-selected={mode === "photo"} onClick={() => setMode("photo")}>{t.photo}</button>
              <button type="button" role="tab" aria-selected={mode === "text"} onClick={() => setMode("text")}>{t.paste}</button>
            </div>
            {mode === "photo" ? (
              <label className="drop">
                <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                <strong>{file ? file.name : t.drop}</strong>
                <span>{t.dropHint}</span>
              </label>
            ) : (
              <>
                <label htmlFor="text" className="sr">{t.paste}</label>
                <textarea id="text" value={text} onChange={(e) => setText(e.target.value)} placeholder={t.pastePh} rows={6} />
              </>
            )}
          </fieldset>

          <fieldset>
            <legend>{t.child}</legend>
            <div className="row">
              <label>{t.district}
                <select value={district} onChange={(e) => setDistrict(e.target.value)}>
                  {districts.map((d) => <option key={d} value={d}>{districtName(d, lang)}</option>)}
                </select>
              </label>
              <label>{t.cls}
                <select value={cls} onChange={(e) => setCls(+e.target.value)}>
                  {Array.from({ length: 13 }, (_, i) => <option key={i} value={i}>{clsLabel(i)}</option>)}
                </select>
              </label>
              <label>{t.date}
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </label>
            </div>
          </fieldset>

          <button className="go" type="submit" disabled={!!busy} aria-busy={!!busy}>{busy ?? t.check}</button>
          {error && <p className="error" role="alert">{error}</p>}
        </form>

        {res && (
          <section className="answer" ref={resultRef} tabIndex={-1} aria-live="polite" key={res.notice_id + res.for.cls + res.for.date + res.for.district}>
            <div className={`verdict v-${res.verdict}`}>
              <Icon v={res.verdict} />
              <div>
                <p className="for">{t.forLine(clsLabel(res.for.cls), districtName(res.for.district, lang), niceDate(res.for.date, lang))}</p>
                <h2>{t.v[res.verdict]}</h2>
                <p>{lang === "hi" ? reasonHi(res.reason) : res.reason}</p>
              </div>
            </div>

            <div className="paper proof">
              <h3>{t.proof}</h3>
              <blockquote><mark className="hl">{res.evidence || "…"}</mark></blockquote>
              <dl className="facts">
                {res.found.district && <div><dt>{t.found.district}</dt><dd>{districtName(res.found.district, lang)}</dd></div>}
                {res.found.class_min !== null && <div><dt>{t.found.classes}</dt><dd>{clsLabel(res.found.class_min)} – {res.found.class_max}</dd></div>}
                {res.found.dates.length > 0 && (
                  <div><dt>{t.found.dates}</dt><dd>
                    {res.found.date_kind === "until" && t.found.until + " "}
                    {res.found.date_kind === "from" && t.found.from + " "}
                    {res.found.dates.map((d) => niceDate(d, lang)).join(res.found.date_kind === "range" ? " → " : ", ")}
                  </dd></div>
                )}
                {res.found.action && <div><dt>{t.found.order}</dt><dd>{res.found.action === "closed" ? t.found.closed : `${t.found.timing}${res.found.timing ? " · " + res.found.timing : ""}`}</dd></div>}
              </dl>
              {res.read_with.startsWith("photo") && <p className="note">{t.fixNumbers}</p>}
              {res.checks ? <p className="note">{t.checks(res.checks)}</p> : null}
              <Feedback res={res} text={sentText} lang={lang} />
            </div>
          </section>
        )}

        <section className="read">
          <h2>{t.howTitle}</h2>
          <ol>{t.how.map((s) => <li key={s}>{s}</li>)}</ol>
          <h2>{t.resultsTitle}</h2>
          <p>{t.results}</p>
          <h2>{t.limitsTitle}</h2>
          <ul>{t.limits.map((s) => <li key={s}>{s}</li>)}</ul>
        </section>
      </main>

      <footer className="wrap foot">
        <p>{t.footer}</p>
        <p><a href="https://github.com/GeekDaksh/kal-school-hai">{t.code}</a> · Team gaavwale · WeMakeDevs Winter Hacks 2026</p>
      </footer>
    </>
  );
}

function Feedback({ res, text, lang }: { res: Result; text: string; lang: Lang }) {
  const t = T[lang];
  const [state, setState] = useState<"ask" | "note" | "sending" | "done" | "doneFix" | "fail">("ask");
  const [note, setNote] = useState("");

  async function send(correct: boolean) {
    setState("sending");
    const body: Record<string, unknown> = { notice_id: res.notice_id, correct, verdict: res.verdict, cls: res.for.cls, district: res.for.district, date: res.for.date };
    if (!correct) { body.text = text; body.note = note; }
    try {
      const r = await fetch("feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      setState(r.ok ? (correct ? "done" : "doneFix") : "fail");
    } catch { setState("fail"); }
  }

  if (state === "done") return <p className="fb" role="status">{t.thanks}</p>;
  if (state === "doneFix") return <p className="fb" role="status">{t.thanksFix}</p>;
  if (state === "fail") return <p className="fb" role="status">{t.fbFail}</p>;
  if (state === "note") return (
    <div className="fb">
      <label htmlFor="note">{t.whatWrong}</label>
      <input id="note" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
      <button type="button" onClick={() => send(false)}>{t.send}</button>
    </div>
  );
  return (
    <div className="fb">
      <span>{t.right}</span>
      <button type="button" disabled={state === "sending"} onClick={() => send(true)}>{t.yes}</button>
      <button type="button" disabled={state === "sending"} onClick={() => setState("note")}>{t.no}</button>
    </div>
  );
}
