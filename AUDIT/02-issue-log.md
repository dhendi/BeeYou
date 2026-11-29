# BeeYou — QA Assessment
## Document 2: Issue Log

**Builds:** web `v1.0.4-20261103` · Android debug APK from the same source (`com.beeyou.app`)
**Environments:** Chrome 390 × 844 · Android API 36 emulator (Pixel 5 profile) driven by Appium 2.19 + UiAutomator2 3.10
**Date:** 20 November 2026

### Severity

| Level | Definition |
|---|---|
| Critical | Prevents essential use or causes a major user-facing failure with serious consequences |
| High | Breaks an important feature, primary interaction, navigation path, or user journey |
| Medium | Meaningful usability, validation, or interaction problem without preventing use |

### Status

| Term | Meaning |
|---|---|
| Confirmed | Reproduced through actual testing |
| Intermittent | Occurs inconsistently across repeated attempts |
| Needs verification | Evidence is platform-specific or incomplete; not safe to treat as settled |
| Suspected | Possible cause supported by evidence, not confirmed |
| UX observation | Design or usability concern needing a product decision |

---

## Summary

> **Current statuses (Round 3, 21 Nov).** The table records final state; the detailed entries below preserve the original evidence and reproduction steps. Fixes and verification detail are in `05-final-qa-report.md`.

| ID | Title | Severity | **Final status** | Notes |
|---|---|---|---|---|
| AUD-01 | Trial CTA never reaches registration | High | **Fixed and verified** | Onboarding and paywall paths verified |
| HI-01 | AAC sentence strip clips the newest words | High | **Fixed and verified** | 320 / 390 / 768 px and Android |
| HI-01b | Strip too narrow to confirm a sentence on phones | High | **Fixed and verified** | 76→284 px at 320 px; layout accepted |
| HI-02 | Sign-in does not complete the surface switch | High | **Not reproducible** | Passes on web and Android once the Done step is completed |
| ME-01 | No validation feedback for invalid sign-in input | Medium | **Not reproducible** | Browser-native validation is active |
| ME-02 | All four child tabs empty after onboarding | Medium | **Resolved — keep as designed** | All four empty states verified: copy present, CTA works |
| ME-03 | Provider sign-in locks the form indefinitely | Medium | **Fixed, pending verification** | Guard added; hang path not reproducible here |
| ME-04 | Apple sign-in gives wrong or absent feedback | Medium | **Fixed and verified** | Provider name now correct on all branches |
| ME-05 | Caregiver surface opens from a URL without a gate | Medium | **Copy fixed and verified** | PIN is a device lock, not auth; misleading copy corrected. Real access control = backend |
| ME-06 | Provider sign-in hands off to the system browser | Medium | **Needs verification** | No device with a configured browser this round |
| N1 | Reviewer account accepted any password | Medium | **Fixed and verified** | New finding; premium session was obtainable |
| N2 | Theme Studio trial button unreachable | Low | **Fixed and verified** | Dead block deleted; Studio tab still routes to the paywall |
| N3 | Paywall trial button unresponsive over Theme modal | Medium | **Fixed and verified** | Round 4: two overlays stacked; theme modal now closes when the paywall opens |

---

# HI-01 — AAC sentence strip clips the newest words

**Severity:** High
**Status:** Confirmed on web and Android

**Description**
The sentence strip above the AAC word grid does not keep the most recently added word visible. As the sentence grows, the newest word is clipped or pushed out of view, and the strip does not scroll to follow it.

**Reproduction steps**
1. Complete onboarding on the free plan.
2. Open the **AAC** tab and dismiss the first-visit prompt with "Yes, I Know".
3. Tap **I**, then **Want**, then **Help**.
4. Observe the strip without swiping it.

**Expected behaviour**
The newest word is fully visible after each tap, or the strip scrolls so it stays in view.

**Actual behaviour**
**Android (Appium, API 36):** strip visible width **150 px** against **404 px** of content; scroll position **0** after three taps; the last tile extends **121 px** beyond the visible edge. The screenshot shows "I" complete, "Want" cut mid-tile, and "Help" entirely absent.

