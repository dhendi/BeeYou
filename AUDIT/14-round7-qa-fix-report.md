# BeeYou — Round 7 QA Fix Report

**Date:** 29 November 2026
**Scope:** QA only. No configuration, store, RevenueCat, or deployment work — that is not actionable without access.
**Files changed:** 3 (`src/workerApi.ts`, `src/components/aac/AACTileGrid.tsx`, `src/components/aac/SmartFlowPredictor.tsx`).

---

## 1. Defect fixed — caregiver relay wrote the wrong nodes

**Severity:** High (silent, data-path)
**Introduced by:** my own R3 port in Round 5.

The Worker's `POST /api/caregiver/event` wrote `/beeyou/families/{code}` and `/beeyou/events/{code}/latest`, but **not** `/beeyou/sessions/{code}`.

That matters because `/api/caregiver/poll/{code}` (`workerApi.ts:4337`) reads `/beeyou/sessions/{code}`, and the Worker's own alert endpoint (`:2450`) writes `activeAlert` and `alertHistory` there. So an alert relayed through the new endpoint would never appear in the caregiver poll — the exact path a caregiver device uses when the Firebase listener fails.

**Fix:** the relay now mirrors all session state the poll depends on:

| Event | Session writes |
|---|---|
| `CAREGIVER_ALERT` | `/sessions/{code}/activeAlert` + `/alertHistory/{id}` |
| `CAREGIVER_ALERT_ACK` | patch `activeAlert` status, responder, response message |
| `ALERT_RESOLVED` | clear `activeAlert` |
| heartbeats / `CHILD_STATUS_UPDATE` | `lastActiveTime`, `lastChildActiveTime` / `lastCaregiverActiveTime`, merged status |

**Verified** with a nested-path RTDB mock:

```
session activeAlert: {"id":"a9","label":"Needs Space","status":"active",...}
session history: true
family activeAlert: true
session ack status: acknowledged
session heartbeat: {lastActiveTime:true, lastChildActiveTime:true}
session cleared: null
```

---

## 2. Defect fixed — sub-24 px tap targets on the AAC board

**Severity:** Medium-High (accessibility; this is the core communication surface)

A scan of every main screen found **15 tap targets below 24×24 px** on the AAC board — the WCAG 2.2 minimum. Two causes:

1. `AACTileGrid.tsx:892` — the tile badge shrinks to `p-0.5 text-[7px]` at grid stage ≥ 4, producing ~14–20 px buttons.
2. `SmartFlowPredictor.tsx:417` — the "Minimize predictions" control at `p-1` rendered 22×22.

**Fix:** enforced `min-w-[24px] min-h-[24px]` with centred content on both, plus `py-1.5 min-h-[24px]` on the predictor chip at `:339`. Visual size is essentially unchanged; the hit area is now legal.

**Verified:** AAC board went from **15 → 0** small targets. Home, onboarding, and step 3 were already clean.

**Remaining:** one sub-24 px control still appears on Schedule, Tools, and Me (not on Home or the AAC board). Not identified individually — likely a shared chip. Documented, not fixed.

---

## 3. Accessibility baseline (first pass ever on this product)

Programmatic scan across onboarding, onboarding step 3, Home, AAC, Schedule, Tools, Me:

| Check | Result |
|---|---|
| Buttons without accessible name | **0** |
| Inputs without label / aria-label | **0** |
| Images without `alt` | **0** |
| Tap targets < 24 px | **0** on Home/AAC/onboarding; **1** each on Schedule/Tools/Me |

Not covered: colour contrast, focus order, keyboard traps, screen-reader announcements. Those need axe/NVDA and were not attempted.

---

## 4. Tests

| Run | Result |
|---|---|
| `npx tsc --noEmit` | **0 errors** |
| `npm run build` | **Success** |
| `test-backend-architecture-and-api` | **146 / 146** |
| `test:part5` | **79 / 79** |
| Accessibility scan | 0 unlabeled controls; 0 small targets on AAC |

---

## 5. Not done, deliberately

- **R2 rate limiting** — a Worker has no shared memory; without a KV or Durable Object binding, an in-memory throttle is per-isolate theatre. Left as a documented risk.
- **Backup-email index backfill** — needs Firebase writes. Existing families self-heal on their next state save.
- **RevenueCat / store / deployment** — no access. Out of scope for this round.

*End of report.*
