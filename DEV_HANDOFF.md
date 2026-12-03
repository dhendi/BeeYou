# BeeYou — Developer Handoff

**For:** Dhen (or any developer taking over)
**Date:** 3 December 2026
**Repository state:** Code complete, locally verified (web, Android debug APK, Firebase emulators, Playwright accessibility & E2E), synced to Capacitor, and ready for/shipping Track 1 web+Worker deployment (`https://beeyou.dhendpanda.workers.dev`); store/RevenueCat production accounts & Worker secrets remain external setup items.

This document describes the code as it exists now. The repository is the source of truth — where this document and the code disagree, trust the code.

---

## 1. Project overview and architecture

BeeYou is an AAC (augmentative and alternative communication) and daily-living companion for children, with a caregiver surface. It ships as a React SPA, wrapped by Capacitor for iOS and Android, backed by a Cloudflare Worker and Firebase.

```
React SPA (src/)
  ├── ChildApp        — AAC board, schedule, tools, wellbeing
  └── CaregiverApp    — Support Hub: alerts, reports, resources, settings
        │
        ├── Firebase Auth        (email/password, Google, Apple)
        ├── Firebase RTDB        (family state, sessions, subscriptions)
        └── Cloudflare Worker    (src/workerApi.ts — API + store verification + entitlement signing)

Native (Capacitor)
  ├── @revenuecat/purchases-capacitor  → StoreKit / Play Billing
  └── local plugins (TTS, watch bridge)
```

**Public web domain & support contact:** `beeyouapp.com` / `support@beeyouapp.com`
**Worker endpoint:** `https://beeyou.dhendpanda.workers.dev` (Cloudflare Worker serving the built SPA as assets, with `/api/*` handled by the Worker and CORS allowing `https://beeyouapp.com`, `https://www.beeyouapp.com`, and `*.beeyouapp.com`).

---

## 2. Technology stack

| Area | Version |
|---|---|
| React | ^19.0.1 |
| Vite | ^8.3.0 |
| TypeScript | ^7.0.2 |
| Tailwind CSS | ^4.3.3 |
| Capacitor core | ^8.5.2 (android/ios ^8.5.3) |
| Firebase SDK | ^12.19.0 |
| RevenueCat | `@revenuecat/purchases-capacitor` ^15.0.0 |
| Legacy purchases | `@capgo/native-purchases` ^8.9.6 (retained for rollback, unused) |
| Worker tooling | wrangler ^4.154.0, @cloudflare/vite-plugin ^1.65.0 |

**RevenueCat SDK compatibility:** 15.0.0 declares `peerDependencies: { "@capacitor/core": ">=8.0.0" }`. The project runs 8.5.2, so the peer constraint is satisfied. Verified against the npm registry before installation.

---

## 3. Current implementation status

| Area | State |
|---|---|
| Application features | Implemented, verified on web (including Pocket Tilt Sand motion/orientation + adaptive WebGL2/Canvas 2D fallback & modal focus/a11y fixes) |
| RevenueCat client integration | **Implemented and configured** — Test Store key present; production `appl_`/`goog_` keys not yet created |
| Worker sync + webhook | **Implemented and unit-tested** |
| Legacy store verification | **Retained** for rollback |
| Deployment | **Track 1 web + Worker deployment active** (`npm run deploy` -> `https://beeyou.dhendpanda.workers.dev`) |
| RevenueCat project | **Configured and verified** — entitlement `beeyou_pro`, offering `default`, three packages with products attached (Test Store) |
| Store accounts | **Not configured** — no App Store Connect / Play Console products, no `appl_`/`goog_` keys |
| Native builds | **Capacitor synced** (`npm run cap:sync`) and Android debug APK compiled locally (`assembleDebug`); release store archives pending real `appl_`/`goog_` keys |
| Worker secrets | **Dashboard-managed** — `/api/subscription/sync` returns 503 until `REVENUECAT_SECRET_KEY`, `REVENUECAT_WEBHOOK_SECRET`, and `FIREBASE_WEB_API_KEY` are configured in Cloudflare |

