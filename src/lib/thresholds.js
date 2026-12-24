// Threshold logic ported from app_v7.R (band_of, verdict_for, mdc_name,
// sex_summary). Pure functions, no React, so they can be tested with node.

export const THRESHOLD_KEYS = ["swc02", "swc05", "mcid", "mdc95"];
export const THRESHOLD_NAMES = { swc02: "SWC 0.2", swc05: "SWC 0.5", mcid: "MCID", mdc95: "MDC 95" };

// Band order matches band_colors in app_v7.R (legend order).
export const BANDS = ["≤ −MDC 95", "Within noise", "≥ SWC 0.2", "≥ SWC 0.5", "≥ MCID", "≥ MDC 95"];

export const isOneRM = (label) => typeof label === "string" && label.includes("1RM");
export const mdcName = (label) => (isOneRM(label) ? "MDC 95*" : "MDC 95");

// Estimate for one threshold, or null when not modeled / failed QA.
export const est = (t) => (t && t.est != null ? t.est : null);

// band_of(): which ordinal band a % change falls in. Missing thresholds never match.
export function bandOf(pct, thresholds) {
  const g = (k) => est(thresholds[k]) ?? Infinity;
  const mdc = g("mdc95"), mcid = g("mcid"), s05 = g("swc05"), s02 = g("swc02");
  if (pct >= mdc) return "≥ MDC 95";
  if (pct <= -mdc) return "≤ −MDC 95";
  if (pct >= mcid) return "≥ MCID";
  if (pct >= s05) return "≥ SWC 0.5";
  if (pct >= s02) return "≥ SWC 0.2";
  return "Within noise";
}

// verdict_for(): plain-language reading of one patient's % change.
export function verdictFor(pct, thresholds, label) {
  const mdc = mdcName(label);
  const beyond = isOneRM(label) ? "beyond the typical test–retest difference in strength" : "beyond measurement error";
  const m = est(thresholds.mdc95), c = est(thresholds.mcid), s5 = est(thresholds.swc05), s2 = est(thresholds.swc02);
  if (m != null && pct >= m) return { head: "Real improvement", txt: `Exceeds ${mdc} — ${beyond}.`, cls: "signal" };
  if (m != null && pct <= -m) return { head: "Real decline", txt: `Below −${mdc} — a detectable decrease.`, cls: "decline" };
  if (c != null && pct >= c) return { head: "Clinically meaningful", txt: `Exceeds the MCID, but within ${mdc} — confirm with a retest.`, cls: "strong" };
  if (s5 != null && pct >= s5) return { head: "Moderate change", txt: "Exceeds SWC 0.5.", cls: "neutral" };
  if (s2 != null && pct >= s2) return { head: "Small change", txt: "Exceeds SWC 0.2.", cls: "neutral" };
  return { head: "Within noise", txt: "Cannot be distinguished from no real change.", cls: "neutral" };
}

// ---- Summary statistics (sex_summary in app_v7.R) ---------------------------
export const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
export function sd(xs) {
  if (xs.length < 2) return NaN;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1));
}
export function median(xs) {
  const s = [...xs].sort((a, b) => a - b), n = s.length;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
}

// R's default quantile (type 7): linear interpolation between order statistics.
export function quantile7(sorted, p) {
  const h = (sorted.length - 1) * p, lo = Math.floor(h);
  return lo + 1 < sorted.length ? sorted[lo] + (h - lo) * (sorted[lo + 1] - sorted[lo]) : sorted[lo];
}

// Tukey box plot, as ggplot2's stat_boxplot: quartiles by type 7, whiskers to
// the most extreme values within 1.5 × IQR of the box, points beyond = outliers.
export function boxStats(xs) {
  const s = [...xs].sort((a, b) => a - b);
  const q1 = quantile7(s, 0.25), med = quantile7(s, 0.5), q3 = quantile7(s, 0.75), iqr = q3 - q1;
  const inside = s.filter((x) => x >= q1 - 1.5 * iqr && x <= q3 + 1.5 * iqr);
  return { q1, median: med, q3, lower: inside[0], upper: inside[inside.length - 1],
           outliers: s.filter((x) => x < q1 - 1.5 * iqr || x > q3 + 1.5 * iqr).length };
}

// Student-t CDF via the regularized incomplete beta function (Numerical Recipes
// continued fraction), and its inverse by bisection. Accurate to ~1e-10,
// far beyond the 1-decimal display.
function lgamma(x) {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091,
             -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x, tmp = x + 5.5, ser = 1.000000000190015;
  tmp -= (x + 0.5) * Math.log(tmp);
  for (const ci of c) ser += ci / ++y;
  return -tmp + Math.log(2.5066282746310005 * ser / x);
}
function betacf(a, b, x) {
  const EPS = 3e-16, FPMIN = 1e-300;
  let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d; let h = d;
  for (let m = 1; m <= 300; m++) {
    const m2 = 2 * m;
    let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; h *= d * c;
    aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; const del = d * c; h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}
function ibeta(a, b, x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
}
export function ptT(t, df) {
  const p = 0.5 * ibeta(df / 2, 0.5, df / (df + t * t));
  return t >= 0 ? 1 - p : p;
}
export function qtT(p, df) {
  let lo = -1e3, hi = 1e3;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (ptT(mid, df) < p) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

// Mean with a t-based 95% CI, as in sex_summary() (df = max(n - 1, 1)).
export function summarize(xs, thresholds) {
  const n = xs.length, m = mean(xs), s = sd(xs), se = s / Math.sqrt(n);
  const q = qtT(0.975, Math.max(n - 1, 1));
  const mc = est(thresholds.mcid), md = est(thresholds.mdc95);
  return {
    n, mean: m, sd: s, median: median(xs), lo: m - q * se, hi: m + q * se,
    pctMcid: mc == null ? null : (xs.filter((x) => x >= mc).length / n) * 100,
    pctMdc: md == null ? null : (xs.filter((x) => x >= md).length / n) * 100,
  };
}
