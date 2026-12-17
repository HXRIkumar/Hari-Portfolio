# ContentOps — a reviewable n8n content pipeline

Built by Hari K as a portfolio demonstration. **Real n8n orchestration; simulated vendor responses by default.** No client results, paid engagements or revenue claims are implied.

The project turns a brief into a validated draft, asks for a human decision when required, and marks approved content ready in a Notion-style calendar. It never posts to a social account.

## Start here

Prerequisite: Node.js 24 or later. The n8n dependency is pinned to 2.38.7 in the lockfile. The portfolio has a separate Node requirement; this is an independent project.

```sh
cd /Users/hari/contentops-n8n
npm ci
npm run setup
npm start
```

On this machine the install and setup are already done. Use `npm start` after stopping a previous run with Ctrl+C. Setup imports credentials and publishes the main and error workflows into this project's isolated n8n instance. **Run setup only while n8n is stopped; it replaces these three demo workflow definitions.** It does not use an existing global n8n instance.

- Dashboard: <http://127.0.0.1:5680>
- n8n editor: <http://127.0.0.1:5678>
- First editor visit: complete n8n's local owner-account setup yourself. Do not share the password in chat.
- Stop: Ctrl+C in the terminal running `npm start`.

The editor, gateway and databases remain on your machine. Leave them on loopback; do not expose either port through a public tunnel. The dashboard is a local development tool, not an authenticated public application.

## Your first 15-minute exercise

1. In the dashboard select **Human review**, change the topic to one you understand, and run the workflow.
2. Open **Review this draft**. Edit one sentence. Approve it and return to the dashboard. The request should become `ready` and retain your edit.
3. Run the **same request ID and same input** again. Find `duplicate suppressed` in the event record; there should not be another Notion card.
4. Generate a new ID, run another review, and **reject** it. Verify it never reaches `ready`.
5. Run **Temporary provider failure**. Inspect the two generation attempts: n8n retries the first failure, then completes.
6. Run **Provider stays unavailable** and **Malformed AI response**. Explain why neither is a successful delivery.

Automated test requests are hidden in the dashboard by default. Enable the checkbox to inspect them. Old failed-development test runs remain in the local database as history; they are not deleted or represented as successes.

## How it works

```text
Brief → validate → claim request → generate → validate draft → independent quality check
                                                                  ↓
                                           deterministic policy → draft card
                                                                  ↓
                                                   human review required?
                                                    /                  \
                                       register + notify           policy pass
                                               ↓                       |
                                     n8n Wait (persisted)               |
                                               ↓                       |
                                     read stored decision              |
                                        /             \                |
                                  approved       rejected/expired      |
                                        \             ↓                /
                                         final gate   close card      /
                                              ↓                      /
                                          mark ready ←───────────────
                                              ↓
                                      record + notify

Execution failure → separate published error workflow → recorded failure
```

The main export has **31 operational nodes**, plus one explanatory sticky note. Two companion workflows provide an error handler and an optional daily digest. The digest is intentionally **unpublished** so it does not silently schedule background work.

This is deliberately a **hybrid n8n + Node.js/SQLite implementation**, not a self-contained no-code template. n8n handles branching, bounded retries, the persistent Wait and error routing. The local service handles atomic request claims, provider adapters, review pages, durable decisions and side-effect receipts. The exported workflows require that service; importing JSON alone is not a complete installation.

Files to read in order:

1. `workflows/01-content-approval.json` — importable workflow (or inspect it in the editor).
2. `scripts/generate-workflows.mjs` — readable node definitions and connections.
3. `src/domain.mjs` — input/output schema checks and the final approval policy.
4. `src/store.mjs` — duplicate handling, decisions and the resume outbox.
5. `src/providers.mjs` — separate demo/live API adapters.
6. `src/server.mjs` — authenticated integration endpoints and the local UI.

Learn one boundary at a time: first explain the IF branches; then change the score threshold and test it; then inspect a retry; finally trace how an approval resumes the original execution. **Do not claim independent n8n proficiency until you can explain and modify these paths.** AI-assisted implementation is useful; understanding and testing the handoff is your responsibility.

## Verification

With the local services running in **demo** mode:

```sh
npm test
npm run test:e2e
```

