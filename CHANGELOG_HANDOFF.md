# BeeYou — Change Log (Handoff)

Chronological record of the QA and implementation work. Every entry states what was wrong, what changed, which files were touched, and how it was verified.

Rounds 1–4 are summarised in `AUDIT/05-final-qa-report.md` and `AUDIT/06-round4-qa-report.md`; this document covers the work from Round 5 onward, which is what the current code reflects.

---

## Round 5 — subscription and integration fixes

### R1 — Web purchases fabricated a successful order

**Wrong:** `executeNativePurchase` fell through to a "signed sandbox" branch on web that returned `success: true` with a locally invented `ord_{timestamp}_{random}` id and a computed expiry. The server rejected that order, so the user saw an error after the app had already reported success internally. The trial could never activate on web.

**Changed:** the branch now returns `{ success: false, errorCode: 'STORE_UNAVAILABLE' }` with a user-facing message. No order id is produced.

**Files:** `src/services/nativePurchaseBridge.ts`

**Verified:** direct invocation returns `success:false`, `STORE_UNAVAILABLE`, `hasOrderId:false`. P5-01 in `test:part5` was updated to assert the honest failure rather than the fabrication.

---

### R2 — Backup-email recovery silently misrouted resets

**Wrong:** the client called `POST /api/family/recover-email`, which existed only in `server.ts` (the Express dev server). The deployed Worker returned 404, the client's `if (res.ok)` guard skipped, and the reset was sent to whatever address the user typed — including a backup address that may not be a Firebase account.

**Changed:** the route was ported into `workerApi.ts`, plus a `/beeyou/backupEmailIndex/{emailKey}` node written whenever family state saves a `backupEmail`, so a backup address can be resolved to the primary.

**Files:** `src/workerApi.ts`

**Verified:** four cases against a mocked RTDB — primary hit, backup hit resolving to primary, unknown, malformed.

**Later revised in Round 8** for enumeration resistance; see below.

---

### R3 — Caregiver event relay never reached the server

**Wrong:** `POST /api/caregiver/event` existed only in `server.ts`. The Worker returned 404, `serverSent` stayed false, and alerts relied entirely on Firebase and WebRTC fallbacks with no server-side record.

**Changed:** ported into `workerApi.ts` with authentication, family authorization, pairing-code validation, event stamping, and relay to `/beeyou/events/{code}/latest`.

**Files:** `src/workerApi.ts`

**Verified:** unauthenticated → 401, invalid code → 400, heartbeat → 200 with the event stored.

**Later extended in Round 7** to mirror session state.

---

### R6 — `web_stripe` was a false provider label

**Wrong:** `getStoreProvider()` returned `'web_stripe'` although no Stripe integration exists anywhere.

**Changed:** returns `'web'`. `'web_stripe'` remains in the `StoreProvider` union as a legacy value so stored records still type-check.

**Files:** `src/services/nativePurchaseBridge.ts`, `src/types/index.ts`

**Verified:** bridge reports `provider: web`.

---

### R7 — The running build could not be identified

**Wrong:** `APP_RELEASE_VERSION` existed but was used only for cache invalidation. Neither users nor support could state which build was running, while two distinct builds were circulating.

**Changed:** the version renders at the foot of the child **Me** tab and the caregiver **Settings** tab.

**Files:** `src/components/MeView.tsx`, `src/components/caregiver/CaregiverMainApp.tsx`

**Verified:** `Version v1.0.4-20261103` present in both surfaces on the built app.

---

## Round 6 — tooling and test integrity

### `npm run dev` crashed on Windows

**Wrong:** `server.ts` starts Vite in middleware mode; `vite.config.ts` unconditionally registered the Cloudflare plugin, which spawns `workerd` and failed with `spawn EFTYPE`. Local development was impossible.

**Changed:** `server.ts` sets `BEEYOU_EXPRESS_DEV=1` before importing Vite; `vite.config.ts` skips `cloudflare()` when that flag is set. Build and `wrangler dev` are unaffected.

**Files:** `server.ts`, `vite.config.ts`

**Verified:** server starts, `GET /` → 200, headless render shows onboarding.

### Backend suite failed on a missing ETag

**Wrong:** `Valid store verification grants Premium` failed with `claim_persistence_failed`. The anti-replay claim requires an `ETag` from the RTDB read; the test mock never returned one.

**Changed:** the mock's GET now returns an `ETag` header. No application code changed.

**Files:** `scripts/test-backend-architecture-and-api.ts`

**Verified:** 145/146 → **146/146**.

---

## Round 7 — caregiver session nodes and AAC tap targets

### Caregiver relay wrote the wrong nodes

**Wrong:** the Round 5 relay wrote `/beeyou/families/{code}` but not `/beeyou/sessions/{code}`. `/api/caregiver/poll/{code}` reads the session node, so a relayed alert would never reach a caregiver device using polling — exactly the fallback path when the Firebase listener fails.

