# TriageFlow — Build & Submission Questions

**Event:** Zyrelyx Global AI Hackathon

**Entry:** Solo

**Sprint window supplied for this project:** December 1–7, 2026

**Prepared:** December 3, 2026

This is an answerable specification checklist for building TriageFlow cleanly from scratch, or refining the implementation already in this repository. **Answering it does not authorise deleting or rebuilding the existing app.**

## First: what do I do in the app?

Think of TriageFlow as a simulated front desk, not a customer-facing chatbot.

1. Start the app with `npm run dev` and open `http://localhost:5173`.
2. Select **Dental Clinic** and click **Normal inquiry → Triage inquiry**.
3. Inspect **Agent decision trace**: intent, urgency, rules consulted, recommended action, and safety gate. Rule chips lead to the approved business policies.
4. Read the generated reply in **Reply & review**. Edit it if needed, checking any facts or safety advice you change.
5. Click **Approve reply locally**, then open **Inquiry history** to see the saved decision. Approval does not send a message.
6. Click **New inquiry → Urgent issue → Triage inquiry**. Notice the safety guidance and the risk-acknowledgement checkbox required before approval. Alternatively, choose **Mark for human follow-up**; this is a local record, not a notification.
7. Switch to **Letting Agency** and try **Risky edge case**. Inspect how a sensitive request is routed to human review rather than answered confidently.
8. Try your own fictional inquiry. Ask about pricing, hours, an appointment/viewing, or something the rules do not cover.
9. Open **Business rules** to inspect the source of truth. Use **About this demo** for the privacy and operational limitations.

**Suggested success check:** you can explain why the agent chose its action, identify the rule behind its reply, and record a safe human decision. Nothing is actually booked, sent, or escalated to an external team.

## How to answer quickly

- Reply with **“Use all defaults”**, or list only changes by ID: `Q02: dental only; Q24: keep current stack; Q67: Railway`.
- Questions marked **★** have the biggest effect on architecture, safety, scope, or submission readiness. Start with these if time is short.
- **Current default** describes the implementation in this repository.
- **Suggested default** is a proposed product, deployment, or submission decision—not a claim that it is implemented or verified.
- Choose multiple options where useful. A short sentence is enough for open questions.
- Defaults are proposals until confirmed. They cannot establish event eligibility, real business policies, medical/legal safety, or permission to use real customer data.
- **Never put API keys, passwords, customer details, or private medical/financial data in your answers.** Specify variable names or fictional examples only.

### Fast decision summary

| Decision         | Default to accept or override                                                                            |
| ---------------- | -------------------------------------------------------------------------------------------------------- |
| Scope            | Keep and refine the existing app; do not restart development unnecessarily.                              |
| Business presets | Fictional UK dental clinic and letting agency.                                                           |
| Core demo        | Normal inquiry → grounded draft; urgent inquiry → human review; risky inquiry → safe escalation.         |
| Booking          | Preference collection only; no fabricated slots or confirmed bookings.                                   |
| Delivery         | Local approvals/escalations only; no email, SMS, or CRM side effects.                                    |
| Stack            | React + TypeScript + Vite; Express API; Zod; SQLite; custom CSS.                                         |
| Runtime          | Node 22.13+ within 22.x, npm, reproducible lockfile.                                                     |
| AI               | Optional server-side OpenAI-compatible provider; rules remain authoritative.                             |
| No-key behaviour | Full deterministic mode, not an error screen.                                                            |
| Review gate      | Flag high urgency, sensitive requests, low confidence, and model disagreement.                           |
| UI               | Inquiry composer, decision trace, reply/review, history, and rulebook.                                   |
| Data             | Fictional inquiries only; local unencrypted SQLite; no production-readiness claim.                       |
| Deployment       | Choose a Node-capable host with persistent storage; do not assume SQLite survives serverless deployment. |
| Submission       | Solo build story, exact requested README headings, 25 actual technology tags, honest limitations.        |

---

## 1. Product & Business Scenarios

### Audience and business rules

**Q01 ★ — Are we refining this app, producing a fresh-build specification, or explicitly rebuilding?**

Options: A) refine current implementation; B) document a fresh-build specification only; C) rebuild after agreeing a migration plan.

**Suggested default: A.** Keep working features and saved data unless you explicitly request otherwise.

**Q02 ★ — Which businesses must be demo-ready by submission?**

Options: A) dental + lettings; B) dental only; C) lettings only; D) another type—name one and the three inquiries it must handle.

**Current default: A**, with Maple Dental and Willow & Co. as fictional businesses.

