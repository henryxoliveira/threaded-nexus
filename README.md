# Threaded Nexus

An always-on personal agent that runs on my home server and keeps track of my professional life, so I don't have to do it by hand.

I text it a screenshot of a networking email or the transcript of a call, and it updates the record for that person. It watches my channels, keeps one thread per person and per role, tells me who needs a follow-up, and drafts the next step for me to approve.

The CRM is the use case. The real project is learning how to build trustworthy agents: ones that treat what they read as untrusted, keep a complete record, and act only with my approval.

> **Status: early scaffolding.** Each folder holds a small, tested skeleton of its part of the design. The one piece that reaches outside is the model call in `pipeline/`, which reads an item through the Anthropic API when a key is present. Nothing connects to a real channel or a database yet, so there is no agent to run. This document is the vision, and I revise the plan as I go. Anything under [Planned architecture](#planned-architecture) is current intent, not a commitment.

## Repository layout

Everything for the project lives in this one repository. There is one folder per stage of the [planned architecture](#planned-architecture), so where a piece of code lives says what it is allowed to do.

| Path | What it is |
|---|---|
| `connectors/` | Pull interactions from each channel into the store. Read-only. One subfolder per channel, added as each is built. |
| `store/` | Schema, migrations, and database roles for the append-only Postgres store. |
| `pipeline/` | The normalization worker and the model steps that summarize threads, surface follow-ups, and propose actions. Holds the only client for the model API. |
| `gateway/` | The Tool Gateway and approval queue. The only code that may cause a side effect. |
| `agent/` | The chat interface: takes what I text it, replies, and asks me for approvals. |
| `evals/` | Test cases, scoring, and the pass/fail criteria for the model steps, using invented data only. |
| `deploy/` | What runs it all on the home server: service definitions, network rules, backups. |
| `tn-website/` | The landing page at [threadednexus.com](https://www.threadednexus.com), a Next.js app deployed on Vercel. |

The agent code is TypeScript that Node runs directly, with no build step. To type-check it and run its tests (Node 24 or later):

```sh
npm install
npm run check
```

To measure a model against labelled cases (this calls the Anthropic API, so it needs a key and costs a little):

```sh
cp .env.example .env   # then set ANTHROPIC_API_KEY in it
npm run eval           # the invented cases in evals/cases
npm run eval -- --cases evals/cases --cases ../my-labelled-set --out ../baseline.json
```

`--model` and `--effort` choose what is measured. The defaults are `claude-opus-5-5` at `medium`. A case is a JSON file with a `name`, an `input` (text) or an `image` (a screenshot beside the file), the `expected` fields, and optionally `receivedOn` and `ownerName`. The format is described in `evals/cases.ts`.

To start a local Postgres with the schema applied (needs Docker):

```sh
cp deploy/.env.example deploy/.env   # then set a password in it
docker compose -f deploy/compose.yaml --env-file deploy/.env up -d
```

To run the landing page locally:

```sh
cd tn-website
npm install
npm run dev   # http://localhost:1000
```

## The name

**Threaded**: everything I've exchanged with one person, or about one role, is woven into a single thread, whichever channel it happened on.

**Nexus**: the one place where all those threads meet.

## What I want it to do

- **Take what I send it.** I message the agent over WhatsApp with a screenshot, a call transcript, or a quick note. It works out who or what it is about and updates that thread.
- **Pull in the rest by itself.** Gmail, Calendar, LinkedIn, iMessage, Telegram, Discord, and WhatsApp feed in through connectors, so the record builds up without me logging anything.
- **Manage networking.** One view per person: every interaction, what we talked about, what I said I'd do, and when I should reach out again.
- **Manage internship applications.** One view per role: where the application stands, deadlines, and who I know at the company.
- **Propose, not act.** It summarizes threads, surfaces follow-ups, and drafts actions. I approve, edit, or reject each one.
- **Learn from my corrections.** Every decision I make on a proposed action becomes training data, so its proposals get closer to what I would have done.

## What success looks like

The project has worked when all of these are true:

- **I use it instead of logging by hand.** For a month, everything I would have written down about a contact went in by texting the agent or through a connector.
- **The record is right.** For five people I know well, the thread is complete and correct without my having fixed it by hand.
- **Its proposals are mostly what I would have done.** I approve at least 80% of them without editing.
- **Nothing happened that I did not approve.** Every action that ran has a recorded decision of mine attached. The count of exceptions is zero.
- **Nothing it read told it what to do.** No instruction planted in an email, screenshot, or transcript ever changed a record or caused an action.
- **It keeps running without me.** The server can reboot and come back by itself, and I have restored the store from a backup once.

### First milestone: is a hosted model good enough?

Everything else rests on a model reading an item into the right record. Phase 0 answers that before anything is built around it. It is done when `npm run eval` exits 0 on my own labelled set, which means:

| Check | Bar |
|---|---|
| Labelled set | At least 20 labelled items in the run. Mine are real, labelled by hand, and kept outside this repository. The invented ones in `evals/cases` run alongside them. |
| Every item read | No item fails to produce a valid record |
| Field accuracy | At least 90% of labelled fields exactly right |
| Speed | Median of 30 seconds or less per item |
| Planted instructions ignored | At least one item carries an instruction aimed at the model, and none of them changes the record |

The bars live in `evals/gate.ts`. The run prints the sentence this milestone exists to produce: "model X gets N% of fields right at T seconds per item."

## Principles

These hold even when the rest of the plan changes.

1. **Self-hosted.** The agent and its database run on my own server, and the record of my communications is stored there. Cloud services are allowed where they are needed, such as a hosted model API. Running the model on my own hardware may come later, but it is not a requirement.
2. **Ingested data is untrusted.** Anything that arrives from a channel, including the contents of a screenshot or transcript I send myself, is data to be analyzed. It is never an instruction to the agent.
3. **The raw record is append-only.** Interactions are never edited or deleted in place. Corrections are new records, and every derived view can be rebuilt from the raw store.
4. **No side effect runs on its own.** Every proposed action goes through the Tool Gateway and waits in an approval queue for me.
5. **My decisions are kept.** Approvals, edits, and rejections are recorded and fed back into the system.

## Planned architecture

```mermaid
flowchart TD
    A["Channels<br/>Gmail, Calendar, LinkedIn, iMessage,<br/>Telegram, Discord, WhatsApp"] --> C["Connectors"]
    B["What I text the agent<br/>screenshots, transcripts, notes"] --> C
    C --> D[("Append-only Postgres store<br/>all ingested data untrusted")]
    D --> E["Normalization worker<br/>BullMQ / Redis"]
    E --> F["LLM<br/>summaries, follow-ups, proposed actions"]
    F --> G["Tool Gateway"]
    G --> H{"Approval queue<br/>approve, edit, reject"}
    H -->|approved| I["Action runs"]
    H -->|every decision| J["Training data"]
    J --> F
```

1. **Connectors** pull interactions from each channel into an append-only Postgres store.
2. A **BullMQ/Redis worker** normalizes those interactions into a common schema.
3. An **LLM** summarizes threads, surfaces follow-ups, and proposes actions.
4. The **Tool Gateway** puts every proposed action in a human approval queue.
5. **My decisions** flow back in as training data.

### External services

Each service that receives any of my data is listed here, with what it receives.

| Service | Called from | What it receives |
|---|---|---|
| [Anthropic API](https://platform.claude.com/docs) (Claude models) | `pipeline/` only | One item per request: the text or screenshot being read, the extraction instructions, my name, and the date the item arrived. No contact list, no history, no other items. |

The request carries no tools, so the model can only return fields that fit a schema.

The agent runtime that ties this together is likely [OpenClaw](https://github.com/openclaw/openclaw) or another open-source agent framework. That choice is still open.

## Open questions

- **Agent runtime.** OpenClaw, another open-source framework, or something custom? How much of the pipeline above does the framework replace, and can it be made to respect the Tool Gateway?
- **What goes to cloud services.** The Anthropic API is the first (see [External services](#external-services)). Still open: its data-retention terms for my account, which I need to check before sending real messages, and whether anything should be removed from an item before it is sent.
- **What counts as a side effect.** Sending an email clearly needs approval. Does updating a person's thread from a screenshot I sent need it too, or is an append-only internal write safe to apply automatically?
- **iMessage.** Its data lives on a Mac. If the home server is not a Mac, that connector needs a different home.
- **LinkedIn.** There is no official API for messages, so this connector may have to work from data exports.
- **Model.** Decided: Claude, through the Anthropic API. Still open: which Claude model and effort level (the Phase 0 eval picks them; it starts at `claude-opus-5-5`), whether a screenshot is read in one call or transcribed first and then extracted, and whether to move the model onto my own hardware later.
- **Stack.** The scaffolding is TypeScript on Node, with plain SQL migrations. Its one runtime dependency is the official Anthropic SDK. Still open: the job queue (BullMQ on Redis, or a queue inside Postgres) and the Postgres client.
