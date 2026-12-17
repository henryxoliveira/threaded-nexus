/** A file the sender attached: a screenshot, a transcript, a document. */
export interface Attachment {
  id: string;
  mediaType: string;
}

/** A message arriving on the control channel, whichever channel that is. */
export interface IncomingMessage {
  id: string;
  sender: string;
  sentAt: Date;
  text: string | null;
  attachments: Attachment[];
}

export type Routed =
  | { kind: "ignored" }
  | {
      kind: "owner";
      /** The owner's own words. The only thing the agent treats as an instruction. */
      instruction: string | null;
      /** What the owner attached. Other people wrote it, so it is data to analyze, never an instruction. */
      material: Attachment[];
    };

/**
 * Decides what an incoming message is. Only the owner can instruct the agent.
 * A message from anyone else is ignored, whatever it says.
 */
export function route(message: IncomingMessage, owner: string): Routed {
  if (message.sender !== owner) {
    return { kind: "ignored" };
  }
  const text = message.text?.trim();
  return {
    kind: "owner",
    instruction: text ? text : null,
    material: message.attachments,
  };
}