**Web (Chrome 390 px):** strip **142 px** visible against **293 px** of content, scroll position **0**, newest word off-view.

**User impact**
The strip is how an AAC user confirms what they are about to say. Hiding the newest word removes that confirmation at the moment it matters. Content is swipe-reachable, so nothing is permanently lost, but nothing indicates swiping is needed.

**Evidence**
- `qa-appium/evidence/HI-01-02-sentence-strip.png` (Android)
- `qa-appium/evidence/HI-01.json` (measurements)
- `test-evidence/shots2/s6-strip.png` (web close-up)

**Recommended resolution**
Scroll the strip to its end whenever a word is added. Consider reclaiming width from the secondary controls beside it, or rendering the newest word first. Verify at 320 px, 390 px, and tablet widths.

---

# HI-02 — Sign-in does not complete the surface switch

**Severity:** High
**Status:** **Needs verification** — observed on web, not reproduced on Android

**Description**
On web, submitting valid credentials left the sign-in modal on the credential form with no error and no surface change. On Android the same credentials complete successfully, but only after an extra confirmation step.

**Reproduction steps**
1. Fresh profile / freshly installed app.
2. **Log in here** → `demo@beeyou.app` / `beeyou2026` → **Caregiver**.
3. Tap **Sign In to Family Space**.

**Expected behaviour**
Sign-in completes and the caregiver surface opens, directly or after a clearly labelled confirmation step.

**Actual behaviour**
- **Android:** the modal switches to a "Family Account — SIGNED IN" confirmation showing the family code and synced profiles, with a **Done** button. Tapping **Done** opens the caregiver surface. **2 of 2 attempts passed**; role became `caregiver`, child dock removed.
- **Web:** the modal remained on the credential form for 20 seconds with no message and no state change. Reproduced 4/4 and 6/6 across two sessions.

**User impact**
If the web behaviour affects real users, they enter correct credentials and nothing happens — an unexplained dead end, and a reviewer may never reach the caregiver surface.

**Evidence**
- Android pass: `qa-appium/evidence/HI-02b-1-after-done.png`, `HI-02.json`
- Web observation: `test-evidence/shots2/u1-fail-*.png`, `test-evidence/pass2-stable.txt`

**Why the status changed**
The Android result shows the flow is designed to require a **Done** tap after authentication. The web test judged failure partly on the absence of that state change, and did not look for a confirmation view. That does not explain the web modal remaining on the credential form — the confirmation view has different text — but it does mean the finding must be re-checked on web with the confirmation step in mind before it is treated as a confirmed defect.

**Recommended resolution**
Re-run the web flow and record whether a confirmation view appears; if it does not, treat as a defect and investigate the state transition. On both platforms, ensure the confirmation step is obvious and that failing to complete it cannot strand the user silently.

---

# ME-01 — No validation feedback for invalid sign-in input

**Severity:** Medium
**Status:** Confirmed on web and Android

**Description**
Submitting the sign-in form with an empty or malformed email produces no visible response and no accessible signal.

**Reproduction steps**
1. Open **Log in here**, let the modal settle.
2. Submit with both fields empty.
3. Repeat with `not-an-email` and any password.

**Expected behaviour**
An inline message identifies the problem and the offending field is marked invalid.

**Actual behaviour**
Android: zero validation messages for both cases; both fields report `aria-invalid=null`. Web: identical result. A well-formed but unknown account *does* display "Incorrect email or password…", so the message area works and is simply not reached on these paths.

**User impact**
The user cannot tell whether the app is broken or their input is wrong — the most common first-run confusion on a sign-in screen, and a barrier for screen-reader users.

**Evidence**
- `qa-appium/evidence/ME-01-01-empty-submit.png`, `ME-01-02-malformed-submit.png`
- `qa-appium/evidence/ME-01.json`

