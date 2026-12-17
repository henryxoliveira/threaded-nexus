// Shapes shared across the system. They mirror store/migrations.

export type Channel =
  | "owner" // what the owner sends the agent directly
  | "gmail"
  | "calendar"
  | "linkedin"
  | "imessage"
  | "telegram"
  | "discord"
  | "whatsapp";

/** An ingested item before it is stored. Its payload is untrusted data. */
export interface NewRawEvent {
  channel: Channel;
  /** The item's id on its channel. With `channel`, it makes ingestion idempotent. */
  externalId: string;
  occurredAt: Date | null;
  payload: unknown;
}

export interface RawEvent extends NewRawEvent {
  id: number;
  receivedAt: Date;
}

/** Where connectors and the agent put what they ingest. */
export interface RawEventSink {
  append(event: NewRawEvent): Promise<"stored" | "duplicate">;
}

/** Something the system wants to do. It does nothing until the gateway runs it. */
export interface ProposedAction {
  type: string;
  payload: unknown;
}

export type Verdict = "approved" | "edited" | "rejected";
