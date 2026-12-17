import assert from "node:assert/strict";
import { test } from "node:test";
import type { NewRawEvent, RawEventSink } from "../store/types.ts";
import { type Connector, ingest } from "./connector.ts";

function memorySink() {
  const stored = new Map<string, NewRawEvent>();
  const sink: RawEventSink = {
    async append(event) {
      const key = `${event.channel}:${event.externalId}`;
      if (stored.has(key)) return "duplicate";
      stored.set(key, event);
      return "stored";
    },
  };
  return { sink, stored };
}

function fakeGmail(ids: string[]): Connector {
  return {
    channel: "gmail",
    async *pull(cursor) {
      const start = cursor === null ? 0 : ids.indexOf(cursor) + 1;
      for (const id of ids.slice(start)) {
        yield {
          event: { channel: "gmail", externalId: id, occurredAt: null, payload: { id } },
          cursor: id,
        };
      }
    },
  };
}

test("ingest stores every item and returns the last cursor", async () => {
  const { sink, stored } = memorySink();
  const cursor = await ingest(fakeGmail(["a", "b", "c"]), sink, null);
  assert.equal(cursor, "c");
  assert.equal(stored.size, 3);
});

test("re-running ingest from the start does not duplicate items", async () => {
  const { sink, stored } = memorySink();
  await ingest(fakeGmail(["a", "b"]), sink, null);
  await ingest(fakeGmail(["a", "b", "c"]), sink, null);
  assert.equal(stored.size, 3);
});

test("ingest resumes after the given cursor", async () => {
  const { sink, stored } = memorySink();
  const cursor = await ingest(fakeGmail(["a", "b", "c"]), sink, "b");
  assert.equal(cursor, "c");
  assert.deepEqual([...stored.keys()], ["gmail:c"]);
});

test("with nothing new, the cursor is unchanged", async () => {
  const { sink } = memorySink();
  assert.equal(await ingest(fakeGmail(["a"]), sink, "a"), "a");
});

test("a connector cannot produce events for another channel", async () => {
  const { sink } = memorySink();
  const lying: Connector = {
    channel: "gmail",
    async *pull() {
      yield {
        event: { channel: "telegram", externalId: "x", occurredAt: null, payload: {} },
        cursor: "x",
      };
    },
  };
  await assert.rejects(ingest(lying, sink, null), /produced an event for telegram/);
});