`npm run dev`, `npm run build`, and the test suites all pass locally. See §10.

---

## 4. RevenueCat migration summary

RevenueCat now performs purchases and is the store-side source of truth. It does **not** decide premium access — that remains the Worker's job.

**What changed**

- `src/services/revenueCatService.ts` (new) wraps the SDK: configure, identify, offerings, purchase, restore. Every function degrades to "unavailable" when keys are absent.
- `src/services/nativePurchaseBridge.ts` calls RevenueCat instead of Capgo. Public signatures are unchanged, so all 70 paywall call sites were untouched.
- `src/services/subscriptionService.ts` — `executePurchase` now calls `POST /api/subscription/sync` instead of `/verify`, and handles the "purchase still processing" case.
- Lifetime added: `BillingCycle` includes `'lifetime'`; the paywall renders a lifetime card only when the offering supplies a price; the Worker treats a null-expiry lifetime product as non-expiring.
- `src/hooks/useSubscriptionState.ts` identifies the customer by Firebase UID on mount and whenever `beeyou_family_account_changed` fires.
- `src/workerApi.ts` — two new routes: `POST /api/subscription/sync` and `POST /api/subscription/rc-webhook`.

**What did not change**

- Product identifiers: `app.beeyou.subscription.monthly`, `app.beeyou.subscription.annual`.
- `isPremiumSubscription` and the `by_ent_v1.*` requirement.
- The legacy `/verify`, `/restore`, `/status` and store webhook routes.
- The demo account path.

**Entitlement mapping:** RevenueCat entitlement `beeyou_pro` → application tier `premium`.

A null `expires_date` is accepted **only** for lifetime products (product identifier contains `lifetime`), which receive a sentinel expiry of `2099-12-31`. For a subscription a null expiry means malformed data and is refused — otherwise a bad payload could grant permanent access.

---

## 5. Entitlement architecture

This is the part to understand before touching subscriptions.

```
RevenueCat / store
      │  (source of truth for the store transaction)
      ▼
Worker  ── signs RS256 token ──►  by_ent_v1.<payload>.<sig>
      │                              │
      │                              ▼
      └── writes ──►  /beeyou/subscriptions/{familyCode}
                                     │
                                     ▼
                       Client RTDB listener re-verifies signature
                                     │
                                     ▼
                          isPremiumSubscription() → isPremium
```

**`isPremiumSubscription` (`src/services/subscriptionService.ts`) returns true only when all hold:**

1. tier is `premium`
2. status is not `expired` / `refunded` / `revoked` / `basic`
3. `expiresAt` is in the future (when present)
4. the token starts with `by_ent_v1.`

Client-generated signatures are rejected. The public JWK is embedded at `subscriptionService.ts:58`; the private key lives only in the Worker as `SERVER_ENTITLEMENT_PRIVATE_KEY_JWK`.

**Consequence:** never let the client trust RevenueCat `CustomerInfo` directly. The RTDB listener re-verifies the stored token and downgrades to `basic` on failure — relaxing the gate would strip premium from every paying user on the next sync.

**Rotating the signing key requires shipping a new client build**, because the public key is compiled in.

---

## 6. Cloudflare Worker and Firebase

`src/workerApi.ts` is a single-file Worker (~4,900 lines). It serves `/api/*` and falls through to static assets.

**Subscription routes**

| Route | Purpose |
|---|---|
| `POST /api/subscription/sync` | Authenticated pull from RevenueCat → signed token → RTDB |
| `POST /api/subscription/rc-webhook` | RevenueCat events → RTDB |
| `POST /api/subscription/verify` | Legacy Google/Apple verification (kept for rollback) |
| `POST /api/subscription/restore` | Legacy restore |
| `GET/POST /api/subscription/status` | Authoritative record read |
| `POST /api/subscription/webhook` | Legacy Google Pub/Sub + Apple ASSN v2 |

**Webhook behaviour**