**Recommended resolution**
Show the existing error for empty input, add an email-format check before submitting, and set `aria-invalid` plus `aria-describedby` on the offending field.

---

# ME-02 — All four child tabs empty after onboarding

**Severity:** Medium
**Status:** UX observation

**Description**
Completing onboarding leads to four consecutive empty screens. This appears intentional — collections start empty so users choose their own — but it contradicts the personalisation the onboarding promises.

**Reproduction steps**
1. Fresh install → complete onboarding as **Child** → **Continue with Free Plan**.
2. Visit Home, Schedule, Tools, Me.

**Expected behaviour**
Either a few age-appropriate items are present, or one clear action explains how to populate the app.

**Actual behaviour**
Home, Schedule, Tools and Me each show an empty state with their own setup action; all Tools category counters read **0**. Only AAC contains content. Reproduced on web and Android.

**User impact**
The user answers three screens of personalisation questions and is shown four blank pages — the moment that decides whether the product feels finished during a trial.

**Evidence**
- `qa-appium/evidence/NAV-00-after-onboarding.png` (Android)
- `test-evidence/shots/05-after-onboarding.png` (web)

**Recommended resolution**
Confirm the intended first-use experience with the developer. If defaults are wanted, enable a few age-appropriate items at completion. If the empty-first design is intentional, replace the four separate empty states with one prominent setup action.

---

# ME-03 — Google sign-in locks the form indefinitely

**Severity:** Medium
**Status:** Confirmed on web and Android

**Description**
Tapping **Continue with Google** starts a loading state that never resolves. The control stays disabled on "Connecting with Google…" and the primary sign-in button is disabled with it. No timeout, no error, no recovery.

*Provider configuration is out of scope and is not assessed here; the reported defect is the frontend's inability to leave the loading state.*

**Reproduction steps**
1. Open **Log in here**, let the modal settle.
2. Tap **Continue with Google**.
3. Observe for 20 seconds.

**Expected behaviour**
Either sign-in completes, or the attempt fails within a reasonable time with the loading state cleared and the form usable.

**Actual behaviour**
**Android:** after **16 s**, label still "Connecting with Google…", Google button disabled, submit disabled, no error. **Web:** same state at 20 s, with `Cross-Origin-Opener-Policy` reported in the console. The only escape is to close the modal.

**User impact**
A visible sign-in option that cannot be completed, which disables the rest of the form while stuck.

**Evidence**
- `qa-appium/evidence/ME-03-01-after-observation.png`, `ME-03.json` (timeline)
- `test-evidence/shots2/u2-google.png`

**Recommended resolution**
Add a 15–20 second timeout that clears the loading flags and shows an error, and ensure the form returns to an interactive state without reopening the modal.

---

# ME-04 — Apple sign-in gives wrong or absent feedback

**Severity:** Medium
**Status:** Confirmed on both platforms, with different symptoms

**Description**
Apple sign-in never succeeds in testing, and the feedback differs by platform: on web the message names the wrong provider, on Android no message appears at all.

*The provider's own configuration is out of scope. The defect reported here is what the frontend tells the user.*

**Reproduction steps**
1. Open **Log in here**, let the modal settle.
2. Tap **Continue with Apple**.
3. Observe for 20 seconds.

**Expected behaviour**
Either sign-in completes, or a message accurately describes the Apple attempt.

**Actual behaviour**
- **Web:** a red banner reads *"Google Sign-In is not enabled in Firebase Authentication console…"* — the user tapped Apple.
- **Android:** the button changes to **"Connecting with Apple…"** and stays there for **20 seconds** with the submit button disabled. **No message of any kind appears.**

**User impact**
The only feedback the user gets is either wrong or missing, so it cannot help them and misdirects whoever supports them.

**Evidence**
- `qa-appium/evidence/ME-04-02-after-20s.png` (Android: locked, no message)
- `test-evidence/shots2/u3-apple.png` (web: wrong provider named)

**Recommended resolution**
Correct the Apple handler's message to name Apple, add a timeout so the control cannot stay in a loading state indefinitely, and verify on both platforms.