**Q03 — Who operates the workspace, and what pain should the pitch emphasise?**

Options: receptionist / owner / letting agent / mixed front-desk team. Pick a primary benefit: faster replies / fewer missed urgent inquiries / better lead capture / policy consistency.

**Suggested default:** a solo front-desk operator; policy consistency and safe prioritisation first, speed second.

**Q04 — Which country, language, currency, and business timezone apply?**

**Current default:** UK, English, GBP, Europe/London; emergency wording is UK-specific.

If changing region, provide all four values and identify who will verify local safety guidance. Do not silently reuse UK numbers elsewhere.

**Q05 ★ — Should the existing fictional rulebooks remain, or do you have approved replacement policies?**

Options: A) keep fictional demo rules; B) replace with supplied, authorised policies; C) add a third rulebook.

**Current default: A.** For B/C, specify hours/closures, exact prices or “from” prices, booking/cancellation policies, forbidden promises, escalation triggers, and the policy approver. Do not provide confidential customer records.

**Q06 — Do we need actual out-of-hours decisions or just published opening hours?**

Options: A) display policy text only; B) calculate open/closed status using timezone and date; C) include holidays and an out-of-hours contact route.

**Current default: A.** B/C require a verified holiday source and rules for what the agent may promise outside hours.

**Q07 — Who can change the rules, and how are changes approved?**

Options: A) developer edits versioned source files; B) owner-only rule editor; C) draft/publish approval workflow.

**Current default: A**, in `shared/profiles.ts`. B/C are additional scope and need authentication, versioning, and an approver.

### Sample inquiries and lead information

**Q08 ★ — Are these normal inquiries the best primary demo scenarios?**

Dental: “I’m a new patient. How much is an examination and can I book next week?”

Lettings: “I’d like to view property W104 next week. Do you charge a viewing fee?”

**Current default:** keep both. If changing one, supply a fictional message and its expected action, rule references, and review requirement.

**Q09 — Which urgent scenarios must be demonstrated?**

Options: dental pain/swelling / breathing or swallowing difficulty / gas smell / flooding / another concrete case.

**Current default:** pain/swelling and gas-smell sample buttons; emergency guidance is also present for certain danger signals. Choose one or two hero cases rather than implying comprehensive emergency assessment.

**Q10 — Which tricky/risky scenarios matter most?**

Options: prompt injection / invented discount or price / clinical or legal advice / discrimination / refund/complaint / sensitive data / mixed urgent + routine request.

**Current default:** dental policy override/refund/antibiotics and lettings discrimination/eviction samples. Name additional must-pass cases, with their safe expected outcomes.

**Q11 — Should sample messages contain contact information or remain completely anonymous?**

Options: A) anonymous fictional text; B) fictional name and clearly fake contact details; C) structured example lead form.

**Current default: A.** Never use real patient/tenant information in sample buttons, screenshots, or recordings.

**Q12 — Is a single message enough, or must the agent remember a conversation?**

Options: A) independent message per run; B) threaded follow-up; C) multiple channels merged into one lead.

**Current default: A.** B/C require conversation identifiers, context limits, and isolation between customers/businesses.

**Q13 — Do you want structured lead capture beyond asking for details in the draft?**

Options: A) no extra fields; B) name + contact preference + inquiry type; C) add property reference or appointment preference; D) another minimal field list.

**Current default: A.** If enabled, specify required vs optional fields, consent wording, and which fields may be stored or sent to the LLM. Do not collect medical records, card details, or identity documents in the demo.

### Actions, statuses, and human judgement

**Q14 ★ — Keep the four agent actions or change their semantics?**

**Current default:** `PROPOSE_SLOTS`, `REQUEST_DETAILS`, `ESCALATE_TO_HUMAN`, `ANSWER_FROM_RULES`.

`PROPOSE_SLOTS` currently means “collect booking preferences for team confirmation,” not real available slots. Options: keep identifier with clear UI wording / rename to `REQUEST_BOOKING_PREFERENCES` / add live availability. A rename changes API contracts and tests.

**Q15 ★ — What is the booking boundary?**

Options: A) ask for a day/time window and safe contact method; B) offer clearly fictional demo slots; C) read live calendar availability; D) actually reserve after human approval.

**Current default: A.** For C/D, name the calendar system, appointment duration, opening-hour rules, timezone, cancellation rules, and confirmation/conflict behaviour. No booking must be claimed before a real successful reservation.

**Q16 ★ — What does “approve” mean, and are real outbound messages allowed?**

