import { useEffect, useRef, useState } from "react";
import { Play, TriangleAlert, X } from "lucide-react";
import { useData } from "../data.jsx";
import { THRESHOLD_KEYS, mdcName } from "../lib/thresholds.js";

// Modal player for an interpretation clip (7-Media/). Native <dialog>: Esc
// closes it and focus returns to the button that opened it.
export function ExplainVideo({ name, src }) {
  const ref = useRef(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const { meta } = useData();
  const base = import.meta.env.BASE_URL;
  const stem = src.replace(/^.*\//, "").replace(/\.mp4$/, "");
  const cues = meta.media?.[stem] ?? [];
  return (
    <>
      <button type="button" className="explain" onClick={() => setOpen(true)}
              aria-label={`Play a short video explaining ${name}`}>
        <span className="explain__play" aria-hidden="true"><Play className="icon" fill="currentColor" /></span>
        Explain
      </button>
      <dialog ref={ref} className="video-dialog" onClose={() => setOpen(false)}
              onClick={(e) => e.target === ref.current && setOpen(false)}>
        <div className="video-dialog__head">
          <span className="eyebrow">{name}</span>
          <button type="button" className="icon-button" onClick={() => setOpen(false)} aria-label="Close video">
            <X className="icon" aria-hidden="true" />
          </button>
        </div>
        {open && (
          <video src={`${base}${src}`} controls autoPlay playsInline preload="metadata">
            <track kind="captions" srcLang="en" label="English" src={`${base}media/${stem}.vtt`} default />
            <track kind="descriptions" srcLang="en" label="Audio description" src={`${base}media/${stem}.descriptions.vtt`} />
          </video>
        )}
        {cues.length > 0 && (
          <details className="transcript">
            <summary>Transcript</summary>
            <ol>
              {cues.map((c) => (
                <li key={c.start}>
                  <span className="transcript__time">{c.start.slice(3, 8)}</span>
                  <span><strong>{c.text}</strong>{c.visual && <span className="transcript__visual"> {c.visual}</span>}</span>
                </li>
              ))}
            </ol>
          </details>
        )}
      </dialog>
    </>
  );
}

function Card({ def, t, label }) {
  const display = def.key === "mdc95" ? mdcName(label) : def.name;
  let body;
  if (t == null) body = <><div className="stat__value is-na">—</div><div className="stat__ci">Not modeled</div></>;
  else if (t.est == null) body = <><div className="stat__value is-na">—</div><div className="stat__ci">Failed QA</div></>;
  else body = (
    <>
      <div className="stat__value">{t.est.toFixed(1)}<span className="unit">%</span></div>
      <div className="stat__ci">{t.lo != null && t.hi != null ? `95% CrI ${t.lo.toFixed(1)}–${t.hi.toFixed(1)}` : "CrI unavailable"}</div>
      {!t.qa_pass && <div className="stat__flag"><TriangleAlert className="icon" aria-hidden="true" />Interpret cautiously</div>}
    </>
  );
  // The colored bar along the top edge (::before) carries the threshold's ramp color.
  return (
    <div className={`stat thr-${def.key}`}>
      <div className="stat__label">{display}</div>
      {body}
      <ExplainVideo name={display} src={def.video} />
    </div>
  );
}

export default function ThresholdCards({ outcome }) {
  const { meta } = useData();
  const defs = Object.fromEntries(meta.thresholds.map((d) => [d.key, d]));
  return (
    <section aria-label="Thresholds">
      <div className="stat-row panel">
        {THRESHOLD_KEYS.map((k) => <Card key={k} def={defs[k]} t={outcome.thresholds[k]} label={outcome.label} />)}
      </div>
      {outcome.is_1rm && <p className="footnote">* {meta.mdc_1rm_note}</p>}
    </section>
  );
}
