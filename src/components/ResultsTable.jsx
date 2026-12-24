// Model results for every outcome in a domain (output$r_results_table in app_v7.R).
// Sortable by any column; a text box filters rows.
import { useState } from "react";
import { useData } from "../data.jsx";

const COLS = [
  ["outcome", "Outcome"], ["model", "Model"], ["n", "N"], ["n_studies", "Studies"], ["n_labs", "Labs"],
  ["swc02", "SWC 0.2 %"], ["swc05", "SWC 0.5 %"], ["mdc95", "MDC95 %"], ["mcid", "MCID %"],
  ["qa", "QA"], ["qa_note", "QA note"],
];
const NUMERIC = new Set(["n", "n_studies", "n_labs", "swc02", "swc05", "mdc95", "mcid"]);

export default function ResultsTable({ domain }) {
  const { outcomes } = useData();
  const [sort, setSort] = useState({ key: null, dir: 1 });
  const [q, setQ] = useState("");

  let rows = outcomes.filter((o) => o.domain === domain).flatMap((o) => o.models.map((m) => ({
    ...m, outcome: o.label, qa: m.qa_pass ? "pass" : "warn", qa_note: m.qa_note ?? "",
  })));
  if (q.trim()) {
    const needle = q.trim().toLowerCase();
    rows = rows.filter((r) => COLS.some(([k]) => String(r[k] ?? "").toLowerCase().includes(needle)));
  }
  if (sort.key) {
    const k = sort.key;
    rows = [...rows].sort((a, b) => {
      const va = a[k], vb = b[k];
      if (va == null) return 1;
      if (vb == null) return -1;
      return (NUMERIC.has(k) ? va - vb : String(va).localeCompare(String(vb))) * sort.dir;
    });
  }
  const toggle = (key) => setSort((s) => ({ key, dir: s.key === key ? -s.dir : 1 }));

  return (
    <div>
      <label className="field table-filter">
        <span className="eyebrow">Filter rows</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. MDC, warn, lean" />
      </label>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              {COLS.map(([k, label]) => (
                <th key={k} className={NUMERIC.has(k) ? "num" : ""}
                    aria-sort={sort.key === k ? (sort.dir > 0 ? "ascending" : "descending") : "none"}>
                  <button type="button" onClick={() => toggle(k)}>
                    {label}<span aria-hidden="true">{sort.key === k ? (sort.dir > 0 ? " ▲" : " ▼") : ""}</span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.outcome}|${r.model}`}>
                {COLS.map(([k]) => (
                  <td key={k} className={NUMERIC.has(k) ? "num" : ""}>
                    {k === "qa" ? <span className={`pill pill--${r.qa}`}>{r.qa}</span>
                      : r[k] == null ? "—" : NUMERIC.has(k) && !["n", "n_studies", "n_labs"].includes(k) ? r[k].toFixed(1) : r[k]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && <p className="muted small" style={{ padding: "0 1.25rem 1rem" }}>No rows match.</p>}
    </div>
  );
}