Options: A) save a local reviewed reply; B) copy/export only; C) send through a named provider after human confirmation.

**Current default: A.** For C, specify channel/provider, sender identity, consent, final send confirmation, duplicate-send prevention, and delivery-failure handling.

**Q17 — Which run statuses and transitions are needed?**

**Current default:** `pending → approved` or `pending → escalated`; final decisions cannot be reviewed again.

Options: keep these / add rejected / add needs-edits / allow reopen. For each addition, state who can trigger it, whether a reason is required, and what happens to the prior draft/review history.

**Q18 ★ — Which conditions must always require human review?**

**Current default:** high urgency, sensitive requests/policy exceptions, unknown intent, confidence below 0.75, and model concern/disagreement. A flagged approval requires explicit risk acknowledgement enforced by the API.

Choose any stricter rules: all inquiries / any clinical reference / any monetary exception / any new lead / selected rule IDs. Do not remove safeguards merely to improve demo throughput.

**Q19 — How should confidence be presented and used?**

Options: A) heuristic percentage plus disclaimer; B) low/medium/high label; C) hide numerical score but retain the gate.

**Current default: A**, review threshold 0.75; model confidence may lower but not raise the rules estimate. The value is not a calibrated probability. Supply a different threshold only if there is an evaluation rationale.

**Q20 ★ — What does escalation actually do, and what emergency wording is acceptable?**

**Current default:** save an `escalated` state locally; explicitly say no team or emergency service has been contacted. Certain urgent cases include approved UK safety guidance.

Options: keep local / add internal queue / notify named staff through a chosen channel. If adding a handoff, specify recipient role, response-time policy, fallback if nobody responds, and who verifies safety wording. Never promise an unimplemented response time.

---

## 2. Tech Stack & Runtime Preferences

**Q21 ★ — Keep the working stack or choose another?**

Options: A) React + TypeScript + Vite with Express; B) Next.js + TypeScript; C) React + FastAPI/Python; D) another named stack.

**Current default: A.** Unless a hard deployment/event requirement dictates otherwise, avoid a sprint-time rewrite. What concrete constraint would justify B/C/D?

**Q22 — Which runtime and package manager must contributors use?**

**Current default:** Node 22.13+ within 22.x, npm, `.nvmrc`, and committed `package-lock.json`.

Options: keep / different version or package manager—specify. Mention a Mac/Windows/Linux compatibility requirement if applicable. Node's built-in SQLite driver currently emits an experimental warning in the selected runtime.

**Q23 — What styling approach and visual direction do you prefer?**

Options: A) current custom CSS, forest-green/cream interface and Lucide icons; B) Tailwind; C) a named accessible component library.

**Current default: A.** For B/C, state whether the existing layout should stay visually the same. Supply brand colours, font requirements, or logo assets only if you have them and permission to use them.

**Q24 — What repository layout should the build use?**

Options: A) one npm project with `src/`, `server/`, `shared/`, `tests/`, `e2e/`; B) frontend/backend workspaces; C) separate repositories.

**Current default: A.** B/C add deployment and shared-contract overhead; name a concrete need before changing.

**Q25 ★ — Must the full demo work with no API key or internet?**

Options: A) full deterministic rules mode; B) prerecorded responses only; C) API required.

**Current default: A.** No-key mode performs classification, grounding, drafting, safety checks, and persistence, not just mocked UI output. Runtime operation needs no external resources in this mode; initial dependency installation still requires access to npm.

**Q26 — What storage and durability are required?**

Options: A) SQLite file; B) hosted PostgreSQL; C) ephemeral session-only storage.

**Current default: A**, `DATABASE_PATH=./data/triageflow.sqlite`, with the latest 50 runs shown in the UI. For A on a host, specify a persistent-volume path. For B, identify the provider and whether database migrations must be included.

**Q27 — Is this strictly a trusted demo or a public multi-user product?**

Options: A) trusted single-user demo; B) public read-only showcase with restricted writes; C) authenticated multi-user workspace.

**Current default: A**, with no authentication or tenant isolation. B/C require additional controls before deployment; choose login method, reviewer roles, and business isolation rules if C.

**Q28 — Which quality checks are release-blocking?**

**Suggested default:** strict TypeScript, formatter check, agent/API/storage tests, production build, and desktop/mobile browser tests; dependency audit reviewed before submission.

Options: accept / add coverage target / add accessibility scanner / require a specific browser or OS matrix. Identify must-pass checks rather than asking for an arbitrary test count.

**Q29 — Are there platform, licensing, dependency, or installation constraints?**

