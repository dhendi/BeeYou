# BeeYou — Frontend Button & Navigation Audit

**Type:** Read-only audit. No source files, configurations, or application state were modified.
**Build audited:** web `v1.0.4-20261103` (live) · Android debug APK (same source)
**Method:** source inspection of every interactive element's handler, plus live verification of the flows below in Chrome at 390 × 844 with real pointer events.
**Date:** 20 November 2026

---

## 1. Priority finding — "Start 15-Day Free Trial" does not reach registration

| Field | Detail |
|---|---|
| **Issue ID** | AUD-01 |
| **Element** | `Start 15-Day Free Trial` button |
| **Location** | `src/components/AdaptiveOnboardingFlow.tsx:1342-1359` (onboarding step 3). Same CTA also at `src/components/PaywallModal.tsx:344-353` and `src/components/ThemeShopAndStudio.tsx:1066` |
| **Expected behaviour** | Opens the account registration flow so the user can create a family account, then starts the trial |
| **Actual behaviour** | Calls `handleStartTrial()` → `startFreeTrial()` → `purchaseSubscription()` → `executePurchase()`. For a user without an account, `executePurchase` returns `ACCOUNT_REQUIRED` and the step renders a red banner: *"A registered family account is required to activate an in-app subscription."* The button relabels to **"Retry Free Trial"**. **No navigation call exists anywhere in the handler chain.** |
| **Status** | **Confirmed** — verified live |
| **Severity** | **High** — the trial-to-registration path is a primary conversion route and currently dead-ends |
| **Evidence** | Source: `AdaptiveOnboardingFlow.tsx:435-521` (handler), `useSubscriptionState.ts:194-200` and `242-268` (delegation), `subscriptionService.ts:789-863` (ACCOUNT_REQUIRED return), `nativePurchaseBridge.ts:250-266` (web sandbox). Live: banner text captured, step remained "Step 3 of 3", URL unchanged, `beeyou_onboarding_completed` still `null`. Screenshot `test-evidence/shots3/trial-02-after-click.png` |
| **Recommended fix** | In `handleStartTrial`, check for an account first. When `getStoredFamilyAccount()` is null, open the auth modal **in register mode** instead of attempting a purchase, then resume the trial after registration succeeds. The modal already accepts `initialTab?: 'login' \| 'register' \| 'forgot_password'` (`FamilyAuthModal.tsx:52`), but nothing passes it: `ChildApp.tsx:791-793` renders `<FamilyAuthModal isOpen onClose />`, and the onboarding path calls `setShowFamilyAuthModal(true)` (`AdaptiveOnboardingFlow.tsx:581-582`) with no tab. The missing piece is a context-level "requested auth tab" (or an `openRegistration()` action) that both entry points can set. |

### Why the user perceives "nothing happens"

The button is not inert — it runs a handler and shows an error. Two factors make it read as dead:

1. **No navigation**, which is what the label implies. The label promises a trial; the outcome is an error demanding an account.
2. **The error is a red banner above the plan cards**, while the button sits at the bottom of a long step. On a phone the banner can be scrolled out of view at the moment of the tap, leaving only the button's label change as feedback.

### Related observation (not a separate defect)

`ThemeShopAndStudio.tsx:1066` labels a button "Start 15-Day Free Trial" but its handler calls `triggerUpgrade(...)`, which merely opens the paywall — whose own trial button hits the same `ACCOUNT_REQUIRED` path. A trial CTA that opens another trial CTA is circular, though it does not dead-end.

### Separate observation (outside audit scope)

For a **registered** account, `executePurchase` posts a synthetic sandbox receipt to `/api/subscription/verify` (`subscriptionService.ts:814-857`). The project's own test suite asserts that fabricated receipts are rejected, so the trial likely cannot complete on web even after registration. Server-side verification is outside this audit; recorded so the fix is not assumed to be purely a navigation change.

---

## 2. Confirmed issues

| Issue ID | Element | Location | Expected behaviour | Actual behaviour | Status | Severity | Evidence | Recommended fix |
|---|---|---|---|---|---|---|---|---|
| AUD-01 | `Start 15-Day Free Trial` | Onboarding step 3, Paywall, Theme Studio | Open registration, then start trial | Purchase attempted; guest receives `ACCOUNT_REQUIRED` error; no navigation | Confirmed | High | See §1 | Route to registration when no account exists |

