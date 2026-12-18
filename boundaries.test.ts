// Each top-level folder is a trust boundary. This test fails when code in one
// folder imports from a folder it is not allowed to depend on, or uses an npm
// package that folder has not been granted.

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

// npm packages each folder may use. Node's own `node:` modules are always
// allowed. The model API client belongs to pipeline/ alone, so every other
// folder reaches a model only through it.
const mayUsePackages: Record<string, string[]> = {
  pipeline: ["@anthropic-ai/sdk"],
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
      // Static imports, side-effect imports, and dynamic imports of a literal.
      const imports = source.matchAll(/\bfrom\s+"([^"]+)"|\bimport\s+"([^"]+)"|\bimport\(\s*"([^"]+)"/g);
      for (const [, from, bare, dynamic] of imports) {
        const specifier = from ?? bare ?? dynamic ?? "";
        if (specifier.startsWith("node:")) continue;
        if (!specifier.startsWith(".")) {
          assert.ok(
            (mayUsePackages[folder] ?? []).includes(specifier),
            `${relative(root, file)} uses the package ${specifier}, which ${folder}/ has not been granted`,
          );
          continue;
        }
        const target = relative(root, resolve(dirname(file), specifier));
        const targetFolder = target.split(sep)[0] ?? "";
        assert.ok(
          targetFolder === folder || allowed.includes(targetFolder),
          `${relative(root, file)} imports ${specifier}, which is in ${targetFolder}/`,
        );
      }
    }
  });
}