- Auth: `Authorization: Bearer ${REVENUECAT_WEBHOOK_SECRET}`. 503 if unset, 401 if wrong.
- Idempotency: `/beeyou/rcEvents/{eventId}` marker. Duplicates return 200 `duplicate:true`.
- Ordering: `/beeyou/rcEventOrder/{uid}`. Older events return 200 `stale:true` and write nothing.
- Identity: `app_user_id` is the Firebase UID. The Worker resolves the family via `/beeyou/users/{uid}`; an unknown UID returns 200 `ignored:"unknown_user"` so RevenueCat stops retrying.
- Events handled: `INITIAL_PURCHASE`, `RENEWAL`, `UNCANCELLATION`, `PRODUCT_CHANGE`, `NON_RENEWING_PURCHASE`, `TEST`, `CANCELLATION`, `SUBSCRIPTION_PAUSED`, `BILLING_ISSUE`, `EXPIRATION`, `REFUND`.

**Firebase paths**

| Path | Contents |
|---|---|
| `/beeyou/families/{code}` | Shared family state, `activeAlert`, `alertHistory` |
| `/beeyou/sessions/{code}` | Caregiver session state, read by `/api/caregiver/poll` |
| `/beeyou/events/{code}/latest` | Last relayed caregiver event |
| `/beeyou/subscriptions/{code}` | Signed entitlement record |
| `/beeyou/users/{uid}` | uid → email, familyCode |
| `/beeyou/familyAccounts/{emailKey}` | Account record (`encodeEmailKey`: dots → `_dot_`, then `@` → `_at_`) |
| `/beeyou/backupEmailIndex/{emailKey}` | Backup email → familyCode |
| `/beeyou/rcEvents/{eventId}`, `/beeyou/rcEventOrder/{uid}` | Webhook idempotency and ordering |

---

## 7. Caregiver functionality

The caregiver surface is selected by role (`?role=caregiver`), not by a PIN. The PIN (`by_sec_caregiver_pin`) is a **device-level lock** for caregiver-only controls on a shared child device, not authentication — the Settings copy now says so.

**Alert relay:** `POST /api/caregiver/event` (authenticated, family-authorized) stamps the event, writes `/beeyou/events/{code}/latest`, and mirrors alert state into both `/beeyou/families/{code}` and `/beeyou/sessions/{code}`. The session node matters: `/api/caregiver/poll/{code}` reads it, so an alert that only touched the family node would never reach a caregiver device relying on polling.

Event types handled: `CAREGIVER_ALERT`, `CAREGIVER_ALERT_ACK`, `ALERT_RESOLVED`, heartbeats, `CHILD_STATUS_UPDATE`.

**Known gap:** the Express dev server (`server.ts`) also maintained in-memory caregiver session fields. The Worker is stateless and does not replicate that; `lastActiveTime` and the alert fields are written, but the richer in-memory session object is not.

---

## 8. Recovery security

`POST /api/family/recover-email` is public by necessity (used before sign-in).

**Behaviour:** every valid request receives the same body — `{ success: true, handled: <boolean> }`. It never returns the primary address, an existence flag, or a masked address. `handled` reflects server configuration only.

**Dispatch:** when `FIREBASE_WEB_API_KEY` is configured, the Worker sends the Firebase password-reset email itself via `accounts:sendOobCode`, so the primary address never leaves the server. If the key is absent, `handled` is false and the client falls back to sending the reset to the address the user typed.

**Abuse protection:** a SHA-256 keyed throttle node (`/beeyou/recoveryThrottle/{hash}`) claimed with a conditional `if-match` write — 60 s per address. This is deliberate: an in-memory limiter would not survive Worker isolates and would be false security.

**Residual risk:** the endpoint is unauthenticated. Timing differences were not measured.

---

## 9. Accessibility

Programmatic scan across onboarding, step 3, Home, AAC, Schedule, Tools and Me:

| Check | Result |
|---|---|
| Buttons without accessible name | 0 |
| Inputs without label / aria-label | 0 |
| Images without `alt` | 0 |
| Tap targets < 24 × 24 px | **0** |

Fixes applied: the AAC tile badge had collapsed to `p-0.5 text-[7px]` at grid stage ≥ 4; the "Minimize predictions" control was 22 × 22; a "Remind me later" link was 16 px tall. All now enforce a 24 px minimum hit area with centred content.

