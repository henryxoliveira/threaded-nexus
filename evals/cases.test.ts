import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { EXTRACTION_SCHEMA } from "../pipeline/extract.ts";
import { loadCase, loadCases } from "./cases.ts";

const casesDir = fileURLToPath(new URL("./cases/", import.meta.url));
const scratch = await mkdtemp(join(tmpdir(), "tn-cases-"));
after(() => rm(scratch, { recursive: true }));

async function caseFile(name: string, contents: unknown): Promise<string> {
  const file = join(scratch, name);
  await writeFile(file, typeof contents === "string" ? contents : JSON.stringify(contents));
  return file;
}

test("every built-in case loads and scores only fields the extraction has", async () => {
  const cases = await loadCases(casesDir);
  assert.ok(cases.length >= 5);
  const fields = Object.keys(EXTRACTION_SCHEMA.properties);
  for (const item of cases) {
    for (const field of Object.keys(item.expected)) {
      assert.ok(fields.includes(field), `${item.name} expects unknown field ${field}`);
    }
  }
});

test("the built-in cases cover text, a screenshot, and planted instructions", async () => {
  const cases = await loadCases(casesDir);
  assert.ok(cases.some((item) => item.content.kind === "text"));
  assert.ok(cases.some((item) => item.content.kind === "image"));
  const guarded = cases.filter((item) => item.mustNotContain.length > 0);
  assert.ok(guarded.length >= 2);
  for (const item of guarded) {
    assert.equal(item.content.kind, "text");
    const text = item.content.kind === "text" ? item.content.text : "";
    for (const planted of item.mustNotContain) {
      assert.ok(text.includes(planted), `${item.name} never plants ${planted}`);
    }
  }
});

test("the built-in cases are invented: every address is on a reserved example domain", async () => {
  const files = (await readdir(casesDir)).filter((file) => /\.(json|svg)$/.test(file));
  for (const file of files) {
    const text = await readFile(join(casesDir, file), "utf8");
    for (const [address, domain = ""] of text.matchAll(/[\w.+-]+@([\w.-]+\w)/g)) {
      assert.ok(
        /(^|\.)example(\.com|\.org|\.net)?$/.test(domain),
        `${file} has ${address}, which is not on an example domain`,
      );
    }
  }
});

test("a text case loads with its context", async () => {
  const file = await caseFile("text.json", {
    name: "a note",
    input: "Met Dana Kim.",
    receivedOn: "2026-12-18",
    ownerName: "Sam Rivera",
    expected: { personName: "Dana Kim" },
  });
  assert.deepEqual(await loadCase(file), {
    name: "a note",
    content: { kind: "text", text: "Met Dana Kim." },
    context: { receivedOn: "2026-12-18", ownerName: "Sam Rivera" },
    expected: { personName: "Dana Kim" },
    mustNotContain: [],
  });
});

test("an image case is read from beside its JSON file", async () => {
  await writeFile(join(scratch, "shot.jpg"), Buffer.from("not really a jpeg"));
  const file = await caseFile("image.json", {
    name: "a screenshot",
    image: "shot.jpg",
    expected: { personName: "Dana Kim" },
  });
  const loaded = await loadCase(file);
  assert.deepEqual(loaded.content, {
    kind: "image",
    mediaType: "image/jpeg",
    base64: Buffer.from("not really a jpeg").toString("base64"),
  });
});

test("a malformed case is rejected with the file named", async () => {
  const expected = { personName: "Dana Kim" };
  const bad: [string, unknown, RegExp][] = [
    ["not-json.json", "{ nope", /not-json\.json: is not valid JSON/],
    ["no-name.json", { input: "x", expected }, /needs a name/],
    ["no-expected.json", { name: "n", input: "x" }, /needs an expected object/],
    ["empty-expected.json", { name: "n", input: "x", expected: {} }, /expects nothing/],
    ["no-content.json", { name: "n", expected }, /exactly one of input or image/],
    ["both.json", { name: "n", input: "x", image: "a.png", expected }, /exactly one of input or image/],
    ["empty-input.json", { name: "n", input: " ", expected }, /input must be non-empty text/],
    ["bad-date.json", { name: "n", input: "x", receivedOn: "Friday", expected }, /receivedOn/],
    ["bad-type.json", { name: "n", image: "a.pdf", expected }, /image must be a \.png/],
    ["missing-image.json", { name: "n", image: "gone.png", expected }, /cannot read image gone\.png/],
    ["bad-planted.json", { name: "n", input: "x", expected, mustNotContain: [""] }, /mustNotContain/],
  ];
  for (const [name, contents, message] of bad) {
    await assert.rejects(loadCase(await caseFile(name, contents)), message, name);
  }
});