**Changed:** alerts write `activeAlert` and `alertHistory` to the session node, acks patch status and responder, resolve clears both nodes, heartbeats update `lastActiveTime` / `lastChildActiveTime` / `lastCaregiverActiveTime`.

**Files:** `src/workerApi.ts`

**Verified:** nested-path mock asserts every node.

### AAC tap targets below the 24 px minimum

**Wrong:** 15 controls on the AAC board measured under 24 × 24 px. The tile badge collapsed to `p-0.5 text-[7px]` at grid stage ≥ 4; "Minimize predictions" rendered 22 × 22. For a product used by children with motor impairments, on the core communication surface, this was a real accessibility defect.

**Changed:** `min-w-[24px] min-h-[24px]` with centred content on both; `py-1.5 min-h-[24px]` on the predictor chip.

**Files:** `src/components/aac/AACTileGrid.tsx`, `src/components/aac/SmartFlowPredictor.tsx`

**Verified:** 15 → 0 on the board.

---

## Round 8 — RevenueCat, recovery security, accessibility completion

### RevenueCat integration

**Missing:** purchases went through `@capgo/native-purchases` with no store abstraction, no server-side subscription sync beyond the legacy verify route, and no webhook path for RevenueCat events.

**Changed:**

- Added `@revenuecat/purchases-capacitor@15.0.0` (peer `@capacitor/core >=8.0.0`; project 8.5.2).
- New `src/services/revenueCatService.ts` — configure, identify, offerings, purchase, restore, diagnostics. Every function degrades to unavailable without keys.
- `nativePurchaseBridge.ts` calls RevenueCat; Capgo import removed but dependency retained for rollback.
- `executePurchase` calls `POST /api/subscription/sync`; handles `active:false` as "still processing".
- `useSubscriptionState` identifies the customer by Firebase UID on mount and on `beeyou_family_account_changed`.
- Worker: `POST /api/subscription/sync` and `POST /api/subscription/rc-webhook`.

**Files:** `package.json`, `src/services/revenueCatService.ts` (new), `src/services/nativePurchaseBridge.ts`, `src/services/subscriptionService.ts`, `src/hooks/useSubscriptionState.ts`, `src/workerApi.ts`

**Verified:** `test:revenuecat` — 53 assertions covering webhook auth, idempotency, ordering, all event types, sync paths, demo bypass, and unconfigured fail-closed. `test:part5` 79/79, backend 146/146, build and typecheck clean.

**Two bugs were caught by the new tests before shipping:** `readRcEntitlement` read `entitlements` from the payload root instead of `subscriber.entitlements`, which would have reported every active subscriber as inactive; and the demo sync path needed the reviewer token, because session tokens never carry `isDemo`.

**Not verified:** real purchases, renewals, refunds, or webhook delivery from RevenueCat. No account exists.

---

### Recovery endpoint leaked account existence

**Wrong:** the Round 5 endpoint returned `{found, primaryEmail, maskedPrimaryEmail, familyCode}`. Anyone could test addresses and learn both existence and the primary address.

**Changed:** constant `{ success: true, handled }` for every valid request; no address or existence flag returned. When `FIREBASE_WEB_API_KEY` is configured the Worker dispatches the reset itself, so the primary address never leaves the server. Throttling moved to a SHA-256 keyed RTDB node claimed with a conditional `if-match` write — 60 s per address, valid across isolates. No in-memory limiter was introduced.

**Files:** `src/workerApi.ts`, `src/services/auth/authSecurity.ts`

**Verified:** known, unknown, and backup addresses produce byte-identical responses; the primary address never appears; the server dispatches for known addresses; malformed input still returns 400.

---

### Remaining sub-24 px tap targets

**Wrong:** a "Remind me later" link measured 93 × 16 px on AAC, Schedule, Tools and Me.

**Changed:** `inline-flex items-center justify-center min-h-[24px] px-2 py-1`.

**Files:** `src/components/onboarding/AACExperiencePromptModal.tsx`

**Verified:** all seven screens report 0 targets under 24 px and 0 unlabelled controls.

---

### Earlier decision-record fixes (Round 4, for completeness)

- **ME-05** — caregiver PIN copy corrected: it is a device lock, not account security.
- **N2** — the unreachable Theme Studio trial button was deleted (three mechanisms made it unrenderable).
- **ME-02** — first-run empty states kept; all four verified to explain themselves and offer a working setup action.
- **HI-01b** — AAC strip takes its own line below 480 px; 76 → 284 px at 320 px wide.

---

## What was deliberately not changed

- `scripts/grant-family-premium.cjs` and the client-side grant stub — manual/VIP/lifetime grant functionality is out of scope and was left exactly as found.
- The legacy `/verify`, `/restore`, `/status` and store webhook routes — retained as the rollback path.
- The `by_ent_v1.*` requirement and `isPremiumSubscription` — untouched, because relaxing them would downgrade every paying user.
- Product identifiers — unchanged.

---

## How to reproduce the verification

```bash
npx tsc --noEmit
npm run build
npm run test:part5        # 79 / 79
npm run test:backend      # 146 / 146
npm run test:revenuecat   # 53 / 53
```

