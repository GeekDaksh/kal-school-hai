import { useEffect, useMemo, useRef, useState } from "react";
import { T, TRUST, HOLIDAYS, districtName, pageTitle, reasonText, sampleOrder, signText, type Lang, type Sign, type Verdict } from "./i18n";

declare global {
  interface Window {
    DISTRICTS: string[];
    Tesseract?: { recognize: (f: Blob, l: string, o: object) => Promise<{ data: { text: string; confidence: number } }> };
  }
}
type Found = { district: string | null; action: string | null; timing: string | null; class_min: number | null; class_max: number | null; dates: string[]; date_kind: string | null };
type Trust = { level: "red" | "amber" | "green"; signs: Sign[] };
type Certainty = { level: "high" | "medium" | "low"; why: string[]; ocr_conf: number | null };
type Result = { trust: Trust; certainty: Certainty; verdict: Verdict; reason: string; notice_id: string; checks: number | null; evidence: string; read_with: string; for: { district: string; cls: number; date: string }; found: Found };

/* ---------- dates (all local, no time zone surprises) ---------- */
const pad = (n: number) => String(n).padStart(2, "0");
const isoOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dateOf = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const tomorrowIST = () => new Date(Date.now() + 864e5).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

// Same date rule the server uses, so the calendar marks match the answer.
function covers(f: Found, day: string) {
  const ds = f.dates;
  if (!ds.length) return false;
  if (f.date_kind === "range") return day >= ds[0] && day <= ds[1];
  if (f.date_kind === "until") return day <= ds[0];
  if (f.date_kind === "from") return day >= ds[0];
  return ds.includes(day);
}
const inClasses = (f: Found, c: number) => f.class_min !== null && f.class_max !== null && c >= f.class_min && c <= f.class_max;

function startLang(): Lang {
  try {
    const s = localStorage.getItem("ksh-lang");
    if (s === "en" || s === "hi") return s;
  } catch { /* storage blocked */ }
  return (navigator.language || "").toLowerCase().startsWith("hi") ? "hi" : "en";
}

// The photo reader (Tesseract.js, Apache-2.0) loads only when a photo is checked.
let readerLoading: Promise<void> | null = null;
function loadReader(): Promise<void> {
  if (window.Tesseract) return Promise.resolve();
  if (!readerLoading) {
    readerLoading = new Promise((ok, fail) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
      s.onload = () => ok();
      s.onerror = () => { readerLoading = null; fail(new Error("reader")); };
      document.head.appendChild(s);
    });
  }
  return readerLoading;
}

