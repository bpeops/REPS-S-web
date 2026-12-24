// Participant filters shared by the Researcher waterfall and the Trainer view
// (filtered_participants / filter_labels in app_v7.R).

export const FILTER_KEYS = ["sex", "age", "freq", "rx"];
const FIELD = { sex: "sex", age: "age_group", freq: "freq", rx: "rx" };
export const FILTER_TITLES = { sex: "Sex", age: "Age group", freq: "Frequency (d/wk)", rx: "Prescription" };
const AGE_ORDER = ["Young Adult", "Middle-aged", "Older Adult"];

// Rows for one outcome under the active filters ("All" or missing = no filter).
export function filterParticipants(rows, outcomeId, filters = {}) {
  const active = FILTER_KEYS.filter((k) => filters[k] && filters[k] !== "All");
  return rows.filter((r) => r.outcome === outcomeId &&
    active.every((k) => String(r[FIELD[k]]) === String(filters[k])));
}

// Values available for each filter, in display order.
export function filterChoices(rows) {
  const uniq = (f) => [...new Set(rows.map((r) => r[f]))].filter((v) => v != null);
  return {
    sex: uniq("sex").sort(),
    age: AGE_ORDER.filter((a) => uniq("age_group").includes(a)),
    freq: uniq("freq").sort((a, b) => a - b).map(String),
    rx: uniq("rx").sort(),
  };
}

export const labelFor = (labels, key, value) => labels[key]?.[value] ?? String(value);

// Plain-language list of the active filters, e.g. ["Female", "3 days per week"].
export function filterLabels(filters, labels) {
  return FILTER_KEYS.filter((k) => filters[k] && filters[k] !== "All").map((k) =>
    k === "freq" ? `${labelFor(labels, k, filters[k])} per week` : labelFor(labels, k, filters[k]));
}
