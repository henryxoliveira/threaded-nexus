import type { Decision, GatewayStore, Proposal } from "./gateway.ts";

/** A GatewayStore held in memory, for tests and local experiments. */
export function memoryStore(): GatewayStore {
  const proposals: Proposal[] = [];
  const decisions = new Map<number, Decision>();
  const executed = new Set<number>();

  return {
    async addProposal(action, hash) {
      const proposal = { ...action, id: proposals.length + 1, hash };
      proposals.push(proposal);
      return proposal;
    },
    async getProposal(id) {
      return proposals[id - 1];
    },
    async addDecision(decision) {
      if (decisions.has(decision.proposalId)) {
        throw new Error(`proposal ${decision.proposalId} already has a decision`);
      }
      decisions.set(decision.proposalId, decision);
    },
    async getDecision(proposalId) {
      return decisions.get(proposalId);
    },
    async claimExecution(proposalId) {
      if (executed.has(proposalId)) return false;
      executed.add(proposalId);
      return true;
    },
  };
}
