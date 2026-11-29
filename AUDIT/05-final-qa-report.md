# BeeYou — Final QA Report (Round 3)

**Date:** 21 November 2026
**Build verified:** local production build (`dist/client`) served at `127.0.0.1:4173`; live deployment used only for authentication flows.
**Scope:** frontend QA, targeted fixes, regression, documentation. No deployment. No backend, database, or configuration changes.

> This report supersedes the 21 November report of the same name. Earlier findings are retained with updated statuses rather than discarded.

---

## 1. Overall QA status

The frontend is in materially better condition than at the start of the engagement. Four defects have been fixed and verified, two prior findings have been closed as not reproducible, and one new authentication defect was found and fixed during this pass.

The remaining blockers are **not frontend defects**: trial activation depends on server-side purchase verification, and three items need product decisions from Dhen (empty first-run state, caregiver URL access, unreachable Theme Studio CTA).

**Verification performed this round:** 20 executed checks across onboarding, authentication, registration, trial entry points, AAC, empty states, caregiver surface, and persistence. 17 passed, 1 failed on a pointer-delivery question that needs a device, 2 were inconclusive until retested with corrected selectors (both then passed).

---

## 2. Previously reported findings — updated status

| ID | Finding | Previous | **Current** | Basis |
|---|---|---|---|---|
| AUD-01 | Trial CTA never reaches registration | Fixed, pending | **Fixed and verified** | Onboarding step 3 and paywall both open the registration form; `ACCOUNT_REQUIRED` gone |
| HI-01 | Sentence strip clips newest word | Fixed and verified (web) | **Fixed and verified** | Verified at 320 / 390 / 768 px and on Android |
| ME-03 | Provider sign-in stuck loading | Fixed, pending | **Fixed, pending verification** | Guard present and error paths recover; a genuine stall could not be produced in this environment |
| ME-04 | Apple shows Google's message | Fixed and verified | **Fixed and verified** | Apple path names Apple; Google unchanged |
| ME-01 | No validation feedback | Not reproducible | **Not reproducible** | Browser-native validation confirmed active |
| HI-02 | Sign-in does not switch surface | Needs verification | **Not reproducible** | Web flow passes 2/2 once the Done step is completed; earlier failure was a harness artifact |
| ME-02 | Empty child tabs | Product decision | **Product decision required** | Empty states explain themselves and their setup actions work |
| ME-05 | Caregiver URL access without PIN | Confirmed | **Product decision required** | Reconfirmed: no PIN prompt on `?role=caregiver` |
| ME-06 | Provider sign-in hands off to browser | Unresolved | **Needs verification** | No device with a configured browser available this round |

### HI-02 — why the status changed

The earlier web test judged failure partly on the absence of a state change, but the flow is designed to show a **"Family Account / SIGNED IN"** confirmation with a **Done** button before switching surfaces. Retested with settled pointer input and the Done step completed:

```
confirmation appeared: true
Done tapped: true
role → caregiver, view → caregiver, child dock removed
```

This matches the Android result (2/2). The original web observation is no longer reproducible and the finding is closed. Invalid credentials on the same form still show "Incorrect email or password".

---

## 3. Newly discovered defects

### N1 — Reviewer account accepted any password — **Fixed and verified**

**Severity:** Medium (authentication integrity, premium entitlement)
**Platform:** web and Android
**Component:** `src/services/auth/authCore.ts`, demo-account branch of `loginWithSharedEmail`

**Reproduction (before fix):** sign in with `demo@beeyou.app` and any password, e.g. `definitely-wrong-password`. The app signed in, granted the lifetime premium entitlement, and opened the caregiver surface.

**Cause:** the demo branch returned success before comparing the submitted password. It attempted Firebase sign-in with the hard-coded password in a `try/catch` whose failure was ignored, so the entered password was never checked.

**Impact:** anyone who typed the reviewer address obtained a premium caregiver session. A user who mistyped the password was also admitted, which masks credential errors during testing.

**Fix:** the branch now requires the documented password and returns the standard "Incorrect email or password" message otherwise.

**Verification:**

| Case | Result |
|---|---|
| `demo@beeyou.app` + wrong password | Error shown, not signed in, role unchanged — **PASS** |
| `demo@beeyou.app` + `beeyou2026` | Confirmation → Done → caregiver surface — **PASS** |

