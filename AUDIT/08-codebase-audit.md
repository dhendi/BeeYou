# BeeYou — Read-Only Codebase Audit: Is RevenueCat the Only Remaining Major Task?

**Date:** 27 November 2026
**Type:** Strict audit. No files modified, no dependencies installed, no configuration changed, nothing deployed.
**Reference:** `docs/revenuecat-migration-assessment.md` (23 Nov), `QA/07-decision-record.md` (26 Nov).

---

## 1. Verdict

**No. RevenueCat is the largest remaining task, not the only one.**

Three categories of work remain:

1. **Subscription/entitlement** — RevenueCat migration plus three smaller subscription gaps the assessment did not cover.
2. **Integration defects** — two live client calls to Worker endpoints that do not exist.
3. **Delivery and verification** — nothing is deployed, several platforms and journeys are untested, and local development is broken on this machine.

The codebase itself is in good shape: no TODO/FIXME markers in `src/`, no deliberately skipped tests, all prior fixes intact, and a substantial automated test suite exists.

---

## 2. State verification

All fixes from the previous rounds are present:

| Fix | Evidence in source |
|---|---|
| AUD-01 trial → registration | `openFamilyAuthModal` in context and three CTAs |
| HI-01 strip auto-scroll | `stripScrollRef` ×3 in `AACSentenceStrip.tsx` |
| HI-01b narrow-width layout | wrap classes in `AACSentenceStrip.tsx` |
| ME-03 provider timeout | `withAuthTimeout` ×3 in `authCore.ts` |
| ME-04 provider-aware messages | provider parameter in `authTokens.ts` |
| N1 demo password guard | password comparison in `authCore.ts` |
| N3 modal stacking | `showPaywallModal` effect in `ThemeCustomizerModal.tsx` |
| ME-05 honest PIN copy | "device-level lock, not account security" |
| N2 dead CTA removed | block deleted from `ThemeShopAndStudio.tsx` |

Repository is not a Git working tree — no commit status available.

---

## 3. Subscription and entitlement findings

| ID | Finding | Severity | Status |
|---|---|---|---|
| S1 | **Web purchase fabricates success.** `nativePurchaseBridge.ts:250-266` returns a synthetic order on web; `executePurchase` then posts it to `/api/subscription/verify`, which rejects it. | High | **Confirmed, unresolved** — decision required |
| S2 | **15-day trial is not a store construct.** `DEFAULT_TRIAL_DAYS = 15` at `subscriptionService.ts:46`, `trialEndDate` computed locally. No introductory offer exists in client code. Whether the stores have one configured cannot be verified from the repo. | High | **Config dependency** |
| S3 | **No admin/manual grant path.** `grantCloudFamilySubscription` (`subscriptionService.ts:458`) is a deliberate stub that logs "Direct client write blocked" and returns false. `getPermanentPremiumSubscription` exists but no API or UI can create the server record it requires. VIP/lifetime entitlements cannot be issued. | Medium | **Unfinished or intentionally blocked — needs Dhen's call** |
| S4 | **Entitlement key rotation requires a client rebuild.** Public JWK is hardcoded at `subscriptionService.ts:58`; private JWK is Worker-only (`SERVER_ENTITLEMENT_PRIVATE_KEY_JWK`). Rotating the key without shipping a new client invalidates every entitlement check. | Medium | **Config dependency** |
| S5 | **Worker secrets are external to the repo.** Ten `env.*` values are referenced in `workerApi.ts`; `wrangler.jsonc` declares none. RevenueCat adds three more. All must be set in the Cloudflare dashboard. | Medium | **Config dependency** |
| S6 | `getStoreProvider()` returns `'web_stripe'` on web (`nativePurchaseBridge.ts:92`) but no Stripe integration exists. | Low | **Misleading label** |
| S7 | Reviewer entitlement bypass (`BEE-DEMO` / `demo@beeyou.app`) bypasses store and server verification by design. | — | **Intentional — must be preserved in migration** |
| S8 | Webhook covers Google `BILLING_RETRY`, `CANCEL`, `DID_RENEW`, `EXPIRED`, `REFUND`, `REVOCATION` and Apple equivalents, with event-id idempotency and signature verification (`verifyAppleJws`). | — | **Complete for the current stores** |
| S9 | Subscription tests exist: `npm test` (backend architecture/API), `test:part5`, `test:entitlements`, plus Firebase-emulator suites. | — | **Coverage present** |
| S10 | Android Play Billing permission is present in the merged manifest (contributed by the Google Play Billing library, not the app manifest). iOS IAP is App Store Connect configuration, not an entitlements file. | — | **No gap** |

### What the assessment got right

