import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";
import { type EvalCase, runEval, scoreFields } from "./score.ts";

const casesDir = new URL("./cases/", import.meta.url);

async function loadCases(): Promise<EvalCase[]> {
  const files = (await readdir(casesDir)).filter((file) => file.endsWith(".json"));
  return Promise.all(
    files.map(async (file) => JSON.parse(await readFile(new URL(file, casesDir), "utf8"))),
  );
}

test("every case file has a name, an input, and expected fields", async () => {
  const cases = await loadCases();
  assert.ok(cases.length > 0);
  for (const item of cases) {
    assert.equal(typeof item.name, "string");
    assert.equal(typeof item.input, "string");
    assert.ok(Object.keys(item.expected).length > 0, `${item.name} expects nothing`);
  }
});

test("scoreFields counts exact matches on the expected fields only", () => {
  const expected = { personName: "Dana Kim", followUpOn: "2027-01-08" };
  const actual = { personName: "Dana Kim", followUpOn: null, summary: "not scored" };
  assert.deepEqual(scoreFields(expected, actual), { correct: 1, total: 2 });
});

test("a perfect answer scores every field of every case", async () => {
  const cases = await loadCases();
  const byInput = new Map(cases.map((item) => [item.input, item.expected]));
  const result = await runEval(cases, async (input) => byInput.get(input) ?? {});
  assert.equal(result.overall.correct, result.overall.total);
});

test("a case that throws scores zero and reports the error", async () => {
  const cases: EvalCase[] = [{ name: "broken", input: "x", expected: { a: 1, b: 2 } }];
  const result = await runEval(cases, async () => {
    throw new Error("model unavailable");
  });
  assert.deepEqual(result.overall, { correct: 0, total: 2 });
  assert.equal(result.cases[0]?.error, "model unavailable");
});
