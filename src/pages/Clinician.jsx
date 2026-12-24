import { useEffect, useState } from "react";
import { ArrowUp, CircleArrowDown, CircleArrowUp, CircleCheck, CircleMinus, ArrowUpRight, Info } from "lucide-react";
import { useData } from "../data.jsx";
import OutcomePicker, { useOutcome } from "../components/OutcomePicker.jsx";
import ThresholdCards from "../components/ThresholdCards.jsx";
import { THRESHOLD_NAMES, mdcName, verdictFor } from "../lib/thresholds.js";
import { gaugeLayout, patientPct } from "../lib/gauge.js";

const ICONS = { signal: CircleCheck, decline: CircleArrowDown, strong: CircleArrowUp, neutral: ArrowUpRight };

function Section({ index, title, sub, children }) {
  return (
    <section className="step">
      <div className="step__head">
        <span className="step__index">{index}</span>
        <div><h2>{title}</h2>{sub && <p className="muted">{sub}</p>}</div>
      </div>
      {children}
    </section>
  );
}

function Verdict({ pre, post, outcome }) {
  const preN = parseFloat(pre), postN = parseFloat(post);
  if (pre === "" || post === "" || !Number.isFinite(preN) || !Number.isFinite(postN))
    return <div className="verdict verdict--empty panel"><ArrowUp className="icon" aria-hidden="true" />Enter both values to place this patient on the scale.</div>;
  if (preN === 0) return <div className="verdict verdict--empty panel" role="alert">Pre-test value cannot be zero.</div>;

  const pct = patientPct(preN, postN);
  const v = verdictFor(pct, outcome.thresholds, outcome.label);
  const g = gaugeLayout(pct, outcome.thresholds);
  const Icon = v.head === "Within noise" ? CircleMinus : ICONS[v.cls];
  return (
    <div className={`verdict verdict--${v.cls} panel`} aria-live="polite">
      <div className="verdict__top">
        <div className="verdict__pct">{pct >= 0 ? "+" : "−"}{Math.abs(pct).toFixed(1)}<span className="unit">%</span></div>
        <div>
          <div className="verdict__head"><Icon className="icon" aria-hidden="true" />{v.head}</div>
          <div className="verdict__txt">{v.txt}</div>
        </div>
      </div>
      <div className="gauge" role="img"
           aria-label={`Patient change ${pct >= 0 ? "+" : ""}${pct.toFixed(1)}% relative to thresholds`}>
        <div className="gauge__track" />
        <div className="gauge__zero" />
        {g.ticks.map((t) => (
          <div key={t.key} className={`gauge__tick thr-${t.key}`} style={{ left: `${t.left}%`, "--label-row": t.row }}>
            <span className="gauge__ticklabel">{t.key === "mdc95" ? mdcName(outcome.label) : THRESHOLD_NAMES[t.key]}</span>
          </div>
        ))}
        <div className="gauge__marker" style={{ left: `${g.marker}%` }} />
      </div>
    </div>
  );
}

export default function Clinician() {
  const { meta } = useData();
  const [outcome, setOutcome] = useOutcome();
  const [pre, setPre] = useState("");
  const [post, setPost] = useState("");
  // Units differ between outcomes (kg, g, %, µm²…), so old entries would mislead: clear them.
  useEffect(() => { setPre(""); setPost(""); }, [outcome.id]);

  return (
    <div className="narrow">
      <header className="view-head">
        <p className="eyebrow">Clinician</p>
        <h1>{outcome.label}</h1>
      </header>

      <Section index="01" title="Select an outcome">
        <OutcomePicker outcome={outcome} onChange={setOutcome} />
      </Section>

      <Section index="02" title="Read the thresholds"
               sub="Percent change from baseline. Posterior median across all contributing studies.">
        <ThresholdCards outcome={outcome} />
        <details className="details">
          <summary><Info className="icon" aria-hidden="true" />What these mean</summary>
          <dl className="deflist deflist--compact">
            {meta.thresholds.map((t) => (
              <div key={t.key} className="deflist__row"><dt>{t.name}</dt><dd>{t.def}</dd></div>
            ))}
            <div className="deflist__row"><dt>MDC 95* (1RM)</dt><dd>{meta.mdc_1rm_note}</dd></div>
          </dl>
        </details>
      </Section>

      <Section index="03" title="Check a patient" sub={outcome.unit ? `Enter raw pre- and post-test values in ${outcome.unit}.` : "Enter raw pre- and post-test values (this ratio is unitless)."}>
        <div className="picker">
          <label className="field">
            <span className="eyebrow">Pre-test{outcome.unit && ` (${outcome.unit})`}</span>
            <input type="number" inputMode="decimal" step="any" value={pre} onChange={(e) => setPre(e.target.value)} />
          </label>
          <label className="field">
            <span className="eyebrow">Post-test{outcome.unit && ` (${outcome.unit})`}</span>
            <input type="number" inputMode="decimal" step="any" value={post} onChange={(e) => setPost(e.target.value)} />
          </label>
        </div>
        <Verdict pre={pre} post={post} outcome={outcome} />
      </Section>
    </div>
  );
}