All suites run offline against in-memory mocks and the local build. No credentials required.

---

## Round 9 — RevenueCat project wiring and validation

### Entitlement renamed to match the real project

**Wrong:** the code read entitlement `plus`, which was the proposed name in the migration audit. The actual RevenueCat project uses `beeyou_pro`. Had this shipped, no purchase would ever have unlocked premium.

**Changed:** `RC_ENTITLEMENT_ID` in `workerApi.ts` and `REVENUECAT_ENTITLEMENT_ID` in `revenueCatService.ts` are both `beeyou_pro`.

**Files:** `src/workerApi.ts`, `src/services/revenueCatService.ts`

**Verified:** `test:revenuecat` asserts against `beeyou_pro`; the live project reports entitlement `entlfb18529931` with that lookup key.

---

### Lifetime product added

**Missing:** the product line has three tiers (monthly, yearly, lifetime); the code handled two.

**Changed:**

- `BillingCycle` includes `'lifetime'`.
- `NATIVE_PRODUCTS` gains a lifetime entry (price never displayed from it).
- `pickPackage` resolves by product ID, then package type, then name substring — works with both `monthly`/`yearly`/`lifetime` (Test Store) and `app.beeyou.subscription.*` (real stores).
- The Worker treats a null `expires_date` as permanent **only** when the product identifier contains `lifetime`, using a `2099-12-31` sentinel. Any other null expiry is refused.
- The paywall renders a lifetime card only when the offering supplies a price — no invented numbers.

**Files:** `src/types/index.ts`, `src/services/nativePurchaseBridge.ts`, `src/services/revenueCatService.ts`, `src/services/subscriptionService.ts`, `src/workerApi.ts`, `src/components/PaywallModal.tsx`

**Verified:** 5 lifetime assertions in `test:revenuecat` (sync + webhook), 58/58 total.

---

### Test Store key support and a dangerous `.env`

**Wrong:** only `appl_`/`goog_` keys were read, so a Test Store build had no key at all. Separately, `.env` had been created from the template with placeholder Firebase values (`VITE_FIREBASE_API_KEY="your-api-key"`), which override the working defaults compiled into `firebaseApp.ts` and break auth at runtime.

**Changed:** `VITE_REVENUECAT_TEST_KEY` is read as a fallback when no platform key exists. The placeholder Firebase block in `.env` is commented out, with a note explaining why.

**Files:** `src/services/revenueCatService.ts`, `.env`, `.env.example`

**Verified:** the test key is present in the built bundle; the web build still refuses purchases.

**Deliberately not DEV-gated.** A first attempt gated the test key on `import.meta.env.DEV`. That was reverted: Capacitor debug builds ship a production JS bundle, so `DEV` is false even in a debug APK, and the gate would have disabled Test Store purchases on device. Safety comes from the RevenueCat SDK (which refuses a Test Store key in a release-compiled binary) and from `check:revenuecat`.

---

### Local Worker secrets without Cloudflare access

**Missing:** every Worker secret was assumed to require Cloudflare access, which blocked local verification.

**Changed:** `.dev.vars.example` documents the local secrets; `wrangler dev` reads `.dev.vars` with no login.

**Verified:** `wrangler dev` starts locally, loads the file, and `/api/subscription/sync` responds `401` (route alive, auth enforced). Admin RTDB writes still need `FIREBASE_ADMIN_TOKEN`, which is not available locally.

---

### Two validation scripts

- `npm run check:revenuecat` — validates client keys, formats, and live API reachability. Masks all secrets.
- `npm run validate:revenuecat` — reads the RevenueCat project via API v2 and asserts entitlement, offering, packages, product attachment, and trial.

**Verified:** `validate:revenuecat` returns `11 checks · 0 failed · 0 warnings` against `proj8b8ccf0c`.

---

### Three bugs in the validator itself

Found while validating the live project — all would have sent the user chasing non-problems:

1. `expand=packages` returns **HTTP 400** on the offerings endpoint; the code treated that as "no offerings". Packages are nested at `/offerings/{id}/packages`.
2. Products are at `package.products.items[].product.store_identifier`, not `package.product`.
3. The trial check reported "no trial" for Test Store products, but the v2 API does not populate `trial_duration` for Test Store at all. It now reports SKIP and tells the reader to check the dashboard.

**Files:** `scripts/validate-revenuecat-project.ts`

**Verified:** the live project reports 2-week trial in the dashboard; the API returns null. The check now distinguishes "cannot observe" from "does not exist".

---

### Known gap recorded, not fixed

The Test Store `monthly` product carries a **2-week (14-day)** trial. The agreed offer is **15 days**. Test Store products cannot be edited after creation, so the exact 15-day offer must be configured on the real store products. Documented in `REMAINING_WORK.md` A3.

---

### Handoff blockers as of this round

- The RevenueCat secret key was pasted into a chat transcript and must be rotated before handoff.
- Worker secrets, deployment, and real store products remain Dhen's work.
