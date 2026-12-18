export type ImageMediaType = "image/png" | "image/jpeg" | "image/webp" | "image/gif";

/** One ingested item: its text, or an image of it such as a screenshot. */
export type Untrusted =
  | { kind: "text"; text: string }
  | { kind: "image"; mediaType: ImageMediaType; base64: string };

export interface ReadRequest {
  instructions: string;
  untrusted: Untrusted;
  /** JSON Schema the answer must fit. */
  schema: Record<string, unknown>;
}

/**
 * A model call that reads untrusted content. It is given no tools, so the only
 * thing it can do is return a value. Instructions and untrusted content travel
 * as separate fields and must never be joined into one string by the caller.
 */
export interface ReaderModel {
  read(request: ReadRequest): Promise<unknown>;
}
