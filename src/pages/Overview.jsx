import { Link } from "react-router-dom";
import { ArrowRight, Dumbbell, FlaskConical, Stethoscope } from "lucide-react";
import { useData } from "../data.jsx";
import { ExplainVideo } from "../components/ThresholdCards.jsx";

const VIEWS = [
  ["/clinician", "Clinician", Stethoscope, "Pick an outcome, read four thresholds in plain language, and check one patient's pre/post change."],
  ["/researcher", "Researcher", FlaskConical, "Explore individual responses, per-study test–retest error, and the posterior behind each threshold."],
  ["/trainer", "Trainer", Dumbbell, "Compare female and male responses, and read the training programs used in the contributing studies."],
];
// Rung heights only illustrate the order small → large; they are not data.
const RUNG = { swc02: 18, swc05: 30, mcid: 42, mdc95: 56 };

export default function Overview() {
  const { meta } = useData();
  return (
    <>
      <section className="hero">
        <p className="eyebrow">Resistance Exercise Performance and Size Standards</p>
        <h1>How much change is <em>real</em>?</h1>
        <p className="lede">
          REPS-S pools resistance-training studies into Bayesian multilevel estimates of four change thresholds,
          so muscle performance and size results can be read against evidence-based benchmarks.
        </p>
        <div className="hero__cta">
          <Link to="/clinician" className="button button--primary">Check a patient<ArrowRight className="icon" aria-hidden="true" /></Link>
          <Link to="/researcher" className="button button--ghost">Explore the evidence</Link>
        </div>
      </section>

      <dl className="counts panel">
        <div><dt>Outcomes</dt><dd>{meta.counts.outcomes}</dd></div>
        <div><dt>Studies</dt><dd>{meta.counts.studies}</dd></div>
        <div><dt>Participants</dt><dd>{meta.counts.participants.toLocaleString()}</dd></div>
      </dl>

      <div className="section-title"><h2>Four thresholds, smallest to largest</h2></div>
      <section className="ladder panel" aria-label="The four thresholds">
        {meta.thresholds.map((t) => (
          <div key={t.key} className="rung">
            <div className="rung__bar" aria-hidden="true"><i className={`thr-${t.key}`} style={{ height: RUNG[t.key] }} /></div>
            <span className="rung__name">{t.name}</span>
            <p className="rung__def">{t.def.replace(/^\*/, "")}</p>
            <ExplainVideo name={t.name} src={t.video} />
          </div>
        ))}
      </section>

      <div className="section-title"><h2>Choose a view</h2></div>
      <nav className="entry-list panel" aria-label="Choose a view">
        {VIEWS.map(([to, name, Icon, txt]) => (
          <Link key={to} to={to} className="entry">
            <span className="entry__icon" aria-hidden="true"><Icon className="icon" /></span>
            <span className="entry__name">{name}</span>
            <span className="entry__txt">{txt}</span>
            <ArrowRight className="icon entry__go" aria-hidden="true" />
          </Link>
        ))}
      </nav>
    </>
  );
}