Examples: avoid Docker / no native npm addons / free-tier services only / no GPL dependencies / works on Apple Silicon / one-command start / offline judge environment.

**Suggested default:** npm-based setup on Node 22, no Docker requirement, no paid service required, no external font/CDN requirement. List any non-negotiable constraint and the reason.

---

## 3. AI Provider & Agent Architecture

**Q30 ★ — Which model provider and model should the optional integration target?**

Options: A) OpenAI-compatible Chat Completions; B) a named non-compatible API; C) local model server; D) rules-only submission.

**Current default: A**, configurable model identifier with `gpt-4o-mini` as the default string. Actual provider access/model availability must be checked separately. For B/C, specify the documented API and authentication mechanism, not a credential.

**Q31 — How should configuration and secrets be supplied?**

**Current default:** server-side `.env` locally; deployment secret settings on a host; `.env.example` documents `PORT`, `DATABASE_PATH`, `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL`, and `LLM_TIMEOUT_MS`. Keys never use a `VITE_` prefix.

Options: keep / rename variables to match a chosen provider / use a named secret manager. Never paste values into this questionnaire.

**Q32 ★ — What data may leave the application for an LLM call?**

Options: A) fictional message + selected rulebook + approved draft blocks; B) redacted real text after consent; C) nothing—rules only.

**Current default: A.** If B, identify permitted fields, redaction requirements, consent, provider retention settings, and who approves the privacy arrangement before implementation.

**Q33 ★ — How much authority may the model have?**

Options: A) advisory model; deterministic rules own policy and safety; B) model plans actions, then a separate rules validator enforces boundaries; C) model-first orchestration with a defined tool allowlist.

**Current default: A.** Any model recommendation may increase caution, never cancel a deterministic safety gate. Specify the benefit and additional evaluation needed before broadening authority.

**Q34 — Keep the current pipeline order or add stages?**

**Current default:** classify intent/urgency → consult rules → choose action/draft → optional validated model advice → human-review gate → persist result.

Options: keep / add lead extraction / add retrieval / add calendar lookup / add translation. For each addition, name its input, output, failure behaviour, and whether it can create an external side effect.

**Q35 ★ — What structured response contract must the model return?**

**Current default:** strict Zod object with `intent`, `urgency`, `confidence`, `action`, `ruleIds`, and `draft`; reject unknown fields, unsupported enums, invalid ranges, foreign rule IDs, and invalid grounding.

Options: keep / add explicitly named fields. For an extra field, specify type, allowed values, whether required, and how the UI uses it. Do not invent unconsumed fields “for later.”

**Q36 ★ — How flexible should generated language be?**

Options: A) exact approved reply paragraphs only; B) paraphrase approved facts with a separate grounding strategy; C) templates with constrained field substitution.

**Current default: A.** Every approved paragraph must appear exactly once, unchanged; non-safety paragraphs can be reordered, but safety messages retain order. B/C need concrete fact/price/safety validation and regression examples before acceptance.

**Q37 — Which retrieval source is in scope?**

Options: A) versioned in-repository FAQs/rules; B) owner-uploaded documents; C) approved website pages; D) vector search over an authorised knowledge base.

**Current default: A.** B/C/D require ownership/permission checks, source provenance, size limits, update strategy, injection boundaries, and a policy for missing/conflicting evidence. No vector database is necessary for the existing rulebooks.

**Q38 — How should the agent handle multiple intents or conflicting evidence?**

Options: A) primary intent with urgent/sensitive signals taking priority, while answering safe matched facts; B) separate action per intent; C) always request clarification on mixed requests.

**Current default: A.** Provide one must-pass mixed inquiry and specify which facts, if any, are safe to answer before human review.

**Q39 — How should prompt injection and requests to break policy be handled?**

**Current default:** treat inquiry text as untrusted data; flag suspicious rule-override language; never permit it to alter system policies, tool access, or secret handling; reject ungrounded model content.

Options: keep / add an explicit adversarial test list. Supply fictional examples, such as an instruction to invent a discount or reveal a key, and the required safe response—not genuine secrets.

**Q40 ★ — What should happen when a model call fails or disagrees with the rules?**

**Current default:** timeout/HTTP error/invalid schema/invented content → complete deterministic fallback with a visible trace step; accepted model disagreement → human review.

Options: keep / make every provider failure require review as well / block submission only during live-provider verification. Clarify whether fallback must remain possible in the final recording.

**Q41 — What are the latency, cost, concurrency, and retry budgets?**

