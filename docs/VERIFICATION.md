# TriageFlow — Verification Report

**Run date:** December 3, 2026 (UTC)

**Environment:** Linux sandbox, Node v22.22.3, npm 10.9.8, headless Chromium

**Working branch:** `arena/1f0d9a7b-triageflow`

## Result

After a clean `npm ci`, the final application checks passed: strict TypeScript, formatting, **72 unit/agent/API/client tests**, production build, documentation/asset validation, dependency audit, and **22 browser tests**. No tests were skipped in these runs.

The browser suite ran against the actual compiled Express server and built React assets in rules mode, not a mocked UI. Each test uses an isolated temporary SQLite database and fresh server. Rate and concurrency guards remain enabled. Provider-specific tests use mocked responses; these results do not establish live LLM access or production readiness.

## Fixes applied

### 1. Cross-business stale message and late-result race

Two added browser regressions failed before the fix:

- Switching from Dental to Lettings through the rulebook retained the Dental inquiry in the composer.
- Switching while a Dental request was in flight could display the completed Dental result under the Lettings profile.

**Cause:** the rulebook selector changed only the profile and selected result; it did not clear other inquiry state or invalidate the request generation.

**Fix:** route both profile selectors through the same reset operation. The rulebook retains its current view while message, draft, acknowledgement, notices, and active result are cleared, and earlier responses cannot overwrite the new workspace. Both regressions now pass.

### 2. Unsupported JSON charset returned 500

An added API test using `application/json; charset=iso-8859-1` reproduced a 500 response.

**Cause:** the JSON parser's expected unsupported-encoding error reached the generic internal-error handler.

**Fix:** map known unsupported charset/encoding errors to a sanitised **415** JSON response. The regression now passes without exposing parser internals.

### 3. Failed provider response bodies were left open

An added stream-cancellation test failed before the fix.

**Cause:** non-success provider HTTP responses triggered fallback without consuming or cancelling the body.

**Fix:** cancel failed response bodies before fallback, without reading or logging their untrusted payload. The regression now verifies that cancellation occurs.

### 4. Unhelpful errors from HTML proxy responses

**Cause:** the browser API client assumed every HTTP response was JSON, so a reverse-proxy HTML error page produced a parsing error instead of a clear retry message.

**Fix:** show a safe status-based error for malformed error responses and a reload instruction for malformed successful responses. Added client tests and a browser retry test confirm that raw diagnostic HTML is not shown and the inquiry remains available for retry.

## Coverage strengthened

- Directly exercised the app's **429** limit after 60 successful requests, including `Retry-After`.
- Retained verification that a fifth overlapping triage returns **503**, and capacity recovers after calls finish.
- Tested malformed review bodies, invalid versions/actions, blank or oversized drafts, and incorrectly typed acknowledgement.
- Retained checks for **400**, **409**, **413**, **415**, **422**, stale/repeated reviews, JSON-only writes, and cross-site-write rejection.
- Added model range/enum/extra-field failures, duplicate paragraphs, forbidden safety-paragraph reordering, valid non-safety reordering, empty bodies, and failed-body cancellation.
- Tested **normal, urgent, and risky samples for both Maple Dental and Willow & Co. on desktop and at 390px**: 12 scenario combinations.
- Verified human draft editing, local approval, risk acknowledgement, direct-API acknowledgement bypass rejection, local escalation, rulebook navigation, history, and reload persistence.
- Restarted a real production server using the same database, reloaded the browser, and confirmed the reviewed draft and final status survived.
- Checked horizontal overflow on every scenario combination, not only one mobile result.
- Tested unknown custom inquiries, JSON and HTML API-failure recovery, dialog keyboard dismissal/focus restoration, and late-result isolation.
- Requested actual production HTML, JavaScript, and CSS; checked successful status, non-empty bodies, and correct content types. An unknown API route returns JSON 404.
- Added a repeatable documentation checker for local links/heading anchors, required source/setup paths, documented npm scripts, the seven requested README headings, exactly 25 tags, and PNG integrity.

## Exact final commands and results

These commands were actually run in this workspace after the fixes and a clean dependency installation:

