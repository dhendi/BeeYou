# BeeYou — Remaining Work Audit

**Date:** 28 November 2026
**Type:** Read-only audit. No source file, configuration, dependency, or deployment was modified. One process was started and left to fail (`npm run dev`) to reproduce a reported error; it wrote nothing.
**Supersedes nothing.** Continues from `08-codebase-audit.md` (27 Nov) and `07-decision-record.md` (26 Nov).
**Purpose:** a single, verified list of what still needs fixing, with the evidence checked in source today — not restated from earlier documents.

---

## 1. Verdict

Nine code-level items remain, of which **two are silent production failures that are already implemented in the wrong file**. Four items need a product or business decision before any code is written. The largest single risk is not in this list at all: **nothing is deployed**, so every fix since Round 2 exists only on this machine.

The most consequential correction to earlier documents in this audit: **I1 and I2 are not missing features.** Both handlers exist in `server.ts` (the local Express server) and were never ported to `src/workerApi.ts` (the deployed Cloudflare Worker). They are a port, not a build.

---

## 2. Method

Re-verified in source on this machine, item by item. Nothing was taken from a prior document without a fresh check.

| Check | Command-level evidence | Result |
|---|---|---|
| Web sandbox still fabricates success | read `nativePurchaseBridge.ts:245-259` | **Present** |
| Worker lacks `/api/family/recover-email` | no match in `src/workerApi.ts`; matched at `server.ts:3106` | **Absent in Worker, present in server.ts** |
| Worker lacks `POST /api/caregiver/event` | no match in `src/workerApi.ts`; matched at `server.ts:2774` | **Absent in Worker, present in server.ts** |
| Manual grant stub | read `subscriptionService.ts:458-466` | **Present** |
| Trial constant | `subscriptionService.ts:46` | **Present** |
| `web_stripe` label | `nativePurchaseBridge.ts:92`, `types/index.ts:1015` | **Present** |
| Version string not surfaced | `autoCacheBust.ts:11`; used at `:19` and `:33` only | **Confirmed** |
| Provider timeout guard | `authCore.ts:693`, applied at `:713` and `:762` | **Present** |
| RevenueCat started | `grep -rli revenuecat src/` → 0 files; `rc-webhook`/`subscription/sync` in `workerApi.ts` → 0 | **Not started** |
| `npm run dev` | executed, failed (see §4) | **Reproduced** |

---

## 3. Code-level items

Severity follows Document 2's scale: Critical / High / Medium / Low. "Effort" is S (under an hour), M (half a day), L (a day or more).

### R1 — Web purchase fabricates a successful order

| Field | Detail |
|---|---|
| **Severity** | **High** |
| **Prior ID** | S1 (08), §6.2 of the RevenueCat assessment |
| **Location** | `src/services/nativePurchaseBridge.ts:245-259` |
| **Behaviour** | When not on a native platform, `executeNativePurchase` falls through to a branch commented *"Fallback: Signed Sandbox purchase (for web browsers, previews & test devices)"* and returns `success: true` with a locally invented `ord_{timestamp}_{random}` id and a locally computed expiry (30 or 365 days). |
| **What happens next** | `executePurchase` posts that synthetic order to `/api/subscription/verify`, which rejects it. The user sees an error after the app has already reported success internally. The trial can never activate on web. |
| **Impact** | Every web visitor who starts a trial reaches a dead end. No entitlement is granted, so this is not an entitlement leak — it is a broken revenue path with a misleading success value in the client. |
| **Fix** | Either (a) make web explicitly non-purchasable and return a clear, honest message, or (b) integrate RevenueCat Web Billing. Option (a) is a few lines and removes the fabrication immediately. |
| **Blocked by** | Decision **D1**. |

### R2 — Backup-email recovery silently targets the wrong address

