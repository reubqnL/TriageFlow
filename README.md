# TriageFlow

**Autonomous small-business inquiry triage with rule-checked replies, deterministic fallback, and human-in-the-loop escalation.**

Built for the **Zyrelyx Global AI Hackathon · December 1–7, 2026**.

**TriageFlow** is a customer-inquiry and lead-triage agent for small local businesses—built around approved business rules as its source of truth and human review as a hard safety gate.

Its pipeline—**Understand → Ground → Decide → Draft → Gate → Review**—classifies intent and urgency, checks approved rules, chooses an action, drafts a grounded reply, and requires human review for flagged cases. It runs immediately without an API key using a deterministic engine, with an optional validated OpenAI-compatible integration and SQLite-backed review history.

[Devpost tagline, elevator pitch, and demo disclosures](docs/DEVPOST.md).

![TriageFlow workspace showing a grounded dental inquiry, decision trace, and human review controls](docs/workspace.png)

> **Scope:** a complete, single-user local/demo application—not a production inbox, clinical adviser, legal adviser, or live booking service. The business profiles are fictional. Approvals and escalations are saved locally; nothing is sent to a customer or external team.

## Inspiration

Small businesses do not have small inboxes. A dental receptionist may be answering a pricing question while a patient reports swelling. A letting agent may be arranging viewings when a tenant reports a gas leak. Routine inquiries and high-stakes requests arrive through the same door, but they should not follow the same path.

TriageFlow is built around a simple idea: **automate the repetitive parts without automating away responsibility.** An agent should know the business’s approved policies, recognise when it does not know enough, and make escalation a first-class outcome—not an afterthought.

The goal is not an impressive chatbot that can answer anything. It is a careful front desk that knows what it is allowed to answer.

## What it does

### One workspace, two business presets

- **Maple Dental — Dental Clinic:** approved examination and hygiene pricing, opening hours, appointment-request policies, clinical-safety rules, and privacy boundaries.
- **Willow & Co. — Letting Agency:** viewing and application-fee policies, property-specific pricing boundaries, opening hours, viewing requests, property emergencies, and fairness rules.
- Switch profiles and try **normal**, **urgent**, or **risky** sample inquiries—or enter a custom message of up to 4,000 characters.
- Browse every approved rule, with stable rule IDs linking decisions back to their source.

### A multi-step, inspectable agent

| Stage      | Behaviour                                                                                                                  |
| ---------- | -------------------------------------------------------------------------------------------------------------------------- |
| Understand | Classify booking, pricing, hours, policy, urgent, or unknown intent; estimate urgency and heuristic confidence.            |
| Ground     | Match approved business rules. Never invent a price, policy, rent amount, or appointment time.                             |
| Decide     | Choose `PROPOSE_SLOTS`, `REQUEST_DETAILS`, `ESCALATE_TO_HUMAN`, or `ANSWER_FROM_RULES`.                                    |
| Draft      | Assemble a clear, grounded reply with appropriate safety guidance and rule references.                                     |
| Gate       | Require explicit human risk acknowledgement for urgent, sensitive, ambiguous, low-confidence, or model-disagreement cases. |
| Review     | Edit the draft and approve it locally, or mark it for human follow-up.                                                     |

**Booking semantics:** `PROPOSE_SLOTS` is the action identifier for a booking handoff. Because no calendar is connected, the implemented behaviour requests a preferred day/time window and contact method. It does **not** generate available slots, reserve appointments, or promise availability.

### Rules first. Model optional.

- **No key:** the full pipeline runs deterministically on the server. No inquiry is sent to an LLM.
- **Key configured:** an OpenAI-compatible Chat Completions provider can advise on classification, risk, and draft composition.
- Model responses must pass **Zod schema validation**, use only known rule IDs, and contain **every approved reply paragraph exactly once, unchanged**. Safety-message order cannot change.
- The model may increase caution but cannot lower rule-based safeguards. Disagreement routes the case to human review.
- Timeouts, network errors, rate limits, malformed output, unsupported provider responses, oversized responses, and invented content all fall back to the complete deterministic result.

### A decision trail, not a black box

The responsive UI displays intent, urgency, confidence, rule checks, the recommended action, provider/fallback mode, an editable draft, and review controls. SQLite retains inquiries and their final review state across restarts. The history view shows the latest 50 inquiries, and optimistic version checks prevent conflicting or repeated reviews.

## How we built it

### Architecture

```text
React + TypeScript UI
        │ same-origin /api requests
        ▼
Express API → Zod boundary validation
        │
        ▼
Deterministic classification + approved business rules
        │
        ├── No credentials → grounded local draft
        │
        └── Optional HTTPS LLM → bounded call → schema + grounding checks
                                    │ invalid/unavailable
                                    └── deterministic fallback
        │
        ▼
Human-review gate → decision trace → SQLite
        │
        ▼
Human edits / risk acknowledgement / local approval or escalation
```