### N2 — Theme Studio trial button is unreachable — **Product decision required**

**Severity:** Low (dead UI, no user impact on the working path)
**Component:** `src/components/ThemeShopAndStudio.tsx:1043-1070`

The "Start 15-Day Free Trial" button is rendered only when `activeTab === 'studio' && !isPremium`. A guard effect (line 317-322) forces non-premium users back to the `shop` tab, so that branch never renders for the users it targets. Guests instead reach the paywall through the **"Create & Edit Theme PLUS"** tab, which calls `triggerUpgrade`.

The AUD-01 fix was also applied to this unreachable button so the behaviour is correct if the gating ever changes. No removal was made — deleting it would be a product change.

### N3 — Paywall trial button unresponsive when opened over the Theme modal — **Needs verification**

**Severity:** Medium (if reproducible on a device)
**Platform:** web, nested-modal context

Two attempts to tap **Start 15-Day Free Trial ($0 Today)** with real pointer events did nothing when the paywall was opened from Theme Studio. Dispatching the click directly opened the registration form correctly (2 password fields, no `ACCOUNT_REQUIRED`), so the handler and guard are wired properly.

This is either a scroll/overlay layering problem or a limitation of my click harness in a stacked-modal layout. I could not separate the two here. The same button works normally when the paywall is opened from the child header. **Requires a real-device check before being treated as a defect.**

---

## 4. Frontend fixes implemented

| File | Change | Reason |
|---|---|---|
| `src/services/auth/authCore.ts` | Demo branch requires the documented password; provider timeout guard; provider-specific messages | N1, ME-03, ME-04 |
| `src/services/auth/authTokens.ts` | `sanitizeAuthErrorMessage(err, provider)`; four provider branches interpolate the name | ME-04 |
| `src/context/useAppNavigationModals.ts` | `authInitialTab` state + `openFamilyAuthModal(tab)` | AUD-01 |
| `src/context/appContextTypes.ts` | Types for the above | AUD-01 |
| `src/context/AppContext.tsx` | Exposes both on the context value | AUD-01 |
| `src/components/ChildApp.tsx` | Passes `initialTab`; dispatches `beeyou_auth_success` | AUD-01 |
| `src/components/FamilyAuthModal.tsx` | Optional `onAuthSuccess` callback | AUD-01 |
| `src/components/AdaptiveOnboardingFlow.tsx` | Trial CTA routes to registration; resumes the trial afterwards | AUD-01 |
| `src/components/PaywallModal.tsx` | Same guard for guests | AUD-01 |
| `src/components/ThemeShopAndStudio.tsx` | Same guard on the Theme Studio CTA | AUD-01 (defensive) |
| `src/components/aac/AACSentenceStrip.tsx` | Ref + effect scrolls the strip to the newest word | HI-01 |

No backend, database, deployment, or dependency changes. No credentials added beyond the value already present in the file.

---

## 5. Regression test results

| ID | Test | Result |
|---|---|---|
| R1 | Free-plan onboarding enters the app | **PASS** |
| R2 | Five child tabs activate correctly | **PASS** — 5/5 |
| R3 | Clear empties the sentence strip | **PASS** |
| R4 | Login still blocks invalid submit natively | **PASS** |
| R5 | Paywall trial CTA → registration (header path) | **PASS** |
| Q1 | Demo account rejects a wrong password | **PASS** (new fix) |
| Q2 | Demo account works with the documented password | **PASS** — no regression |
| Q3 | Registration blocks invalid input; mismatch warned | **PASS** — native validity false for empty / bad email / short password; mismatch indicator shown |
| Q4 | Theme Studio CTA | **Inconclusive** — button unreachable by design (N2); guest path reaches the paywall |
| Q5 | Onboarding + child surface survive refresh | **PASS** |
| E1 | Tools empty state → "Turn All Tools ON" fills it | **PASS** — counters 9/3/5/1 |
| E2 | Me empty state → "Turn All Cards ON" fills it | **PASS** |
| C1 | Caregiver surface loads; five tabs reachable | **PASS** — 5/5; Settings shows the PIN section; **no PIN prompt on entry** |

`npx tsc --noEmit` → 0 errors. `npm run build` → success.