---

# ME-05 — Caregiver surface opens from a URL without a gate

**Severity:** Medium
**Status:** Confirmed on web; not tested on Android

**Description**
Appending `?role=caregiver` opens the caregiver surface with no PIN and no sign-in, while the caregiver Settings screen advertises a PIN that protects the Support Hub.

**Reproduction steps**
1. Fresh profile, no session.
2. Open `https://beeyou.dhendpanda.workers.dev/?role=caregiver`.
3. Open **Settings**.

**Expected behaviour**
A PIN or sign-in challenge appears, or the app makes clear that this entry point is unauthenticated by design.

**Actual behaviour**
The caregiver surface renders immediately — routine status, spoon energy, feeling, Support Hub messaging, all five tabs. Settings shows *"SECURITY PIN — PBKDF2 Encrypted… •••• (Protected)"*. No PIN requested.

**User impact**
On a shared or child-held device, a child can reach the controls governing their own routines and alerts. No account data was reachable — the surface showed local default values — so this is an access-routing issue, not a data exposure.

**Evidence**
- `test-evidence/shots2/s5-caregiver.png`

**Recommended resolution**
Confirm intended behaviour with the developer. If the surface should be protected, gate URL entry on a PIN or verified session.

---

# ME-06 — Provider sign-in hands off to the system browser

**Severity:** Medium
**Status:** Confirmed on Android

**Description**
On Android, tapping a provider sign-in button hands the flow to the system browser. With a browser present, the app leaves the foreground and does not return on its own.

**Reproduction steps**
1. Install the APK on an emulator with Chrome enabled.
2. **Log in here** → tap **Continue with Apple** (Google behaves the same way).
3. Observe the foreground application.

**Expected behaviour**
The provider flow completes in-app, or returns to the app with a clear result.

**Actual behaviour**
The foreground switches to `com.android.chrome/org.chromium.chrome.browser.firstrun.FirstRunActivity` — Chrome's first-run screen. No return to BeeYou was observed within 6 seconds, and no auth result reached the app.

**User impact**
The user is taken out of the app into an unrelated browser screen, with no indication of how to get back or what happened to their sign-in attempt.

**Evidence**
- `qa-appium/evidence/ME-04-01-after-apple.png` (Chrome first-run screen)
- Foreground package captured via ADB during the run

**Caveat**
Observed on an emulator with a fresh Chrome profile. A configured device may behave differently, and a return deep link may exist that did not trigger in this environment. Recorded as observed, not as a proven production failure.

**Recommended resolution**
Confirm with the developer whether the provider flow is expected to run in an in-app browser tab and return via a deep link. If so, verify the return path on a device with Chrome configured.

---

## Items reviewed and not reported as defects

| Observation | Why it is not in the log |
|---|---|
| Apple sign-in fails with `auth/operation-not-allowed` | Provider configuration belongs to the developer; disabled external services are not frontend defects |
| Whether Google authentication is configured | Cannot be verified without project access; only frontend loading behaviour is reported |
| `POST /api/caregiver/event` returns 404 | Backend endpoint absence, outside scope; the missing retry backoff is noted as an integration observation in Document 1 |
| Health-check alias, admin endpoints, bundle size, a copy typo | No meaningful effect on users |

---

## Findings withdrawn or narrowed

| Earlier claim | Current position |
|---|---|
| "Apple button does nothing" | Wrong. It invokes the provider and fails; the defect is the message (ME-04) |
| "Google sign-in is Critical" | Reduced to Medium: the provider window does open, and the confirmed defect is the missing recovery path |
| "The AAC prompt leaks onto other tabs" | False. It blocks navigation and offers "Remind me later" |
| "HI-02 is a confirmed High defect" | **Narrowed.** Not reproduced on Android, where an explicit Done step completes the flow. Status now *needs verification* on web |

---

## Priority for the developer