**Not covered:** colour contrast, focus order, keyboard traps, screen-reader announcements. Those need axe-core or NVDA and were not run.

---

## 10. Testing performed and results

| Command | Result |
|---|---|
| `npx tsc --noEmit` | 0 errors |
| `npm run build` | Success |
| `npm run test:part5` | **79 / 79 passed** |
| `npm run test:backend` | **146 / 146 passed** |
| `npm run test:revenuecat` | **53 / 53 passed** |
| Accessibility scan (7 screens) | 0 violations |
| `npm run check:revenuecat` | 0 failed (2 warnings when only a Test Store key is present) |
| `npm run validate:revenuecat` | **11 checks, 0 failed, 0 warnings** against `proj8b8ccf0c` |
| Demo login → caregiver surface | Pass |

`test:revenuecat` covers webhook auth (503/401/400), duplicate and stale events, unknown users, all handled event types, sync (active/inactive/401/403/demo/unconfigured), recovery enumeration resistance, and caregiver relay/session consistency.

**Test coverage gaps:** no test exercises a real store purchase, a real RevenueCat webhook delivery, or native builds. Those require accounts this environment does not have.

---

## 11. Known limitations

- **Web/PWA deploy precedes store billing by design:** Web purchases remain intentionally disabled (`STORE_UNAVAILABLE`), so deploying the Worker + SPA ships all app, privacy/legal (`beeyouapp.com` / `support@beeyouapp.com`), sensory (Pocket Tilt Sand), accessibility, caregiver relay, and recovery fixes safely before App Store / Play Store launch.
- RevenueCat is inert without keys: purchases return `STORE_UNAVAILABLE`, by design.
- Web purchases are intentionally unavailable — no Stripe, no RevenueCat Web Billing.
- `server.ts` (Express dev server) and `workerApi.ts` are separate implementations of the same API. Feature parity is not guaranteed; the Worker is what ships.
- The Worker's SSE endpoint (`/api/caregiver/events/:code`) returns a single `connected` event rather than a real stream. Caregiver updates rely on Firebase and polling.
- Native Capacitor folders are synced (`npm run cap:sync`) and Android debug APK compiles locally, but production release builds for App Store / Play Console must be archived only after `VITE_REVENUECAT_IOS_KEY` and `VITE_REVENUECAT_ANDROID_KEY` are added.
- `npm run dev` works on Windows cleanly; `vite preview` static preview also works locally for UI checks, while full local Worker/API routing uses `npm run dev` or `npm run preview`.

---

## 12. External configuration required

### Where each credential goes

There are two distinct locations. Putting a server secret in the client `.env` exposes it to every user; putting a public SDK key only in the Worker does nothing.

| Credential | Where it goes | How |
|---|---|---|
| `VITE_REVENUECAT_IOS_KEY` | **Client `.env`** at repo root | Copy `.env.example` → `.env`, fill in, then `npm run build`. Baked into the bundle at build time. |
| `VITE_REVENUECAT_ANDROID_KEY` | **Client `.env`** | Same. |
| `REVENUECAT_SECRET_KEY` | **Cloudflare Worker secret** | `wrangler secret put REVENUECAT_SECRET_KEY`, or dashboard → Workers & Pages → beeyou → Settings → Variables and Secrets |
| `REVENUECAT_WEBHOOK_SECRET` | **Cloudflare Worker secret** | Same command, same dashboard location |
| `FIREBASE_WEB_API_KEY` | **Cloudflare Worker secret** | Same. Value is the Firebase Web API key — the same string as `VITE_FIREBASE_API_KEY`, but it must exist in the Worker environment under this name. |
| App Store Connect IAP key | **RevenueCat dashboard** | Project settings → API keys → App Store Connect |
| Play service-account JSON | **RevenueCat dashboard** | Project settings → API keys → Google Play |
| Webhook URL + secret | **RevenueCat dashboard** | Integrations → Webhooks |

