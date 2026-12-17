/** One test case: an input and the fields the right answer must contain. */
export interface EvalCase {
  name: string;
  input: string;
  /** Only the fields listed here are scored. Leave out free text such as summaries. */
  expected: Record<string, unknown>;
}

export interface Score {
  correct: number;
  total: number;
}

export interface EvalResult {
  cases: { name: string; score: Score; error: string | null }[];
  overall: Score;
}

/** Counts how many expected fields the actual answer matches exactly. */
export function scoreFields(
  expected: Record<string, unknown>,
  actual: Record<string, unknown>,
): Score {
  const keys = Object.keys(expected);
  const correct = keys.filter((key) => actual[key] === expected[key]).length;
  return { correct, total: keys.length };
}

/** Runs every case. A case that throws scores zero for all of its fields. */
export async function runEval(
  cases: EvalCase[],
  run: (input: string) => Promise<object>,
): Promise<EvalResult> {
  const results: EvalResult["cases"] = [];
  for (const { name, input, expected } of cases) {
    try {
      const actual = { ...(await run(input)) };
      results.push({ name, score: scoreFields(expected, actual), error: null });
    } catch (error) {
      results.push({
        name,
        score: { correct: 0, total: Object.keys(expected).length },
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
  const overall = results.reduce(
    (sum, { score }) => ({
      correct: sum.correct + score.correct,
      total: sum.total + score.total,
    }),
    { correct: 0, total: 0 },
  );
  return { cases: results, overall };
}
