# BeeYou — Round 4 QA Report

**Date:** 21 November 2026
**Build verified:** local production build served at `127.0.0.1:4173` (`npx tsc --noEmit` → 0 errors; `npm run build` → success)
**Files changed this round:** 2 (`AACSentenceStrip.tsx`, `ThemeCustomizerModal.tsx`)
**Deployment:** none. Backend, database, and provider configuration untouched.

> Continues from `05-final-qa-report.md` (Round 3). Round 3 findings are retained with updated statuses.

---

## A. Round 4 QA Report

### A1. Issues investigated

| Item | Outcome |
|---|---|
| AAC narrow-width layout | **Improved** — strip widened 2.4–3.7× on phones; tablet layout unchanged |
| N3 — paywall trial button over the Theme modal | **Root cause found and fixed** — two stacked overlays |
| N2 — unreachable Theme Studio trial button | **Confirmed dead UI**; intended journey identified; left in place |
| ME-03 — provider timeout | **Code verified; runtime stall still unverifiable** in this environment |
| N1 — demo password fix | **Verified against five input cases** |

### A2. AAC narrow-width layout

**Cause.** The sentence strip and the control cluster share one flex row. The controls are fixed-width (backspace, clear, speak, keyboard), so on narrow screens the strip absorbed the remainder — 76 px at 320 px wide.

**Change (2 class additions, reversible).**
- The row gains `flex-wrap` **only when a sentence exists**, so the empty state is untouched.
- The strip gains `max-[479px]:basis-full`, so below 480 px it takes its own line and the controls wrap beneath it.

Above 480 px nothing changes — the first attempt used `basis-full` unconditionally and incorrectly wrapped the 768 px layout; that was caught by measurement and rescoped.

**Before / after (three words in the strip):**

| Viewport | Strip width before | After | Controls visible | Horizontal overflow |
|---|---|---|---|---|
| 320 px | 76 px | **284 px** | 4 / 4 | none |
| 360 px | 116 px | **324 px** | 4 / 4 | none |
| 390 px | 146 px | **354 px** | 4 / 4 | none |
| 768 px | 305 px | 305 px *(unchanged)* | 7 / 7 | none |

**Behaviour checks at 320 px and 390 px — both PASS**

| Check | Result |
|---|---|
| Empty state unchanged (no wrap) | Strip 155 px / 225 px, row height 46 px |
| Newest word visible after adding | `scrollLeft` = max in every case |
| Clearing the sentence | Returns to "Tap words below to build a sentence…" |
| Re-adding after clear | Works; single word needs no scroll |
| Rapid consecutive selections | 9 tiles, no overflow, still scrolled to the end |
| Controls remain reachable | 4/4 visible and inside the viewport |

Evidence: `test-evidence/shots6/strip-before-*.png`, `strip-after2-*.png`, `behaviour-320.png`, `behaviour-390.png`, `strip-before.json`, `strip-after2.json`.

### A3. N3 — paywall trial button unresponsive over the Theme modal

**Status: Confirmed and fixed.**

**Root cause.** Two full-screen overlays were mounted at once: the Theme customiser (`z-120`) and the paywall (`z-300`). The paywall painted above, but hit-testing at the trial button's coordinates returned **"Default Theme Active"** — theme-modal content — so pointer input never reached the button.

```
elementsFromPoint(trial button centre)
  → SPAN  "Default Theme Active"
  → DIV   "Edit Theme PLUS Default Theme …"
  → DIV   "Themes & Visual Customizer"
```

That is a genuine application defect, not a harness artifact: the same coordinates returned the button itself when the paywall was opened from the child header.

**Fix.** `ThemeCustomizerModal` now closes itself when `showPaywallModal` becomes true, leaving a single overlay. One effect, five lines, covers all eleven `triggerUpgrade` call sites in the theme component.

**Verification with real pointer events:**

| Scenario | Result |
|---|---|
| S1 — paywall from child header → trial | Hit-test returns the button; registration opens — **PASS** |
| S2 — paywall over Theme modal → trial | Hit-test returns the button; registration opens — **PASS** |
| S3 — close paywall, theme modal state | Theme modal is already closed by design; no orphan overlay — **PASS** |
| S4 — open registration from paywall | 2 password fields + email field — **PASS** |
| S5 — close registration, underlying state | App visible, no residual modal — **PASS** |
| S6 — repeat the whole sequence | Second cycle opens paywall and registration — **PASS** |

