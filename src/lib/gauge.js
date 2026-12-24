// Clinician gauge layout, ported from output$c_verdict in app_v7.R.
import { THRESHOLD_KEYS, est } from "./thresholds.js";

// % change, or null until both values are usable numbers (pre must not be 0).
export function patientPct(pre, post) {
  if (!Number.isFinite(pre) || !Number.isFinite(post) || pre === 0) return null;
  return ((post - pre) / pre) * 100;
}

// Rank with ties broken by order, NA kept as null (R: rank(ties.method = "first", na.last = "keep")).
function rankFirst(values) {
  const idx = values.map((v, i) => [v, i]).filter(([v]) => v != null).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const r = values.map(() => null);
  idx.forEach(([, i], k) => { r[i] = k + 1; });
  return r;
}

// Symmetric scale wide enough for the patient and the largest threshold;
// positions are percentages of the track width (50% = no change).
export function gaugeLayout(pct, thresholds) {
  const ests = THRESHOLD_KEYS.map((k) => est(thresholds[k]));
  const spanMax = Math.max(Math.abs(pct), ...ests.filter((v) => v != null)) * 1.15;
  const pos = (v) => (spanMax > 0 ? 50 + 50 * Math.max(-1, Math.min(1, v / spanMax)) : 50);
  const ranks = rankFirst(ests);
  const ticks = THRESHOLD_KEYS.map((key, i) => ests[i] == null ? null
    // Alternate label rows by position, not name, so neighbouring labels never collide.
    : { key, value: ests[i], left: pos(ests[i]), row: ranks[i] % 2 }).filter(Boolean);
  return { spanMax, marker: pos(pct), ticks };
}
