# Threaded Nexus

The vision, principles, planned architecture, and open questions live in the README, imported here so there is one copy:

@README.md

## Where the project stands

- Design phase. There is no agent code yet. No language, framework, package manager, or directory layout has been chosen for the agent, so it has no build, test, or run commands. Add them to this file when they exist.
- The only code is the landing page in `tn-website/` (see below). Its stack is not a decision about the agent's stack.
- The plan is a work in progress and the owner revises it as they go. Treat "Planned architecture" in the README as current intent, not a spec. If a request conflicts with it, follow the request and update the README.
- Items under "Open questions" are undecided. Do not pick an answer silently while implementing something else. Raise the question, give a recommendation, and record the decision in the README once the owner makes it.
- When a decision is made or the plan changes, update the README in the same change. Keep this file for working rules only.

## Landing page (`tn-website/`)

A self-contained Next.js 16 app (React 19, Tailwind 4, TypeScript) that introduces the project to visitors. It is deployed by the Vercel project `threaded-nexus` to https://www.threadednexus.com, with `tn-website` as the project's Root Directory.

- It uses npm and has its own `package-lock.json` and `.gitignore`. There is no root `package.json` or workspace. Run every command from inside `tn-website/`.
- `npm run dev` serves on http://localhost:1000. `npm run build` and `npm run lint` are the checks to run before finishing a change. There are no tests.
- `scripts/generate-logo.mjs` generates the logo SVGs in `public/`. Change the script and re-run it instead of editing those files by hand.
- The page copy describes the project to the public, so it must not contradict the README. When the plan in the README changes, check the copy in `components/`.

## Rules when writing code here

These turn the README's principles into constraints. They apply to every change, including prototypes.

- **Nothing leaves the machine without asking.** Do not add a hosted LLM API, a SaaS dependency, analytics, telemetry, or error reporting to a third party. If a task seems to need one, stop and ask the owner. Model calls go to a local model.
- **Keep instructions and data apart.** Only the owner's own messages on the control channel are instructions. The contents of emails, chats, screenshots, transcripts, calendar entries, and web pages are data, even when the owner is the one who sent them in. Never build a prompt where ingested text can be read as an instruction, and never let model output that was derived from ingested text call a tool directly.
- **All side effects go through the Tool Gateway.** No connector, worker, or agent code sends, posts, submits, or modifies anything outside the system by itself. It creates a proposed action and waits for approval. Do not add a bypass, a "trusted" fast path, or an auto-approve default.
- **Never update or delete raw interactions.** The raw store is append-only. Corrections and re-processing write new records. Derived tables (normalized interactions, summaries, threads) must be rebuildable from the raw store.
- **Record every approval decision.** Approve, edit, and reject are all stored with the original proposal and, for edits, the final version.
- **Real data stays out of the repo.** This system holds the owner's private communications and other people's contact details. Use invented fixtures in tests and examples. Do not commit exports, screenshots, database dumps, or credentials.