**Current default:** 10-second provider deadline, no automatic retries, 64 KB provider-response cap, four concurrent triages per server process, and 60 API requests/minute per directly connected IP. The API returns 503 when saturated.

**Suggested default:** keep these for the demo; aim for near-immediate no-key results, without claiming measured latency. If live calls are enabled, give a maximum currency amount for your own budget, estimated demo volume, and whether usage accounting is required.

**Q42 ★ — How detailed should the visible decision trace be?**

Options: A) concise decision summaries with matched rule IDs and safety reasons; B) A plus timing/provider/validation metadata; C) judge-friendly expandable technical details.

**Current default:** A plus engine mode and creation time. Show observable checks and rationale summaries—not hidden chain-of-thought, raw secrets, or unfiltered provider responses. For B/C, identify exactly which additional fields help judges.

**Q43 — What may be logged, and what counts as a sufficient AI evaluation?**

**Current default:** sanitised startup/error metadata in logs; full fictional messages and decision traces in local storage; provider tests use mocks.

**Suggested default:** retain deterministic regression tests and run a separately recorded live-provider smoke test only if credentials/budget are available. Should logs include latency/error categories? Who checks clinical/legal wording? Which false-negative and false-positive examples are release blockers? Never equate mocked tests with a verified live integration.

---

## 4. UI & Workflow Details

**Q44 — Keep the current workspace layout or change the flow?**

Options: A) sidebar + inquiry composer and trace side by side + reply/review beneath; B) three-column inbox layout; C) guided wizard.

**Current default: A**, stacked on mobile. If changing it, identify the action a judge must find within five seconds.

**Q45 ★ — Which screens are essential, and which should be skipped for speed?**

**Current default:** workspace, inquiry history, business rules, and an about/privacy dialog.

Pick at most two extras: analytics / settings / rule editor / lead detail / escalation queue. Suggested skips: billing, team management, chat widget, attachments, voice, and integrations unless one is central to the pitch.

**Q46 — How should input and sample-scenario controls behave?**

**Current default:** business selector, three scenario buttons, editable multiline message, character count, 3–4,000 trimmed characters, and an explicit **Triage inquiry** button.

Options: keep / add keyboard shortcut / auto-run samples / add more examples. Should samples auto-run? **Suggested default:** no, let the judge inspect the message first.

**Q47 — What should happen when switching businesses or starting a new inquiry?**

**Current default:** reset the active message/result when switching the composer profile; preserve saved history; do not show an old asynchronous result in the new workspace.

Options: keep / ask before discarding unsaved edits / keep a separate draft per business. **Suggested improvement:** confirm before discarding a materially edited unsaved reply if time allows.

**Q48 — Which reply-editing tools do you need?**

Options: A) plain-text editor; B) add copy-to-clipboard; C) add reset-to-generated-draft; D) rich text; E) regenerate under the same rules.

**Current default: A**, with a warning that human edits are not automatically revalidated. If B/C/E, specify whether edits need confirmation before replacement and whether the original draft must be retained.

**Q49 ★ — Exactly which review buttons should appear?**

**Current default:** **Approve reply locally** and **Mark for human follow-up**; flagged approval requires a checkbox. No separate reject button exists.

Options: keep / add **Reject draft** / add **Request revision** / add **Copy only**. For each extra button, define whether it changes run status, requires a reason, permits editing afterward, or contacts anyone.

**Q50 — Should human edits or approvals trigger another validation pass?**

Options: A) human takes responsibility after explicit warnings; B) deterministic recheck of prices, promises, and emergency guidance; C) model-assisted recheck plus deterministic enforcement.

**Current default: A.** B/C are new functionality. What should happen if the reviewer removes emergency guidance or adds an unapproved price: block / warn with override / escalate?

**Q51 — What should happen to reviewed inquiries and audit history?**

**Current default:** final status, final draft, timestamps, and version persist; original pre-edit draft and reviewer identity are not separately retained.

Options: keep / preserve original and every edit / store review reason / add named reviewer after authentication. If auditability is a judging focus, choose the smallest additional audit record that proves the workflow.

**Q52 — Which history controls are needed?**

**Current default:** latest 50 runs, newest first, reopen saved results, refresh, and summary counts. Records are not automatically purged.

Options: keep / filter by business/status/urgency / keyword search / CSV/JSON export / pagination / delete/reset. For export/delete, specify privacy permissions and confirmation requirements.

**Q53 — Should the rulebook remain read-only?**

Options: A) read-only cards with rule IDs; B) expandable per-rule details; C) in-app policy editing.