The unit suite covers input validation, quality rules, approval/expiry and atomic duplicate claims. The integration suite runs real n8n executions and checks 12 scenarios: authentication, CSRF, bad briefs, auto-pass, duplicate suppression, conflicting IDs, approval with edits, rejection, transient retries, persistent failure/error workflow, malformed output and the final authorization gate.

`artifacts/e2e-report.json` is generated by the integration run and states its test scope. Passing these tests does **not** verify OpenAI output quality, real Notion schemas, Telegram delivery, multi-user access or cloud deployment. The 24-hour timeout is covered at the store-policy level, not by waiting 24 hours in the integration suite.

## Optional live sandbox: connect your own accounts

Keep demo mode until you have completed the exercises. Copy `.env.example` to `.env` locally, enter keys only in your editor, then set `CONTENTOPS_MODE=live`. Restart both processes. Live runs make billable LLM calls and write to the configured Notion workspace and Telegram chat; use a dedicated test database and private test chat.

For Notion, create a database/data source, share it with the integration, and add these exact properties:

| Property | Type | Values / use |
| --- | --- | --- |
| Name | Title | Draft title |
| Request ID | Rich text | Reconciliation key |
| Status | Select | Draft, Needs Review, Ready to Publish, Rejected, Expired |
| Channel | Select | linkedin, x, blog |
| Scheduled | Date | Optional API brief field |
| Approved copy | Rich text | Final human-edited text |

Use the **data source ID**, not an old database ID, for `NOTION_DATA_SOURCE_ID`. The adapter uses Notion API version `2025-09-03`. Initial draft blocks remain as an audit snapshot; **Approved copy** is the final copy to publish. Create a calendar view over Scheduled if you submit dates through the API. The dashboard does not yet schedule dates or generate a weekly campaign automatically.

For Telegram, create a bot with BotFather, start a chat with it, and put that test chat ID in `.env`. In this loopback build, review links work **only on the same computer**; a phone or remote client cannot use localhost links. A remote live review experience is a separate deployment step requiring authenticated HTTPS hosting, persistent storage, URL configuration and an access-control review. It is not solved by adding keys.

For OpenAI, use your own project API key and a model your account supports. The default adapter requests JSON from `gpt-4.1-mini`. Generation and editorial review are separate calls; a model score is not a factual accuracy guarantee.

## What is and is not guaranteed

- Reusing a request ID with identical input suppresses a second workflow side effect. Different input with that ID returns conflict. A failed request is not silently rerun: fix the cause, inspect existing effects, then use a new ID deliberately.
- GET on a review link never approves anything. Decisions use POST + CSRF, a random expiring capability token and a persisted single-use decision. The n8n resume hook also needs header authentication. Never share review URLs or `.runtime` publicly.
- Notion creation reconciles by Request ID before retry. This is a **single-instance** design; it is not a distributed exactly-once guarantee.
- Telegram can still duplicate after an ambiguous network failure (provider accepted a message but the response was lost). Known-success receipts prevent ordinary repeats; they cannot resolve every external API ambiguity.
- If the integration service is unavailable, both normal and error-handler calls can fail. Monitor n8n executions and the process logs; a dashboard is not a substitute for monitoring.
- No external publishing, multi-tenant login, role-based approvals, cloud HA, disaster recovery, weekly generation schedule or production SLA is claimed.

## Package for a prospective client

```sh
npm run package
```

This creates `artifacts/contentops-starter.tgz` from an explicit source allowlist: workflows, source, UI, tests, setup guide and lockfile. It excludes keys, databases, runtime logs, node_modules and owner-account data. Share the package and a short walkthrough, **not** your `.runtime` folder or local review links.

A truthful pitch: “I built an n8n content-approval demonstration with persistent human review, duplicate suppression, bounded retries and tested failure paths. I can show the execution trace and adapt a clearly scoped slice to your tools.” Do not describe it as several client projects or promise a hiring outcome.

For a small fixed-price job, agree on one trigger, one content type, one review channel, one destination, acceptance tests and a handoff. Larger budgets should reflect additional integrations, access rules, migration and deployment work—not node count. Quote only after validating access and scope; revenue and hiring are not guaranteed.

## References

- [n8n Wait and authenticated resume hooks](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.wait/)
- [n8n error workflows](https://docs.n8n.io/flow-logic/error-handling/)
- [Notion create-page API](https://developers.notion.com/reference/post-page)
- [Telegram Bot API](https://core.telegram.org/bots/api)
