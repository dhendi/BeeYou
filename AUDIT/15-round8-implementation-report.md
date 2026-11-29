# BeeYou — Round 8 Implementation Report

**Date:** 29 November 2026
**Scope:** code-level production readiness — RevenueCat integration, recovery security, accessibility, tests.
**No production configuration, credentials, or deployments were changed.**

> **Revision note (29 Nov, later the same day).** Two details here were superseded after this report was written: the RevenueCat entitlement is **`beeyou_pro`**, not `plus`, and the product line has **three** tiers including lifetime. See `CHANGELOG_HANDOFF.md` → Round 9.

---

## 1. RevenueCat integration — implemented

### SDK selection

| Item | Value |
|---|---|
| Package | `@revenuecat/purchases-capacitor` |
| Version | **15.0.0** (latest) |
| Peer dependency | `@capacitor/core >= 8.0.0` |
| Project Capacitor | `8.5.2` |
| Compatibility | **Satisfied** — verified against the npm registry before installing |

Native rebuild required: `npm run cap:sync` then rebuild both platforms. `@capgo/native-purchases` is retained in `package.json` as the rollback path but is no longer imported.

### Components

| Requirement | Implementation |
|---|---|
| SDK integration | `src/services/revenueCatService.ts` — configure, identify, offerings, purchase, restore |
| Replace Capgo | `nativePurchaseBridge.ts` now calls RevenueCat; Capgo import removed |
| Preserve interfaces | `executeNativePurchase` / `restoreNativePurchases` signatures unchanged |
| Customer identification | `useSubscriptionState` calls `configureRevenueCat(firebaseUid)` on mount and on `beeyou_family_account_changed` |
| Server webhook | `POST /api/subscription/rc-webhook` |
| Server sync | `POST /api/subscription/sync` |
| RTDB sync | Both routes write `/beeyou/subscriptions/{code}` and `/beeyou/families/{code}/subscription` |
| `by_ent_v1.*` preserved | Both routes call `signServerEntitlementToken`; the client gate is untouched |
| Client never trusts CustomerInfo | `isPremiumSubscription` still requires the signed token; RC is only read for prices/diagnostics |
| Webhook auth | `Authorization: Bearer ${REVENUECAT_WEBHOOK_SECRET}`; 503 if unconfigured, 401 if wrong |
| Idempotency | `/beeyou/rcEvents/{eventId}` marker; duplicates return 200 `duplicate:true` |
| Ordering | `/beeyou/rcEventOrder/{uid}`; older events return 200 `stale:true` without writing |
| Event coverage | `INITIAL_PURCHASE`, `RENEWAL`, `UNCANCELLATION`, `PRODUCT_CHANGE`, `NON_RENEWING_PURCHASE`, `TEST`, `CANCELLATION`, `SUBSCRIPTION_PAUSED`, `BILLING_ISSUE`, `EXPIRATION`, `REFUND` |
| Demo preserved | `/sync` short-circuits `BEE-DEMO` with a signed demo record, no RevenueCat call |
| Web purchases | Still refused: `STORE_UNAVAILABLE`, no fabricated order |
| Product IDs | Unchanged: `app.beeyou.subscription.monthly` / `.annual` |
| Dynamic pricing | `getRevenueCatPrices()` reads `offerings.current` price strings |

### Entitlement mapping

`plus` → application tier `premium`. `expires_date` is required: both products are auto-renewing, so a null expiry is treated as inactive, matching the existing rule that store responses without an expiry are refused.

### Store mapping

`app_store` → `apple_app_store`, `play_store` → `google_play`, `stripe` → `web`, `promotional` → `promo`.

---

## 2. Security — recovery enumeration removed

The previous endpoint returned `{found, primaryEmail, maskedPrimaryEmail, familyCode}`, which disclosed account existence and the primary address.

**New design:**

- **Constant response** — `{ success: true, handled: <configuration flag> }` for known, unknown, backup and primary addresses alike. `handled` reflects server configuration only, never account state.
- **No address ever returned.** When the server can dispatch, it sends the Firebase reset itself via `accounts:sendOobCode`, so the primary address never leaves the Worker.
- **Abuse protection via RTDB**, not memory: a SHA-256 keyed throttle node is claimed with a conditional (`if-match`) write, which holds across Worker isolates. No in-memory limiter was added.
- **Client** falls back to the old typed-address reset only when the server reports `handled:false`, preserving recovery before the key is configured.

---

## 3. Accessibility — all screens clean

| Screen | Before | After |
|---|---|---|
| AAC board | 15 targets < 24 px | **0** |
| Schedule / Tools / Me | 1 each ("Remind me later", 93×16) | **0** |
| Home / onboarding / step 3 | 0 | 0 |