function usePhone() {
  const q = "(max-width: 860px)";
  const [m, setM] = useState(() => matchMedia(q).matches);
  useEffect(() => {
    const mq = matchMedia(q);
    const f = () => setM(mq.matches);
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);
  return m;
}

export default function App() {
  const phone = usePhone();
  const [lang, setLang] = useState<Lang>(startLang);
  const t = T[lang];
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = pageTitle[lang];
    try { localStorage.setItem("ksh-lang", lang); } catch { /* storage blocked */ }
  }, [lang]);

  const [cls, setCls] = useState<number | null>(null);
  const [district, setDistrict] = useState("");
  const [date, setDate] = useState(tomorrowIST);
  const [view, setView] = useState(() => { const d = dateOf(tomorrowIST()); return { y: d.getFullYear(), m: d.getMonth() }; });
  const [file, setFile] = useState<Blob | null>(null);
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [pasting, setPasting] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [res, setRes] = useState<Result | null>(null);
  const [sent, setSent] = useState("");
  const answerRef = useRef<HTMLElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const runId = useRef(0);
  const ocrConf = useRef<number | null>(null);

  const districts = useMemo(() => [...window.DISTRICTS].sort((a, b) => districtName(a, lang).localeCompare(districtName(b, lang), lang)), [lang]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function pickDate(s: string) {
    if (!s) return;
    setDate(s);
    const d = dateOf(s);
    setView({ y: d.getFullYear(), m: d.getMonth() });
  }
  // One tap: fill a labelled sample order for tomorrow and check it.
  function trySample() {
    const tm = tomorrowIST();
    const s = sampleOrder(lang, dateOf(tm));
    runId.current++;
    setRes(null); setSent("");
    setPasting(true); setText(s.text);
    setCls(3); setDistrict(s.district); pickDate(tm);
    check({ text: s.text, fresh: true, cls: 3, district: s.district, date: tm });
  }

  function chooseFile(f: File) {
    if (preview) URL.revokeObjectURL(preview);
    setFile(f); setFileName(f.name); setPreview(URL.createObjectURL(f));
    setError(null); setRes(null); setSent("");
  }

  async function check(opts?: { text?: string; quiet?: boolean; fresh?: boolean; cls?: number; district?: string; date?: string }) {
    setError(null);
    const cls_ = opts?.cls ?? cls, district_ = opts?.district ?? district, date_ = opts?.date ?? date;
    if (cls_ === null) return setError(t.needClass);
    if (!district_) return setError(t.needDistrict);
    const id = ++runId.current;
    let body: Record<string, unknown> = { cls: cls_, district: district_, date: date_ };
    if (opts?.text) {
      body = { ...body, text: opts.text, ...(!opts.fresh && res?.read_with.startsWith("photo") ? { source: "photo", ocr_conf: ocrConf.current } : {}) };
    } else if (!pasting && file) {
      if (file.size > 20e6) return setError(t.tooBig);
      setBusy(t.reading(0)); setProgress(0.03);
      try {
        await loadReader();
        const { data } = await window.Tesseract!.recognize(file, "eng+hin", {
          logger: (m: { status: string; progress: number }) => {
            if (m.status === "recognizing text" && id === runId.current) { setProgress(Math.max(0.03, m.progress)); setBusy(T[lang].reading(Math.round(m.progress * 100))); }
          },
        });
        if (!data.text.trim()) { setBusy(null); return setError(t.noText); }
        ocrConf.current = data.confidence;
        body = { ...body, text: data.text, source: "photo", ocr_conf: data.confidence };
      } catch { setBusy(null); return setError(t.readFail); }
    } else {
      if (!text.trim()) return setError(t.needOrder);
      body = { ...body, text: text.trim() };
    }
    setBusy(opts?.quiet ? t.stale : t.checking); setProgress(1);
    try {
      const r = await fetch("check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json();
      if (id !== runId.current) return;
      if (!r.ok) throw new Error(j.error || t.netFail);
      setSent(body.text as string);
      setRes(j);
      if (!opts?.quiet) {
        const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
        requestAnimationFrame(() => {
          const el = answerRef.current;
          if (!el) return;
          if (el.getBoundingClientRect().top > innerHeight * 0.6 || el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
          el.focus({ preventScroll: true });
        });
      }
    } catch (e) {
      if (id === runId.current) setError(e instanceof TypeError ? t.netFail : (e as Error).message);
    } finally {
      if (id === runId.current) { setBusy(null); setProgress(0); }
    }
  }

  // After an answer, changing the class, district or date re-checks the same order text at once.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (res && sent && cls !== null && district) check({ text: sent, quiet: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cls, district, date]);

  /* ---------- calendar ---------- */
  const firstDay = new Date(view.y, view.m, 1);
  const daysIn = new Date(view.y, view.m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(firstDay.getDay()).fill(null), ...Array.from({ length: daysIn }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const marks = (iso: string): "shut" | "tm" | null => {
    if (!res || !res.found.action || !inClasses(res.found, res.for.cls) || !covers(res.found, iso)) return null;
    return res.found.action === "closed" ? "shut" : "tm";
  };
  let markIndex = 0;
  const monthHolidays = Object.entries(HOLIDAYS).filter(([k]) => Number(k.slice(0, 2)) === view.m + 1).map(([k, v]) => ({ day: Number(k.slice(3)), name: v[lang] }));
  const move = (k: number) => setView(({ y, m }) => { const d = new Date(y, m + k, 1); return { y: d.getFullYear(), m: d.getMonth() }; });

  const sel = dateOf(date);
  const clsWidth = `${Math.max(t.choose.length, t.cls(12).length) + 1}ch`;
  const clsField = (
          <span className="fill">
            <label className="sr" htmlFor="cls">{t.labels.cls}</label>
            <select id="cls" value={cls ?? ""} onChange={(e) => setCls(e.target.value === "" ? null : +e.target.value)} style={{ minWidth: clsWidth }} className={cls === null ? "empty" : ""}>
              <option value="" disabled>{t.choose}</option>
              {Array.from({ length: 13 }, (_, i) => <option key={i} value={i}>{t.cls(i)}</option>)}
            </select>
          </span>
  );
  const distField = (
          <span className="fill">
            <label className="sr" htmlFor="district">{t.labels.district}</label>
            <select id="district" value={district} onChange={(e) => setDistrict(e.target.value)} className={district === "" ? "empty" : ""}>
              <option value="" disabled>{t.choose}</option>
              {districts.map((d) => <option key={d} value={d}>{districtName(d, lang)}</option>)}
            </select>
          </span>
  );
  const dateField = (
          <span className="fill datefill">
            <span className="shown" aria-hidden="true">{t.date(sel)}</span>
            <label className="sr" htmlFor="date">{t.labels.date}</label>
            <input id="date" ref={dateRef} type="date" value={date} onChange={(e) => pickDate(e.target.value)}
              onClick={(e) => { try { (e.currentTarget as HTMLInputElement).showPicker?.(); } catch { /* not allowed here */ } }} />
          </span>
  );


  const calendar = (
        <section className="cal" aria-label={`${t.month(view.m)} ${t.year(view.y)}`}>
          <table className="grid">
            <thead>
              <tr>{t.dayShort.map((d, i) => <th key={d} scope="col" className={i === 0 ? "red" : ""}>{d}</th>)}</tr>
            </thead>
            <tbody>
              {Array.from({ length: cells.length / 7 }, (_, r) => (
                <tr key={r}>
                  {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
                    if (!d) return <td key={i} className="blank" />;
                    const dt = new Date(view.y, view.m, d);
                    const iso = isoOf(dt);
                    const mk = marks(iso);
                    const hol = HOLIDAYS[`${pad(view.m + 1)}-${pad(d)}`];
                    const mine = iso === date;
                    const delay = mk ? markIndex++ * 70 : 0;
                    return (
                      <td key={i} className={[i === 0 || hol ? "red" : "", mk ?? "", mine ? "mine" : ""].join(" ")} style={mk ? { animationDelay: `${delay}ms` } : undefined}>
                        <button type="button" onClick={() => pickDate(iso)} aria-pressed={mine} aria-label={t.pickDay(dt) + (mk === "shut" ? `, ${t.closedTag}` : mk === "tm" ? `, ${t.timingTag}` : "")}>
                          <span className="n">{d}{mine && <svg key={date} className="ring" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M50 6 C 80 5, 95 25, 93 52 C 91 82, 68 95, 46 94 C 20 93, 5 74, 7 47 C 9 22, 27 8, 56 9" pathLength="1" /></svg>}</span>
                          {lang === "hi" && <span className="dn" aria-hidden="true">{t.num(d)}</span>}
                          {mk ? <span className="tag" aria-hidden="true"><span className="long">{mk === "shut" ? t.closedTag : t.timingTag}</span><span className="short">{mk === "shut" ? t.closedShort : t.timingShort}</span></span>
                            : hol ? <span className="tag fest" aria-hidden="true">{hol[lang]}</span> : null}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
  );
  const others = monthHolidays.length > 0 && (
    <ul className="others">
      {monthHolidays.map((h) => <li key={h.day}>{t.dateShort(new Date(view.y, view.m, h.day))} · {h.name}</li>)}
    </ul>
  );

  return (
    <div className="paper">
      <div className="holes" aria-hidden="true"><i /><i /></div>

      <header className="masthead">
        <div className="title">
          <p className="brand">{t.brand}</p>
          <button type="button" className="lang" onClick={() => setLang(lang === "en" ? "hi" : "en")} lang={lang === "en" ? "hi" : "en"} aria-label={t.switchLabel}>{t.switchTo}</button>
        </div>
        <div className="month">
          <h1>{t.month(view.m)}</h1>
          <div className="yr">
            <span className="y">{t.year(view.y)}</span>
            <span className="nav">
              <button type="button" onClick={() => move(-1)} aria-label={t.prevMonth}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg></button>
              <button type="button" onClick={() => move(1)} aria-label={t.nextMonth}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg></button>
            </span>
          </div>
        </div>
      </header>

      <form className="slip" onSubmit={(e) => { e.preventDefault(); check(); }} noValidate>
        {phone ? (
          <div className="rows">
            <div className="row"><span className="lab" aria-hidden="true">{t.labels.cls}</span>{clsField}</div>
            <div className="row"><span className="lab" aria-hidden="true">{t.labels.district}</span>{distField}</div>
            <div className="row"><span className="lab" aria-hidden="true">{t.labels.date}</span>{dateField}</div>
          </div>
        ) : (
          <p className="line">
            {t.sentence[0]} {clsField} {t.sentence[1]} {distField}{lang === "en" ? " " : ""}{t.sentence[2]} {dateField}{t.sentence[3]}
          </p>
        )}

        <div className="attach">
          {phone && <span className="lab" aria-hidden="true">{t.labels.order}</span>}
          {pasting ? (
            <>
              <label className="sr" htmlFor="paste">{t.pastePh}</label>
              <textarea id="paste" rows={4} value={text} placeholder={t.pastePh} onChange={(e) => { setText(e.target.value); setRes(null); setSent(""); }} />
              <button type="button" className="u" onClick={() => setPasting(false)}>{t.photoInstead}</button>
              <button type="button" className="u sample" onClick={trySample} disabled={!!busy}>{t.sample}</button>
            </>
          ) : (
            <>
              <label className="photo">
                <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) chooseFile(f); e.target.value = ""; }} />
                {preview ? <img src={preview} alt="" /> : <span className="clip" aria-hidden="true" />}
                <span className="ptext">
                  {preview ? <><b>{t.photoChosen}</b> <span className="fname">{fileName}</span> <span className="u">{t.photoChange}</span></>
                    : <><b className="u">{t.photoAdd}</b> <span>{t.photoHint}</span></>}
                </span>
              </label>
              <button type="button" className="u" onClick={() => { setPasting(true); setRes(null); setSent(""); }}>{t.pasteInstead}</button>
              <button type="button" className="u sample" onClick={trySample} disabled={!!busy}>{t.sample}</button>
            </>
          )}
        </div>

        <button className="check" type="submit" disabled={!!busy} aria-busy={!!busy}>
          <span className="bar" style={{ transform: `scaleX(${busy ? progress : 0})` }} aria-hidden="true" />
          <span className="lbl">{busy ?? t.check}</span>
        </button>
        {error && <p className="error" role="alert">{error}</p>}
      </form>

      {phone ? (
        <main className="body">
          <section className="ptop" ref={answerRef} tabIndex={-1} aria-live="polite" aria-label={t.holTitle}>
            {res ? <Answer res={res} lang={lang} sent={sent} part="top" /> : <p className="empty">{t.emptyHol}</p>}
          </section>
          {calendar}
          {(res || monthHolidays.length > 0) && (
            <section className="hol" aria-labelledby="holh">
              <h2 id="holh">{t.holTitle}</h2>
              {res && <Answer res={res} lang={lang} sent={sent} part="rest" />}
              {others}
            </section>
          )}
        </main>
      ) : (
        <main className="body">
          {calendar}
          <aside className="hol" ref={answerRef} tabIndex={-1} aria-live="polite" aria-labelledby="holh">
            <h2 id="holh">{t.holTitle}</h2>
            {res ? <Answer res={res} lang={lang} sent={sent} part="all" /> : <p className="empty">{t.emptyHol}</p>}
            {others}
          </aside>
        </main>
      )}

      <footer className="imprint">
        <p>{t.imprint1}</p>
        <p>{t.imprint2} · <a href="https://github.com/GeekDaksh/kal-school-hai">{t.code}</a></p>
      </footer>
    </div>
  );
}

function Answer({ res, lang, sent, part }: { res: Result; lang: Lang; sent: string; part: "all" | "top" | "rest" }) {
  const t = T[lang];
  const f = res.found;
  const sel = dateOf(res.for.date);
  const [line, word] = t.v[res.verdict](t.cls(res.for.cls), t.date(sel));
  const showEntry = !!f.action && f.class_min !== null && f.class_max !== null && f.dates.length > 0;
  const ds = f.dates.map((d) => t.dateShort(dateOf(d)));
  const when = f.date_kind === "range" ? t.range.range(ds[0], ds[1]) : f.date_kind === "until" ? t.range.until(ds[0]) : f.date_kind === "from" ? t.range.from(ds[0]) : t.range.list(ds.join(", "));
  const dist = districtName(f.district ?? res.for.district, lang);
  const extra = res.verdict === "TIMING" && f.timing ? t.timing(f.timing) : reasonText(res.reason, lang);

  const k = res.notice_id + res.for.cls + res.for.date + res.for.district + lang;
  const tr = TRUST[lang];
  const top = (
    <div className="verdict">
      {res.trust.level === "red" && <p className="banner" role="alert">{tr.banner}</p>}
      <p className="tags">
        <span className="word">{word}</span>
        <span className={`pill t-${res.trust.level}`}>{tr.head[res.trust.level]}</span>
        <span className="pill">{tr.cert[res.certainty.level]}</span>
      </p>
      <p className="vline">{line}</p>
      {extra && <p className="why">{extra}</p>}
    </div>
  );
  const entry = showEntry && (
    <div className="entry">
      <p className="dates">{when}</p>
      <p className="what">{(f.action === "closed" ? t.entryClosed : t.entryTiming)(t.cls(f.class_min!), t.cls(f.class_max!), dist)}</p>
    </div>
  );
  const proof = res.evidence && (
    part === "rest" ? (
      <details className="src">
        <summary className="srch">{t.proofTitle}</summary>
        <blockquote><mark className="hl">{res.evidence}</mark></blockquote>
        {res.read_with.startsWith("photo") && <p className="note">{t.fromPhoto}</p>}
      </details>
    ) : (
      <div className="src">
        <p className="srch">{t.proofTitle}</p>
        <blockquote><mark className="hl">{res.evidence}</mark></blockquote>
        {res.read_with.startsWith("photo") && <p className="note">{t.fromPhoto}</p>}
      </div>
    )
  );
  const trustBlock = (
    <div className={`trust t-${res.trust.level}`}>
      <h3>{tr.title}</h3>
      <p className="lvl">{tr.head[res.trust.level]}</p>
      {res.trust.signs.length > 0 ? (
        <ul className="signs">
          {res.trust.signs.map((s, i) => (
            <li key={i} className={s.level}>{signText(s, lang)}{s.code === "R4" && <> <q>{s.data.written}</q></>}</li>
          ))}
        </ul>
      ) : <p className="note">{tr.green}</p>}
      <p className="note always">{tr.always}</p>
    </div>
  );
  const certBlock = (
    <div className="cert">
      <h3>{tr.certTitle}</h3>
      <p className="lvl">{tr.cert[res.certainty.level]}</p>
      {res.certainty.why.length ? <ul className="signs">{res.certainty.why.map((w) => <li key={w}>{tr.why[w]}</li>)}</ul> : <p className="note">{tr.certAll}</p>}
      {res.certainty.ocr_conf !== null && <p className="note">{tr.photoConf(res.certainty.ocr_conf)}</p>}
      <p className="note">{tr.measured}</p>
      <p className="note">{tr.stat}</p>
    </div>
  );
  const tail = (
    <>
      {res.checks ? <p className="note">{t.checks(res.checks)}</p> : null}
      <Feedback key={k} res={res} lang={lang} sent={sent} />
    </>
  );
  if (part === "top") return <div className={`answer v-${res.verdict}`} key={k}>{top}{trustBlock}</div>;
  if (part === "rest") return <div className={`answer v-${res.verdict}`} key={k}>{entry}{certBlock}{proof}{tail}</div>;
  return <div className={`answer v-${res.verdict}`} key={k}>{entry}{top}{trustBlock}{certBlock}{proof}{tail}</div>;
}

function Feedback({ res, lang, sent }: { res: Result; lang: Lang; sent: string }) {
  const t = T[lang];
  const [state, setState] = useState<"ask" | "note" | "sending" | "done" | "fix" | "fail">("ask");
  const [note, setNote] = useState("");
  async function send(correct: boolean) {
    setState("sending");
    const body: Record<string, unknown> = { notice_id: res.notice_id, correct, verdict: res.verdict, cls: res.for.cls, district: res.for.district, date: res.for.date };
    if (!correct) { body.text = sent; body.note = note; }
    try {
      const r = await fetch("feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      setState(r.ok ? (correct ? "done" : "fix") : "fail");
    } catch { setState("fail"); }
  }
  if (state === "done") return <p className="fb" role="status">{t.thanks}</p>;
  if (state === "fix") return <p className="fb" role="status">{t.thanksFix}</p>;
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
