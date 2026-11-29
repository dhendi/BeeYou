# BeeYou — QA Assessment
## Document 1: Architecture & Feature Inventory

---

## 1. Project information

| Item | Detail |
|---|---|
| Product | BeeYou — You Can Be Yourself Here |
| Developer | Dhen Pagdanganan |
| Repository | https://github.com/dhendi/BeeYou |
| Live deployment | https://beeyou.dhendpanda.workers.dev |
| Builds tested | Web: `v1.0.4-20261103` · Android: debug APK built from the same source (`com.beeyou.app`, versionCode 1) |
| Purpose | AAC and daily-support application for neurodivergent children, teens, adults, and their caregivers |
| QA role | Frontend and user-facing functional testing |
| Date | 20 November 2026 |

**Scope of this document:** what the application is, what a user encounters, what was actually tested on web and on Android, and what remains unverified.

---

## 2. Technology observed

- **Frontend:** React 19 + TypeScript single-page application, Tailwind, bundled by Vite.
- **Packaging:** PWA; wrapped for iOS and Android with Capacitor 8 (`appId com.beeyou.app`, `webDir dist/client`, `minSdk 24`, `targetSdk 36`, AGP 8.13 / Gradle 8.14.3).
- **Data:** local-first — features read and write on-device storage; cloud sync is layered on when a family account is linked.
- **Speech:** on-device through the browser speech engine or a native speech plugin.
- **Backend:** Cloudflare-hosted API for authentication, family state, and caregiver relay.

Three characteristics shape testing: offline-first design, three surfaces (child, caregiver, smartwatch) served from one build, and a Capacitor WebView shell on mobile.

---

## 3. Application surfaces and screens

### 3.1 Onboarding

| Screen | Content |
|---|---|
| Welcome — step 1 of 3 | Product promise, four feature cards, **Get Started**, **Log in here** |
| Role & Profile — step 2 of 3 | Language (10), age group (Child / Teen / Adult), child's name, mascot, AAC yes/no |
| Plan — step 3 of 3 | Basic vs Plus, $9.99 monthly / $89.99 yearly, **Continue with Free Plan**, **Start 15-Day Free Trial** |
| Sign-in modal | *Sign In with Email* / *Create New Family*, email and password, caregiver-vs-user toggle, **Continue with Apple**, **Continue with Google**, forgot password |
| Account confirmation | After a successful sign-in: "Family Account / SIGNED IN", family code, synced profiles, **Done** |

### 3.2 Child surface

Five tabs in a floating bottom dock; the AAC tab is hidden if AAC is declined during onboarding.

| Tab | Content |
|---|---|
| Home | Optional widget cards: routines, quick phrases, 5-point scale, timers, fidgets, medication, mood, passport |
| AAC | Sentence strip, prediction row, category folders, core-word grid, speak and edit controls |
| Schedule | Month strip, routines, packs, adventures, skills, plans, timers, print |
| Tools | Fidgets, calm paint, breathing, grounding, soundscapes, decision wheel |
| Me | Identity, safety, feelings, health, energy |

Secondary screens: *My Day*, *Adventures*, *Skills*, *Feelings*, *Rewards*. Roughly forty modal dialogs load on demand.

### 3.3 Caregiver surface

| Tab | Content |
|---|---|
| Home | Live routine progress, spoon energy, current feeling, Support Hub messaging |
| Alerts | SOS history, alert responses, device pairing |
| Reports | Routine adherence and wellbeing data |
| Resources | 37 guidance articles |
| Settings | Security PIN, paired devices, alert sounds, notifications, profile switching |

### 3.4 Smartwatch surface

Served on `#/wrist` and `#/watch`. **Not tested** — no watch or paired device.

---

## 4. Navigation structure

- **Entry routing:** surface chosen before render from URL path, `?role=` parameter, port, or stored preference; default is the child surface.
- **Child navigation:** floating dock, five destinations, active tab highlighted, scroll reset on change.
- **Caregiver navigation:** five tabs, independent of the child dock.
- **Role switching:** rewrites the URL (`?role=caregiver&code=…`) and re-renders the tree.
- **Modals:** dismissible; the first-visit AAC prompt is modal with a "Remind me later" escape.
- **Android hardware back:** returns to Home from any child tab — observed indirectly through lifecycle testing; a dedicated back-button test was not run.