Fixes: `min-w/min-h-[24px]` on the tile badge and predictor controls, `py-1.5 min-h-[24px]` on the predictor chip, and `inline-flex min-h-[24px] px-2 py-1` on the prompt link.

Programmatic checks across 7 screens: **0** unlabelled buttons, **0** unlabelled inputs, **0** images without `alt`.

---

## 4. Caregiver verification

Round 7's session-node fix is covered by the new suite: alert → session + family + history, ack → acknowledged, heartbeat → timestamps, resolve → cleared, unauthenticated → 401, cross-family → 403.

---

## 5. Tests

| Suite | Result |
|---|---|
| `npx tsc --noEmit` | **0 errors** |
| `npm run build` | **Success** |
| `test:part5` | **79 / 79** |
| `test-backend-architecture-and-api` | **146 / 146** |
| `test:revenuecat` (new) | **53 / 53** |
| Accessibility scan (7 screens) | **0 violations** |
| Demo login → caregiver surface | **Pass** |

`test:revenuecat` covers: webhook auth (503/401/400), duplicate, stale, unknown user, purchase/renew/cancel/expire/billing/refund, sync active/inactive/401/403/demo/unconfigured, recovery enumeration resistance and dispatch, caregiver relay and session consistency.

### Failures found and fixed during development

| Failure | Cause | Resolution |
|---|---|---|
| Sync reported inactive for an active subscriber | `readRcEntitlement` read `entitlements` at the root instead of `subscriber.entitlements` | Unwrap `subscriber` — **real bug** |
| Demo sync did not take the demo path | Session tokens never carry `isDemo`; only reviewer tokens do | Test corrected to use the reviewer token |
| Recovery dispatch never fired | Test seeded the wrong email key (`_dot_`/`_at_` order) | Test seeds corrected |

---

## 6. Files modified

| File | Change |
|---|---|
| `package.json` | Added `@revenuecat/purchases-capacitor@^15.0.0`; added `test:revenuecat` |
| `src/services/revenueCatService.ts` | **New** — RC boundary, degrades when unconfigured |
| `src/services/nativePurchaseBridge.ts` | RevenueCat purchase/restore; Capgo removed |
| `src/services/subscriptionService.ts` | `executePurchase` uses `/api/subscription/sync`; pending-entitlement handling |
| `src/hooks/useSubscriptionState.ts` | RC identity on mount and account change |
| `src/workerApi.ts` | RC helpers, `/sync`, `/rc-webhook`, constant-response recovery, RTDB throttle |
| `src/services/auth/authSecurity.ts` | Honours server-handled reset; no longer reads `primaryEmail` |
| `src/components/onboarding/AACExperiencePromptModal.tsx` | 24 px minimum target |
| `scripts/test-revenuecat-integration.ts` | **New** — 53 assertions |

---

## 7. External configuration required (Dhen)

**Worker secrets:** `REVENUECAT_SECRET_KEY`, `REVENUECAT_WEBHOOK_SECRET`, `FIREBASE_WEB_API_KEY`.

**Client build env:** `VITE_REVENUECAT_IOS_KEY`, `VITE_REVENUECAT_ANDROID_KEY`.

**RevenueCat dashboard:** iOS/Android apps for `com.beeyou.app`; import both product IDs; entitlement `plus`; offering `default` with monthly + annual packages; App Store Connect key; Play service account; webhook URL `https://beeyou.dhendpanda.workers.dev/api/subscription/rc-webhook` with the same secret.

**Stores:** 15-day introductory offer on both; confirm no existing subscribers.

**Build:** `npm run cap:sync` and native rebuild for the new plugin.

Without these, `isRevenueCatAvailable()` is false and purchases return `STORE_UNAVAILABLE` — a safe, honest failure, not a crash.

---

## 8. Status classification

**Implemented and tested:** RC service boundary, sync, webhook (auth/idempotency/ordering/mapping), entitlement signing, demo bypass, web refusal, recovery enumeration fix, accessibility, caregiver session sync.

**Implemented, not externally verifiable:** real purchase, restore, renewal, refund and webhook delivery from RevenueCat; offering prices; native builds. No store or RC account exists here.

**Blocked by external access:** RC project, store offers, credentials, deployment, Android/iOS runtime.

**Not implemented, by instruction:** manual VIP/lifetime grants and any grant tooling. `scripts/grant-family-premium.cjs` was left untouched.

---

## 9. Confirmation

No production credentials, secrets, Firebase data, Cloudflare configuration, or deployment settings were created or modified. No deployment was performed. Tests ran against in-memory mocks and the local production build only.

*End of report.*