Evidence: `test-evidence/n3-investigation.json`, `shots6/N3-s1.png`, `N3-s2-paywall.png`, `N3-s2-after.png`, `repeat-flow.png`.

### A4. N2 — unreachable Theme Studio trial button

**Status: Confirmed dead UI — product decision required.**

The button renders only when `activeTab === 'studio' && !isPremium`, but a guard effect (`ThemeShopAndStudio.tsx:317-322`) forces non-premium users back to `shop`, and the Studio tab's own click handler calls `triggerUpgrade` instead of switching.

The intended journey is unambiguous: **the tab itself is the upgrade call-to-action** for guests. The button inside the studio view is a leftover duplicate.

It was **not removed** — deleting a product surface is a product change, not a QA fix. The AUD-01 guard remains on it so it behaves correctly if the gating ever opens.

### A5. ME-03 — provider sign-in timeout

**Status: Fixed, pending verification** (unchanged).

**Implementation inspection — confirmed:**
- `AUTH_POPUP_TIMEOUT_MS = 20000` (`authCore.ts:693`).
- Applied to both providers: `withAuthTimeout(signInWithPopup(auth, googleProvider), …)` at `:713` and `… appleProvider …` at `:762`.
- Loading flags cleared on the success/failure path **and** in `catch` (`FamilyAuthModal.tsx:384, 402, 428, 446`), so the form always returns to an interactive state.
- Timeout produces a provider-specific message and leaves the modal closable.

**Runtime testing — not achieved.** Three approaches were attempted: a stubbed `window.open`, a real `about:blank` popup that never reports back, and the `localhost` origin. Firebase settled within ~1 s in every case, so the 20 s guard never fired. The error paths that *were* reachable all recover correctly, but that is not the same as observing the timeout. **Status retained as pending.**

### A6. N1 — demo password fix verification

| Case | Expected | Result |
|---|---|---|
| `demo@beeyou.app` + `beeyou2026` | Signs in, caregiver surface | **PASS** |
| Wrong password | Rejected, error shown | **PASS** — role unchanged, no premium tier |
| Whitespace only (`"   "`) | Rejected | **PASS** |
| Trailing space (`"beeyou2026 "`) | Rejected | **PASS** |
| Repeated failed attempts | Rejected each time, no session | **PASS** |
| Non-demo accounts | Unaffected | Code path untouched — inspection only |

The comparison occurs before any account is written or entitlement granted (`authCore.ts:276-283`).

### A7. Regression results

| Test | Result |
|---|---|
| Onboarding steps 1→2→3 and free-plan entry | **PASS** |
| Five child tabs activate | **PASS** — 5/5 |
| Trial CTA from onboarding | **PASS** (Round 3, unchanged code) |
| Trial CTA from paywall (header) | **PASS** |
| Trial CTA from Theme path | **PASS** (fixed this round) |
| Registration opens / closes / reopens | **PASS** |
| Demo caregiver sign-in | **PASS** |
| AAC word selection, clearing, scrolling | **PASS** at 320 / 390 |
| Caregiver navigation | **PASS** — 5/5 tabs |
| Theme modal open / close | **PASS** |
| State persistence after refresh | **PASS** |
| Repeated paywall → registration cycle | **PASS** |

### A8. Platform-specific results

| Platform | Status |
|---|---|
| Web (local build) | All Round 4 work verified |
| Web (live) | Unchanged — still `v1.0.4-20261103`, no Round 3/4 fixes deployed |
| Android | **Not re-tested this round** (emulator stopped). The AAC change is shared component code; unverified on device |

### A9. Environmental limitations

- Firebase authorises only the deployed origin, so authentication is testable only against the live build, which lacks the current fixes.
- `npm run dev` still fails with Miniflare `spawn EFTYPE`; verification used the static production build, where API calls 404 by design.
- No genuine provider stall reproducible → ME-03 remains pending.
- No Android emulator running → no device verification this round.
- No second authenticated device → sync and alert delivery untested.

---

## B. Updated Issue Log