---

## 5. Feature inventory

Legend: **Tested — working** · **Tested — issues** · **Inspected only** · **Not tested** · **Blocked**

| Area | Feature | Web | Android |
|---|---|---|---|
| Onboarding | Three-step flow, progress indicator | Working | Working |
| Onboarding | Age group, name, mascot, AAC choice | Working | Working |
| Onboarding | Plan selection and free path | Working | Working |
| Onboarding | Landing state after completion | Issues (ME-02) | Issues (ME-02) |
| Sign-in | Email + password, account confirmation | Working | Working |
| Sign-in | Post-authentication surface switch | Issues (HI-02, web only) | Working — 2/2 |
| Sign-in | Validation feedback | Issues (ME-01) | Issues (ME-01) |
| Sign-in | Google sign-in | Issues (ME-03) | Issues (ME-03) |
| Sign-in | Apple sign-in | Issues (ME-04) | Issues (ME-04) |
| Sign-in | Registration | Not tested | Not tested |
| Sign-in | Password reset | Not tested | Not tested |
| AAC | Board, categories, folders | Working | Working |
| AAC | Tap a word → speech | Working | Working |
| AAC | Sentence strip | Issues (HI-01) | Issues (HI-01) |
| AAC | Speak full sentence | Blocked by HI-01 | Blocked by HI-01 |
| AAC | Scanning, keyboard, prediction, editing, symbols | Not tested | Not tested |
| Schedule | Screen, calendar, empty-state guidance | Working | Working |
| Schedule | Routine creation, execution, timers, print | Not tested | Not tested |
| Tools | Hub, categories, empty-state guidance | Working | Working |
| Tools | Individual fidgets, breathing, soundscapes | Not tested | Not tested |
| Me | Wellbeing section | Working | Working |
| Me | Mood, medication, cycle, passport | Not tested | Not tested |
| Caregiver | Dashboard, settings render | Working | Working (reached after sign-in) |
| Caregiver | Alerts, reports, resources, pairing | Not tested | Not tested |
| Platform | PWA offline restore | Working | Working |
| Platform | Keyboard, orientation, lifecycle | — | Working |
| Platform | Native iOS | **Blocked** | — |
| Platform | Purchases, push, widgets, smartwatch | Blocked | Blocked |

---

## 6. Tested and working

### 6.1 Browser

1. Cold load with no console errors or failed requests.
2. Onboarding through all three steps; free-plan path enters the app.
3. AAC board renders (94–103 controls) with categories and folders.
4. Tile speech with pronunciation overrides ("I" → "eye").
5. Folder navigation — Food folder returns eight items.
6. Unknown-account sign-in returns a clear, non-enumerating message.
7. Caregiver dashboard renders live values.
8. Offline restore with honest partial-data reporting.

### 6.2 Android (Appium, API 36 emulator, debug APK)

| Test | Result | Evidence |
|---|---|---|
| Onboarding to child surface | Pass | `NAV-00-after-onboarding.png` |
| Five-tab navigation | **Pass — 5/5** tabs activate with correct active state | `NAV-home/aac/my-routine/tools/me.png` |
| AAC board + folder grid | Pass — renders natively | `HI-01-01-aac-board.png` |
| Tile tap → speech | Pass | `HI-01` run |
| Sign-in with confirmation step | **Pass — 2/2** reach the caregiver surface | `HI-02b-1-after-done.png` |
| Soft keyboard on sign-in | **Pass** — IME shown, field not obscured, typing works, no horizontal overflow | `KEY-01/02/03` |
| Landscape orientation | **Pass** — nav remains in viewport, no horizontal overflow | `LIFE-02-landscape.png` |
| Return to portrait | Pass | `LIFE-03-portrait-restored.png` |
| Background / resume | **Pass** — onboarding and role state preserved | `LIFE-04-after-resume.png` |
| Contact email in running app | **Pass** — new address on Privacy Policy and Terms surfaces, old address absent | `EMAIL-privacy-policy.png`, `EMAIL-terms-of-service.png` |