| Field | Detail |
|---|---|
| **Severity** | **High** (user-visible failure, silent) |
| **Prior ID** | I1 (08) |
| **Client call** | `src/services/auth/authSecurity.ts:143` — `POST /api/family/recover-email` with `{ lookupEmail }` |
| **Worker state** | `src/workerApi.ts` implements no such route. The nearest family routes are `/api/family/alert/`, `/api/family/message/`, `/api/family/state/`, `/api/family/members/`, `/api/family/auth/*`. |
| **Server state** | Fully implemented at `server.ts:3106` (validates the address, scans family state for a primary **or** backup match, returns `{ success, found, primaryEmail }`). A rate limiter is even registered for it at `server.ts:369`. |
| **Why it fails silently** | The call is wrapped in `try { … } catch {}` with an `if (res.ok)` guard at `:148`. On a 404 the branch is skipped, `targetEmail` stays as the typed address (`:138`), and the Firebase reset email is dispatched there. |
| **Impact** | A user who enters their **backup** address receives a reset link to the backup address rather than their primary account address, or no usable link at all — with no error message. The feature exists in the product's UI and does nothing on the deployed backend. |
| **Fix** | Port `server.ts:3106-…` into `workerApi.ts` as a `POST` route with the same response shape, then confirm the client's `data.found` contract matches. Roughly 30 lines plus a route registration. |
| **Note** | This is the counter-example to Document 1's "cannot verify" framing: the endpoint is not unimplemented, it is unimplemented *in the deployed file*. |

### R3 — Caregiver alert relay never reaches the server

| Field | Detail |
|---|---|
| **Severity** | **Medium** |
| **Prior ID** | I2 (08) |
| **Client call** | `src/services/caregiver/caregiverPeerChannel.ts:237` — `POST /api/caregiver/event`, 3.5 s abort timeout, `serverSent` flag set only on `res.ok` |
| **Worker state** | Only `GET /api/caregiver/events/:code` (SSE) at `workerApi.ts:4345`. No `POST /api/caregiver/event`. |
| **Server state** | Fully implemented at `server.ts:2774`: sanitises the pairing code, assigns `eventId`/`sentAt`, auto-syncs caregiver session state into the shared datastore, then relays. |
| **Why delivery still looks fine** | The function returns `fbSent \|\| serverSent \|\| webrtcSent` (`:251`). Firebase RTDB and WebRTC carry the alert, so caregivers still receive notices. |
| **Impact** | `serverSent` is permanently false: no server-side audit trail of alerts, and the server's session auto-sync never runs on the deployed build. The failure is invisible in the UI, which is why it survived several QA rounds. |
| **Fix** | Port `server.ts:2774-…` into `workerApi.ts`. This one is heavier than R2 because the handler touches caregiver session state, so confirm which storage helper it needs before porting. Effort **M**, not S. |

### R4 — No path can issue a manual, VIP, or lifetime entitlement

| Field | Detail |
|---|---|
| **Severity** | **Medium** |
| **Prior ID** | S3 (08) |
| **Location** | `src/services/subscriptionService.ts:458-466` |
| **Behaviour** | `grantCloudFamilySubscription` trims the code, then `console.warn('[Subscription] Direct client write blocked: cloud subscriptions require backend verification.')` and returns `false`. It is a deliberate stub. |
| **Consequence** | `getPermanentPremiumSubscription`/`isDemoLifetime` exist, but nothing can create the server-side record they depend on. A comped account, a reviewer, a beta tester, or a contest winner cannot be given premium access. Today the only non-paying premium path is the `BEE-DEMO` bypass. |
| **Fix** | A Worker endpoint (admin-authenticated) that writes a signed `by_ent_v1.` record, plus a minimal UI or CLI to call it. Effort **M**. |
| **Blocked by** | Decision **D4** — it may not be needed at all. |

### R5 — The 15-day trial is not a store construct

| Field | Detail |
|---|---|
| **Severity** | **High** (at cutover) |
| **Prior ID** | S2 (08), §6.3 of the RC assessment |
| **Location** | `src/services/subscriptionService.ts:46` — `export const DEFAULT_TRIAL_DAYS = 15` |
| **Behaviour** | Trial length and `trialEndDate` are computed locally. No introductory-offer check exists in client code, and `checkTrialOrIntroductoryPriceEligibility` is never called. |
| **Impact today** | Nothing — the trial cannot complete anyway (R1). |
| **Impact at RevenueCat cutover** | A trial exists under RevenueCat **only if the store products carry an introductory offer**. If the App Store and Play Console are not configured for a 15-day intro offer before the switch, migration silently deletes the trial. This is not fixable in code afterwards. |
| **Fix** | Configure a 15-day introductory offer on both stores during Phase 0 and verify eligibility in the client. No code change is needed now. |
| **Blocked by** | Decision **D2**. |

### R6 — `'web_stripe'` is a false provider label

