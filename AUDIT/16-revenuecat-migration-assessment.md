# BeeYou — RevenueCat Migration Assessment

**Type:** Read-only assessment. No files modified, nothing installed, no configuration changed, nothing deployed.
**Date:** 23 November 2026
**Scope:** premium/paywall, trial, purchase, entitlement, restore, lifecycle, webhooks.

---

## 1. Verdict

**Feasible, medium complexity. One hard constraint and one product gap.**

- **Hard constraint:** the client only accepts entitlements carrying a server-issued `by_ent_v1.*` token signed by the Worker's key. RevenueCat's `CustomerInfo` alone will not unlock anything. The Worker must remain the entitlement issuer, with RevenueCat as its new upstream source of truth. Skipping this downgrades every paying user on release.
- **Product gap:** there is no real web purchase path today. The web build fabricates a successful order and then fails server verification. RevenueCat does not fix this by itself — Web Billing is a separate product with its own Stripe setup.
- **Not a blocker:** the codebase already has the right seam. `nativePurchaseBridge.ts` is the only file touching the store plugin, and the client already listens to Firebase RTDB for signed entitlement changes. Both make the swap smaller than it looks.

**Correction to the brief:** there is no Supabase in this project. The stack is Firebase (Auth + Realtime Database) + a Cloudflare Worker + `@capgo/native-purchases`. No Stripe integration exists despite `'web_stripe'` appearing as a provider label.

---

## 2. Current system, as traced

### 2.1 Layers

| Layer | Implementation |
|---|---|
| Purchase SDK | `@capgo/native-purchases` (StoreKit / Play Billing) — `nativePurchaseBridge.ts` |
| Products | `app.beeyou.subscription.monthly`, `app.beeyou.subscription.annual` (`nativePurchaseBridge.ts:17-18`) |
| Client state | `useSubscriptionState.ts` → `subscription`, `isPremium` |
| Local cache | `beeyou_subscription` in localStorage + `saveSecureSubscription` / `loadSecureSubscription` |
| Entitlement token | `by_ent_v1.*`, signed server-side, verified client-side against `SERVER_ENTITLEMENT_PUBLIC_KEY_JWK` (`subscriptionService.ts:58`) |
| Server | Cloudflare Worker, `src/workerApi.ts` (4,382 lines, single file) |
| Data store | Firebase RTDB — `/beeyou/subscriptions/{familyCode}`, `/beeyou/users/{uid}` |
| Store verification | Google Play Developer API (`queryGooglePlaySubscription`); Apple JWS + root CA pinning (`verifyAppleJws`, `workerApi.ts:1145`) |

### 2.2 Flows

**A. Native purchase.** `PaywallModal.handleStartTrial` → `purchaseSubscription` → `executePurchase` (`subscriptionService.ts:789`) → `executeNativePurchase` → store sheet → on success the client POSTs `/api/subscription/verify` with `{familyCode, orderId, productId, storeProvider, purchaseToken}`.

**B. Web purchase.** `executeNativePurchase` falls through to a "signed sandbox" branch (`nativePurchaseBridge.ts:250-266`) that returns `success: true` with a synthetic order id. `executePurchase` then posts it to `/api/subscription/verify`, which rejects the fabricated receipt. This is the root of the AUD-01 dead end fixed in Round 2.

**C. Entitlement issuance.** `/api/subscription/verify` (`workerApi.ts:3082`): authenticate Firebase ID token → authorize family membership → verify the receipt against Google/Apple → write `/beeyou/subscriptions/{code}` → return a `by_ent_v1.*` token.

**D. Gatekeeping.** `isPremiumSubscription` (`subscriptionService.ts:504`) returns false unless tier is `premium`, status is live, not expired, **and** the token starts with `by_ent_v1.`. Client-generated `by_sig_v1_*` signatures are explicitly rejected.

**E. Lifecycle.** `validateSubscriptionLifecycle` (`:590`) handles trial expiry, cancelled-but-paid-period, and a 16-day `grace_period`. Expiry downgrades to `basic`.

**F. Cloud sync.** `subscribeToCloudSubscription` (`:392`) listens on RTDB `/beeyou/subscriptions/{code}`, re-verifies the signature, and downgrades if the token is missing or invalid. **Entitlement changes propagate live without a reload.**

**G. Webhooks.** `/api/subscription/webhook` (`:3593`) already exists: Google Pub/Sub with token auth, Apple App Store Server Notifications V2 verified by JWS, event idempotency by `messageId`.

