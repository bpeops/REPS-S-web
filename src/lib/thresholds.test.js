// Parity test: the JS port must reproduce app_v7.R's numbers on the exported data.
// Fixture: scripts/make_parity_fixture.R -> tests/parity.json.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bandOf, boxStats, qtT, summarize, verdictFor } from "./thresholds.js";

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const outcomes = read("../../public/data/outcomes.json");
const cols = read("../../public/data/participants.json");
const ref = read("../../tests/parity.json");
const close = (a, b, tol = 1e-9) => (a == null && b == null) || Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

const rows = cols.pct.map((pct, i) => ({ pct, outcome: cols.outcome[i], sex: cols.sex[i] }));

test("t quantiles match R's qt()", () => {
  for (const { df, q } of ref.qt) assert.ok(close(qtT(0.975, df), q, 1e-8), `df ${df}: ${qtT(0.975, df)} vs ${q}`);
});

for (const r of ref.outcomes) {
  const o = outcomes.find((x) => x.id === r.id);
  const d = rows.filter((x) => x.outcome === r.id);

  test(`${r.id}: band counts match R`, () => {
    const counts = {};
    for (const x of d) { const b = bandOf(x.pct, o.thresholds); counts[b] = (counts[b] ?? 0) + 1; }
    assert.deepEqual(counts, r.bands);
  });

  test(`${r.id}: per-sex box plots match ggplot2`, () => {
    for (const [sex, b] of Object.entries(r.box)) {
      const js = boxStats(d.filter((x) => x.sex === sex).map((x) => x.pct));
      for (const k of ["q1", "median", "q3", "lower", "upper", "outliers"])
        assert.ok(close(js[k], b[k]), `${sex} ${k}: ${js[k]} vs ${b[k]}`);
    }
  });

  test(`${r.id}: per-sex summaries match R`, () => {
    for (const [sex, s] of Object.entries(r.sex)) {
      const js = summarize(d.filter((x) => x.sex === sex).map((x) => x.pct), o.thresholds);
      for (const k of ["n", "mean", "sd", "median", "lo", "hi", "pctMcid", "pctMdc"])
        assert.ok(close(js[k], s[k]), `${sex} ${k}: ${js[k]} vs ${s[k]}`);
    }
  });
}

test("verdict wording follows the 1RM rule", () => {
  const t = { mdc95: { est: 10 }, mcid: { est: 5 }, swc05: { est: 3 }, swc02: { est: 1 } };
  assert.equal(verdictFor(12, t, "Leg press 1RM").txt, "Exceeds MDC 95* — beyond the typical test–retest difference in strength.");
  assert.equal(verdictFor(-12, t, "Grip").head, "Real decline");
  assert.equal(verdictFor(6, t, "Grip").cls, "strong");
  assert.equal(verdictFor(0.5, t, "Grip").head, "Within noise");
});