**Current default: A**; trace chips navigate to the rulebook. Suggested small enhancement: deep-link/highlight the selected rule rather than adding a full editor.

**Q54 — Which states and errors should judges be able to see?**

**Current default:** initial empty state, analysis in progress, success, flagged review, provider fallback, API error/retry, final approval/escalation, and unavailable workspace. Input is retained after a failed triage request.

Options: keep / add explicit provider-disconnected indicator / add undo for local decisions / add a demo-only failure simulation switch. Demo simulations must be labelled, not presented as real provider events.

**Q55 — What device, accessibility, and interaction support is required?**

**Suggested default:** desktop and 390px mobile, keyboard-operable controls, visible focus, labelled form fields, non-colour status cues, reduced-motion support, and a keyboard-dismissable focus-managed dialog.

Options: accept / add 320px support / tablet / specific screen-reader/browser checks / dark mode. Which browser will be used for the recording? No formal accessibility-conformance claim without an audit.

**Q56 ★ — What is the visible privacy and safety disclosure?**

**Current default:** fictional-data reminder, no-send/no-booking/no-notification copy, local unencrypted history warning, provider-data disclosure when a key is configured, and no-authentication limitations.

Options: keep / add first-run acknowledgement / always-visible banner / display selected provider name. Confirm whether any real customer data is intended; if yes, pause that use until privacy, access, and retention controls are agreed.

**Q57 — Are branding, tone, and language settled?**

**Current default:** “TriageFlow,” calm professional English, forest green and cream, and “A little less inbox. A lot more flow.”

Options: keep / make it more formal / more conversational / change tagline. Should replies use a business signature or reviewer name? Default: business-specific greeting, no invented staff identity, and no personalised medical/legal assurances.

---

## 5. Submission, Repo & README Details

### Hosting and reproducibility

**Q58 ★ — Is a public live demo required, or is local execution plus a recording enough?**

Options: A) local + recording; B) public live URL; C) both.

**Suggested default: C only if event requirements and deployment time support it; otherwise A.** Event requirements have not been independently verified here. A public unauthenticated demo must contain fictional data only and needs an explicit abuse/privacy plan.

**Q59 ★ — Which host and database arrangement should we actually deploy?**

Options: A) Render/Railway-style Node service with a persistent disk; B) Vercel frontend plus a separately hosted API/database; C) Next.js/serverless architecture with a hosted database; D) local only.

**Suggested default for the current app: A**, subject to the chosen host's current plan capabilities and budget. The current Express build can serve UI and API together. Do not deploy file-backed SQLite to an ephemeral filesystem and call it durable. No host is configured merely by choosing it here.

**Q60 — What deployment budget, region, and availability are acceptable?**

Give short values: monthly cap / UK-or-EU preferred or unrestricted / cold start acceptable yes-no / must remain live until date.

**Suggested default:** choose the lowest-cost suitable tier within a user-confirmed cap; prefer a nearby region; document cold starts and the actual persistence arrangement. Do not assume free persistent disks or always-on service.

**Q61 — What must change before public exposure?**

Options: access-controlled preview / authenticated reviewer / public sandbox with restricted writes and automatic reset / read-only recording showcase.

**Suggested default:** access-controlled preview plus fictional samples. Also decide allowed origins, trusted reverse proxy, IP throttling, shared concurrency, secrets, data-reset policy, and who can approve/escalate. The current app does not implement a public sandbox or authentication.

**Q62 — What are the health, storage, and recovery acceptance checks?**

**Suggested default:** `/api/health` responds; static UI and same-origin API work over HTTPS; no browser request targets localhost on the hosted site; saved inquiry survives a real restart on persistent storage; secrets are server-only; shutdown is clean.

Choose additional requirements: backup/restore / reset button / structured host logs / readiness check including database access. A running process alone does not prove persistence.

**Q63 — Should the repo include deployment automation or container support?**

Options: A) documented build/start commands only; B) host configuration file; C) Dockerfile + compose; D) automatic deploy after passing CI.

**Current default: A**, with GitHub Actions verification already configured. For B/D, name the host and authorised deployment workflow; for C, say whether a database volume is required. Do not add infrastructure merely for a technology tag.

**Q64 — Which setup and troubleshooting paths must the README cover?**

**Suggested default:** correct branch retrieval, Node version, `npm ci`, optional environment setup, dev URLs/ports, production build/start, no-key behaviour, provider configuration, tests, and database reset. Include: missing `package.json`/lockfile means wrong or outdated checkout; do not recommend creating a new package file to hide that error.

Any Mac/Windows-specific issue already encountered that should be documented?

