import assert from "node:assert/strict";
import { test } from "node:test";
import { Gateway, hashPayload } from "./gateway.ts";
import { memoryStore } from "./memory-store.ts";

function setup() {
  const sent: unknown[] = [];
  const store = memoryStore();
  const gateway = new Gateway(store, {
    send_email: async (payload) => {
      sent.push(payload);
    },
  });
  return { gateway, store, sent };
}

const email = { to: "dana@example.com", body: "Thanks for the call." };

test("a proposal that has not been approved cannot run", async () => {
  const { gateway, sent } = setup();
  const proposal = await gateway.propose({ type: "send_email", payload: email });
  await assert.rejects(gateway.execute(proposal.id), /has not been approved/);
  assert.deepEqual(sent, []);
});

test("an approved proposal runs once with the approved payload", async () => {
  const { gateway, sent } = setup();
  const proposal = await gateway.propose({ type: "send_email", payload: email });
  await gateway.approve(proposal.id, proposal.hash);
  await gateway.execute(proposal.id);
  await assert.rejects(gateway.execute(proposal.id), /already run/);
  assert.deepEqual(sent, [email]);
});

test("a rejected proposal never runs", async () => {
  const { gateway, sent } = setup();
  const proposal = await gateway.propose({ type: "send_email", payload: email });
  await gateway.reject(proposal.id);
  await assert.rejects(gateway.execute(proposal.id), /was rejected/);
  assert.deepEqual(sent, []);
});

test("an edited proposal runs the edit and keeps the original", async () => {
  const { gateway, store, sent } = setup();
  const proposal = await gateway.propose({ type: "send_email", payload: email });
  const edited = { ...email, body: "Thank you for your time today." };
  await gateway.edit(proposal.id, edited);
  await gateway.execute(proposal.id);
  assert.deepEqual(sent, [edited]);
  assert.deepEqual((await store.getProposal(proposal.id))?.payload, email);
  assert.equal((await store.getDecision(proposal.id))?.verdict, "edited");
});

test("an approval with the wrong fingerprint is refused", async () => {
  const { gateway, sent } = setup();
  const first = await gateway.propose({ type: "send_email", payload: email });
  const second = await gateway.propose({
    type: "send_email",
    payload: { ...email, to: "someone-else@example.com" },
  });
  await assert.rejects(gateway.approve(second.id, first.hash), /does not match/);
  await assert.rejects(gateway.execute(second.id), /has not been approved/);
  assert.deepEqual(sent, []);
});

test("a proposal can be decided only once", async () => {
  const { gateway } = setup();
  const proposal = await gateway.propose({ type: "send_email", payload: email });
  await gateway.reject(proposal.id);
  await assert.rejects(gateway.approve(proposal.id, proposal.hash), /already has a decision/);
});

test("a handler that fails is not retried", async () => {
  let attempts = 0;
  const gateway = new Gateway(memoryStore(), {
    send_email: async () => {
      attempts += 1;
      throw new Error("mail server down");
    },
  });
  const proposal = await gateway.propose({ type: "send_email", payload: email });
  await gateway.approve(proposal.id, proposal.hash);
  await assert.rejects(gateway.execute(proposal.id), /mail server down/);
  await assert.rejects(gateway.execute(proposal.id), /already run/);
  assert.equal(attempts, 1);
});

test("an action type with no handler cannot be proposed", async () => {
  const { gateway } = setup();
  await assert.rejects(
    gateway.propose({ type: "delete_everything", payload: {} }),
    /unknown action type/,
  );
});

test("the fingerprint ignores key order and changes with content", () => {
  assert.equal(hashPayload({ a: 1, b: [2, { c: 3, d: 4 }] }), hashPayload({ b: [2, { d: 4, c: 3 }], a: 1 }));
  assert.notEqual(hashPayload({ a: 1 }), hashPayload({ a: 2 }));
});