### 2.3 What this means for RevenueCat

The system is **already server-authoritative with a signed token and a push channel**. RevenueCat does not need to replace that model — it needs to replace the *verification* half: instead of the Worker asking Google/Apple, it asks RevenueCat.

---

## 3. Target architecture

```
Client (Capacitor)
  └─ Purchases.configure({ appUserID: <firebase uid> })
  └─ purchaseStoreProduct / restorePurchases
        │
        ▼
RevenueCat backend  ──►  webhook  ──►  Worker /api/subscription/rc-webhook
        ▲                                      │
        │                                      ├─► RTDB /beeyou/subscriptions/{familyCode}
  Worker /api/subscription/sync  ◄─────────────┤   (with by_ent_v1 token)
  (GET /v1/subscribers/{uid})                  │
                                               ▼
                                    Client RTDB listener → verified → UI unlocks
```

Two paths must both work:

1. **Push (authoritative):** RevenueCat webhook → Worker resolves `uid → familyCode` via `/beeyou/users/{uid}` → writes signed record → client listener updates within seconds.
2. **Pull (recovery):** client opens app or taps Restore → `/api/subscription/sync` → Worker queries RevenueCat REST → issues token. Covers missed webhooks and reinstall.

---

## 4. Mapping

| Current | RevenueCat equivalent | Notes |
|---|---|---|
| `executeNativePurchase` | `Purchases.purchaseStoreProduct` | SDK returns `CustomerInfo`, not a receipt |
| `/api/subscription/verify` (Google/Apple) | `GET /v1/subscribers/{app_user_id}` | Receipt validation moves to RevenueCat |
| `by_ent_v1.*` token | **Keep as-is** | Worker still signs; RC becomes the input |
| Google Pub/Sub webhook | RC `INITIAL_PURCHASE`, `RENEWAL`, … | Pub/Sub path retires |
| Apple ASSN v2 + JWS verification | RC webhook | `verifyAppleJws` becomes dead code |
| `restoreStorePurchases` | `Purchases.restorePurchases` | Then server sync |
| `validateSubscriptionLifecycle` | RC `expires_date`, `period_type`, `billing_issues_detected_at` | Keep local expiry guard for offline |
| `grace_period` (16 days) | RC `BILLING_ISSUE` + `grace_period_expires_date` | Map explicitly |
| `trialEndDate` / `DEFAULT_TRIAL_DAYS` | Store introductory offer | **Not equivalent** — see §6.3 |
| `isDemoLifetime` / `BEE-DEMO` | Keep, bypass RC | Reviewer sandbox must not hit the store |

---

## 5. Required changes

### 5.1 Client

| File | Change | Size |
|---|---|---|
| `package.json` | Add `@revenuecat/purchases-capacitor`; remove `@capgo/native-purchases` after cutover | S |
| `nativePurchaseBridge.ts` | Swap plugin calls for RC SDK. Keep function signatures so callers are untouched. Delete the web sandbox branch. | M |
| `subscriptionService.ts` | `executePurchase`: stop sending `purchaseToken`; call `/api/subscription/sync` and accept the returned token. `restoreStorePurchases`: RC restore → sync. | M |
| `useSubscriptionState.ts` | Add `Purchases.logIn(uid)` on auth, `logOut()` on sign-out; refresh on app foreground | S |
| `AppContext` / auth success path | Configure RC once, before any purchase, with the Firebase UID | S |
| `PaywallModal.tsx` | Show RC `offerings` and price strings instead of hard-coded `$9.99 / $89.99` | S |
| `AdaptiveOnboardingFlow.tsx` | Trial CTA: RC eligibility check replaces the account-required guard | S |

The `subscriptionService` gatekeeping, lifecycle validation, RTDB listener, and all UI gating stay untouched — that is the point of preserving `by_ent_v1.`.

### 5.2 Worker (`src/workerApi.ts`)

| Endpoint | Change |
|---|---|
| `POST /api/subscription/sync` | **New.** Auth as today → `GET https://api.revenuecat.com/v1/subscribers/{uid}` with `REVENUECAT_SECRET_KEY` → map entitlement → sign `by_ent_v1.` → write RTDB → return |
| `POST /api/subscription/rc-webhook` | **New.** Verify `Authorization: Bearer ${REVENUECAT_WEBHOOK_SECRET}` → parse event → resolve `uid → familyCode` via `/beeyou/users/{uid}` → write signed record |
| `POST /api/subscription/verify` | Keep during migration; retire after cutover |
| `/api/subscription/restore`, `/status` | Keep; delegate to the sync path |
| `/api/subscription/webhook` | Keep until Google Pub/Sub is decommissioned |

