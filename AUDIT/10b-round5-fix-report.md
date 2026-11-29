# BeeYou — Round 5 Fix Report

**Date:** 29 November 2026
**Scope:** implement the code-level items from `09-remaining-work-audit.md`, verify each, re-audit.
**Files changed:** 6 application files + 1 test file.

---

## 1. Implemented

| ID | Item | Change | Status |
|---|---|---|---|
| R1 | Web purchase fabricated a successful order | `executeNativePurchase` now fails honestly on non-native platforms | **Fixed and verified** |
| R2 | Backup-email recovery silently misrouted | Ported `/api/family/recover-email` to the Worker + added a backup-email index | **Fixed and verified** |
| R3 | Caregiver event relay never reached the server | Ported `POST /api/caregiver/event` to the Worker | **Fixed and verified** |
| R6 | `'web_stripe'` false provider label | Returns `'web'`; legacy value kept in the union for stored records | **Fixed and verified** |
| R7 | Build could not be identified | Version rendered in child Me and caregiver Settings | **Fixed and verified** |
| R4 | No manual/VIP entitlement path | **Not implemented** — needs decision D4 | Blocked |
| R5 | Trial is not a store construct | **No code change possible** — store console configuration | Blocked |
| R8 | `npm run dev` broken (Miniflare `spawn EFTYPE`) | **Not fixed** — environment/toolchain issue | Open |

---

## 2. R1 — web purchase no longer fabricates success

`src/services/nativePurchaseBridge.ts`

```ts
return {
  success: false,
  storeProvider: provider,
  error: 'Purchases are not available in the browser. Please start your trial in the BeeYou iOS or Android app.',
  errorCode: 'STORE_UNAVAILABLE',
};
```

Replaced a branch that returned `success: true` with a locally invented `ord_...` id and computed expiry. `STORE_UNAVAILABLE` is an existing code in the `NativePurchaseResult` union — no type widening.

**Verified at the bridge:**

```
provider: web
success: false
errorCode: STORE_UNAVAILABLE
error: Purchases are not available in the browser...
hasOrderId: false
```

`scripts/test-part5-subscriptions.ts` P5-01 updated to assert the honest failure instead of the fabrication. Suite result: **79 passed, 0 failed.**

**Not verified in the UI:** the paywall branch that renders `result.error` was exercised with the demo account, which short-circuits to a demo entitlement before reaching the store. The display path itself is unchanged and previously observed working with other purchase errors.

---

## 3. R2 — recover-email ported

`src/workerApi.ts`

- New `POST /api/family/recover-email` (public, used before sign-in).
- Resolves a **primary** address via `/beeyou/familyAccounts/{emailKey}`.
- Resolves a **backup** address via a new `/beeyou/backupEmailIndex/{emailKey}` written whenever family state saves a `backupEmail`.
- Returns the same contract the client reads: `{ success, found, primaryEmail, maskedPrimaryEmail, familyCode }`.

**Verified against a mocked RTDB:**

| Case | Result |
|---|---|
| Primary email | 200 `found:true`, correct `primaryEmail`, masked value |
| Backup email | 200 `found:true`, resolves to the **primary** address |
| Unknown email | 200 `found:false` with message |
| Malformed input | 400 with validation message |

**Residual risk:** the endpoint is unauthenticated by necessity and has no rate limit in the Worker. The Express server had `recoverEmailLimiter`; the Worker has no equivalent without a KV/Durable Object binding. It reveals whether an address exists and returns the primary address on a match. Acceptable only because it is required for password recovery, but worth a binding-backed limiter later.

---

## 4. R3 — caregiver event relay ported

`src/workerApi.ts`

- `POST /api/caregiver/event`, authenticated + family-authorized.
- Validates the pairing code (`^[A-Z0-9-]{4,32}$`), stamps `eventId` / `sentAt`.
- Writes `/beeyou/events/{code}/latest` (the path the client already listens on).
- Mirrors alert state into `/beeyou/families/{code}`: `activeAlert`, bounded `alertHistory` (50), acknowledgement status, and clearing on resolve.

**Deliberately omitted:** the Express handler's in-memory caregiver session sync. The Worker is stateless and has no session store; replicating it would need a new persistence design. Documented rather than faked.

**Verified with a faithful nested-path RTDB mock:**

| Case | Result |
|---|---|
| Unauthenticated | 401 (previously 404 from the catch-all) |
| Invalid code | 400 |
| `CAREGIVER_ALERT` | 200; `activeAlert` + `alertHistory` written |
| `CAREGIVER_ALERT_ACK` | 200; status `acknowledged`, responder and message recorded |
| `ALERT_RESOLVED` | 200; `activeAlert` cleared to null |
| `CHILD_HEARTBEAT` | 200; latest event stored |

---

## 5. R6 and R7

**R6:** `getStoreProvider()` returns `'web'`. `StoreProvider` keeps `'web_stripe'` as a legacy member so previously stored records still type-check. Only two references existed; no comparisons.

**R7:** `APP_RELEASE_VERSION` rendered as `Version v1.0.4-20261103` at the foot of the child **Me** tab and the caregiver **Settings** tab. Verified in both surfaces on the built app.

---

## 6. Test results

| Run | Result |
|---|---|
| `npx tsc --noEmit` | **0 errors** |
| `npm run build` | **Success** |
| `test:part5` (subscriptions) | **79 passed, 0 failed** |
| `test-backend-architecture-and-api` | 1 failure — see below |
| UI verification (version ×2, purchase bridge) | Pass |

### The one failing backend test

`Valid store verification grants Premium with HTTP 200` fails with:

```
502 {"error":"claim_persistence_failed","message":"Failed to record receipt ownership claim before activating subscription."}
```

**Cause: test harness gap, not a product defect.** The anti-replay claim flow (`workerApi.ts:1318-1365`) does a conditional write requiring an `ETag` from the RTDB GET. The test's mock never returns an `ETag` header — `grep ETag` over the test file returns zero matches — so the claim always fails.

**Evidence this is not caused by these changes:**
- The claim path is not touched by any edit in this round.
- The same happy path passes in `test:part5`: "Valid certificate-chain fixture processed cleanly with HTTP 200", "Status updated to active", "Tier updated to premium", "Entitlement token cryptographically signed".

Fixing the mock would require ETag support in `scripts/test-backend-architecture-and-api.ts`. Not done — it is test infrastructure, outside the fix list, and the behaviour is already covered by Part 5.

---

## 7. What remains

**Blocked on decisions:** R4 (manual grants — D4), R5 (trial intro offer — D2), RevenueCat Phase 0 (D1–D6).

**Blocked on environment:** R8 (`npm run dev`), Android verification, ME-03/ME-06 device checks, iOS.

**Blocked on account/approval:** registration end-to-end, live purchases.

**Not started:** RevenueCat migration itself (zero references in `src/`).

**Largest single gap unchanged:** nothing is deployed. Live remains `v1.0.4-20261103` and still serves `contact@dhen.ca`. Every fix from Rounds 2–5 exists only on this machine.

---

## 8. Residual risks introduced this round

1. **R2 is unauthenticated and unthrottled.** Enumeration surface. Mitigate with a KV-backed limiter when bindings are added.
2. **R2 depends on a new index node.** Existing families created before this change have no `/beeyou/backupEmailIndex` entry until their state next saves with a `backupEmail`. Backfill would need a one-off script.
3. **R3 omits session sync.** Caregiver "last active" timestamps will not be updated by the server relay. The client's Firebase path still writes them.

*End of report.*
