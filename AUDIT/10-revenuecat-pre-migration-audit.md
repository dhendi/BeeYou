# BeeYou — RevenueCat Pre-Migration Audit

**Date:** 29 November 2026
**Type:** READ-ONLY. No source file, dependency, environment variable, secret, Firebase record, Worker configuration, or deployment was modified. No RevenueCat implementation was started.
**Supersedes:** `docs/revenuecat-migration-assessment.md` (23 Nov) where they differ; that document predates Rounds 3–5.
**Evidence basis:** every claim below was checked in source or executed against a mock harness today. Anything unverifiable is listed in §9.

---

## 1. Current architecture

### 1.1 Layers

| Layer | Implementation | File |
|---|---|---|
| Purchase SDK | `@capgo/native-purchases` ^8.9.6 (StoreKit / Play Billing) | `src/services/nativePurchaseBridge.ts` |
| Products | `app.beeyou.subscription.monthly`, `app.beeyou.subscription.annual` | `nativePurchaseBridge.ts:17-18` |
| Purchase orchestration | `executePurchase`, `restoreStorePurchases` | `src/services/subscriptionService.ts:789, 873` |
| Entitlement gate | `isPremiumSubscription` — requires a `by_ent_v1.` token | `subscriptionService.ts:504` |
| Token signing (client verify) | RS256 public JWK hardcoded | `subscriptionService.ts:58` |
| Token signing (server issue) | `SERVER_ENTITLEMENT_PRIVATE_KEY_JWK` env | `src/workerApi.ts:625` |
| Lifecycle | `validateSubscriptionLifecycle` — trial expiry, cancelled-but-paid, 16-day grace | `subscriptionService.ts:590` |
| Local cache | `beeyou_subscription` + `saveSecureSubscription` | `subscriptionService.ts:685, 752` |
| Server | Cloudflare Worker, single file | `src/workerApi.ts` (≈4,470 lines) |
| Store verification | Google Play Developer API; Apple JWS + root CA pinning | `workerApi.ts:1030, 1145` |
| Data | Firebase RTDB `/beeyou/subscriptions/{code}`, `/beeyou/families/{code}`, `/beeyou/users/{uid}` | `workerApi.ts` |
| Live push | Client listens on RTDB and re-verifies the signature | `subscriptionService.ts:392` |
| Paywall | `triggerUpgrade(reason)` → `showPaywallModal` | `useSubscriptionState.ts:189-192` |

### 1.2 Server endpoints

| Endpoint | Purpose |
|---|---|
| `POST /api/subscription/verify` | Auth → family authorization → Google/Apple receipt verification → sign token → RTDB write |
| `POST /api/subscription/restore` | Restore path |
| `GET/POST /api/subscription/status` | Read authoritative record |
| `POST /api/subscription/webhook` | Google Pub/Sub + Apple ASSN v2, idempotent by event id |

### 1.3 What makes a user premium

`isPremiumSubscription` returns false unless **all** hold: tier `premium`, status live, not expired, and the token starts with `by_ent_v1.`. Client-generated signatures are rejected. The RTDB listener re-verifies and downgrades to `basic` on failure.

**This is the single most important constraint for the migration.** RevenueCat's `CustomerInfo` cannot replace it without breaking the gate.

---

## 2. Existing purchase flow

### 2.1 Native (iOS / Android)

```
PaywallModal.handleStartTrial
  → purchaseSubscription(cycle)            useSubscriptionState
  → executePurchase(cycle)                 subscriptionService:789
  → executeNativePurchase(cycle)           nativePurchaseBridge:148
  → NativePurchases.purchaseProduct        @capgo plugin → StoreKit / Play Billing
  → POST /api/subscription/verify          {familyCode, orderId, productId, storeProvider, purchaseToken}
  → Worker: authenticate → authorizeFamilyMember
      → queryGooglePlaySubscription / verifyAppleJws
      → signServerEntitlementToken (RS256, by_ent_v1.)
      → PUT /beeyou/subscriptions/{code}
  → validateSubscriptionLifecycle → saveSecureSubscription
  → isPremium flips → UI unlocks
```

### 2.2 Web (current behaviour after R1)