**New secrets:** `REVENUECAT_SECRET_KEY`, `REVENUECAT_WEBHOOK_SECRET`, `REVENUECAT_PROJECT_ID`. **New dependency:** none — the Worker uses `fetch` already.

**Webhook handler must be idempotent** by RevenueCat `event.id`. The existing handler already does this for Pub/Sub `messageId`; reuse the pattern.

**Webhook auth caveat:** the handler runs with no user token. `rtdbFetch(..., 'admin', env)` is the correct call — already used elsewhere in the file.

### 5.3 Store configuration (no code)

1. Create the RevenueCat project; add iOS and Android apps with the existing bundle id / package name.
2. Import the two existing products — **keep the same product identifiers** or existing subscribers break.
3. Define entitlement `plus`, attach both products.
4. Define an offering (`default`) with monthly and annual packages.
5. Upload Play service-account JSON and the App Store Connect in-app purchase key to RevenueCat.

### 5.4 Data

- No schema change. `/beeyou/subscriptions/{code}` keeps its shape.
- Add `rcAppUserId` and `rcEventId` fields for traceability (optional, additive).

---

## 6. Compatibility issues

**6.1 `by_ent_v1.` must survive — CRITICAL.**
`isPremiumSubscription` rejects anything else. If the client is switched to trust `CustomerInfo.entitlements.active` directly, the RTDB listener will downgrade users on the next sync (it re-verifies the token and falls back to `basic` on failure). Do not relax the client check as a shortcut. Let the Worker keep signing.

**6.2 Web has no real purchase path — HIGH.**
`nativePurchaseBridge.ts:250-266` returns synthetic success on web. RevenueCat's Capacitor SDK does not implement purchases on web; Web Billing is a separate Stripe-backed product requiring its own product catalog and checkout domain. Options: (a) configure RevenueCat Web Billing, (b) make web explicitly non-purchasable with an honest message, (c) keep the current behaviour — **not acceptable**, it fabricates receipts. Decide before migration; the code change differs per option.

**6.3 Trial semantics do not map 1:1 — HIGH.**
The current trial is a client/server construct: `DEFAULT_TRIAL_DAYS = 15`, `trialEndDate` computed locally, no store involvement. With RevenueCat, a trial exists **only if the store products carry an introductory offer**. If the App Store / Play products have no intro offer configured, migration silently removes the trial. Configure a 15-day intro offer on both stores *before* switching, and verify with `checkTrialOrIntroductoryPriceEligibility`.

**6.4 Identity: UID vs family code — MEDIUM-HIGH.**
RevenueCat's `app_user_id` should be the Firebase UID, not the family code (family codes change on re-pairing; UIDs do not). Webhooks only know the UID, so the Worker must resolve `uid → familyCode` via `/beeyou/users/{uid}` (`workerApi.ts:1902` shows the write shape). If a user has no such record, the webhook must fail loudly, not silently drop the event.

**6.5 Existing subscribers — MEDIUM.**
RevenueCat cannot adopt store subscriptions automatically. It supports a receipt-import migration, but only for subscribers whose receipts you can supply. **Verify whether any live subscribers exist before cutover.** If none (likely — the web trial never completed and mobile builds are unreleased), this risk disappears.

**6.6 Demo account — MEDIUM.**
`BEE-DEMO` bypasses the store entirely (`isDemoLifetime`, `getForeverPremiumDemoSubscription`). Keep it out of RevenueCat: no `logIn`, no offering, no webhook. Ensure the sync endpoint short-circuits for `demo@beeyou.app` exactly as `/verify` does today (`workerApi.ts:3114`).

**6.7 Grace period mapping — MEDIUM.**
Current code models `grace_period` as 16 days. RevenueCat reports `billing_issues_detected_at` plus `grace_period_expires_date`. If the mapping is wrong, users lose access during a card retry — the most common RevenueCat migration complaint.

**6.8 Restore semantics — LOW.**
RC restore returns `CustomerInfo` for the current store account, which may differ from the Firebase account. Sync must key on the UID passed to `logIn`, and the UI must handle "restored for a different account".