- `@capgo/native-purchases` is the only purchase SDK; no RevenueCat, Stripe, or Supabase.
- Product IDs, `plus`-equivalent tier model, `by_ent_v1.` gate, RTDB storage endpoints, webhook handler, and UID→familyCode requirement are all as described.
- The 20 s provider timeout is now present in both providers.

### What the assessment missed

- **S3** — no admin grant path at all. This matters if Dhen expects to issue lifetime/VIP access manually.
- **S4** — hardcoded public key makes rotation a release event.
- **S6** — misleading `web_stripe` provider label.
- The existing test suite (`test:part5`, `test:entitlements`) was not mentioned; it reduces migration risk.
- The two non-subscription integration gaps below.

---

## 4. Non-subscription integration gaps

| ID | Finding | Impact |
|---|---|---|
| I1 | `authSecurity.ts:143` POSTs `/api/family/recover-email`. No Worker handler exists. The `if (res.ok)` guard silently falls through to the entered address. | **Backup-email recovery does not work.** Firebase reset still goes to the typed address, so the user gets no error — just the wrong destination. |
| I2 | `caregiverPeerChannel.ts:237` POSTs `/api/caregiver/event`. The Worker only implements `/api/caregiver/events/` (plural, SSE GET). The relay always fails silently; Firebase RTDB and WebRTC fallbacks carry delivery. | **Server-side alert relay is dead.** Alerts still arrive through other channels, but there is no audit trail and the `serverSent` path never succeeds. |
| I3 | `/api/caregiver/login` appears only in a comment in `apiClient.ts:68`; no live caller. | No action. |

No TODO/FIXME/XXX/HACK comments exist in `src/`. No skipped tests. These two are silent fallbacks, not flagged work.

---

## 5. Delivery and verification gaps — the bigger picture

| Item | Status |
|---|---|
| **Deployment** | **All fixes are local.** Live is still `v1.0.4-20261103`; the live privacy page still serves `contact@dhen.ca`. Blocked on `wrangler login`. |
| Android verification of N1 / N3 / HI-01b | Not done. Shared TypeScript, unverified on device. |
| Registration end-to-end | Never completed against live Firebase. |
| Screen-reader pass | Never done. Largest untested risk for an AAC product. |
| Untested feature areas | Routines (creation/execution/timers/print), sensory tools, calm paint, wellbeing tools, caregiver Alerts/Reports/Resources, device pairing, password reset, account deletion, hardware back button. |
| iOS | No macOS/Xcode. Untested. |
| ME-06 provider hand-off | Needs a device with a configured browser. Unverified. |
| ME-03 timeout runtime | Guard implemented and inspected; no stall reproducible here. Still pending. |
| `npm run dev` | Fails with Miniflare `spawn EFTYPE` on Windows. Local development blocked; static-build serving is a workaround. |
| Version string | Not surfaced anywhere in the UI — you cannot tell which build a user is on. |

---

## 6. Complete remaining work list

### A. Subscription / entitlement

1. Decide web purchases — RevenueCat Web Billing, or web explicitly non-purchasable. Remove the fake sandbox path either way.
2. Configure 15-day introductory offers on both stores before cutover.
3. Decide whether manual VIP/lifetime grants are needed; if yes, build a server-side grant endpoint (S3).
4. Plan entitlement key rotation as a coordinated client+Worker release (S4).
5. Add `REVENUECAT_SECRET_KEY`, `REVENUECAT_WEBHOOK_SECRET`, `REVENUECAT_PROJECT_ID` to the Cloudflare dashboard (S5).
6. Execute the five-phase RevenueCat migration in `docs/revenuecat-migration-assessment.md`.
7. Rename or remove the misleading `'web_stripe'` provider label (S6).

### B. Integration defects

8. Implement `/api/family/recover-email` in the Worker, or remove the call and accept primary-email-only recovery.
9. Implement `/api/caregiver/event` POST in the Worker, or remove the dead relay branch from `caregiverPeerChannel.ts`.

### C. Delivery and QA

10. Deploy — requires Cloudflare login.
11. Re-verify N1, N3, HI-01b on Android.
12. Complete registration end-to-end (needs approval to create a live account).
13. Screen-reader pass over navigation and the AAC board.
14. Test the untested feature areas listed in §5.
15. Fix the Miniflare `spawn EFTYPE` failure.
16. Surface a build/version string in Settings.
17. Verify ME-03 and ME-06 on a device.

---

## 7. Confirmation

This audit was strictly read-only. No source file, configuration, dependency, or deployment was modified. Only the audit document itself was created. No tests were executed that could write state.

**Bottom line:** RevenueCat is the biggest job, but it is not the only one. Two silent API gaps and an unshipped build need attention first; a manual-grant capability may be missing entirely.