`executeNativePurchase` returns `{ success: false, errorCode: 'STORE_UNAVAILABLE' }` (`nativePurchaseBridge.ts:245-253`). No purchase can be started in a browser. `executePurchase` propagates the failure; the paywall renders the message.

Previously this branch fabricated a successful order; R1 removed that. **This remains an honest non-purchasable web state, as confirmed by D1.**

### 2.3 Paywall trigger behaviour — confirmed as specified

| Requirement | Evidence | Status |
|---|---|---|
| No paywall during registration | zero `triggerUpgrade` calls in `FamilyAuthModal.tsx`, `AuthRegisterStep1.tsx` | **Confirmed** |
| No paywall during onboarding | zero `triggerUpgrade` calls in `AdaptiveOnboardingFlow.tsx` | **Confirmed** |
| Free features usable without entitlement | `isPremium` gates are per-feature, not app-wide | **Confirmed** |
| Premium feature → paywall on access | 70 `triggerUpgrade(...)` call sites | **Confirmed** |
| Example: premium soundscape | `SoundChimeGrid.tsx:1105` — `if (!isPremium) { onTriggerUpgrade(...); return; }` | **Confirmed** |
| Successful purchase grants access and continues | `executePurchase` success → `saveSecureSubscription` → `isPremium` true; `PaywallModal` closes | **Confirmed by code path** (native purchase itself unverified — §9) |

**One caveat for Dhen:** onboarding step 3 presents a plan card with a trial CTA and a "Continue with Free Plan" button (`AdaptiveOnboardingFlow.tsx:1386`). It does not block progress, so it is not a paywall — but it is an upsell inside onboarding. Confirm whether it stays after migration.

### 2.4 Where the paywall lives

- Trigger: `triggerUpgrade(reason)` → `setPaywallTriggerReason` + `setShowPaywallModal(true)` (`useSubscriptionState.ts:189`).
- Surface: `PaywallModal` (`z-300`), wrapped by `handleSafeTriggerUpgrade` in `AppContext.tsx:106-119`.
- Gating helper: `isPremium` from context; 70 call sites across AAC, soundscapes, themes, wellbeing, caregiver features.

---

## 3. Files and functions requiring changes

| File | Function / area | Action | Why |
|---|---|---|---|
| `src/services/nativePurchaseBridge.ts` | `executeNativePurchase`, `restoreNativePurchases`, `getStoreProvider` | **Replace internals** | Only file touching the store plugin; keep signatures so 70 call sites are untouched |
| `src/services/subscriptionService.ts` | `executePurchase` | **Adapt** | Stop posting `purchaseToken`; call the new sync endpoint and accept the returned token |
| `src/services/subscriptionService.ts` | `restoreStorePurchases` | **Adapt** | RC restore → sync |
| `src/services/subscriptionService.ts` | `isPremiumSubscription`, `validateSubscriptionLifecycle`, `subscribeToCloudSubscription`, `saveSecureSubscription` | **Retain unchanged** | These are the entitlement authority and offline guard |
| `src/hooks/useSubscriptionState.ts` | `triggerUpgrade`, `purchaseSubscription` | **Adapt lightly** | Add `Purchases.logIn(uid)` / `logOut`; expose offerings for pricing |
| `src/components/PaywallModal.tsx` | price strings, `handleStartTrial` | **Adapt** | Use RC offering prices instead of hardcoded `$9.99 / $89.99`; remove the account-required branch if RC handles it |
| `src/components/ChildApp.tsx` | auth success → RC identify | **Add** | `logIn` must happen before any purchase |
| `src/workerApi.ts` | new `POST /api/subscription/sync`, new `POST /api/subscription/rc-webhook` | **Add** | RC REST lookup + webhook ingestion; keep existing endpoints during migration |
| `src/workerApi.ts` | `queryGooglePlaySubscription`, `verifyAppleJws`, `/api/subscription/webhook` | **Retire after cutover** | RC takes over store verification |
| `package.json` | `@capgo/native-purchases` | **Replace after cutover** | Keep until RC is proven |
| `ios/`, `android/` | Capacitor sync + rebuild | **Required** | Plugin change needs native rebuild |

**Conflict to watch:** `nativePurchaseBridge.executeNativePurchase` is also called directly by `scripts/test-part5-subscriptions.ts` (P5-01). Any signature change breaks that test — keep the signature stable.

---

