// Intervention summaries for the studies contributing to a selection, most
// participants first (study_summaries_ui in app_v7.R). PubMed links approved by the PI.
import { ChevronDown, ExternalLink } from "lucide-react";
import { useData } from "../data.jsx";

const SECTIONS = [["warmup", "Warmup"], ["movements", "Movements"], ["prescription", "Training Prescription"],
                  ["frequency", "Training Frequency"], ["program", "Training Program"]];

export default function StudySummaries({ rows, title = "Exercise interventions in this selection" }) {
  const { study_summaries } = useData();
  if (!rows.length) return null;
  const counts = {};
  for (const r of rows) counts[r.study] = (counts[r.study] ?? 0) + 1;
  const ids = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b, undefined, { numeric: true }))
    .filter((id) => study_summaries[id]);

  return (
    <section className="studies">
      <div className="studies__head">
        <h3>{title}</h3>
        <span className="muted small">{ids.length} {ids.length === 1 ? "study" : "studies"} · summaries follow the filters</span>
      </div>
      <div className="study-list panel">
      {ids.map((id) => {
        const s = study_summaries[id], n = counts[id];
        const hasText = SECTIONS.some(([k]) => k in s);
        return (
          <details key={id} className="study">
            <summary>
              <span className="study__id">{id}</span>
              {s.pmid
                ? <a className="study__ref" href={`https://pubmed.ncbi.nlm.nih.gov/${s.pmid}/`} target="_blank"
                     rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>PMID {s.pmid}<ExternalLink className="icon" aria-hidden="true" /></a>
                : <span className="study__ref muted">{s.status ?? "Reference not available"}</span>}
              <span className="study__n">{n} {n === 1 ? "participant" : "participants"} in selection</span>
              <ChevronDown className="icon study__chev" aria-hidden="true" />
            </summary>
            {hasText
              ? <dl className="deflist deflist--compact study__body">
                  {SECTIONS.map(([k, label]) => (
                    <div key={k} className="deflist__row"><dt>{label}</dt><dd>{s[k] ?? "Not reported."}</dd></div>
                  ))}
                </dl>
              : <p className="muted study__body">Intervention summary not yet available.</p>}
          </details>
        );
      })}
      </div>
    </section>
  );
}
