// Left rail shared by the Researcher and Trainer views: outcome picker, then
// the participant filters (collapsible; open on desktop, closed on phones
// unless a shared link already has a filter set).
import { useState } from "react";
import { ChevronDown, SlidersHorizontal, Target } from "lucide-react";
import OutcomePicker from "./OutcomePicker.jsx";
import Filters from "./Filters.jsx";
import { FILTER_KEYS } from "../lib/filters.js";

export default function Rail({ outcome, setOutcome, filters, setFilter, reset, title, note }) {
  const activeCount = FILTER_KEYS.filter((k) => filters[k] !== "All").length;
  const [open, setOpen] = useState(() => activeCount > 0 || window.matchMedia("(min-width: 960px)").matches);
  return (
    <aside className="rail panel" aria-label="Outcome and filters">
      <p className="rail__label"><Target className="icon" aria-hidden="true" />Outcome</p>
      <OutcomePicker outcome={outcome} onChange={setOutcome} />
      <details className="rail__filters" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary className="rail__label">
          <SlidersHorizontal className="icon" aria-hidden="true" />{title}
          {activeCount > 0 && <span className="count-badge" aria-label={`${activeCount} active`}>{activeCount}</span>}
          <ChevronDown className="icon chev" aria-hidden="true" />
        </summary>
        <Filters filters={filters} setFilter={setFilter} reset={reset} note={note} />
      </details>
    </aside>
  );
}
