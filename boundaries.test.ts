// Each top-level folder is a trust boundary. This test fails when code in one
// folder imports from a folder it is not allowed to depend on.

import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { test } from "node:test";

const root = import.meta.dirname;

const mayImport: Record<string, string[]> = {
  store: [],
  connectors: ["store"],
  pipeline: ["store"],
  gateway: ["store"],
  agent: ["store", "gateway"],
  evals: ["store", "pipeline"],
};

async function sourceFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".ts"))
    .map((entry) => join(entry.parentPath, entry.name));
}

for (const [folder, allowed] of Object.entries(mayImport)) {
  test(`${folder}/ imports only from ${["itself", ...allowed].join(", ")}`, async () => {
    for (const file of await sourceFiles(join(root, folder))) {
      const source = await readFile(file, "utf8");
      for (const [, specifier] of source.matchAll(/\bfrom\s+"(\.[^"]+)"/g)) {
        const target = relative(root, resolve(dirname(file), specifier ?? ""));
        const targetFolder = target.split(sep)[0] ?? "";
        assert.ok(
          targetFolder === folder || allowed.includes(targetFolder),
          `${relative(root, file)} imports ${specifier}, which is in ${targetFolder}/`,
        );
      }
    }
  });
}