## 4. Proposed migration architecture

```
Client (Capacitor)
  Purchases.configure({ apiKey, appUserID: <firebase uid> })
  Purchases.getOfferings() → paywall prices
  Purchases.purchaseStoreProduct() / restorePurchases()
        │
        ▼
RevenueCat  ──webhook──►  Worker /api/subscription/rc-webhook
        ▲                      │  verify secret, idempotency by event id
        │                      │  uid → familyCode via /beeyou/users/{uid}
        │                      ▼
        │              sign by_ent_v1. → PUT /beeyou/subscriptions/{code}
        │                      │
        └── REST lookup ◄──────┘
            (GET /v1/subscribers/{uid})

Client RTDB listener → verify signature → isPremium → UI
```

### 4.1 Responsibility split

| Responsibility | Stays in Worker | Moves to RevenueCat |
|---|---|---|
| Firebase auth + family authorization | **Yes** | No |
| RTDB writes and data ownership | **Yes** | No |
| `by_ent_v1.` token signing | **Yes** | No |
| Lifecycle validation / offline cache | **Yes** | No |
| Demo (`BEE-DEMO`) sandbox | **Yes** | No |
| Webhook idempotency + audit | **Yes** | No |
| Store communication | No | **Yes** |
| Receipt validation (Google/Apple) | No | **Yes** |
| Renewal / expiry / refund events | No (consumes) | **Yes** (emits) |
| Restore purchases | No (triggers) | **Yes** |
| Product catalog, prices, offerings | No | **Yes** |

RevenueCat does **not** replace the Worker's authority. It replaces the verification half.

### 4.2 Why keep `by_ent_v1.`

If the client trusted `CustomerInfo.entitlements.active` directly, the RTDB listener would still re-verify the stored token and downgrade to `basic` on the next sync. Relaxing the gate would silently strip premium from every paying user. Non-negotiable.

---

## 5. Required dependencies and configurations

### 5.1 Dependency (verified against the npm registry today)

```
@revenuecat/purchases-capacitor  15.0.0
peerDependencies: @capacitor/core >= 8.0.0
```

Project runs `@capacitor/core` ^8.5.2 — **compatible**. `@capgo/native-purchases` remains until cutover.

### 5.2 RevenueCat project

1. Project + iOS app (`com.beeyou.app`) + Android app (`com.beeyou.app`).
2. Import both products **with their existing identifiers**.
3. Entitlement: one identifier (proposed `plus`) mapping to the existing `premium` tier.
4. Offering `default` with monthly + annual packages.
5. iOS: App Store Connect in-app purchase key uploaded.
6. Android: Play service-account JSON uploaded.

### 5.3 Worker secrets (new)

| Secret | Use |
|---|---|
| `REVENUECAT_SECRET_KEY` | REST lookup in `/api/subscription/sync` |
| `REVENUECAT_WEBHOOK_SECRET` | Verify webhook `Authorization` header |
| `REVENUECAT_PROJECT_ID` | Optional, for logging/validation |

Note: ten existing `env.*` values are referenced in `workerApi.ts` and **none** are declared in `wrangler.jsonc` — all are dashboard-managed. The three new ones follow the same pattern.

### 5.4 Firebase

No schema change. `/beeyou/subscriptions/{code}` keeps its shape. Optional additive fields: `rcAppUserId`, `rcEventId`.

### 5.5 Web

RevenueCat Capacitor does not implement web purchases. Web Billing is a separate Stripe-backed product. Per confirmed D1, web stays non-purchasable for this migration (current R1 behaviour).

---

## 6. Decision status