No other confirmed non-navigating element was found in the audited flows.

---

## 3. Suspected issues

None outstanding. Every element that initially looked suspicious was traced and found to be either wired correctly or dependent on an environment I do not control:

| Element | Initial suspicion | Resolution |
|---|---|---|
| `Send Test Notification` | No visible change when tapped | Handler is `handleSendTestSystemNotification`; without notification permission the browser shows nothing. Environment-dependent, not a defect. Not verified. |
| `Pair Now` | Unverified | Requires device pairing; out of reach here. |
| Doom/fidget buttons without `onClick` | Looked inert in a static scan | They use `onPointerDown` handlers — correct for press-and-hold controls. |

---

## 4. Verified working

All checked with real pointer events in the running app.

| Issue ID | Element | Location | Expected | Actual | Status |
|---|---|---|---|---|---|
| NAV-01 | `Get Started` | Onboarding step 1 | Advance to step 2 | Step 2 of 3 | Working |
| NAV-02 | `Back` | Onboarding step 2 | Return to step 1 | Step 1 of 3 | Working |
| NAV-03 | `Back` | Onboarding step 3 | Return to step 2 | Step 2 of 3 | Working |
| NAV-04 | `Create New Family` tab | Auth modal | Registration form | 4 inputs incl. confirm-password | Working |
| NAV-05 | `Sensory` | Child header | Accessibility panel | Panel opened | Working |
| NAV-06 | `Profiles` | Child header | Profile chooser | "FAMILY PROFILES" dialog | Working |
| NAV-07 | `Choose Tools & Widgets` | Home empty state | Dashboard customiser | "Dashboard Tools 0/14 Active" | Working |
| NAV-08 | `Forgot password?` | Auth modal | Recovery form | "Recover Family Account & PIN" card | Working |
| NAV-09 | `Change PIN` | Caregiver Settings | PIN form | Inline form with current/new/confirm | Working |
| NAV-10 | `Main App` | Caregiver Settings | Return to child surface | Returned to onboarding/child | Working |
| NAV-11 | Child bottom dock (5 tabs) | Child surface | Switch view | 5/5 correct active state (Android run) | Working |
| NAV-12 | `Continue with Free Plan` | Onboarding step 3 | Enter app | App entered, onboarding marked complete | Working |

### Static checks

- **No empty click handlers** — zero matches for `onClick={() => {}}`, `onClick={undefined}`, `onClick={() => null}` across `src/`.
- **No dead links** — zero `href="#"`, `href=""`, or `href={undefined}` in components.
- **Modal wiring is sound** — 52 modal-opening setters checked; every one is gated by a rendered modal, either globally in `ChildApp.tsx` or locally in its own component.
- **Legal pages resolve** — `/privacy.html`, `/terms.html`, `/delete-account.html` each 307 → 200 with the correct document title, not the SPA shell.

---

## 5. Not verified

| Item | Why |
|---|---|
| `Send Test Notification` | Requires notification permission grant |
| `Pair Now`, QR pairing | Requires a second device |
| Trial completion for a registered account | Requires an account; server verification is out of scope |
| Purchase, restore, receipts | Requires store sandbox |
| Caregiver Alerts / Reports / Resources actions | Requires an authenticated caregiver session with data |
| iOS interactive elements | No macOS/Xcode |

---

## 6. Scope note for the client

The live web deployment still serves `contact@dhen.ca` on the privacy page — the contact-address change exists in the local source and the packaged APK but has **not been deployed**, since deployment is outside this engagement. Any link audit performed against the live site will still see the old address.

---

## 7. Summary

The interface is in better shape than the reported symptom suggests. Of twelve navigation paths tested, eleven work correctly, and the static scan found no empty handlers, dead anchors, or orphaned modals.

**One confirmed defect (AUD-01):** the trial button is wired to a purchase flow that requires an account the user does not yet have, and nothing in that chain opens registration. The fix is small and well-supported by existing code — `FamilyAuthModal` already accepts an `initialTab` of `'register'`; the plumbing to pass it is what is missing.

The most useful next step before implementation is to confirm the intended product behaviour: should the trial button create the account first and then start the trial, or should it open registration and let the user choose a plan afterwards? The recommended fix assumes the former.

*End of audit.*
