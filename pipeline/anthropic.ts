import Anthropic from "@anthropic-ai/sdk";
import type { ReadRequest, ReaderModel, Untrusted } from "./model.ts";

export type Effort = "low" | "medium" | "high" | "xhigh" | "max";

export const DEFAULT_MODEL = "claude-opus-5-5";
export const DEFAULT_EFFORT: Effort = "medium";

/** What one call cost, reported whether or not its answer was usable. */
export interface ReaderUsage {
  model: string;
  inputTokens: number;
  outputTokens: number;
}

export interface AnthropicReaderOptions {
  /** Defaults to a client that takes its credentials from the environment. */
  client?: Anthropic;
  model?: string;
  effort?: Effort;
  onUsage?: (usage: ReaderUsage) => void;
}

/**
 * Reads untrusted content with a Claude model through the Anthropic API.
 *
 * The request carries no tools, so the model cannot act on anything it reads.
 * Instructions go in the system prompt, the untrusted item is the whole user
 * turn, and the answer is held to the caller's schema by the API.
 */
export class AnthropicReader implements ReaderModel {
  #client: Anthropic;
  #model: string;
  #effort: Effort;
  #onUsage: ((usage: ReaderUsage) => void) | undefined;

  constructor(options: AnthropicReaderOptions = {}) {
    this.#client = options.client ?? new Anthropic();
    this.#model = options.model ?? DEFAULT_MODEL;
    this.#effort = options.effort ?? DEFAULT_EFFORT;
    this.#onUsage = options.onUsage;
  }

  async read({ instructions, untrusted, schema }: ReadRequest): Promise<unknown> {
    const response = await this.#client.messages.create({
      model: this.#model,
      max_tokens: 16000,
      system: instructions,
      messages: [{ role: "user", content: [toBlock(untrusted)] }],
      output_config: {
        effort: this.#effort,
        format: { type: "json_schema", schema },
      },
    });

    this.#onUsage?.({
      model: response.model,
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
    });

    // A refused or cut-off response need not fit the schema, so it is never parsed.
    if (response.stop_reason === "refusal") {
      const category = response.stop_details?.category;
      throw new Error(`model declined to read the item${category ? ` (${category})` : ""}`);
    }
    if (response.stop_reason !== "end_turn") {
      throw new Error(`model stopped before finishing: ${response.stop_reason}`);
    }

    const text = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("");
    try {
      return JSON.parse(text) as unknown;
    } catch {
      throw new Error("model output is not JSON");
    }
  }
}

function toBlock(untrusted: Untrusted): Anthropic.TextBlockParam | Anthropic.ImageBlockParam {
  if (untrusted.kind === "image") {
    return {
      type: "image",
      source: { type: "base64", media_type: untrusted.mediaType, data: untrusted.base64 },
    };
  }
  if (untrusted.text.trim() === "") {
    throw new Error("the item is empty");
  }
  return { type: "text", text: untrusted.text };
}