| ID | Confirmed decision | Status / remaining action |
|---|---|---|
| D1 | Web purchases remain unavailable. | **Confirmed.** Keep web non-purchasable during this migration; no Web Billing work is in scope. |
| D2 | Configure a 15-day introductory offer on both stores. | **Confirmed.** Still blocked on App Store Connect and Play Console access/configuration and store-side verification. |
| D3 | No existing subscribers because the app is unreleased. | **Confirmed as the migration assumption.** No receipt import is planned; verify against store-console state when Dhen completes setup. |
| D4 | Manual VIP/lifetime grants. | **Out of scope by instruction.** No manual-grant implementation or further D4 work will be included in this migration. |
| D5 | RevenueCat entitlement identifier `plus`, mapped to the app's existing `premium` tier. | **Confirmed.** Worker mapping must preserve the existing `premium` tier and `by_ent_v1.*` token gate. |
| D6 | No production legacy payment system/subscribers; preserve old verification routes during development/rollback until RevenueCat is proven. | **Confirmed.** Keep `/api/subscription/verify`, `/restore`, `/status`, and the current store webhook during migration and rollback validation. |
| D7 | Retain the onboarding plan card if intended, with Free Plan continuation and no interruptive paywall during registration. | **Confirmed.** Existing code shows the card and free continuation; registration/onboarding remain non-blocking. Final copy/card confirmation can be made during UX review. |
| D8 | Dhen owns the RevenueCat account; the user performs initial setup; Dhen completes final store/account configuration. | **Confirmed.** Account invitation/access and final store/account credentials remain required before Phase 0 can exit. |

### 6.1 D4 scope decision

Manual VIP/lifetime grants are explicitly excluded from this RevenueCat migration. Existing demo-only behavior and the current fail-closed client stub remain untouched. No manual-grant implementation, administration workflow, or grant-script work is required for handoff.

---

## 7. Risks and compatibility concerns

| # | Risk | Severity | Mitigation |
|---|---|---|---|
| 1 | Relaxing `by_ent_v1.` downgrades all paying users | **Critical** | Keep Worker signing; never trust `CustomerInfo` alone |
| 2 | Trial disappears at cutover if no intro offer | **High** | Configure and verify before Phase 2 |
| 3 | Web has no purchase path | **High** | D1 is confirmed; retain the honest non-purchasable behavior unless a separate web-commerce decision is made later |
| 4 | Webhook identity: RC knows UID, not family code | **Medium-High** | Resolve via `/beeyou/users/{uid}`; fail loudly on miss |
| 5 | Grace-period mapping (16-day local vs RC fields) | **Medium** | Map `billing_issues_detected_at` + `grace_period_expires_date` explicitly |
| 6 | Existing subscribers cannot be adopted automatically | **Medium** | D3; receipt import if any |
| 7 | Demo account must bypass RC entirely | **Medium** | Short-circuit `BEE-DEMO` before RC calls |
| 8 | Out-of-order webhooks | **Medium** | Guard writes with `event_timestamp_ms` |
| 9 | Public JWK hardcoded → key rotation needs client release | **Medium** | Coordinate rotation; do not rotate during migration |
| 10 | Native rebuild + store review for plugin swap | **Medium** | Ship RC alongside `@capgo`, remove later |
| 11 | Test P5-01 calls `executeNativePurchase` directly | **Low** | Preserve signatures |
| 12 | RC SDK privacy manifest / app size | **Low** | Verify iOS PrivacyInfo requirements at build |

---

## 8. Phased implementation and testing plan

### Phase 0 — Configuration (no code, blocked on D2, D8, and external store/account access)
Store intro offers, RC project, products, entitlement, offering, credentials. **Exit:** RC dashboard shows both products under one entitlement.

### Phase 1 — Worker, additive
Add `/api/subscription/sync` and `/api/subscription/rc-webhook`. Keep all existing routes. **Exit:** RC sandbox event produces a signed RTDB record and the client unlocks via the existing listener. No user-visible change.

### Phase 2 — Client behind a flag
Swap `nativePurchaseBridge` internals to RC; point `executePurchase` at `/sync`; remove the account-required branch if superseded. **Exit:** sandbox purchase, restore, cancel, expiry on both platforms.

### Phase 3 — Cutover
Enable for all users. Monitor webhook delivery and RTDB writes through one renewal and one cancellation.

### Phase 4 — Cleanup
Retire `/api/subscription/verify` and the store webhook; remove `@capgo/native-purchases`; delete `verifyAppleJws` and Play query helpers.

### Test matrix

| Area | Cases |
|---|---|
| Purchase | monthly, annual, cancel sheet, declined, double tap |
| Trial | eligible, already used, expired, no offer configured |
| Restore | same account, different store account, none |
| Lifecycle | cancel keeps access to period end; expire downgrades; billing retry grants grace |
| Webhook | each event, duplicate, out-of-order, unknown UID |
| Identity | sign-out/in, family re-pair, UID without `/beeyou/users` record |
| Entitlement | token present/absent/tampered/expired; listener downgrade |
| Offline | cached signed entitlement with no network |
| Regression | `test:part5` (79 assertions), `test:entitlements`, backend API suite |