| ID | Title | Severity | Status |
|---|---|---|---|
| AUD-01 | Trial CTA never reaches registration | High | **Fixed and verified** |
| HI-01 | Sentence strip clips newest word | High | **Fixed and verified** |
| HI-01b | Strip unusable at narrow widths | High | **Fixed and verified** (this round) |
| HI-02 | Sign-in surface switch | High | **Not reproducible** |
| ME-01 | No validation feedback | Medium | **Not reproducible** |
| ME-02 | Empty first-run tabs | Medium | **Product decision required** |
| ME-03 | Provider sign-in stuck loading | Medium | **Fixed, pending verification** |
| ME-04 | Apple shows Google's message | Medium | **Fixed and verified** |
| ME-05 | Caregiver URL access without PIN | Medium | **Product decision required** |
| ME-06 | Provider hand-off to system browser | Medium | **Needs verification** |
| N1 | Reviewer account accepted any password | Medium | **Fixed and verified** |
| N2 | Theme Studio trial button unreachable | Low | **Product decision required** |
| N3 | Paywall trial button blocked by Theme overlay | Medium | **Fixed and verified** (this round) |

HI-01b is introduced to separate the layout problem from the scrolling fix: the scroll fix worked, but the strip remained too narrow to confirm a sentence.

---

## C. Change Summary

| File | Change | Why | Tests |
|---|---|---|---|
| `src/components/aac/AACSentenceStrip.tsx` | Row gains conditional `flex-wrap gap-y-1.5`; strip gains `max-[479px]:basis-full` when a sentence exists | 76 px sentence area at 320 px made confirmation impossible | Measured at 320/360/390/768; behaviour checks at 320/390; clear, rapid, re-add |
| `src/components/ThemeCustomizerModal.tsx` | `useEffect` closes the theme modal when `showPaywallModal` is true | Two overlays stacked; taps on the paywall landed on the theme layer | 6 N3 scenarios with real pointer events and hit-testing; repeat cycle |

Both changes are additive, reversible, and touch no shared state shape.

---

## D. Evidence

All under `test-evidence/`:

- `shots6/strip-before-{320,360,390,768}.png` — before
- `shots6/strip-after2-{320,360,390,768}.png` — after
- `shots6/behaviour-{320,390}.png` — clearing, rapid selection, re-add
- `shots6/strip-before.json`, `strip-after2.json` — measurements
- `shots6/N3-s1.png`, `N3-s2-paywall.png`, `N3-s2-after.png`, `N3-s456.png`, `repeat-flow.png` — modal interaction
- `shots6/regression-final.png`
- `n3-investigation.json` — hit-test output per scenario
- Scripts: `measure-strip.cjs`, `verify-strip-behaviour.cjs`, `investigate-n3.cjs`, `verify-r4.cjs`, `regression-r4.cjs`, `diag-n3-stack.cjs`

---

## E. Decisions for Dhen

1. **AAC strip at narrow widths** — the new layout gives the sentence its own line below 480 px, adding ~44 px of height. Accept, or prefer a different arrangement (e.g. hiding the speak label instead)?
2. **Theme Studio trial button (N2)** — the button is unreachable because the tab itself triggers the upgrade. Remove the leftover, or keep it for a future gating change?
3. **ME-02 empty first-run tabs** — keep choose-your-own, or seed age-appropriate defaults? (Setup actions verified working.)
4. **ME-05 caregiver URL access** — `?role=caregiver` opens the surface with no PIN while Settings advertises one. Intended, or should the copy change? A client-side check alone would not constitute access control.
5. **ME-06 browser hand-off** — is the provider flow expected to run in an external browser and return via deep link? Needs a device with a configured browser to verify.

---

## Summary

Two defects fixed and verified this round. **N3 was real** — a stacking conflict that made the paywall's trial button unclickable from the Theme path; hit-testing proved it and the fix is verified across six scenarios. The **AAC strip grew 2.4–3.7×** on phones with the tablet layout untouched, and every behaviour check passes.

**N1's password fix holds** across wrong, whitespace, and trailing-space input without granting a session or premium tier.

**ME-03 stays pending.** I inspected the implementation and confirmed the guard is correctly wired to both providers with loading cleared on every path — but no environment here can produce a genuine stall, and I won't record it as verified on the strength of the error paths alone.

Three items remain unverified for environmental reasons (Android, ME-06, ME-03 runtime), and four need product decisions.

*End of report.*
