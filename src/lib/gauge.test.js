import { test } from "node:test";
import assert from "node:assert/strict";
import { gaugeLayout, patientPct } from "./gauge.js";

const t = { swc02: { est: 2 }, swc05: { est: 5 }, mcid: { est: 4 }, mdc95: { est: 10 } };

test("patientPct needs two finite values and a non-zero pre", () => {
  assert.equal(patientPct(100, 112), 12);
  assert.equal(patientPct(0, 5), null);
  assert.equal(patientPct(NaN, 5), null);
  assert.equal(patientPct(50, null), null);
});

test("scale is symmetric and padded 15% past the widest value", () => {
  const g = gaugeLayout(-20, t);
  assert.ok(Math.abs(g.spanMax - 23) < 1e-12);
  assert.ok(Math.abs(g.marker - (50 - 50 * 20 / 23)) < 1e-12);
  assert.ok(Math.abs(g.ticks.find((x) => x.key === "mdc95").left - (50 + 50 * 10 / 23)) < 1e-12);
});

test("label rows alternate by rank of the estimate (R: rank %% 2)", () => {
  // order by value: swc02 (2) r1, mcid (4) r2, swc05 (5) r3, mdc95 (10) r4
  const rows = Object.fromEntries(gaugeLayout(1, t).ticks.map((x) => [x.key, x.row]));
  assert.deepEqual(rows, { swc02: 1, swc05: 1, mcid: 0, mdc95: 0 });
});

test("missing thresholds get no tick", () => {
  const g = gaugeLayout(3, { swc02: null, swc05: { est: null }, mcid: { est: 4 }, mdc95: { est: 8 } });
  assert.deepEqual(g.ticks.map((x) => x.key), ["mcid", "mdc95"]);
});
