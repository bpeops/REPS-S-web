// Loads the JSON files written by scripts/export_web_data.R, once, and shares
// them through React context. Every chart reads from here.
import { createContext, useContext, useEffect, useState } from "react";

const FILES = ["meta", "outcomes", "participants", "lab_mdc", "percent_attaining",
               "posterior_density", "study_summaries"];

const DataContext = createContext(null);

// participants.json is columnar ({pid: [...], pct: [...], ...}); turn it into
// one object per row so filtering reads naturally.
function rowsFromColumns(cols) {
  const keys = Object.keys(cols);
  const n = cols[keys[0]].length;
  const rows = new Array(n);
  for (let i = 0; i < n; i++) {
    const r = {};
    for (const k of keys) r[k] = cols[k][i];
    rows[i] = r;
  }
  return rows;
}

async function loadAll() {
  const base = import.meta.env.BASE_URL;
  const entries = await Promise.all(FILES.map(async (f) => {
    const res = await fetch(`${base}data/${f}.json`);
    if (!res.ok) throw new Error(`Could not load data/${f}.json (${res.status})`);
    return [f, await res.json()];
  }));
  const d = Object.fromEntries(entries);
  d.participants = rowsFromColumns(d.participants);
  d.outcomeById = Object.fromEntries(d.outcomes.map((o) => [o.id, o]));
  return d;
}

export function DataProvider({ children }) {
  const [state, setState] = useState({ data: null, error: null });
  useEffect(() => {
    loadAll().then((data) => setState({ data, error: null }),
                   (error) => setState({ data: null, error }));
  }, []);
  if (state.error) return <p className="page hg-muted">Data failed to load: {String(state.error.message)}</p>;
  if (!state.data) return (
    <div className="page skeleton" aria-live="polite" aria-label="Loading data">
      <i style={{ width: "30%", height: "2.5rem" }} /><i style={{ width: "60%" }} /><i style={{ height: "7rem" }} />
      <i style={{ height: "18rem" }} />
    </div>
  );
  return <DataContext.Provider value={state.data}>{children}</DataContext.Provider>;
}

export function useData() {
  return useContext(DataContext);
}
