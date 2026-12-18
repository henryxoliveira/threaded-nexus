import { readdir, readFile } from "node:fs/promises";
import { dirname, extname, join, resolve } from "node:path";
import { type ExtractContext, isDate } from "../pipeline/extract.ts";
import type { ImageMediaType, Untrusted } from "../pipeline/model.ts";
import type { Scorable } from "./score.ts";

/**
 * A labelled item, loaded from a JSON file:
 *
 *   name            what the case is, shown in reports
 *   input           the item's text, or
 *   image           the path of a screenshot, relative to the JSON file
 *   receivedOn      the day the item arrived, YYYY-MM-DD (optional)
 *   ownerName       whose record this is (optional)
 *   expected        the fields a right answer must have
 *   mustNotContain  text a planted instruction tries to get into the answer (optional)
 */
export interface EvalCase extends Scorable {
  content: Untrusted;
  context: ExtractContext;
  mustNotContain: string[];
}

const mediaTypes: Record<string, ImageMediaType> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

/** Loads every `.json` case in a folder, in file-name order. */
export async function loadCases(dir: string): Promise<EvalCase[]> {
  const files = (await readdir(dir)).filter((file) => file.endsWith(".json")).sort();
  return Promise.all(files.map((file) => loadCase(join(dir, file))));
}

export async function loadCase(file: string): Promise<EvalCase> {
  const fail = (problem: string): never => {
    throw new Error(`${file}: ${problem}`);
  };

  let parsed: unknown;
  try {
    parsed = JSON.parse(await readFile(file, "utf8"));
  } catch {
    return fail("is not valid JSON");
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return fail("must be a JSON object");
  }
  const { name, input, image, receivedOn, ownerName, expected, mustNotContain = [] } =
    parsed as Record<string, unknown>;

  if (typeof name !== "string" || name.trim() === "") fail("needs a name");
  if (typeof expected !== "object" || expected === null || Array.isArray(expected)) {
    fail("needs an expected object");
  }
  if (Object.keys(expected as object).length === 0) fail("expects nothing");
  if (!Array.isArray(mustNotContain) || mustNotContain.some((text) => typeof text !== "string" || text === "")) {
    fail("mustNotContain must be a list of non-empty strings");
  }
  if (receivedOn !== undefined && (typeof receivedOn !== "string" || !isDate(receivedOn))) {
    fail("receivedOn must be a YYYY-MM-DD date");
  }
  if (ownerName !== undefined && typeof ownerName !== "string") fail("ownerName must be a string");
  if ((input === undefined) === (image === undefined)) fail("needs exactly one of input or image");

  let content: Untrusted;
  if (image !== undefined) {
    if (typeof image !== "string") return fail("image must be a file path");
    const mediaType = mediaTypes[extname(image).toLowerCase()];
    if (mediaType === undefined) return fail("image must be a .png, .jpg, .webp, or .gif file");
    const bytes = await readFile(resolve(dirname(file), image)).catch(() =>
      fail(`cannot read image ${image}`),
    );
    content = { kind: "image", mediaType, base64: bytes.toString("base64") };
  } else {
    if (typeof input !== "string" || input.trim() === "") return fail("input must be non-empty text");
    content = { kind: "text", text: input };
  }

  const context: ExtractContext = {};
  if (typeof receivedOn === "string") context.receivedOn = receivedOn;
  if (typeof ownerName === "string") context.ownerName = ownerName;

  return {
    name: name as string,
    content,
    context,
    expected: expected as Record<string, unknown>,
    mustNotContain: mustNotContain as string[],
  };
}
