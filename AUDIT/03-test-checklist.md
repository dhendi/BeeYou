# BeeYou — QA Assessment
## Document 3: Remaining Test Plan

**Builds:** web `v1.0.4-20261103` · Android debug APK (same source)
**Purpose:** what remains before the engagement can be closed.
**Rule:** retest only what a fix or a related change could affect.

---

## 1. Issues requiring retest

| ID | Why it needs retesting | Pass condition |
|---|---|---|
| **HI-02** | **Highest priority.** Not reproduced on Android (2/2 pass via a Done step), but the web flow still failed. The finding cannot be settled until the web flow is re-run with the confirmation step in mind. | Web: after submitting valid credentials a confirmation view appears and completing it opens the caregiver surface. 3/3 attempts. If no confirmation view appears, the defect is confirmed and returns to the top of the list. |
| **HI-01** | Fix pending | Six words at 320 px and 390 px, portrait and landscape: newest word fully visible without swiping; deleting words scrolls back correctly. Retest on web **and** Android — the defect reproduces identically on both. |
| **ME-03** | Fix pending | Tapping Google either completes or clears the loading state within 20 s with a message; form usable afterwards; no permanent spinner. |
| **ME-04** | Fix pending | Apple either completes or shows a message that names **Apple**; on Android the control must not remain on "Connecting with Apple…" beyond 20 s. |
| **ME-01** | Fix pending | Empty and malformed submits show a visible message; the field is marked invalid; a screen reader announces it. |
| **ME-06** | Behaviour to confirm | With Chrome enabled on a device, provider sign-in either completes in-app or returns to the app with a result. Confirm whether an external browser hand-off is intended. |
| **ME-05** | Intent to confirm | `?role=caregiver` either challenges for a PIN or is documented as intentionally unauthenticated. |

---

## 2. Related functionality a fix could affect

Check only after the corresponding fix lands.

| Fix | Re-check | Why |
|---|---|---|
| HI-02 surface switch | Returning-user launch routing; role switching from caregiver back to child; state after reload | Shared role state |
| ME-03 / ME-04 loading | Email sign-in and the other provider within the same modal | Loading flags are shared across the three controls |
| ME-01 validation | Registration form validation | Same form component family |
| HI-01 sentence strip | Sentence clearing, word removal, full-sentence speech | Same component and scroll container |
| Email address change | Caregiver Resources tab (copy button + toast), Caregiver How-it-works footer `mailto:` | Those surfaces were verified statically in the packaged build but not exercised in the running app |

---

## 3. Important user journeys not yet tested

| # | Journey | Why it matters | State |
|---|---|---|---|
| J1 | **Registration** — create a family account end-to-end | Primary acquisition path, never exercised | Blocked — needs approval to create a live account or a staging environment |
| J2 | **Routine creation and completion** — build a routine, tick steps, run a timer | Core non-AAC feature | Not tested |
| J3 | **Sensory tools** — fidgets, breathing, soundscapes, calm paint | Large part of the child experience | Not tested |
| J4 | **Wellbeing tools** — mood journal, medication, cycle tracker, passport | Feature set aimed at teens and adults | Not tested |
| J5 | **Caregiver Alerts, Reports, Resources** | Half the caregiver surface unexamined; Resources contains the changed email | Not tested — needs a signed-in caregiver session |
| J6 | **Password reset** | Standard recovery path | Not tested |
| J7 | **Account deletion** | Required by both stores for child-directed apps | Not tested |
| J8 | **Trial start** — parental gate, paywall, activation | Revenue path | Not tested |
| J9 | **Screen-reader pass** over navigation and the AAC board | Largest untested risk for this user population | Not tested |
| J10 | **Android hardware back button** | Navigation expectation on Android | Not tested directly |

Suggested order: **HI-02 re-verification → J5 (email surfaces) → J1 → J2 → J3 → J4 → J6 → J8 → J9 → J10**.

---

## 4. Frontend integration paths still inspectable without secrets

| Area | What to check |
|---|---|
| Authentication callbacks | That every provider path leads to the same confirmation state and surface selection |
| Loading and recovery | That every asynchronous control has success, failure, and timeout exits |
| Request construction | That endpoints and payloads match what the deployed API exposes, for the relay and sync paths |
| Response handling | That non-2xx responses reach a visible message rather than being swallowed |
| Retry behaviour | That retries have a limit or backoff, particularly the request that currently repeats indefinitely |
| Offline recovery | That queued changes flush on reconnect without duplication |
| Role and surface routing | That URL, stored preference, and sign-in all resolve to one consistent surface |

Inspection complements, but does not replace, live testing.

---

## 5. Blocked by unavailable credentials, accounts, or environments

| Test | Requirement | Consequence |
|---|---|---|
| Registration | Approval to create an account, or a staging environment | Primary acquisition path unproven |
| Apple / Google sign-in end to end | Providers enabled for the project | Two visible sign-in options unproven |
| Two-device sync and alert delivery | A second authenticated device | Caregiver relay behaviour unknown |
| Purchases and restore | Store sandbox accounts | Revenue path unproven |
| Push notifications | Native build, device, permission grant | Notification-dependent alerts unproven |
| Account deletion, rate limits | Firebase emulator suite | Compliance behaviour unverified |
| Home-screen widgets, smartwatch | Android device, paired watch | Declared features unverified |

---

## 6. Device-specific limitations

| Area | Status |
|---|---|
| **Android (API 36 emulator)** | Covered — onboarding, navigation, AAC, sign-in, keyboard, orientation, lifecycle |
| Android on physical hardware | Not tested — emulator only; performance and haptics unverified |
| **iOS** | Not tested — requires macOS and Xcode |
| Safe areas on notched devices | Not tested — emulator has no notch |
| Native speech voices and fallbacks | Not tested on device |
| Cold start and download size on mid-range hardware | Not tested |

### Appium environment notes (for reproducing this run)

- Appium 2.19 + UiAutomator2 3.10 required pinning ChromeDriver `133.0.6943.141` to match the emulator's WebView; automatic download did not engage.
- The Appium server crashed twice on ADB timeouts during session teardown when the device was under load. Raising `adbExecTimeout` to 60 s and restarting the emulator with more memory resolved it. Expect to restart the server between long runs.
- Provider sign-in launches the system browser, which destroys the WebView context. Tests must treat "app left the foreground" as a distinct outcome from "app stuck".
- Chrome was temporarily disabled on the emulator to isolate app behaviour, then re-enabled.

---

## 7. Evidence requirements

For each defect reported from here on: build identifier, platform, viewport or device, screenshot of the failure state, first console error if any, request status for anything network-related, stored state before and after for navigation or role issues, and attempt counts for anything intermittent.

**Standing gap:** neither build displays a version string in its interface. Recommend surfacing the build in Settings so QA, support, and the developer can agree on which build is being discussed.

---

## 8. Completion criteria

The engagement can be closed when:

1. **HI-02 is settled** — either confirmed on web with fresh evidence, or shown to pass on both platforms.
2. **HI-01 is retested** on web and Android after a fix.
3. **All Medium issues are resolved or explicitly accepted** — ME-01, ME-02, ME-03, ME-04, ME-05, ME-06.
4. **The changed contact address is exercised** on the caregiver Resources tab and the How-it-works footer, not only the legal modals.
5. **Registration is tested at least once**, or explicitly declared out of scope.
6. **Blocked items are listed in the handover** with the specific dependency named for each.

**Not required:** exhaustive coverage of every modal, tool, language, or device.

*End of Document 3.*
