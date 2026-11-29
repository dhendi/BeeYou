# BeeYou — Round 6 Fix Report

**Date:** 29 November 2026
**Scope:** review the two ChatGPT-authored documents, fix the remaining code-level items, correct one earlier finding.
**Files changed:** 3 (`vite.config.ts`, `server.ts`, `scripts/test-backend-architecture-and-api.ts`).

---

## 1. Review of the ChatGPT documents

`QA/11-revenuecat-phase-0-checklist.md` and `QA/12-dhen-handoff.md` are documentation only — no code, no configuration, no dependency. They encode D1–D8 and split ownership between Dhen (account/store) and the user (setup).

**Accurate.** No RevenueCat implementation exists (`grep -rli revenuecat src/` → 0). Web purchases no longer fabricate success. The `by_ent_v1.` constraint is stated correctly in both documents. The Phase 0 blocker list is correct: RevenueCat access, store intro offers, store credentials, console confirmation of subscriber count.

**Two corrections:**

1. **D6 is misdescribed.** In the pre-migration audit, D6 asks *how long `/api/subscription/verify` stays live after cutover* (the rollback window). The checklist restates it as "no production legacy payment system/subscribers", which is a different question and overlaps D3. The rollback-window decision is still open.

2. **D4 rests on a false premise.** The checklist and handoff treat manual grants as a gap that is being excluded. There is no gap — see §2.

---

## 2. Correction: R4 was wrong

My Round 5 report claimed *"no path can issue a manual, VIP, or lifetime entitlement"*. That is false.

`scripts/grant-family-premium.cjs` is an admin CLI that:

- authenticates with `ADMIN_EMAIL` / `ADMIN_PASSWORD`,
- signs a `by_ent_v1.` entitlement (RS256, or a demo token),
- writes `/beeyou/subscriptions/{familyCode}` with `orderId: ADMIN-GRANT-{timestamp}`,
- is covered by the backend suite (SEC-14: "updates server-authoritative beeyou/subscriptions", "zero hardcoded passwords").

**Revised status:** R4 = **not a gap**. Manual grants exist as an operator CLI. There is no in-app UI for them, but that is a product choice, not a missing capability. D4 is moot.

The client-side `grantCloudFamilySubscription` stub remains correct: it blocks client-side grants by design, which is why the CLI exists instead.

---

## 3. R8 — local development fixed

**Was:** `npm run dev` crashed with `spawn EFTYPE` from Miniflare, blocking all local work.

**Cause:** `server.ts` starts Vite in middleware mode for SPA serving. Vite loaded `vite.config.ts`, which unconditionally registered `cloudflare()` from `@cloudflare/vite-plugin`; that plugin spawns `workerd`, which fails on this Windows setup. The Express dev server handles every `/api` route itself — the Cloudflare plugin was never needed on that path.

**Fix (3 lines, both reversible):**

- `server.ts` — sets `process.env.BEEYOU_EXPRESS_DEV = '1'` before importing Vite.
- `vite.config.ts` — `process.env.BEEYOU_EXPRESS_DEV ? null : cloudflare()`, filtered.

`wrangler dev` and `vite build` run without the flag, so the Cloudflare plugin is unchanged for deployment and production builds.

**Verified:**

```
npm run dev → "[Child Tablet App] Listening on http://0.0.0.0:3000"
GET http://localhost:3000 → 200
Headless render → "Step 1 of 3 · Welcome to BeeYou"
```

`npm run build` still succeeds; `tsc --noEmit` clean.

---

## 4. ETag mock — backend suite now green

**Was:** `Valid store verification grants Premium with HTTP 200` failed with `claim_persistence_failed`. The anti-replay claim (`workerApi.ts:1318-1365`) requires an `ETag` from the RTDB read; the test mock returned none.

**Fix:** the mock's GET response now returns an `ETag` header derived from the path. No application code changed.

**Result:** backend suite **146/146 passed**, including the previously failing case. The suite can now be used as a clean gate.

---

## 5. Test summary

| Run | Result |
|---|---|
| `npx tsc --noEmit` | **0 errors** |
| `npm run build` | **Success** |
| `npm run dev` (start + render) | **Working** (was broken) |
| `test:part5` subscriptions | **79 / 79 passed** |
| `test-backend-architecture-and-api` | **146 / 146 passed** (was 145/146) |

---

## 6. Still open

| Item | Blocker |
|---|---|
| R5 — 15-day introductory offer | Store consoles (Dhen) |
| RevenueCat Phase 0 | RC account access + store credentials (Dhen) |
| Deployment of all fixes since Round 2 | `wrangler login` |
| R2 rate limiting | No KV/Durable Object binding; needs infrastructure decision |
| Backup-email index for pre-existing families | Populates on next family-state save; a backfill script would need Firebase writes |
| Android / iOS verification | Emulator stopped; no macOS |

---

## 7. Readiness

Code is ready for Phase 1 of the RevenueCat migration — the Worker endpoints can be added additively without touching the current purchase path. What is missing is entirely external: RevenueCat account access, the 15-day store offers, and store credentials.

Nothing is deployed. Live remains `v1.0.4-20261103`.

*End of report.*
