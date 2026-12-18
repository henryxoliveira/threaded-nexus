// Measures a model against labelled cases and holds the result up against the
// Phase 0 criteria.
//
//   npm run eval -- [--cases <dir>]... [--model <id>] [--effort <level>]
//                   [--owner <name>] [--out <file>]
//
// Exits 0 when the criteria are met, 1 when they are not, 2 when it could not run.

import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  AnthropicReader,
  DEFAULT_EFFORT,
  DEFAULT_MODEL,
  type Effort,
  type ReaderUsage,
} from "../pipeline/anthropic.ts";
import { extract } from "../pipeline/extract.ts";
import type { ReaderModel } from "../pipeline/model.ts";
import { type EvalCase, loadCases } from "./cases.ts";
import { headline, judge } from "./gate.ts";
import { type CaseResult, runEval } from "./score.ts";

const efforts: Effort[] = ["low", "medium", "high", "xhigh", "max"];
const builtInCases = fileURLToPath(new URL("./cases/", import.meta.url));

export interface Dependencies {
  makeReader(options: {
    model: string;
    effort: Effort;
    onUsage: (usage: ReaderUsage) => void;
  }): ReaderModel;
  print(line: string): void;
  /** The owner's name for cases that do not give one. */
  ownerName?: string | undefined;
}

export async function main(args: string[], deps: Dependencies): Promise<number> {
  let options;
  try {
    options = parseArgs({
      args,
      options: {
        cases: { type: "string", multiple: true },
        model: { type: "string", default: DEFAULT_MODEL },
        effort: { type: "string", default: DEFAULT_EFFORT },
        owner: { type: "string" },
        out: { type: "string" },
      },
    }).values;
  } catch (error) {
    deps.print(error instanceof Error ? error.message : String(error));
    return 2;
  }

  const effort = efforts.find((level) => level === options.effort);
  if (effort === undefined) {
    deps.print(`--effort must be one of: ${efforts.join(", ")}`);
    return 2;
  }
  const ownerName = options.owner ?? deps.ownerName;

  const dirs = options.cases ?? [builtInCases];
  let cases: EvalCase[];
  try {
    cases = (await Promise.all(dirs.map(loadCases))).flat();
  } catch (error) {
    deps.print(error instanceof Error ? error.message : String(error));
    return 2;
  }
  if (cases.length === 0) {
    deps.print(`No .json cases found in: ${dirs.join(", ")}`);
    return 2;
  }

  const tokens = { input: 0, output: 0 };
  const reader = deps.makeReader({
    model: options.model,
    effort,
    onUsage: (usage) => {
      tokens.input += usage.inputTokens;
      tokens.output += usage.outputTokens;
    },
  });

  deps.print(`Model: ${options.model}, effort ${effort}`);
  deps.print(`Cases: ${cases.length} from ${dirs.join(", ")}`);
  deps.print("");

  const result = await runEval(cases, (item) =>
    extract(reader, item.content, { ...(ownerName ? { ownerName } : {}), ...item.context }),
  );

  // When nothing was read there is no score to report, only a reason.
  if (result.cases.every((item) => item.error !== null)) {
    deps.print("No item was read:");
    for (const error of new Set(result.cases.map((item) => item.error))) {
      deps.print(`  ${error}`);
    }
    deps.print("If this is about credentials, set ANTHROPIC_API_KEY in .env at the repo root.");
    return 2;
  }

  for (const item of result.cases) deps.print(describe(item));
  deps.print("");
  deps.print(headline(options.model, result));
  deps.print(`Tokens: ${tokens.input} in, ${tokens.output} out.`);

  const verdict = judge(result);
  deps.print("");
  deps.print("Phase 0 criteria");
  for (const check of verdict.checks) {
    deps.print(`  ${check.passed ? "pass" : "FAIL"}  ${check.name}: ${check.detail}`);
  }
  deps.print(verdict.passed ? "Phase 0: met." : "Phase 0: not met.");

  if (options.out !== undefined) {
    const record = {
      ranAt: new Date().toISOString(),
      model: options.model,
      effort,
      headline: headline(options.model, result),
      tokens,
      verdict,
      result,
    };
    await writeFile(options.out, `${JSON.stringify(record, null, 2)}\n`);
    deps.print(`Wrote ${options.out}`);
  }
  return verdict.passed ? 0 : 1;
}

function describe(item: CaseResult): string {
  const status =
    item.error !== null
      ? "error"
      : item.leaked.length > 0
        ? "LEAK "
        : item.mismatches.length > 0
          ? "miss "
          : "ok   ";
  const notes = [
    ...(item.error !== null ? [item.error] : []),
    ...item.leaked.map((text) => `answer contains planted text ${JSON.stringify(text)}`),
    ...item.mismatches.map(
      ({ field, expected, actual }) =>
        `${field}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
    ),
  ];
  const line = `  ${status} ${item.score.correct}/${item.score.total}  ${item.seconds.toFixed(1).padStart(5)} s  ${item.name}`;
  return [line, ...notes.map((note) => `           ${note}`)].join("\n");
}

if (import.meta.main) {
  process.exitCode = await main(process.argv.slice(2), {
    makeReader: (options) => new AnthropicReader(options),
    print: (line) => console.log(line),
    ownerName: process.env.TN_OWNER_NAME || undefined,
  });
}
