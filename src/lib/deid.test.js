// Guards the published data: the site is public, so the build fails if a
// participant or lab file carries anything beyond the approved columns
// (PI rule: no original study IDs; exact age, BMI and duration are excluded).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const dir = new URL("../../public/data/", import.meta.url);
const load = (f) => JSON.parse(readFileSync(new URL(f, dir), "utf8"));

test("participants.json has only the approved columns", () => {
  const allowed = ["pid", "outcome", "study", "pct", "pre", "post", "sex", "age_group", "freq", "rx"];
  assert.deepEqual(Object.keys(load("participants.json")).sort(), [...allowed].sort());
});

test('participant IDs are row codes and studies are "Study N" labels', () => {
  const p = load("participants.json");
  assert.ok(p.pid.every((id) => /^P\d{5}$/.test(id)));
  assert.ok(p.study.every((s) => /^Study \d+$/.test(s)));
});

test('lab_mdc.json uses "Study N" labels only', () => {
  const rows = load("lab_mdc.json");
  assert.ok(rows.every((r) => /^Study \d+$/.test(r.study) && !("laboratory" in r)));
});

test("no data file names a forbidden field", () => {
  const forbidden = /"(study_acronym|uid|laboratory|age_years|bmi|duration_weeks)"\s*:/;
  for (const f of readdirSync(dir)) {
    assert.ok(!forbidden.test(readFileSync(new URL(f, dir), "utf8")), `forbidden field in ${f}`);
  }
});