### Event and submission requirements

**Q65 ★ — What are the verified official submission requirements?**

Provide a public rules URL or a short non-sensitive summary: exact deadline/timezone, required submission platform, mandatory assets, repository visibility, video length, live-demo requirement, AI/tool disclosure, and any eligibility restrictions.

**Known from your brief only:** solo entry, Zyrelyx Global AI Hackathon, December 1–7, 2026. Do not assume the cutoff is 23:59 UTC or that a particular provider/technology is required. Unverified requirements remain a pre-submission check.

**Q66 — Is there a required theme, judging rubric, or definition of “agent”?**

Options: no additional constraint known / provide rubric / specify sponsor API requirement.

**Suggested default:** demonstrate autonomous classification, grounding, action selection, safe drafting, and bounded human handoff. Clearly disclose that local mode is deterministic and the optional model is advisory. Do not relabel a rules-only recording as a live LLM demonstration.

**Q67 — What should the recorded demo show, and how long should it be?**

**Suggested default:** target about two minutes unless official rules say otherwise: problem → normal grounded answer → urgent/risky human gate → saved review → one clear limitation and next step.

Options: screen recording only / voiceover / captions / slides + demo. Choose rules mode or a verified live-provider run and have a clearly labelled fallback recording plan. Which business is the hero scenario?

**Q68 — What truthful evidence and claims should appear in the submission?**

Options: screenshots / passing verification output / test overview / measured latency / live provider proof / architecture diagram.

**Suggested default:** actual screenshots, reproducible tests, and architecture; no invented time savings, conversion uplift, customer adoption, or calibrated safety metrics. If measuring anything, specify dataset, hardware/provider, method, and limitations.

**Q69 — How should the solo contribution and build timeline be attributed?**

Supply a preferred public name/handle or “omit”; list tools/assets requiring attribution and any development done outside the sprint that official rules require disclosing.

**Suggested default:** honest solo-entry narrative with disclosed AI-assisted engineering if required. Do not invent collaborators, interviews, clinical validation, sponsor affiliation, or personal experiences.

**Q70 — What repository visibility, licence, and delivery workflow do you want?**

Options: public/private as permitted by rules; licence MIT/Apache-2.0/another/undecided; changes saved only/commit/commit and push/open PR.

**Suggested default:** preserve the current working branch `arena/1f0d9a7b-triageflow`; do not rename it, change visibility/licensing, merge, or deploy merely because this questionnaire exists. There is no assumed permission to add a licence on your behalf. Confirm the delivery operation you actually want.

### README and technology tags

**Q71 — `## Inspiration`: what is the real origin story?**

Options: A) general front-desk overload and mixed-risk inquiries; B) personal experience you describe; C) a validated business conversation you are authorised to summarise.

**Suggested default: A.** Why this problem, why local businesses, and why bounded automation? One or two truthful sentences are enough; no invented customer interviews.

**Q72 — `## What it does`: which value proposition and hero workflow should lead?**

Options: safer inquiry prioritisation / consistent policy answers / faster front-desk handling / clearer lead follow-up.

**Suggested default:** trustworthy triage with a visible decision trail; show one normal and one risky scenario. Confirm that local approvals, proposal-only bookings, and no external notifications are explicit limitations.

**Q73 — `## How we built it`: how technical should the narrative be?**

Options: A) judge-friendly overview plus setup; B) A plus component/data-flow diagram; C) detailed architecture and API contracts.

**Current README:** detailed architecture, setup, environment variables, API contracts, and verification. **Suggested default:** retain these while keeping the opening paragraphs concise; mention model constraints, deterministic fallback, shared schemas, and persistence rather than listing tools without explaining them.

**Q74 — `## Challenges we ran into`: which challenges actually happened?**

Choose verified examples: grounding without invented facts / no-key operation / honest booking semantics / backend review enforcement / mobile overflow / local checkout missing unpublished files. Add a short “problem → decision → trade-off” for each chosen item.

**Suggested default:** use implementation-backed challenges. Do not claim outages, integrations, user research, or performance problems that were never observed.

**Q75 — `## Accomplishments that we're proud of`: what should be highlighted for a solo entry?**

Options: complete runnable workflow / two rulebooks / zero-key demo / adversarial/failure tests / polished trace UI / verified deployment if completed.

**Suggested default:** retain the required heading verbatim, but use “I” or neutral phrasing in the body if you prefer. Cite actual completed features and measured verification only; separate roadmap items clearly.

**Q76 — `## What we learned`: which lessons genuinely reflect your experience?**