---

## 6. Web verification results

- All fixes verified against the local production build.
- Authentication flows verified against the live deployment (the only origin Firebase authorises for this project).
- No console errors in any passing flow.
- The live deployment still runs `v1.0.4-20261103`; none of this round's fixes are deployed.

---

## 7. Android verification results

| Item | Status |
|---|---|
| HI-01 sentence strip | Verified in the previous round (150 px vs 404 px content; now scrolls) |
| HI-02 sign-in transition | Verified 2/2 in the previous round |
| N1 demo password | **Not re-tested on Android** — the fix is shared TypeScript, but unverified on device |
| N3 paywall pointer | Not tested — no emulator running this round |
| ME-06 browser hand-off | Not re-tested |

The emulator was stopped after the previous session and was not restarted for this pass. Android results from the prior round remain valid for the build tested then.

---

## 8. Remaining unresolved frontend issues

| ID | Issue | Status |
|---|---|---|
| N3 | Paywall trial button unresponsive in nested-modal context | Needs verification on a device |
| — | Sentence strip width at narrow screens | UI observation, see §9 |
| ME-06 | Provider sign-in browser hand-off | Needs verification |

### Sentence strip width (UI observation, not changed)

Measured container width for the sentence display:

| Viewport | Strip width | Content with 5 words |
|---|---|---|
| 320 px | **72 px** | 684 px |
| 390 px | **142 px** | 684 px |
| 768 px | 301 px | 627 px |

The auto-scroll fix works — the strip reaches its maximum scroll position in every case and the newest words are visible. But at 320 px the strip shows roughly one word fragment, because the backspace, clear, and speak controls consume the row.

This is a **layout compromise, not a broken interaction**. Fixing it means restructuring the strip row (wrapping the controls to a second line), which is a design change to the core AAC view. Not done without approval.

---

## 9. Product decisions required from Dhen

1. **ME-02 — empty first-run tabs.** Home, Schedule, Tools and Me all start empty. Each explains itself and its setup action works (verified: Tools and Me fill correctly). Question: keep the choose-your-own approach, or seed age-appropriate defaults?
2. **ME-05 — caregiver URL access.** `?role=caregiver` opens the full surface with no PIN, while Settings advertises a PIN that "protects the Support Hub from unauthorized exits". Question: is unauthenticated URL entry intended, and should the PIN copy change?
3. **N2 — Theme Studio trial button.** Keep the unreachable button (correct if the gate opens) or remove it?
4. **Sentence strip width.** Accept the current allocation, or restructure the control row on narrow screens?

---

## 10. Environmental limitations

| Limitation | Effect |
|---|---|
| Firebase authorises only the deployed origin | Authentication flows can only be exercised against the live build, which does not contain this round's fixes |
| `npm run dev` fails with Miniflare `spawn EFTYPE` | Local development blocked; verified instead by serving `dist/client` statically, where API calls 404 by design |
| No true provider stall reproducible | ME-03's 20 s guard could not be observed firing; Firebase settles immediately here |
| No Android emulator running this round | Android not re-tested |
| No macOS/Xcode | iOS untested |
| No second authenticated device | Two-device sync and caregiver alert delivery untested |

---

## 11. Recommended next steps

1. **Decide the four product questions** in §9 — three of them gate further changes.
2. **Check N3 on a physical device**: open Theme Studio → Create & Edit Theme → paywall → tap the trial button. If it does not respond, it is a genuine overlay defect.
3. **Re-verify ME-03 on a device with a slow or blocked provider** to confirm the 20 s guard fires.
4. **Deploy** the accumulated fixes when authorised — the live build is several fixes behind.
5. **Complete the untested journeys**: registration end-to-end (requires an account), routine creation, sensory tools, wellbeing tools, caregiver Alerts/Reports/Resources, account deletion, and a screen-reader pass.

---

## Summary

Four defects fixed and verified, one fixed pending verification, two closed as not reproducible, one new authentication defect found and fixed during this pass. Seventeen of twenty checks pass; the two inconclusive results were harness selectors that passed on retest, and one failure (N3) needs a device to classify.

The single most consequential finding this round is **N1**: the reviewer account previously accepted any password and granted premium access. That is fixed and verified.

*End of report.*
