import { useData } from "../data.jsx";
import { ExplainVideo } from "../components/ThresholdCards.jsx";

export default function About() {
  const { meta } = useData();
  const v = meta.versions;
  return (
    <>
      <header className="view-head">
        <p className="eyebrow">About</p>
        <h1>The four thresholds</h1>
      </header>
      <dl className="deflist panel">
        {meta.thresholds.map((t) => (
          <div key={t.key} className="deflist__row">
            <dt><span className={`swatch thr-${t.key}`} />{t.name}</dt>
            <dd>{t.def} <ExplainVideo name={t.name} src={t.video} /></dd>
          </div>
        ))}
      </dl>
      <p className="footnote">* {meta.mdc_1rm_note}</p>
      <h2>Model</h2>
      <p>
        One Bayesian multilevel model (brms) per threshold family, with study-level random effects on both the mean
        and the SD: <code>y ~ 1 + (1 | study), sigma ~ 1 + (1 | study)</code>.
      </p>
      <p className="muted small">
        Strength domain v{v.strength.analysis}; size domain v{v.size.analysis}. brms {v.strength.brms}, {v.strength.r}.
        Data exported {meta.generated.slice(0, 10)}.
      </p>
    </>
  );
}