**Stack:** React, TypeScript, Vite, Express, Zod, and Node.js’s built-in SQLite driver. Custom CSS and Lucide icons provide the interface without a component-framework dependency. Vitest and Supertest test the orchestration and HTTP contracts; Playwright exercises desktop and mobile workflows. GitHub Actions runs verification and browser tests.

### Architectural assumptions

1. **UK demo businesses:** GBP pricing, Europe/London opening-hour descriptions, and UK emergency contact guidance. Opening hours are policy text, not a calendar engine; no live bank-holiday or availability lookup is performed.
2. **Single trusted operator:** no sign-in, tenant isolation, or reviewer identity verification. Review endpoints represent an operator’s explicit decision, not an authenticated clinical sign-off.
3. **No external side effects:** no email/SMS delivery, CRM handoff, actual emergency notification, payment, or calendar reservation.
4. **Constrained generation:** model expressiveness is deliberately limited. It can reorder approved non-safety paragraphs, not paraphrase or introduce new facts. The deterministic engine remains usable on its own.
5. **Conservative heuristics:** confidence is a rules-based estimate, not a calibrated probability. English-language keyword matching may miss or overflag cases, including negation, spelling variants, and nuanced requests.
6. **Human edits are authoritative:** edited drafts are stored as supplied after length validation; they are not automatically re-grounded. Reviewers must check any changes, especially emergency instructions.
7. **Persistent local storage:** messages and final drafts are stored unencrypted in SQLite. Only the latest 50 appear in the UI; older records remain in the database. Do not enter real personal, financial, or medical information.

### Quick start

**Prerequisites:** Node.js **22.13+ within the 22.x release line**, and npm. Node’s SQLite module is experimental in this release line; a startup warning is expected.

For an existing clone, retrieve the implementation branch first (stop if Git reports local changes):

```bash
git fetch origin &&
git switch arena/1f0d9a7b-triageflow &&
git pull --ff-only origin arena/1f0d9a7b-triageflow
```

Then install and start:

```bash
npm ci && npm run dev
```

The `.env` file is optional in rules mode. To configure the LLM, copy `.env.example` to `.env` without overwriting an existing configuration, then edit it before starting the server.

Open **http://localhost:5173**. Vite proxies `/api` to the backend on port **3001**. Both servers bind to `0.0.0.0` for hosted previews. Browser code uses relative API paths, never a hardcoded backend host. The development host allowlist supports localhost and `*.e2b.app` previews.

**A key is not required.** Start with the three sample messages for each business profile.

### Optional LLM configuration

Edit the server-only `.env` file:

```dotenv
OPENAI_API_KEY=your-provider-key
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
LLM_TIMEOUT_MS=10000
```

Use a model/provider supporting `/chat/completions`, JSON-object response formatting, and the configured generation parameters. Provider compatibility and access to a particular model are not guaranteed. Unsupported responses safely fall back to rules mode.

The selected inquiry, approved business rules, and reply paragraphs are sent to the configured provider when a key is present. Obtain appropriate consent before using any real data. Credentials remain on the server and are never included in client bundles or stored runs. The provider URL is operator-controlled configuration, must use HTTPS, and is not accepted from customer requests.

| Variable          | Default                     | Purpose                                                              |
| ----------------- | --------------------------- | -------------------------------------------------------------------- |
| `PORT`            | `3001`                      | Backend/listener port. Keep this at 3001 for the default Vite proxy. |
| `DATABASE_PATH`   | `./data/triageflow.sqlite`  | Local SQLite file; parent directories are created on startup.        |
| `OPENAI_API_KEY`  | unset                       | Enables the optional provider. Empty/unset means local rules mode.   |
| `OPENAI_BASE_URL` | `https://api.openai.com/v1` | HTTPS OpenAI-compatible API root.                                    |
| `OPENAI_MODEL`    | `gpt-4o-mini`               | Model identifier sent to the provider.                               |
| `LLM_TIMEOUT_MS`  | `10000`                     | Per-call timeout, validated between 500 and 30,000 ms.               |

### Production build, local execution

```bash
npm run build
npm start
```

Open **http://localhost:3001**. Express serves both the compiled UI and API from one origin. Changing `PORT` works here without changing the client.

“Production build” describes optimised assets, **not production operational readiness**. Do not expose this unauthenticated demo to untrusted users. A hosted preview is still a publicly reachable service unless the hosting platform restricts it.

### Verification

[Verification report: checks run, bugs fixed, and remaining manual checks](docs/VERIFICATION.md).

