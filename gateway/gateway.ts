import { createHash } from "node:crypto";
import type { ProposedAction, Verdict } from "../store/types.ts";

export interface Proposal extends ProposedAction {
  id: number;
  /** Fingerprint of the payload, shown to the owner with the proposal. */
  hash: string;
}

export interface Decision {
  proposalId: number;
  verdict: Verdict;
  /** What may run: the original payload, the owner's edit, or null if rejected. */
  finalPayload: unknown;
}

/** Persistence the gateway needs. Records are only ever added. */
export interface GatewayStore {
  addProposal(action: ProposedAction, hash: string): Promise<Proposal>;
  getProposal(id: number): Promise<Proposal | undefined>;
  /** Rejects if the proposal already has a decision. */
  addDecision(decision: Decision): Promise<void>;
  getDecision(proposalId: number): Promise<Decision | undefined>;
  /** Records that a proposal is being run. False if it was claimed before. */
  claimExecution(proposalId: number): Promise<boolean>;
}

/** Performs one type of action. Handlers are the only code with side effects. */
export type Handler = (payload: unknown) => Promise<void>;

/**
 * The only path to a side effect. An action runs when, and only when, the
 * owner has approved or edited its proposal, and it runs at most once.
 */
export class Gateway {
  readonly #store: GatewayStore;
  readonly #handlers: ReadonlyMap<string, Handler>;

  constructor(store: GatewayStore, handlers: Record<string, Handler>) {
    this.#store = store;
    this.#handlers = new Map(Object.entries(handlers));
  }

  async propose(action: ProposedAction): Promise<Proposal> {
    if (!this.#handlers.has(action.type)) {
      throw new Error(`unknown action type: ${action.type}`);
    }
    return this.#store.addProposal(action, hashPayload(action.payload));
  }

  /** `hash` is the fingerprint the owner was shown, so an approval cannot land on a different payload. */
  async approve(proposalId: number, hash: string): Promise<void> {
    const proposal = await this.#proposal(proposalId);
    if (hash !== proposal.hash) {
      throw new Error(`proposal ${proposalId} does not match the approved fingerprint`);
    }
    await this.#store.addDecision({
      proposalId,
      verdict: "approved",
      finalPayload: proposal.payload,
    });
  }

  /** The owner replaces the payload. The original proposal is kept beside the edit. */
  async edit(proposalId: number, payload: unknown): Promise<void> {
    await this.#proposal(proposalId);
    await this.#store.addDecision({ proposalId, verdict: "edited", finalPayload: payload });
  }

  async reject(proposalId: number): Promise<void> {
    await this.#proposal(proposalId);
    await this.#store.addDecision({ proposalId, verdict: "rejected", finalPayload: null });
  }

  /**
   * Runs a decided proposal. The run is claimed before the handler starts, so
   * a handler that fails is not retried: sending twice is worse than not sending.
   */
  async execute(proposalId: number): Promise<void> {
    const proposal = await this.#proposal(proposalId);
    const decision = await this.#store.getDecision(proposalId);
    if (!decision) {
      throw new Error(`proposal ${proposalId} has not been approved`);
    }
    if (decision.verdict === "rejected") {
      throw new Error(`proposal ${proposalId} was rejected`);
    }
    const handler = this.#handlers.get(proposal.type);
    if (!handler) {
      throw new Error(`unknown action type: ${proposal.type}`);
    }
    if (!(await this.#store.claimExecution(proposalId))) {
      throw new Error(`proposal ${proposalId} has already run`);
    }
    await handler(decision.finalPayload);
  }

  async #proposal(id: number): Promise<Proposal> {
    const proposal = await this.#store.getProposal(id);
    if (!proposal) {
      throw new Error(`no proposal ${id}`);
    }
    return proposal;
  }
}

/** A fingerprint that does not depend on the order of object keys. */
export function hashPayload(payload: unknown): string {
  return createHash("sha256").update(canonicalJson(payload)).digest("hex");
}

function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value) ?? "null";
  }
  if (Array.isArray(value)) {
    return `[${value.map(canonicalJson).join(",")}]`;
  }
  const entries = Object.entries(value)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(",")}}`;
}