| Field | Detail |
|---|---|
| **Severity** | Low |
| **Prior ID** | S6 (08) |
| **Location** | `src/services/nativePurchaseBridge.ts:88-93` (`return 'web_stripe'` at `:92`); union type at `src/types/index.ts:1015` |
| **Problem** | No Stripe integration exists anywhere in the repository. The label is written into purchase records and appears in diagnostics. |
| **Fix** | Rename to `'web'` (or `'none'`) and update the type. XS, but it touches the `StoreProvider` union, so grep all comparisons before changing. |

### R7 — The running build cannot be identified

| Field | Detail |
|---|---|
| **Severity** | Low (process), Medium for support |
| **Prior ID** | §7 standing gap (03), §5 (08) |
| **Location** | `src/utils/autoCacheBust.ts:11` — `APP_RELEASE_VERSION = 'v1.0.4-20261103'` |
| **Problem** | The constant exists and is used at `:19` and `:33` for cache invalidation only. It is never rendered. A user, a reviewer, or support cannot state which build they are on — and this project has two distinct builds circulating (live `v1.0.4` and an undeployed local one with nine fixes). |
| **Fix** | Render it in Settings (child and caregiver) and in the About/privacy surface. XS. |

---

## 4. R8 — Local development is broken on this machine

**Severity:** Medium (blocks all local work)
**Reproduced:** 28 November 2026, this machine.

```
$ npm run dev          # → tsx server.ts
◇ injected env (0) from .env
node:internal/child_process:458
    throw new ErrnoException(err, 'spawn');
Error: spawn EFTYPE
    at ChildProcess.spawn (node:internal/child_process:458:11)
    at Object.spawn (node:child_process:813:14)
    at Runtime.updateConfig (…/@cloudflare/vite-plugin/node_modules/miniflare/dist/src/index.js:117253:63)
  errno: -4028, code: 'EFTYPE', syscall: 'spawn'
Node.js v24.19.0
```

**Chain:** `server.ts:4852` dynamically imports `vite` for dev middlewares → `@cloudflare/vite-plugin` (Vite config) → its nested miniflare → miniflare spawns a child process → `spawn EFTYPE` on Windows/Node 24.19.

**Not the cause:** `workerd.exe` is present and complete (`node_modules/@cloudflare/workerd-windows-64/bin/workerd.exe`, 101 MB), so this is not a missing-binary or OneDrive-placeholder problem.

**Workarounds, in order of cost:**
1. Serve the built app for UI work: `npm run build` then `npx vite preview` (`dist/client`) — API calls 404 by design, which is the method all prior rounds used.
2. Disable the Cloudflare plugin in `vite.config.ts` for local UI sessions and re-enable for `wrangler dev`.
3. Align the miniflare/workerd/Node versions (pin Node 22, or upgrade `@cloudflare/vite-plugin`), which is the real fix and the only one worth keeping.

---

## 5. Verified but unproven — needs a device or an account

These are implemented and inspected; the audit cannot call them working.

| ID | Item | State | What would settle it |
|---|---|---|---|
| V1 | ME-03 provider timeout | `AUTH_POPUP_TIMEOUT_MS = 20000` at `authCore.ts:693`, applied to Google (`:713`) and Apple (`:762`); loading cleared on every branch | One device with a blocked or slow provider, so the guard fires |
| V2 | ME-06 provider hand-off to system browser | Hands off to Chrome, never returns; recorded as observed on emulator only | A physical device with Chrome configured |
| V3 | N1 demo password fix on Android | Shared TypeScript, verified on web only | Emulator run |
| V4 | HI-01b narrow-width layout on Android | Shared component code, measured on web | Emulator run |
| V5 | Registration end-to-end | Never exercised against live Firebase | Approval to create an account, or a staging project |
| V6 | Screen-reader pass (navigation + AAC board) | Never done | NVDA or TalkBack pass — largest untested risk for this user population |
| V7 | Account deletion | Never run; required by both stores for child-directed apps | Firebase emulator suite (`npm run test:deletion`) and a manual run |
| V8 | Password reset (R2 blocks the backup path) | Not run | Fix R2 first, then test primary and backup addresses |
| V9 | Routine creation, sensory tools, calm paint, wellbeing, caregiver Alerts/Reports/Resources, pairing, Android back button, iOS, two-device sync, hardware purchases | Not tested | Per `03-test-checklist.md` §3, journeys J1–J10 |

---

## 6. Deployment — the largest single gap