1. **HI-01** — most visible defect in the core feature, confirmed on both platforms.
2. **HI-02** — re-verify on web; if the modal still fails to reach the confirmation step, it returns to the top.
3. **ME-04** — Apple feedback is wrong on web and absent on Android.
4. **ME-03** — remove the permanent loading state.
5. **ME-01** — surface validation feedback.
6. **ME-06 / ME-05 / ME-02** — confirm intended behaviour before changing anything.

---

# Round 3 findings (21 November)

# N1 — Reviewer account accepted any password

**Severity:** Medium
**Status:** **Fixed and verified**
**Platform:** web and Android
**Component:** `src/services/auth/authCore.ts` — demo-account branch of `loginWithSharedEmail`

**Reproduction steps**
1. Open the sign-in modal.
2. Enter `demo@beeyou.app` with any password, e.g. `definitely-wrong-password`.
3. Tap **Sign In to Family Space**.

**Expected behaviour:** the documented password is required; a wrong one is rejected with "Incorrect email or password".

**Actual behaviour (before fix):** the app signed in, granted the lifetime premium entitlement, and opened the caregiver surface. The submitted password was never compared — Firebase sign-in used a hard-coded password inside a `try/catch` whose failure was ignored.

**User impact:** anyone typing the reviewer address obtained a premium caregiver session. Mistyped passwords were also accepted, masking credential errors during testing.

**Evidence:** `test-evidence/shots5/Q1-demo-wrong-password.png` (after fix), `Q2-demo-correct-password.png`

**Fix implemented:** the branch now compares the submitted password and returns the standard rejection message otherwise.

**Verification result:** wrong password → error shown, not signed in, role unchanged. Documented password → confirmation → Done → caregiver surface. Both pass.

---

# N2 — Theme Studio trial button is unreachable

**Severity:** Low
**Status:** **Product decision required**
**Platform:** web
**Component:** `src/components/ThemeShopAndStudio.tsx:1043-1070`

**Reproduction steps**
1. Complete onboarding on the free plan.
2. Open **Theme** → try to reach the **Studio** tab as a non-premium user.

**Expected behaviour:** a trial call-to-action is available to upgrade.

**Actual behaviour:** the Studio tab is force-redirected to `shop` by a guard effect (`:317-322`), so the `activeTab === 'studio' && !isPremium` branch containing "Start 15-Day Free Trial" never renders. Guests reach the paywall through the **"Create & Edit Theme PLUS"** tab instead.

**User impact:** none on the working path — the tab itself opens the upgrade flow. The button is dead UI.

**Evidence:** tab list captured in `test-evidence/qa-theme-path.cjs` output; guard at `ThemeShopAndStudio.tsx:317-322`

**Fix implemented:** the AUD-01 guard was also applied to that button so behaviour is correct if the gating changes. The button was **not** removed — that is a product change.

**Verification result:** guest path verified: Studio tab → parental gate → paywall → trial → registration form (via direct dispatch; see N3).

---

# N3 — Paywall trial button unresponsive when opened over the Theme modal

**Severity:** Medium (if reproducible on a device)
**Status:** **Needs verification**
**Platform:** web, nested-modal context

**Reproduction steps**
1. Complete onboarding on the free plan.
2. Open **Theme** → **Create & Edit Theme PLUS** → solve the parental gate.
3. On the paywall, tap **Start 15-Day Free Trial ($0 Today)**.

**Expected behaviour:** the paywall closes and the registration form opens.

**Actual behaviour:** two attempts with real pointer events produced no visible change; the paywall stayed open. Dispatching the click directly on the same element opened the registration form correctly (2 password fields, no `ACCOUNT_REQUIRED`), so the handler and guard are wired properly.

**User impact:** unconfirmed. If real, a guest cannot start the trial from this path.

**Evidence:** `test-evidence/shots5/theme-path-registration.png`; log line `directDispatch=true passwordsAfterDispatch=2`

**Assessment:** either an overlay/scroll-layering problem in the stacked-modal layout, or a limitation of the click harness in that context. The same button works when the paywall is opened from the child header. Cannot be separated without a physical device.

