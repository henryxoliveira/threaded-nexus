// For tests only. A server on this machine that stands in for the Anthropic
// API, so tests can run the real SDK and inspect the request it sends without
// a key, a network connection, or a cost.

import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import Anthropic from "@anthropic-ai/sdk";

export interface FakeRequest {
  path: string;
  headers: Record<string, string | string[] | undefined>;
  body: Record<string, unknown>;
}

export interface FakeReply {
  status?: number;
  body: unknown;
}

export interface FakeApi {
  /** A real SDK client pointed at the stand-in server. */
  client: Anthropic;
  /** Every request received so far, oldest first. */
  requests: FakeRequest[];
  close(): Promise<void>;
}

/** A Messages API response whose only content is `text`. */
export function fakeMessage(text: string, overrides: Record<string, unknown> = {}) {
  return {
    id: "msg_test",
    type: "message",
    role: "assistant",
    model: "claude-opus-5-5",
    content: [{ type: "text", text }],
    stop_reason: "end_turn",
    stop_sequence: null,
    usage: { input_tokens: 120, output_tokens: 30 },
    ...overrides,
  };
}

export async function startFakeApi(respond: (request: FakeRequest) => FakeReply): Promise<FakeApi> {
  const requests: FakeRequest[] = [];
  const server = createServer((incoming, outgoing) => {
    let raw = "";
    incoming.on("data", (chunk) => (raw += chunk));
    incoming.on("end", () => {
      const request = { path: incoming.url ?? "", headers: incoming.headers, body: JSON.parse(raw) };
      requests.push(request);
      const reply = respond(request);
      outgoing.writeHead(reply.status ?? 200, { "content-type": "application/json" });
      outgoing.end(JSON.stringify(reply.body));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  return {
    client: new Anthropic({
      apiKey: "test-key",
      baseURL: `http://127.0.0.1:${port}`,
      maxRetries: 0,
    }),
    requests,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}
