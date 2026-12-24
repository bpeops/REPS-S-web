import { useSearchParams } from "react-router-dom";
import { useData } from "../data.jsx";

// Selected outcome lives in the URL (?outcome=<id>), so a view can be
// bookmarked or shared, and each page keeps its own selection.
export function useOutcome() {
  const { outcomes, outcomeById } = useData();
  const [params, setParams] = useSearchParams();
  const outcome = outcomeById[params.get("outcome")] ?? outcomes[0];
  const setOutcome = (id) => setParams((p) => { p.set("outcome", id); return p; }, { replace: true });
  return [outcome, setOutcome];
}

export default function OutcomePicker({ outcome, onChange }) {
  const { meta, outcomes } = useData();
  const inDomain = outcomes.filter((o) => o.domain === outcome.domain);
  return (
    <div className="picker">
      <label className="field">
        <span className="eyebrow">Domain</span>
        <select value={outcome.domain}
                onChange={(e) => onChange(outcomes.find((o) => o.domain === e.target.value).id)}>
          {meta.domains.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </label>
      <label className="field">
        <span className="eyebrow">Outcome</span>
        <select value={outcome.id} onChange={(e) => onChange(e.target.value)}>
          {inDomain.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
      </label>
    </div>
  );
}