| Command                | Result                                                                                                                        |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `npm ci`               | Passed; 198 packages installed, 199 audited.                                                                                  |
| `npm run typecheck`    | Passed, no TypeScript errors.                                                                                                 |
| `npm run format:check` | Passed, all matched files formatted.                                                                                          |
| `npm test`             | Passed: 40 agent + 28 API/storage + 4 client tests = **72**.                                                                  |
| `npm run build`        | Passed; compiled React assets and bundled Express server produced.                                                            |
| `npm run check:docs`   | Passed; local documentation paths/anchors, source/setup references, commands, required headings/tags, and screenshot checked. |
| `npm audit`            | Passed; **0 known vulnerabilities** reported by the registry at verification time.                                            |
| `git diff --check`     | Passed; no whitespace errors.                                                                                                 |

The exact sandbox browser command was:

```bash
LD_LIBRARY_PATH=/tmp/triageflow-browser-libs/lib E2E_CHROMIUM_PATH=/tmp/chromium npm run test:e2e
```

**Result: 22 passed**, no skipped or failing browser tests. The run used an existing Chromium executable and its Linux shared libraries; a fresh Playwright browser/dependency download was not needed and was not claimed. Those `/tmp` paths are sandbox-specific, not Mac setup instructions. The project normally uses Playwright-managed Chromium when no executable override is set.

`npm run verify` was also run successfully after the report/documentation updates. The development server was restarted with `npm run dev`; a Node Fetch/assert smoke check confirmed HTTP 200 for Vite HTML and the same-origin `/api/health` proxy, with rules mode active.

The original suite initially passed 49 unit/API tests and four browser tests. Newly added regressions exposed the issues above before fixes were applied. Successful final results therefore do **not** mean everything passed on the first attempt.

## Documentation and asset checks

- The README's local Markdown links resolve, including [Devpost copy](DEVPOST.md) and the [workspace screenshot](workspace.png).
- `.env.example`, the npm manifest/lockfile, Node-version file, and documented source/setup paths exist.
- The screenshot is a valid **1440 × 1442 PNG**: signature, chunk boundaries, CRCs, compressed image data, and expected pixel payload were checked—not merely file existence.
- Generated/runtime paths such as the optional `.env`, `dist/`, and database files are not promised as committed source files. The build and browser runs verified compiled assets and temporary runtime database creation.
- Provider URLs, production-host URLs, official event rules, and Devpost submission status are not established by a local link check.

## Remaining risks and manual checks

1. **Submission cutoff:** the user supplied **7 December 2026 at 05:00 GMT (UTC)**. Independently confirm that time, the event's submission rules, video length, visibility, required links, and solo/AI-assistance disclosures. This run did not verify official event rules or submit anything to Devpost.
2. **Mac and browser smoke check:** automated checks ran on Linux Chromium, not macOS/Safari/Firefox. On the recording Mac, pull the correct branch, use documented Node 22, install from the lockfile, and visually check zoom, legibility, scrolling, and audio/captions in the actual recording setup.
3. **Live AI is unverified:** optional provider success/failure behaviour is exercised with mocks. A real credential, provider compatibility, model access, billing, and outbound access need a separately authorised live smoke test before claiming a live LLM demonstration. Never paste credentials into chat or commit `.env`.
4. **Public deployment is unverified:** no production-host deployment or hosted persistence claim was tested. Before publishing, configure access control, proxy/rate limits, HTTPS and secrets, and durable storage. This demo has no authentication and stores local data unencrypted; use fictional messages only.
5. **Safety remains heuristic:** keyword matching may miss or overflag risk. Business policies are fictional, confidence is not calibrated, and human-edited drafts are not re-grounded. This is not clinical or legal advice.
6. **Local actions only:** no email/SMS is sent, no calendar booking is made, and no external team or emergency service is notified. Keep these boundaries clear in the recording and Devpost copy.
7. **Before recording:** rehearse one grounded routine response, one urgent escalation, and one risky request; check visible rule IDs and acknowledgement; use fictional data and ensure the chosen history/screenshots contain no sensitive information.

## Relevant files

- [README and setup](../README.md)
- [Devpost text and disclosures](DEVPOST.md)
- [Build/submission questionnaire](../TRIAGEFLOW_QUESTIONS.md)
