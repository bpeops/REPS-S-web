import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { ChartColumn, ChartNoAxesGantt, Info, Percent, Sigma, Table2, Building2 } from "lucide-react";
import { useData } from "../data.jsx";
import { useOutcome } from "../components/OutcomePicker.jsx";
import ThresholdCards from "../components/ThresholdCards.jsx";
import { FilterChips, useFilters } from "../components/Filters.jsx";
import Rail from "../components/Rail.jsx";
import StudySummaries from "../components/StudySummaries.jsx";
import ResultsTable from "../components/ResultsTable.jsx";
import ProfilePlot from "../components/charts/ProfilePlot.jsx";
import Waterfall from "../components/charts/Waterfall.jsx";
import LabPlot from "../components/charts/LabPlot.jsx";
import AttainPlot from "../components/charts/AttainPlot.jsx";
import PosteriorPlot from "../components/charts/PosteriorPlot.jsx";
import { filterLabels, filterParticipants } from "../lib/filters.js";

const TABS = [
  ["profile", "Profile", ChartNoAxesGantt], ["waterfall", "Waterfall", ChartColumn], ["lab", "By study", Building2],
  ["attain", "Attaining", Percent], ["posterior", "Posterior", Sigma], ["table", "Table", Table2], ["method", "Method", Info],
];

function Method() {
  const { meta } = useData();
  const v = meta.versions;
  const line = (d) => `v${d.analysis} · ${d.n_outcomes} outcomes · ${d.n_studies} studies · ${d.n_participants.toLocaleString()} participants · brms ${d.brms}`;
  const rows = [
    ["Strength domain", line(v.strength)], ["Size domain", line(v.size)],
    ["SWC 0.2 / 0.5", "0.2× / 0.5× the between-subject SD at baseline."],
    ["MDC 95", "Minimal detectable change at 95% confidence, from repeated baseline tests (equipment measures: instrument measurement error)."],
    ["MDC 95* (1RM)", meta.mdc_1rm_note],
    ["MCID", "0.5× the SD of individual pre-to-post change."],
    ["Estimates", "Posterior median with 95% credible interval, pooled across studies; values flagged “Interpret cautiously” did not pass convergence QA."],
  ];
  return (
    <dl className="deflist">
      {rows.map(([dt, dd]) => <div key={dt} className="deflist__row"><dt>{dt}</dt><dd>{dd}</dd></div>)}
    </dl>
  );
}

export default function Researcher() {
  const data = useData();
  const [outcome, setOutcome] = useOutcome();
  const [filters, setFilter, reset] = useFilters();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(([k]) => k === params.get("tab")) ? params.get("tab") : "profile";
  const setTab = (k) => setParams((p) => { p.set("tab", k); return p; }, { replace: true });

  const rows = useMemo(() => filterParticipants(data.participants, outcome.id, filters),
    [data.participants, outcome.id, filters.sex, filters.age, filters.freq, filters.rx]); // eslint-disable-line react-hooks/exhaustive-deps
  const labels = filterLabels(filters, data.meta.labels);
  const filterNote = labels.length ? labels.join(" · ") : "All participants";

  return (
    <div className="with-rail">
      <Rail outcome={outcome} setOutcome={setOutcome} filters={filters} setFilter={setFilter} reset={reset}
            title="Waterfall filters"
            note="Filters apply to the Waterfall and its intervention summaries; every other view is outcome-level." />

      <div className="rail-main">
        <header className="view-head">
          <p className="eyebrow">{outcome.domain}</p>
          <h1>{outcome.label}</h1>
        </header>
        <ThresholdCards outcome={outcome} />

        <div className="tabs segmented" role="tablist" aria-label="Researcher views">
          {TABS.map(([k, label, Icon]) => (
            <button key={k} type="button" role="tab" id={`tab-${k}`} aria-selected={tab === k}
                    aria-controls="tabpanel" className={tab === k ? "active" : ""} onClick={() => setTab(k)}>
              <Icon className="icon" aria-hidden="true" />{label}
            </button>
          ))}
        </div>
        <div role="tabpanel" id="tabpanel" aria-labelledby={`tab-${tab}`}
             className={`tabpanel panel ${tab === "table" || tab === "method" ? "tabpanel--flush" : ""}`}>
          {tab === "profile" && <ProfilePlot outcome={outcome} />}
          {tab === "waterfall" && (
            <>
              <FilterChips filters={filters} setFilter={setFilter} reset={reset} />
              <Waterfall outcome={outcome} rows={rows} filterNote={filterNote} labels={data.meta.labels} />
            </>
          )}
          {tab === "lab" && <LabPlot rows={data.lab_mdc.filter((r) => r.outcome === outcome.id)} />}
          {tab === "attain" && <AttainPlot outcome={outcome} rows={data.percent_attaining.filter((r) => r.outcome === outcome.id)} />}
          {tab === "posterior" && <PosteriorPlot outcome={outcome} curves={data.posterior_density.filter((c) => c.outcome === outcome.id)} />}
          {tab === "table" && <ResultsTable domain={outcome.domain} />}
          {tab === "method" && <Method />}
        </div>
        {tab === "waterfall" && <StudySummaries rows={rows} />}
      </div>
    </div>
  );
}