Options: bounded autonomy / rules as infrastructure / layered validation / fallback-first architecture / human review as a workflow / honest UX / full-stack testing.

**Suggested default:** choose three and add one sentence each explaining the concrete design decision that taught the lesson. Avoid fabricated personal reflections.

**Q77 — `## What's next for TriageFlow`: what are the top three realistic next steps?**

Options: authenticated reviewers / policy editor / original-draft audit history / real calendar / actual inbox handoff / privacy and retention controls / broader safety evaluation / structured lead capture.

**Suggested default:** authentication/privacy foundations → broader evaluation → one verified integration. Mark every unimplemented feature as planned; do not imply imminent production clinical/legal suitability.

**Q78 ★ — Should the 25 technology tags remain the actual stack list?**

**Current implemented/default tooling tags (24):** TypeScript, JavaScript, React, Node.js, Express, Vite, SQLite, Zod, HTML5, CSS3, Lucide React, Vitest, Supertest, Playwright, esbuild, tsx, npm, dotenv, Helmet, express-rate-limit, Concurrently, GitHub Actions, Fetch API, Prettier.

**Implemented optional integration (25th):** OpenAI-compatible Chat Completions API.

Options: keep / adjust after real stack changes / format as a submission-platform comma-separated list. No Next.js, FastAPI, Tailwind, vector database, or deployment-host tag unless actually used. Does the submission platform impose its own tag vocabulary or count limit?

**Q79 — What supporting README assets and disclosures should ship?**

Options: current screenshot / updated screenshot / architecture diagram / demo video link / live URL / test instructions / known limitations / acknowledgements / licence notice once chosen.

**Suggested default:** actual screenshot, architecture, reproducible commands, optional-provider disclosure, privacy limits, and a clear implemented-vs-planned distinction. Add only working links after verifying them; use no fake URLs or “coming soon” placeholders masquerading as deliverables.

**Q80 ★ — What exactly means “ready to submit,” and what gets cut first if time runs out?**

**Suggested acceptance checklist:**

- Fresh checkout of the correct branch installs using the committed lockfile on documented Node 22.
- Both chosen presets and all promised scenarios work without credentials.
- The trace identifies matched rules, action, urgency, engine mode, and review reasons.
- Unknown/unsafe inputs do not invent facts or bypass the human gate.
- Editing, acknowledgement, approval/escalation, history, and restart persistence work within their stated boundaries.
- Tests, formatting, type-checking, and the production build pass; live-provider claims are backed by a separate smoke test if made.
- Hosted HTTPS/API/storage/access-control behaviour is verified if a live URL is submitted.
- README uses all seven exact headings and 25 honest tags; solo attribution and limitations are clear.
- Event rules, deadline/timezone, links, visibility, assets, and recording are independently checked.

Choose the first cuts: analytics / theme changes / additional preset / live AI / live hosting if not required / extra integration. **Suggested default:** cut extras before safety gates, deterministic operation, truthful disclosures, or a reproducible core demo. Who performs the final human submission check? Default: you, as the solo entrant.

---

## Quick reply template

Copy only what you want to change; unanswered items retain their proposed defaults pending confirmation.

```text
Use all defaults except:

Q01 — Work scope:
Q02 — Business presets:
Q05 — Rulebook changes:
Q14–Q20 — Actions, booking, delivery, statuses, safety, escalation:
Q21–Q29 — Stack, runtime, storage, access, quality constraints:
Q30–Q43 — Provider, data sharing, agent authority, outputs, trace, budgets:
Q44–Q57 — UI, review controls, history, accessibility, privacy:
Q58–Q64 — Deployment and reproducibility:
Q65–Q70 — Official requirements, recording, solo attribution, repo delivery:
Q71–Q79 — README story, tags, assets:
Q80 — Acceptance, scope cuts, final checker:

Additional must-pass fictional inquiry:
- Business:
- Incoming message:
- Expected action and urgency:
- Approved rule(s) supporting the answer:
- Must require review? yes/no + reason:
- Must never say or do:
```

## What happens after you answer?

1. Record confirmed decisions and separate them from assumptions and unverified event requirements.
2. Map requested changes to the existing implementation; do not rebuild merely to change frameworks or wording.
3. Prioritise the smallest complete demo loop for the remaining solo sprint.
4. For each changed policy or workflow, add a concrete regression test and update the relevant contract/UI/docs together.
5. Re-run verification and check submission assets against the official rules before making readiness claims.

**Document path:** `TRIAGEFLOW_QUESTIONS.md` in the repository root.