---

## 7. Confirmed frontend problems

| ID | Problem | Severity | Web | Android |
|---|---|---|---|---|
| HI-01 | AAC sentence strip clips the newest words | High | Confirmed | Confirmed |
| HI-02 | Sign-in does not complete the surface switch | High | Confirmed | **Not reproduced** — needs re-verification |
| ME-01 | No validation feedback for empty or malformed email | Medium | Confirmed | Confirmed |
| ME-02 | All four child tabs empty after onboarding | Medium (UX) | Observation | Observation |
| ME-03 | Google sign-in leaves the form in a permanent loading state | Medium | Confirmed | Confirmed |
| ME-04 | Apple sign-in gives wrong or no feedback | Medium | Confirmed (wrong provider named) | Confirmed (no message, form locks) |
| ME-05 | Caregiver surface opens from a URL without a gate | Medium | Confirmed | Not tested |
| ME-06 | Provider sign-in hands off to the system browser | Medium | n/a | Confirmed |

Detail in Document 2.

---

## 8. Not tested or blocked

| Area | Reason |
|---|---|
| Registration | Creating an account in the live environment needs approval or a staging environment |
| Password reset | Not reached |
| Routine creation, execution, timers, print | Not reached |
| Individual sensory tools, fidgets, soundscapes | Not reached |
| Mood, medication, cycle, passport | Not reached |
| Caregiver Alerts, Reports, Resources, pairing | Requires a second authenticated device |
| Two-device synchronisation | Requires a second authenticated device |
| Purchases and restore | Requires store sandbox accounts |
| Native iOS behaviour | Requires macOS and Xcode |
| Push notifications, home-screen widgets, smartwatch | Requires native builds and hardware |
| Screen-reader and keyboard-only use | No assistive-technology pass performed |
| Localisation across all 10 languages | Not exercised |

No item in this table is claimed as passing.

---

## 9. Frontend integration inspection

Inspected in source where live services were unavailable. Not a backend or configuration audit.

**Correctly wired:** configuration keys read from build-time variables; service initialisation shared and paired with an auth-state listener; provider buttons invoke real handlers; network failures converted into readable responses; offline recovery verified on both platforms.

**Incomplete:** loading states have no completion path (ME-03, ME-04); the post-authentication surface switch does not complete on web (HI-02); the Apple failure message is hard-coded to Google on web (ME-04); one request targets an endpoint the deployed backend does not expose and retries without backoff — recorded as an integration observation, not an issue, because the user-visible effect could not be measured without two devices.

**Cannot be verified here:** whether the Apple and Google providers are enabled, whether the demo account exists, whether live database rules permit the attempted operations, whether external delivery services are configured. Unavailability of these is not treated as a frontend defect.

---

## 10. Overall QA assessment

**What works:** the product is functional and coherent on both platforms. Onboarding, navigation (5/5 tabs), the AAC board, folder navigation, tile speech, keyboard handling, orientation, lifecycle, offline restore, and the sign-in flow with its confirmation step all behave correctly on Android. The build is clean — no crashes, no console errors in any flow.

**What does not work:** the AAC sentence strip hides the words the user just selected on both platforms — the same defect, same measurements. Sign-in feedback is the weak area: invalid input produces nothing, Google locks the form indefinitely, and Apple either names the wrong provider (web) or shows nothing at all (Android).

**What needs fixing before launch:** HI-01 and HI-02 first, then ME-01, ME-03, ME-04.

**Important correction:** HI-02 — the most serious web finding — **did not reproduce on Android**. The Android flow requires an extra confirmation tap ("Done") that the web test did not account for. The web behaviour is still recorded as observed, but its status is downgraded to *needs verification* rather than confirmed. This is the second time a finding has been narrowed by platform evidence, and it argues for testing every sign-in claim on both surfaces.

**What remains unverified:** registration, purchases, two-device sync, iOS, and assistive-technology behaviour.

*See `02-issue-log.md` for defect detail and `03-test-checklist.md` for what remains.*