```bash
npm run typecheck       # strict TypeScript checks
npm test                # agent and HTTP/storage tests
npm run build           # client and server production build
npm run verify          # types, formatting, unit/API tests, build, documentation checks
npm run format:check    # consistent source/document formatting
npm run check:docs      # local links/anchors, setup/source paths, PNG integrity, tags
npm audit               # dependency advisory check

# Browser workflows: build first, then install Chromium once
npx playwright install --with-deps chromium
npm run test:e2e
```

Each browser test starts an isolated production server on port 4173, forces rules mode, and uses a temporary SQLite database that is removed afterward. The suite exercises all three samples for both businesses on desktop and at 390px, draft editing, local approval/escalation, risk acknowledgement, history/rules views, custom input, API-error recovery, profile-switch races, and persistence across reload and an actual server restart. Production rate/concurrency limits remain enabled; tests do not reuse or modify your demo database. `E2E_CHROMIUM_PATH` optionally selects an existing Chromium executable for constrained environments; otherwise Playwright uses its managed browser.

Tests cover missing credentials, both presets and all samples, emergency advice, unknown intent, fixed pricing, no invented slots, model schema failures, fabricated prices, duplicated/reordered safety paragraphs, cross-profile rule IDs, timeout/network failure, HTTP failure and body cleanup, oversized responses, validation, JSON/content-type/charset errors, risk acknowledgement, conflicting reviews, HTTP 429/503 guards, and SQLite restart durability. Provider responses are mocked; no paid/live LLM call is needed for verification.

### A two-minute demo

1. Choose **Dental Clinic → Normal inquiry → Triage inquiry**. See the approved £65 examination price and the appointment-request policy in the trace.
2. Edit the reply and select **Approve reply locally**. Open history and reload to see the saved decision.
3. Start a new inquiry and select **Urgent issue**. The agent provides safety guidance and requires risk acknowledgement before approval; alternatively mark it for follow-up.
4. Switch to **Letting Agency → Risky edge case**. A discrimination/legal-policy request routes to human review instead of a fabricated answer.
5. Open **Business rules** to inspect the exact policies behind each decision.

### API contracts

| Method  | Endpoint               | Purpose                                                 |
| ------- | ---------------------- | ------------------------------------------------------- |
| `GET`   | `/api/health`          | Health and configured engine mode.                      |
| `GET`   | `/api/profiles`        | Approved business profiles, rules, and sample messages. |
| `GET`   | `/api/runs`            | Latest 50 saved inquiries, newest first.                |
| `POST`  | `/api/triage`          | Validate, analyse, draft, and persist an inquiry.       |
| `PATCH` | `/api/runs/:id/review` | Record approval or escalation of a pending inquiry.     |

```bash
curl http://localhost:3001/api/triage \
  -H 'Content-Type: application/json' \
  -d '{"profileId":"dental","message":"What does a new-patient examination cost?"}'
```

A review body contains `version` (from the run), `decision` (`approve` or `escalate`), `draft` (10–6,000 characters), and `acknowledgeRisk` (must be `true` for approval of flagged runs). Only pending runs can be reviewed. Version mismatches/repeated reviews return **409**; unacknowledged risk returns **422**. Invalid input returns **400**, oversized requests **413**, unsupported write content types **415**, request throttling **429**, and a saturated agent **503** with a `Retry-After` header.

### Repository map

```text
src/
  App.tsx                 Workspace state, API orchestration, history/rules views
  components/             Inquiry composer, trace, review, navigation, about dialog
  api.ts                  Same-origin client with timeout/error handling
  styles.css              Responsive custom design system
shared/
  schema.ts               Shared contracts and Zod request/provider validators
  profiles.ts             Versioned fictional business policies and samples
server/
  agent.ts                Deterministic pipeline + constrained optional LLM
  app.ts                  Express routes, security middleware, error boundary
  store.ts                Parameterised SQLite persistence + optimistic updates
  index.ts                Validated environment configuration and lifecycle
tests/                    Agent, API, and storage tests
e2e/                      Playwright desktop/mobile workflows and isolated server fixture
scripts/check-docs.mjs    Documentation paths, anchors, commands, tags, and PNG validation
.github/workflows/        Continuous verification
```

### Security, privacy, and operational limits

- JSON-only write routes, cross-site write checks, Helmet headers, a 24 KB request-body limit, bounded input/output sizes, a four-triage concurrency limit, request throttling, and parameterised SQL reduce common demo risks. These are not a replacement for authentication or a complete CSRF deployment strategy.
- The provider call has a strict timeout and a 64 KB streamed-response limit. Failures do not expose provider error bodies, credentials, or raw inquiries in application logs.
- Application logs contain startup mode and sanitised incident IDs/error kinds, not message bodies. The UI trace explains rule decisions; it is not a claim to reveal a model’s private reasoning.
- Default throttling is 60 API requests per minute per directly connected IP. The app deliberately does not trust arbitrary forwarded IP headers. A trusted reverse-proxy deployment needs explicit proxy/rate-limit configuration.
- Stop the server and remove the selected SQLite database and any adjacent `-wal`/`-shm` files to erase local demo history. Keep database backups and deployment logs in mind when handling retention.
- Safety guidance is fictional demo-policy content, not personalised clinical/legal advice. The system does not assess protected-characteristic eligibility, diagnose conditions, prescribe treatment, or contact emergency services.