`wrangler.jsonc` deliberately declares none of the Worker secrets — all are dashboard-managed. Do not add them to that file.

The client `.env` is gitignored. `.env.example` is committed and lists every variable, including the two RevenueCat keys, so there is a literal place to fill in.

**Worker secrets:**

| Secret | Purpose |
|---|---|
| `REVENUECAT_SECRET_KEY` | Server-side subscriber lookup |
| `REVENUECAT_WEBHOOK_SECRET` | Webhook bearer auth |
| `FIREBASE_WEB_API_KEY` | Server-side password reset dispatch |

**RevenueCat dashboard:**

1. iOS and Android apps for `com.beeyou.app`.
2. Import both product IDs (they must already exist in the stores).
3. Entitlement `beeyou_pro` with all three products attached.
4. Offering `default`, marked current, with monthly, yearly and lifetime packages.
5. App Store Connect in-app purchase key; Play service account JSON.
6. Webhook URL `https://beeyou.dhendpanda.workers.dev/api/subscription/rc-webhook` with the same secret.

**Stores:** 15-day introductory offer on both platforms; confirm there are no existing subscribers (if any exist, stop — receipt import becomes necessary).

---

## 13. Build and native synchronisation

```bash
npm ci
npm run build            # vite build → dist/
npm run test:revenuecat  # 58 assertions, no network
npm run check:revenuecat   # client key formats + API reachability
npm run validate:revenuecat # live RevenueCat project (needs a v2 secret key)
npm run test:part5
npm run test:backend

npm run cap:sync         # required after the plugin change
npm run cap:ios          # = cap open ios  → opens Xcode
npm run cap:android      # = cap open android → opens Android Studio
```

`cap:ios` and `cap:android` only open the native IDE; archiving and bundling happen there. Both require `VITE_REVENUECAT_IOS_KEY` / `VITE_REVENUECAT_ANDROID_KEY` in the build environment — see §14 before building.

`npm run dev` starts the Express dev server on :3000 (child) and :3001 (caregiver hub). It serves the API itself and skips the Cloudflare plugin.

Deployment is `npm run deploy` (`vite build && wrangler deploy`) — requires `wrangler login`.

---

## 14. Recommended order of operations

Two tracks. The web/Worker deploy and the native build carry different risk.

**Track 1 — Worker + web (safe to ship before RevenueCat exists)**

1. **Add the three Worker secrets** (§12). Without them `/api/subscription/sync` returns 503.
2. **Deploy** (`npm run deploy`). This ships the non-subscription fixes — contact address, AAC layout, auth timeout, caregiver relay, recovery security, accessibility. Web purchases remain unavailable by design, so this cannot regress them.

**Track 2 — native purchase migration**

3. **Create the RevenueCat project** and import the two products (they must exist in the stores first).
4. **Configure the 15-day introductory offers** on both stores. Without them, migration deletes the trial — this cannot be fixed in code afterwards.
5. **Add the two client build keys** (`VITE_REVENUECAT_IOS_KEY`, `VITE_REVENUECAT_ANDROID_KEY`), then `cap sync` and build.
6. **Sandbox test** on both stores: purchase, restore, cancel, expiry.
7. **Watch one renewal and one cancellation** through the webhook before removing the legacy routes.
8. **Retire the legacy verification** after the observation window agreed with Dhen (duration still open — see `REMAINING_WORK.md`).

> **Do not build or submit a native binary before step 5.** Without the SDK keys the app compiles and runs, but every purchase returns `STORE_UNAVAILABLE`. That would put an app in the stores with no way to subscribe. Web is unaffected — it has no purchase path at all.

Steps 3–4 can run in parallel with steps 1–2. Step 5 cannot precede them.

Do not remove `/api/subscription/verify`, `/restore`, `/status`, or the store webhook until step 7 is complete. They are the rollback path.

---

## Where to read more

- `CHANGELOG_HANDOFF.md` — what changed in each round, with files and verification.
- `REMAINING_WORK.md` — what is genuinely outstanding, split by owner.
- `AUDIT/` — the full history, including the reasoning behind each decision.