---

## 9. Cannot be verified from this machine

| Item | Why |
|---|---|
| Store console state — intro offers, product IDs, subscriber count | No App Store Connect / Play Console access |
| RevenueCat project state | Does not exist yet |
| Real purchase, restore, refund, renewal | Requires a device with a store account |
| iOS runtime | No macOS/Xcode |
| Android runtime | Emulator not running this session |
| Cloudflare secret presence | No `wrangler whoami` auth |
| Production Firebase contents | Not inspected; no writes attempted |
| Webhook delivery from RC | No RC account |

---

## 10. Round 5 review and consistency update

| ID | Status | Evidence |
|---|---|---|
| R1 web purchase fabrication | **Fixed and verified** | Bridge returns `success:false`, `STORE_UNAVAILABLE`, no order id |
| R2 recover-email | **Fixed and verified** | 4/4 cases against mock RTDB |
| R3 caregiver relay | **Fixed and verified** | alert / ack / resolve / heartbeat all verified |
| R4 manual grants | **Out of scope** | Manual VIP/lifetime grants are excluded from this migration |
| R5 trial construct | **Blocked** (D2) | `DEFAULT_TRIAL_DAYS = 15`, no store offer |
| R6 `web_stripe` label | **Fixed and verified** | Returns `'web'`; legacy kept in union |
| R7 version string | **Fixed and verified** | Rendered in child Me and caregiver Settings |
| R8 `npm run dev` | **Open** | Miniflare `spawn EFTYPE` |

### R2 security and index compatibility — concerns

- **Unauthenticated and unthrottled.** The Express server had `recoverEmailLimiter`; the Worker has no equivalent without a KV/Durable Object binding. It discloses account existence and returns the primary address on a match.
- **Backward compatibility gap:** `/beeyou/backupEmailIndex/` is only written when family state next saves a `backupEmail`. Existing families have no index entry, so backup recovery silently fails for them until then. Needs a backfill script or a lazy index write on read.

### R3 behaviour

Faithful for alert state, relay log, and event id. **Omits** the Express handler's in-memory caregiver session sync — the Worker is stateless. Caregiver "last active" timestamps are not updated by the relay; the client's Firebase path still writes them.

### Tests and the ETag failure

`test:part5` passes 79/79. The backend suite has one failure, `claim_persistence_failed`, caused by the test mock never returning an `ETag` header required by the anti-replay claim (`workerApi.ts:1318-1365`). Zero `ETag` occurrences in the test file. The same happy path passes in Part 5. **Harness gap, not a product defect** — but it means the backend suite cannot be used as a clean gate until the mock is fixed.

---

## 11. Readiness verdict

**Handoff-ready, not implementation-ready.** The repository audit and Phase 0 preparation are complete. Remaining blockers are account/store access and configuration. Manual VIP/lifetime grants are out of scope.

**Ready now:** the client seam (`nativePurchaseBridge`) is isolated; the Worker has the right endpoints and signing; the entitlement model is compatible with an RC-as-source design; the paywall behaviour already matches the agreed spec; the plugin version is compatible with Capacitor 8.

**Blocking, in order:**
1. **D8 access** — Dhen must invite/provide access to the RevenueCat account, while Dhen completes final store/account configuration.
2. **D2 store work** — configure and verify the 15-day introductory offer on both stores.
3. **Store credentials** — App Store Connect key and Play service-account configuration are required for RevenueCat.
4. **`wrangler` access** — needed later to configure/deploy Worker changes; it is not required for this documentation-only phase.

**Not a blocker:** D1, D3, D5, D6, D7, and the existing legacy-route preservation plan are confirmed. No web-purchase implementation, receipt import, or legacy-route removal should be started.

**First executable Phase 0 action:** after Dhen grants RevenueCat access, create/open the project and import the two existing product identifiers. Do not mark Phase 0 complete until the checklist in `QA/11-revenuecat-phase-0-checklist.md` is satisfied.

**Handoff document:** `QA/12-dhen-handoff.md` contains the concise owner/action list for returning the application to Dhen.

*End of audit.*