| Item | State |
|---|---|
| Live build | `v1.0.4-20261103` — predates **every** fix from Rounds 2, 3 and 4 |
| Live contact address | Still `contact@dhen.ca` on the privacy page; the corrected address exists only in local source and the packaged APK |
| Fixes deployed | **None** — AUD-01, HI-01, HI-01b, ME-04, ME-05, N1, N2, N3 are local only |
| Blocker | `wrangler login` has not been performed here |
| Consequence | Reviewer-facing behaviour on the live site is the behaviour the earlier audits described as broken. Any external review conducted now will re-report fixed defects. |

**This is the highest-value action available:** shipping the nine existing fixes removes most of the defect list from an external reviewer's view without any new code.

---

## 7. Decisions required before code

| ID | Decision | Why it blocks work | Default if unanswered |
|---|---|---|---|
| D1 | Web purchases — RevenueCat Web Billing, or explicitly non-purchasable? | R1's fix differs completely per option | Make web non-purchasable; it is honest and reversible |
| D2 | Will a 15-day introductory offer be configured on both stores? | Decides whether the trial survives RevenueCat at all | Assume it will not — the trial disappears |
| D3 | Do any live subscribers exist? | Determines whether a receipt-import migration is needed | Very likely none (web trial never completed, mobile unreleased) |
| D4 | Are manual VIP/lifetime grants needed? | Decides whether R4 is built at all | Skip R4 |
| D5 | RevenueCat entitlement name — `plus` or `premium`? | The Worker must map between them | `plus`, mapped to existing `premium` tier |
| D6 | How long does `/api/subscription/verify` stay live after cutover? | Determines the rollback window | One full billing cycle |
| D7 | Is the unreachable `'web_stripe'` label worth a breaking rename now? | R6 touches the `StoreProvider` union | Defer to the RevenueCat migration |

---

## 8. RevenueCat migration — not started

Verified: zero `revenuecat` references in `src/`, zero `/api/subscription/sync` or `/api/subscription/rc-webhook` routes in `workerApi.ts`, and `@capgo/native-purchases` still the only purchase SDK (`package.json:55`).

The plan in `docs/revenuecat-migration-assessment.md` stands unchanged. Two of its warnings remain the highest-risk items in this document:

1. **Do not relax the `by_ent_v1.` check.** The RTDB listener re-verifies the token and falls back to `basic` on failure; treating `CustomerInfo.entitlements.active` as truth would downgrade every paying user on the next sync.
2. **The trial does not carry over** (R5).

Phase 0 (store + RevenueCat configuration) is entirely blocked on D1–D6 and requires no code.

---

## 9. Closed — do not reopen

Confirmed present in source by `08-codebase-audit.md` and untouched since:

AUD-01 (trial → registration) · HI-01 (strip scroll) · HI-01b (narrow-width layout) · HI-02 (not reproducible) · ME-01 (not reproducible) · ME-02 (kept by design) · ME-04 (Apple message) · ME-05 (PIN copy corrected) · N1 (demo password) · N2 (dead CTA deleted) · N3 (overlay stacking).

Also: no TODO/FIXME/XXX/HACK in `src/`, no skipped tests, `tsc --noEmit` clean at the last run, no empty click handlers or dead anchors.

---

## 10. Suggested sequence

| Order | Work | Why now | Effort |
|---|---|---|---|
| 1 | **R2 + R3** — port the two existing Worker handlers | Silent failures become visible; the code already exists | S + M |
| 2 | **R7** — surface the build string | Makes every subsequent deployment verifiable | XS |
| 3 | **D1 → R1** — remove the fabricated web purchase | Ends a revenue dead end and a misleading success value | S |
| 4 | **Deploy** (`wrangler login`, `npm run deploy`) | Clears nine fixes from any external reviewer's view | S |
| 5 | **R8** — repair `npm run dev` | Unblocks all future local work | M |
| 6 | **V6** — screen-reader pass | Largest untested risk for the product's own audience | M |
| 7 | **D2–D6**, then RevenueCat Phase 0 | Schedule risk lives in store consoles, not code | — |
| 8 | **V5, V7, V9** | Close the untested journeys | L |

---

## 11. Confirmation

Read-only. No source file, configuration, dependency, or deployment was modified; no state was written. `npm run dev` was executed once and failed before writing anything. Only this document was created.

**Bottom line:** two live features are broken because their handlers live in the wrong file — `server.ts` instead of `src/workerApi.ts` — and one of them, backup-email recovery, misroutes password resets with no error. Fixing those is a port, not a build. Everything else on the list is either a decision, a store console, or a device that is not available here. And none of it reaches a user until the build is deployed.

*End of audit.*