**Verification result:** not verified. Requires a device check.

---

## Updated priority

1. **N3** — verify on a device; if real, it blocks the trial from the Theme path.
2. **ME-05 / ME-02 / N2** — product decisions.
3. **ME-03** — confirm the 20 s guard on a device with a blocked provider.
4. **ME-06** — verify on a device with a configured browser.
5. Remaining untested journeys: registration end-to-end, routines, sensory and wellbeing tools, caregiver Alerts/Reports/Resources, account deletion, screen-reader pass.

*End of Document 2.*

---

# Round 4 updates (21 November)

## N3 — resolved

**Previous status:** Needs verification.
**Current status:** **Fixed and verified.**

**Root cause confirmed.** Two full-screen overlays were mounted simultaneously — the Theme customiser (`z-120`) and the paywall (`z-300`). The paywall painted on top, but `document.elementsFromPoint()` at the trial button's coordinates returned theme-modal content:

```
SPAN "Default Theme Active"
DIV  "Edit Theme PLUS Default Theme …"
DIV  "Themes & Visual Customizer"
```

Pointer input therefore never reached the button. The same coordinates returned the button correctly when the paywall was opened from the child header, which is why the header path worked and the Theme path did not.

**Fix:** `ThemeCustomizerModal` closes itself when `showPaywallModal` becomes true (`src/components/ThemeCustomizerModal.tsx`), leaving a single overlay. This covers all eleven `triggerUpgrade` call sites in the theme component with one change.

**Verification (real pointer events + hit-testing):**

| Scenario | Result |
|---|---|
| Paywall from child header → trial | Button hit; registration opens — PASS |
| Paywall over Theme modal → trial | Button hit; registration opens — PASS |
| Close paywall | No orphan overlay — PASS |
| Open registration from paywall | 2 password fields + email — PASS |
| Close registration | App visible, no residual modal — PASS |
| Repeat full sequence | Second cycle works — PASS |

Evidence: `test-evidence/n3-investigation.json`, `test-evidence/shots6/N3-*.png`, `repeat-flow.png`

---

## HI-01b — AAC strip too narrow on phones

**New ID, introduced to separate the layout problem from the scrolling fix.**

**Severity:** High
**Status:** **Fixed and verified**
**Platform:** web (responsive); Android unverified
**Component:** `src/components/aac/AACSentenceStrip.tsx`

**Description.** HI-01's scrolling fix worked, but the strip itself was only 76 px wide at 320 px because the fixed-width controls consumed the row. The newest word scrolled into view but could not be read or confirmed.

**Fix.** The strip row wraps below 480 px **when a sentence exists** (empty state untouched), giving the strip its own line; controls move beneath it.

| Viewport | Before | After |
|---|---|---|
| 320 px | 76 px | 284 px |
| 360 px | 116 px | 324 px |
| 390 px | 146 px | 354 px |
| 768 px | 305 px | 305 px (unchanged) |

**Verification:** newest word visible, controls 4/4 reachable, no horizontal overflow, clear and re-add work, rapid selection stable, tablet layout unchanged.

Evidence: `test-evidence/shots6/strip-before-*.png`, `strip-after2-*.png`, `behaviour-*.png`

**Note:** the first attempt used an unconditional `basis-full` and incorrectly wrapped the 768 px layout; measurement caught it and the rule was scoped to below 480 px.

---

## Round 4 status changes

| ID | From | To |
|---|---|---|
| N3 | Needs verification | **Fixed and verified** |
| HI-01b | — (new) | **Fixed and verified** |
| ME-03 | Fixed, pending verification | **Fixed, pending verification** (implementation inspected; runtime stall still not reproducible) |
| N1 | Fixed and verified | **Fixed and verified** (extended: whitespace, trailing space, repeated attempts) |

*End of Round 4 updates.*

# Round 5 updates (29 November)