**6.9 Webhook ordering and duplicates — LOW.**
RC may deliver out of order. Guard writes with `event_timestamp_ms` so a stale `EXPIRATION` cannot overwrite a newer `RENEWAL`.

**6.10 Plugin swap on native builds — MEDIUM.**
Removing `@capgo/native-purchases` requires `cap sync` and fresh iOS/Android builds. Both stores' review cycles apply. Plan the removal for after cutover, not with it — keep the dependency until RC is proven.

**6.11 Offline behaviour — LOW.**
The signed local cache already handles offline. RC's `CustomerInfo` cache is a second source; do not let it override the signed record.

**6.12 Rollback — MEDIUM.**
Keeping `/api/subscription/verify` alive during migration gives a one-flag rollback. Removing it in the same release removes that option.

---

## 7. Migration steps

**Phase 0 — Preconditions (no code).**
Confirm subscriber count. Configure 15-day intro offers on both stores. Create the RC project, import products, define `plus` and `default` offering. Confirm the web purchase decision (§6.2).

**Phase 1 — Server first, dual-write.**
Add `/api/subscription/sync` and `/api/subscription/rc-webhook`; keep every existing endpoint. Webhook writes the same RTDB shape with the same signing key. Nothing user-visible changes. Verify with RC sandbox events that RTDB records appear and the client listener unlocks.

**Phase 2 — Client purchase path.**
Swap `nativePurchaseBridge` internals to RC; point `executePurchase` at `/sync`. Remove the web sandbox branch per the Phase 0 decision. Ship behind a flag if possible (`beeyou_use_revenuecat`). Verify purchase, restore, cancel, expiry in sandbox on both platforms.

**Phase 3 — Cutover.**
Enable the flag for all users. Monitor webhook delivery and RTDB writes for a full billing cycle, including at least one renewal and one cancellation.

**Phase 4 — Cleanup.**
Retire `/api/subscription/verify` and the Pub/Sub webhook. Remove `@capgo/native-purchases`. Delete `verifyAppleJws` and the Google Play query helpers once no path references them.

**Rollback:** revert the flag; Phase 1 endpoints are additive and harmless if unused.

---

## 8. Test plan

| Area | Cases |
|---|---|
| Purchase | Monthly, annual, cancelled sheet, declined card, duplicate tap |
| Trial | Eligible, already-used, expired, no intro offer configured |
| Restore | Same account, different store account, no purchases |
| Lifecycle | Cancellation keeps access to period end; expiration downgrades; billing retry grants grace |
| Webhook | Each event type; duplicate delivery; out-of-order delivery; unknown `uid` |
| Identity | Sign-out/in; family re-pair; UID with no `/beeyou/users` record |
| Entitlement | Token present, absent, tampered, expired; RTDB listener downgrade path |
| Platforms | iOS sandbox, Android licence-test, web (per decision) |
| Offline | Airplane mode on launch with a cached signed entitlement |

---

## 9. Decisions required

1. **Web purchases** — RevenueCat Web Billing, or make web explicitly non-purchasable?
2. **Trial** — confirm a 15-day introductory offer will be configured on both stores, or accept that trials disappear.
3. **Existing subscribers** — confirm there are none, or supply receipts for import.
4. **Entitlement identifier** — confirm `plus` as the RC entitlement name (current code uses tier `premium`; the Worker maps between them).
5. **Rollback window** — how long `/api/subscription/verify` stays live after cutover.

---

## 10. Effort

Relative, excluding store review:

| Phase | Size |
|---|---|
| Phase 0 (store + RC configuration) | S–M, mostly waiting on store console approvals |
| Phase 1 (Worker endpoints) | M — two endpoints plus signing reuse in a 4.4k-line file |
| Phase 2 (client swap) | M — one bridge file plus two service functions |
| Phase 3 (cutover + monitoring) | S |
| Phase 4 (cleanup) | S |

The code work is moderate. The schedule risk is store configuration and review, not implementation.

---

## Summary

The existing architecture is closer to RevenueCat-ready than most: entitlements are server-signed, the client already trusts only signed records, and there is a live push channel via RTDB. RevenueCat slots in as the **verification source**, not the entitlement authority.

The two things that will bite: **relaxing the `by_ent_v1.` check** (downgrades everyone) and **assuming the 15-day trial carries over** (it does not, unless the stores are configured for it). Neither is a coding problem — both are decisions to make before Phase 1.

*End of assessment.*
