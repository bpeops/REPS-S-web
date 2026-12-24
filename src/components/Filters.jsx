// Participant filter dropdowns. State lives in the URL (?sex=F&freq=3), like
// the outcome, so a filtered view can be bookmarked or shared.
import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { RotateCcw, X } from "lucide-react";
import { useData } from "../data.jsx";
import { FILTER_KEYS, FILTER_TITLES, filterChoices, labelFor } from "../lib/filters.js";

const ALL_LABEL = { sex: "All", age: "All Age Groups", freq: "All Training Days", rx: "All Prescriptions" };

export function useFilters() {
  const [params, setParams] = useSearchParams();
  const filters = Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k) ?? "All"]));
  const setFilter = (k, v) => setParams((p) => { if (v === "All") p.delete(k); else p.set(k, v); return p; }, { replace: true });
  const reset = () => setParams((p) => { FILTER_KEYS.forEach((k) => p.delete(k)); return p; }, { replace: true });
  return [filters, setFilter, reset];
}

// Active filters as removable chips above a chart, so the selection is visible
// even when the rail is collapsed (phones) or scrolled away.
export function FilterChips({ filters, setFilter, reset }) {
  const { meta } = useData();
  const active = FILTER_KEYS.filter((k) => filters[k] !== "All");
  if (!active.length) return null;
  return (
    <div className="chips" aria-label="Active filters">
      {active.map((k) => (
        <button key={k} type="button" className="chip" onClick={() => setFilter(k, "All")}
                aria-label={`Remove filter ${FILTER_TITLES[k]}: ${labelFor(meta.labels, k, filters[k])}`}>
          {labelFor(meta.labels, k, filters[k])}<X className="icon" aria-hidden="true" />
        </button>
      ))}
      {active.length > 1 && <button type="button" className="link-button" onClick={reset}>Clear all</button>}
    </div>
  );
}

export default function Filters({ filters, setFilter, reset, note }) {
  const { participants, meta } = useData();
  const choices = useMemo(() => filterChoices(participants), [participants]);
  const active = FILTER_KEYS.some((k) => filters[k] !== "All");
  return (
    <div className="filters">
      {FILTER_KEYS.map((k) => (
        <label key={k} className="field">
          <span className="eyebrow">{FILTER_TITLES[k]}</span>
          <select value={filters[k]} onChange={(e) => setFilter(k, e.target.value)}>
            <option value="All">{ALL_LABEL[k]}</option>
            {choices[k].map((v) => <option key={v} value={v}>{labelFor(meta.labels, k, v)}</option>)}
          </select>
        </label>
      ))}
      {active && <button type="button" className="link-button" onClick={reset}><RotateCcw className="icon" aria-hidden="true" />Clear filters</button>}
      {note && <p className="muted small">{note}</p>}
    </div>
  );
}
