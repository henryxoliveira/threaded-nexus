# Threaded Nexus

An always-on personal agent that runs on my home server and keeps track of my professional life, so I don't have to do it by hand.

I text it a screenshot of a networking email or the transcript of a call, and it updates the record for that person. It watches my channels, keeps one thread per person and per role, tells me who needs a follow-up, and drafts the next step for me to approve.

The CRM is the use case. The real project is learning how to build trustworthy agents that run entirely locally, with no cloud dependency and no sensitive communications leaving my machine.

> **Status: early scaffolding.** Each folder holds a small, tested skeleton of its part of the design. Nothing connects to a real channel, a database, or a model yet, so there is no agent to run. This document is the vision, and I revise the plan as I go. Anything under [Planned architecture](#planned-architecture) is current intent, not a commitment.

## Repository layout

Everything for the project lives in this one repository. There is one folder per stage of the [planned architecture](#planned-architecture), so where a piece of code lives says what it is allowed to do.

| Path | What it is |
|---|---|
| `connectors/` | Pull interactions from each channel into the store. Read-only. One subfolder per channel, added as each is built. |
| `store/` | Schema, migrations, and database roles for the append-only Postgres store. |
| `pipeline/` | The normalization worker and the local-model steps that summarize threads, surface follow-ups, and propose actions. |
| `gateway/` | The Tool Gateway and approval queue. The only code that may cause a side effect. |
| `agent/` | The chat interface: takes what I text it, replies, and asks me for approvals. |
| `evals/` | Test cases and scoring for the model steps, using invented data only. |
| `deploy/` | What runs it all on the home server: service definitions, network rules, backups. |
| `tn-website/` | The landing page at [threadednexus.com](https://www.threadednexus.com), a Next.js app deployed on Vercel. |

The agent code is TypeScript that Node runs directly, with no build step. To type-check it and run its tests (Node 24 or later):

```sh
npm install
npm run check
```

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

## Principles

These hold even when the rest of the plan changes.

1. **Local only.** Storage and inference run on my own hardware. No sensitive communication is sent to a cloud service.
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
    E --> F["Local LLM<br/>summaries, follow-ups, proposed actions"]
    F --> G["Tool Gateway"]
    G --> H{"Approval queue<br/>approve, edit, reject"}
    H -->|approved| I["Action runs"]
    H -->|every decision| J["Training data"]
    J --> F
```

1. **Connectors** pull interactions from each channel into an append-only Postgres store.
2. A **BullMQ/Redis worker** normalizes those interactions into a common schema.
3. A **local LLM** summarizes threads, surfaces follow-ups, and proposes actions.
4. The **Tool Gateway** puts every proposed action in a human approval queue.
5. **My decisions** flow back in as training data.

The agent runtime that ties this together is likely [OpenClaw](https://github.com/openclaw/openclaw) or another open-source agent framework. That choice is still open.

## Open questions

- **Agent runtime.** OpenClaw, another open-source framework, or something custom? How much of the pipeline above does the framework replace, and can it be made to respect the Tool Gateway?
- **WhatsApp versus "local only".** Messages I send the agent over WhatsApp pass through Meta's infrastructure. I need to decide exactly where the local-only boundary sits: storage and inference clearly inside it, the transport for my own messages possibly outside it.
- **What counts as a side effect.** Sending an email clearly needs approval. Does updating a person's thread from a screenshot I sent need it too, or is an append-only internal write safe to apply automatically?
- **iMessage.** Its data lives on a Mac. If the home server is not a Mac, that connector needs a different home.
- **LinkedIn.** There is no official API for messages, so this connector may have to work from data exports.
- **Local model and hardware.** Which model, on what hardware, and what reads the screenshots (OCR or a vision model)?
- **Stack.** The scaffolding is TypeScript on Node, with plain SQL migrations. Still open: the job queue (BullMQ on Redis, or a queue inside Postgres), the Postgres client, and the local model server.