| ID | From | To |
|---|---|---|
| R1 / S1 | Confirmed, unresolved | **Fixed and verified** — web purchase fails honestly (`STORE_UNAVAILABLE`), no fabricated order |
| R2 / I1 | Missing in Worker | **Fixed and verified** — `/api/family/recover-email` ported; primary + backup lookup; 4/4 cases pass |
| R3 / I2 | Missing in Worker | **Fixed and verified** — `POST /api/caregiver/event` ported; alert/ack/resolve/heartbeat verified |
| R6 / S6 | Misleading label | **Fixed and verified** — returns `'web'`; legacy value retained in the union |
| R7 | Not surfaced | **Fixed and verified** — version shown in child Me and caregiver Settings |
| R4 / S3 | Stub | **Blocked by decision D4** |
| R5 / S2 | Config dependency | **Blocked by decision D2** (store console) |
| R8 | Environment | **Open** — Miniflare `spawn EFTYPE` |

Residual risks: R2 is unauthenticated and unthrottled; the backup index only populates on the next state save; R3 omits the in-memory session sync that the Express server performed.

Full detail: `10-round5-fix-report.md`.


---

---

# Round 6 updates (29 November)

| ID | From | To |
|---|---|---|
| R8 | Open — Miniflare `spawn EFTYPE` | **Fixed and verified** — Cloudflare plugin skipped on the Express dev path only; `npm run dev` starts and renders |
| Backend suite | 145/146 (ETag mock gap) | **146/146** — mock now returns an ETag; no app code changed |
| R4 | Blocked by D4 | **Not a gap** — `scripts/grant-family-premium.cjs` already issues signed manual grants. My Round 5 claim was wrong. |

Remaining: R5 (store consoles), RevenueCat Phase 0 (account access), deployment (`wrangler login`), R2 rate limiting (needs a binding), backup-index backfill (needs Firebase writes).

Full detail: `13-round6-fix-report.md`.

---

# Round 7 updates (29 November) — QA only

| ID | Finding | Status |
|---|---|---|
| R3b | Caregiver relay wrote `/families` but not `/sessions`, so `/api/caregiver/poll` never saw relayed alerts | **Fixed and verified** |
| A11Y-01 | 15 tap targets below 24×24 px on the AAC board (tile badge at stage ≥4, predictor controls) | **Fixed and verified** — 15 → 0 on the board |
| A11Y-02 | One sub-24 px control on Schedule / Tools / Me | **Confirmed, unresolved** — not individually identified |

Accessibility baseline: 0 unlabelled buttons, 0 unlabelled inputs, 0 images without alt across 7 screens. Contrast, focus order and screen-reader behaviour not tested.

Tests: tsc 0, build ok, backend 146/146, part5 79/79.

Full detail: `14-round7-qa-fix-report.md`.

---

# Round 8 updates (29 November) — implementation

| Item | Status |
|---|---|
| RevenueCat SDK + client boundary | **Implemented and tested** (`@revenuecat/purchases-capacitor@15.0.0`, Capacitor 8.5.2 compatible) |
| `/api/subscription/sync` | **Implemented and tested** — signed `by_ent_v1.` issuance, demo bypass, 401/403/503 paths |
| `/api/subscription/rc-webhook` | **Implemented and tested** — auth, idempotency, ordering, 11 event types |
| Recovery enumeration | **Fixed and tested** — constant response, no address returned, RTDB conditional-write throttle |
| Accessibility | **Fixed and verified** — 0 targets < 24 px across 7 screens; 0 unlabelled controls |
| Caregiver session sync | **Verified** — alert/ack/heartbeat/resolve + auth boundaries |
| Manual grants (R4) | **Not implemented by instruction** — existing CLI untouched |

Tests: tsc 0 · build ok · part5 79/79 · backend 146/146 · new `test:revenuecat` 53/53.

External config outstanding: RC project + keys, store intro offers, `REVENUECAT_SECRET_KEY`, `REVENUECAT_WEBHOOK_SECRET`, `FIREBASE_WEB_API_KEY`, native rebuild.

Full detail: `15-round8-implementation-report.md`.
