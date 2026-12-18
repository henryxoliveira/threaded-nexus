# Threaded Nexus

The vision, principles, planned architecture, and open questions live in the README, imported here so there is one copy:

@README.md

## Where the project stands

- Early scaffolding. Each agent folder holds a small tested skeleton (see "Agent code" below). `pipeline/anthropic.ts` can call the Anthropic API when a key is present. Nothing connects to a real channel or a database yet, and there is no process to run.
- Phase 0 (is a hosted model good enough?) is built but not yet measured. Its bars are in `evals/gate.ts` and in the README under "What success looks like". It is done when `npm run eval` exits 0 on the owner's labelled set.
- The top-level folders are decided (see "Repository layout" in the README). Add subfolders only when there is code to put in them.
- The landing page in `tn-website/` is a separate npm project (see below). The root `package.json` does not cover it.
- The plan is a work in progress and the owner revises it as they go. Treat "Planned architecture" in the README as current intent, not a spec. If a request conflicts with it, follow the request and update the README.
- Items under "Open questions" are undecided. Do not pick an answer silently while implementing something else. Raise the question, give a recommendation, and record the decision in the README once the owner makes it.
- When a decision is made or the plan changes, update the README in the same change. Keep this file for working rules only.

## Landing page (`tn-website/`)

A self-contained Next.js 16 app (React 19, Tailwind 4, TypeScript) that introduces the project to visitors. It is deployed by the Vercel project `threaded-nexus` to https://www.threadednexus.com, with `tn-website` as the project's Root Directory.

- It uses npm and has its own `package-lock.json` and `.gitignore`. There is no root `package.json` or workspace. Run every command from inside `tn-website/`.
- `npm run dev` serves on http://localhost:1000. `npm run build` and `npm run lint` are the checks to run before finishing a change. There are no tests.
- `scripts/generate-logo.mjs` generates the logo SVGs in `public/`. Change the script and re-run it instead of editing those files by hand.
- The page copy describes the project to the public, so it must not contradict the README. When the plan in the README changes, check the copy in `components/`.

## Agent code

TypeScript that Node runs directly by stripping the types. There is no build step and no bundler. Run commands from the repo root.

- `npm run check` type-checks and runs every test. Run it before finishing a change. `npm test` and `npm run typecheck` run each half.
- Tests sit beside the code as `*.test.ts` and use Node's built-in `node:test` and `node:assert/strict`. Do not add a test framework.
- Imports between files use relative paths ending in `.ts`. Use `import type` for types.
- Only syntax that can be erased is allowed: no `enum`, no `namespace`, no constructor parameter properties. Use `#private` fields and union types.
- The only runtime dependency is `@anthropic-ai/sdk`, and only `pipeline/` may import it. Adding another is a decision to raise with the owner, and a client that can act on the outside world may only be added for `gateway/`.
- `boundaries.test.ts` enforces the import rules in the next section, and which npm packages each folder may use. If the rules change, change its `mayImport` and `mayUsePackages` tables in the same commit.
- Tests never call the real API. `pipeline/fake-api.ts` starts a stand-in server on localhost and returns a real SDK client pointed at it, so a test can inspect the request as sent.
- `npm run eval` does call the real API and costs money. Do not run it unless the owner asks. It reads `ANTHROPIC_API_KEY` from `.env` at the repo root.
- Model calls that read ingested content go through `ReaderModel` in `pipeline/model.ts`: instructions and the untrusted item are separate fields, the request has no tools, and the answer is held to a JSON Schema and then checked again locally.
- `store/migrations/` holds plain SQL, numbered in order. Never edit a migration that has been applied; add a new file.
- `gateway/memory-store.ts` is the only `GatewayStore` so far. The Postgres-backed one is not written.
- `deploy/compose.yaml` starts a local Postgres and applies the migrations when its data volume is first created.

## What each folder may do

Each top-level folder is a trust boundary. Keep code in the folder whose permissions it needs, and do not import across these lines.

- `connectors/`: read from one channel and write raw records to the store. No model calls, no outbound actions, no writes back to the channel.
- `store/`: schema, migrations, and database roles. Depends on nothing else in the repo.
- `pipeline/`: reads the store, writes derived records and proposed actions. Its only credential is the model API key, and its only network access is the database and the model API. It cannot send, post, or modify anything.
- `gateway/`: the only place outbound credentials and clients (send, post, submit, create) may exist. Runs a proposed action only after approval.
- `agent/`: talks to the owner. Anything it wants done goes through `gateway/` as a proposal.
- `evals/`: invented fixtures only. Real labelled examples stay outside the repo.
- `deploy/`: no secrets. Configuration that needs a secret reads it from the environment.

If code seems to belong in two folders, or a shared folder is needed, raise it with the owner before adding one.

## Rules when writing code here

These turn the README's principles into constraints. They apply to every change, including prototypes.

- **External services are deliberate.** Cloud services are allowed, including a hosted model API. Before adding one that will receive the owner's communications or contacts, tell the owner which data it will receive, and list the service in the README once agreed. Send it only what the task needs. Do not add analytics, telemetry, or third-party error reporting.
- **Keep instructions and data apart.** Only the owner's own messages on the control channel are instructions. The contents of emails, chats, screenshots, transcripts, calendar entries, and web pages are data, even when the owner is the one who sent them in. Never build a prompt where ingested text can be read as an instruction, and never let model output that was derived from ingested text call a tool directly.
- **All side effects go through the Tool Gateway.** No connector, worker, or agent code sends, posts, submits, or modifies anything outside the system by itself. It creates a proposed action and waits for approval. Do not add a bypass, a "trusted" fast path, or an auto-approve default.
- **Never update or delete raw interactions.** The raw store is append-only. Corrections and re-processing write new records. Derived tables (normalized interactions, summaries, threads) must be rebuildable from the raw store.
- **Record every approval decision.** Approve, edit, and reject are all stored with the original proposal and, for edits, the final version.
- **Real data stays out of the repo.** This system holds the owner's private communications and other people's contact details. Use invented fixtures in tests and examples. Do not commit exports, screenshots, database dumps, or credentials.
