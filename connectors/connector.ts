import type { Channel, NewRawEvent, RawEventSink } from "../store/types.ts";

/** One item pulled from a channel, with the position to resume from after it. */
export interface Pulled {
  event: NewRawEvent;
  cursor: string;
}

/** Reads one channel. A connector never writes back to its channel. */
export interface Connector {
  readonly channel: Channel;
  /** Yields everything after `cursor`, oldest first. `null` means from the start. */
  pull(cursor: string | null): AsyncIterable<Pulled>;
}

/**
 * Drains a connector into the store and returns the cursor to resume from.
 * Safe to re-run: items already stored are skipped by the sink.
 */
export async function ingest(
  connector: Connector,
  sink: RawEventSink,
  cursor: string | null,
): Promise<string | null> {
  let latest = cursor;
  for await (const { event, cursor: next } of connector.pull(cursor)) {
    if (event.channel !== connector.channel) {
      throw new Error(
        `${connector.channel} connector produced an event for ${event.channel}`,
      );
    }
    await sink.append(event);
    latest = next;
  }
  return latest;
}
