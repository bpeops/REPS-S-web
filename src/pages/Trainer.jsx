import { useMemo } from "react";
import { useData } from "../data.jsx";
import { useOutcome } from "../components/OutcomePicker.jsx";
import ThresholdCards from "../components/ThresholdCards.jsx";
import { FilterChips, useFilters } from "../components/Filters.jsx";
import Rail from "../components/Rail.jsx";
import StudySummaries from "../components/StudySummaries.jsx";
import SexBoxPlot from "../components/charts/SexBoxPlot.jsx";
import { filterLabels, filterParticipants } from "../lib/filters.js";

export default function Trainer() {
  const data = useData();
  const [outcome, setOutcome] = useOutcome();
  const [filters, setFilter, reset] = useFilters();
  const rows = useMemo(() => filterParticipants(data.participants, outcome.id, filters),
    [data.participants, outcome.id, filters.sex, filters.age, filters.freq, filters.rx]); // eslint-disable-line react-hooks/exhaustive-deps
  const labels = filterLabels(filters, data.meta.labels);

  return (
    <div className="with-rail">
      <Rail outcome={outcome} setOutcome={setOutcome} filters={filters} setFilter={setFilter} reset={reset}
            title="Filters" note="Filters apply to the chart and to the intervention summaries below it." />
      <div className="rail-main">
        <header className="view-head">
          <p className="eyebrow">{outcome.domain}</p>
          <h1>{outcome.label}</h1>
        </header>
        <ThresholdCards outcome={outcome} />
        <div className="tabpanel panel">
          <FilterChips filters={filters} setFilter={setFilter} reset={reset} />
          <SexBoxPlot outcome={outcome} rows={rows} labels={data.meta.labels}
                      filterNote={labels.length ? labels.join(" · ") : "All participants"} />
          <p className="footnote">
            Boxes span the middle 50% of participants (25th–75th percentile) with the median as the thick line;
            whiskers reach the furthest values within 1.5× that range. The diamond is the mean with its 95% confidence
            interval. Each dot is one participant, colored by the highest threshold their change reached; dashed lines
            mark the thresholds.
          </p>
        </div>
        <StudySummaries rows={rows} />
      </div>
    </div>
  );
}
