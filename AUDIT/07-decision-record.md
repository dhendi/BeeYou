# Decision Record — 26 November 2026

Four open items resolved. Two required code changes, two required none.

---

## 1. ME-05 — Caregiver URL access / PIN copy

**Decision: correct the claim. Do not build a client-side PIN gate.**

**Reasoning.** The PIN (`by_sec_caregiver_pin`, PBKDF2) is a **device-level lock** guarding caregiver-only controls on a shared tablet — `CaregiverLockShield` wraps the home widgets / widget studio in `ChildHomeView.tsx:1394`. It was never an authentication boundary, and `App.tsx:116` routes to `CaregiverApp` purely by role.

A PIN check on `?role=caregiver` would be bypassable in the browser console. Shipping it would create a false security claim, which is worse than an accurate one. Real access control belongs in the Worker (session/role claims) — backend, out of frontend scope.

The Settings copy claimed the PIN *"protects the Support Hub from unauthorized exits"* — that guard does not exist. Replaced with an accurate description.

**Changed:** `src/components/caregiver/CaregiverMainApp.tsx` — one string.

- Before: "Protects the Support Hub from unauthorized exits, protects profile switching, and safeguards cloud pairing."
- After: "Locks caregiver-only controls on this device — home widgets, the widget studio, profile switching, and cloud pairing — so a child cannot open them. This is a device-level lock, not account security."

**Verified:** new copy renders, old copy gone.

**Still open (backend):** if the caregiver surface is meant to be protected from URL entry, that requires server-side authorization. Not a frontend task.

---

## 2. ME-02 — Empty first-run tabs

**Decision: keep choose-your-own. No code change.**

**Reasoning.** All four empty states explain themselves and their setup action works:

| View | Copy present | CTA | Verified |
|---|---|---|---|
| Home | Yes | Choose Tools & Widgets → customiser | Round 3 |
| Tools | Yes | Turn All Tools ON → counters 9/3/5/1 | Round 3 |
| Me | Yes | Turn All Cards ON → section fills | Round 3 |
| Schedule | Yes | Choose Routines → picker dialog opens | This round |

Seeding default content would be inventing product behaviour without approval, and the empty states are honest about what to do next. The original finding was "four blank pages after onboarding" — that is a first-run *design* choice, not a defect, now that every page offers a working way out.

**Changed:** nothing.

---

## 3. N2 — Unreachable Theme Studio trial button

**Decision: delete it.**

**Reasoning.** The button rendered only when `activeTab === 'studio' && !isPremium`. Three separate mechanisms make that state unreachable for a guest:

1. Initial state: `(!isPremium && defaultMode === 'studio' ? 'shop' : defaultMode)`.
2. Guard effect: `if (!isPremium && activeTab === 'studio') setActiveTab('shop')`.
3. The tab's own handler: `if (!isPremium) { triggerUpgrade(...); return; }` — never switches to studio.

So the branch could not render for anyone. It was a duplicate of the paywall CTA, not a feature. Removing it eliminates a trap for the next developer.

**Changed:** `src/components/ThemeShopAndStudio.tsx` — removed the dead block plus the now-unused `getStoredFamilyAccount` import and `openFamilyAuthModal` destructure.

**Verified:** shop tab renders (11 themes), the dead prompt is gone, and the Studio tab still routes to the parental gate → paywall as designed.

---

## 4. AAC narrow-width layout

**Decision: accept the new layout.**

**Reasoning.** The strip went from 76 px to 284 px at 320 px wide — a 3.7× increase on the surface used to confirm a sentence before speaking. The cost is 44 px of extra height below 480 px, and only while a sentence exists; the empty state is untouched and the tablet layout is byte-identical.

For an AAC product, sentence confirmation outranks vertical space.

**Changed:** nothing (already shipped in Round 4).

---

## Regression after these changes

| Test | Result |
|---|---|
| Paywall → trial → registration | PASS |
| Theme modal open / close | PASS |
| Theme Studio tab → parental gate | PASS |
| Shop tab renders | PASS |
| Caregiver Settings copy | PASS |
| Schedule empty-state CTA | PASS |

`npx tsc --noEmit` → 0 errors. `npm run build` → success.

**Files changed:** `ThemeShopAndStudio.tsx`, `CaregiverMainApp.tsx`. Nothing else.

*End of decision record.*
