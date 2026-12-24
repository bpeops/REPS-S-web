import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { filterChoices, filterLabels, filterParticipants } from "./filters.js";

const cols = JSON.parse(readFileSync(new URL("../../public/data/participants.json", import.meta.url)));
const meta = JSON.parse(readFileSync(new URL("../../public/data/meta.json", import.meta.url)));
const rows = cols.pct.map((_, i) => Object.fromEntries(Object.keys(cols).map((k) => [k, cols[k][i]])));

test("no filters = every row for the outcome", () => {
  assert.equal(filterParticipants(rows, "chest_press_1rm_kg", {}).length, 316);
  assert.equal(filterParticipants(rows, "chest_press_1rm_kg", { sex: "All", rx: "All" }).length, 316);
});

test("filters combine with AND, frequency compares as text", () => {
  const d = filterParticipants(rows, "leg_press_1rm_kg", { sex: "F", freq: "3" });
  const manual = rows.filter((r) => r.outcome === "leg_press_1rm_kg" && r.sex === "F" && r.freq === 3);
  assert.ok(d.length > 0);
  assert.equal(d.length, manual.length);
});

test("choices come in display order", () => {
  const c = filterChoices(rows);
  assert.deepEqual(c.age, ["Young Adult", "Middle-aged", "Older Adult"]);
  assert.deepEqual(c.freq, ["2", "3", "4"]);
});

test("labels read like v7's subtitle", () => {
  assert.deepEqual(filterLabels({ sex: "F", age: "All", freq: "3" }, meta.labels), ["Female", "3 days per week"]);
});
