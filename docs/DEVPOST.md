# TriageFlow — Devpost Submission Copy

## Tagline (Short Summary)

Autonomous small-business inquiry triage with rule-checked replies, deterministic fallback, and human-in-the-loop escalation.

## Elevator Pitch / Project Description

**TriageFlow** is a customer-inquiry and lead-triage agent for small local businesses—built around approved business rules as its source of truth and human review as a hard safety gate.

Small businesses handle routine questions, urgent issues, and high-risk requests in the same inbox, where guessing an answer or auto-replying to an edge case can create real harm. TriageFlow runs a multi-step pipeline (**Understand → Ground → Decide → Draft → Gate → Review**) across fictional **Maple Dental** and **Willow & Co. (Letting Agency)** presets, classifying intent and urgency, matching approved rules with rule IDs, choosing an action (`PROPOSE_SLOTS`, `REQUEST_DETAILS`, `ESCALATE_TO_HUMAN`, or `ANSWER_FROM_RULES`), and requiring explicit risk acknowledgement or human escalation on sensitive, urgent, or low-confidence cases.

It works out of the box with no API key using a deterministic engine, and optionally supports an OpenAI-compatible Chat Completions provider guarded by Zod schema validation, strict grounding checks, timeout/size limits, and automatic deterministic fallback. Inquiries and review states persist locally in SQLite with optimistic version checks.

### Demo Scope & Safety Disclosure

This is a single-user demo using fictional business policies. Booking actions collect preferences for team confirmation, not live slots or reservations. Approvals and escalations are local records: no customer reply is sent and no external team or emergency service is notified. Risk acknowledgement is enforced by the server, but reviewers are not authenticated. Safety detection is heuristic and may miss risks; this is not a clinical or legal adviser. Human-edited drafts are not automatically revalidated against business rules.

The optional provider integration is implemented and tested with mocked responses and failure cases; live provider access has not been verified in this build session. Use fictional inquiry data only.

## Supporting Material

- [Full README and seven project-story sections](../README.md)
- [Workspace screenshot](workspace.png)
- [25 technology tags, separated by default stack and optional integration](../README.md#technology-tags--25)
- [Build and submission decision questionnaire](../TRIAGEFLOW_QUESTIONS.md)