## Challenges we ran into

**Being useful without inventing facts.** A fluent answer is not necessarily a correct business answer. Stable rule IDs, approved response paragraphs, and server-side grounding checks make policy authority explicit. The trade-off is less expressive model drafting in exchange for predictable behaviour.

**Making fallback a real operating mode.** A missing key, provider failure, or invalid JSON should not break the demo—or remove a safety check. The deterministic pipeline produces a complete result before an optional model is consulted, so fallback is an actual finished path rather than an apology message.

**Representing booking honestly.** Without a live calendar, “proposed slots” can easily become imaginary availability. TriageFlow collects a preference and clearly states that a team member must confirm the appointment or viewing.

**Keeping the human gate on the server.** A disabled button is not a safety boundary. The API enforces risk acknowledgement, pending-only transitions, and version checks even if a client bypasses the UI.

**Making the trace work on a small screen.** Desktop and mobile browser tests exercise the same workflow, including checking for horizontal overflow at 390px. The interface stacks the inquiry, trace, and reply without hiding the review decision.

## Accomplishments that we're proud of

- A runnable frontend, API, agent, shared schemas, and persistent database built from an empty repository.
- Two meaningfully different local-business rulebooks, each with normal, urgent, and policy-sensitive examples.
- A useful zero-credential demo with an implemented, optional LLM path—not a demo that stops at “add your API key.”
- Explainable rule references and a conservative human-review gate that the model cannot disable.
- Guardrails against invented pricing, fabricated availability, prompt-override requests, unsafe advice, and conflicting reviews.
- Editable drafts, locally recorded approvals/escalations, and restart-persistent inquiry history.
- Automated agent/API/storage tests, desktop/mobile browser workflows, and a reproducible production build.
- Explicit product limits: the interface never claims to have sent a reply, booked a slot, or notified a human when it has not.

## What we learned

- **Autonomy is more useful when its boundaries are visible.** A clear handoff can be a better result than another confident paragraph.
- **Business rules are product infrastructure.** Grounding works best when policies are small, explicit, versioned, and inspectable—not hidden inside a giant prompt.
- **A reliable fallback is part of the architecture.** It should produce the same typed decision object and user experience as the online path.
- **Validation has layers.** Correct JSON is only the beginning; safe generation also needs rule-reference checks, content grounding, and state-transition invariants.
- **Human-in-the-loop is a workflow, not a badge.** Review must include context, editable text, explicit acknowledgement, and a durable final state.
- **Honest UX matters.** “Marked for follow-up locally” and “no appointment has been booked” are essential product statements, not fine print.

## What's next for TriageFlow

The following are **planned, not implemented**:

1. Authentication, role-based reviewer permissions, tenant isolation, and a named reviewer audit history.
2. A business-owner rule editor with policy approvals, version snapshots, and effective dates.
3. Verified calendar integration with timezone-aware live availability, conflict checks, and explicit booking confirmation.
4. Real email/SMS/CRM handoffs with consent, idempotency, retries, delivery status, and a human escalation queue.
5. A broader safety-evaluation set: misspellings, negation, multilingual inquiries, adversarial inputs, and fairness checks.
6. Validated structured lead fields, consent-aware contact capture, and reliable out-of-hours handling.
7. Encryption, configurable retention/deletion, access controls, and privacy review before any real customer data is used.
8. Stronger operational controls: distributed concurrency limits, provider budgets, metrics, alerting, and deployment-specific abuse protection.

## Technology tags — 25

**Implemented and used in the default application, tooling, or verification:**

1. `TypeScript`
2. `JavaScript`
3. `React`
4. `Node.js`
5. `Express`
6. `Vite`
7. `SQLite`
8. `Zod`
9. `HTML5`
10. `CSS3`
11. `Lucide React`
12. `Vitest`
13. `Supertest`
14. `Playwright`
15. `esbuild`
16. `tsx`
17. `npm`
18. `dotenv`
19. `Helmet`
20. `express-rate-limit`
21. `Concurrently`
22. `GitHub Actions`
23. `Fetch API`
24. `Prettier`

**Implemented optional integration; requires operator configuration:**

25. `OpenAI-compatible Chat Completions API`

No planned-only technology is counted in these 25 tags. Live provider access is optional and is not required by the test suite.
