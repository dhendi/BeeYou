# BeeYou — Remaining Work

Everything genuinely outstanding, split by who can do it. Completed work is not repeated here — see `CHANGELOG_HANDOFF.md`.

---

## A. Dhen / authorised developer actions

### A1. Deployment order — two separate tracks

There are two deployment targets and they carry different risk. Do not conflate them.

**Track 1 — Worker + web (`npm run deploy`).** Ships the SPA and the Worker (`https://beeyou.dhendpanda.workers.dev`). This carries all fixes: `beeyouapp.com` / `support@beeyouapp.com` legal/privacy & QR pairing links, CORS allowlist for `beeyouapp.com`, Pocket Tilt Sand sensor + adaptive GPU + Canvas 2D fallback, AAC layout, auth timeout, caregiver relay, recovery security, and accessibility/modal focus fixes. It cannot regress web purchases, because **web purchases are unavailable by design** and were already unavailable before this work. Note: `/api/subscription/sync` requires the three Worker secrets (§A4) in Cloudflare before native purchase sync goes live.

**Track 2 — native builds.** This is where the purchase migration actually ships. **Do not submit a native binary to App Store Connect / Play Console until RevenueCat is configured and the two `VITE_REVENUECAT_*` keys are present in the build environment.** Without them, purchases return `STORE_UNAVAILABLE` — an app submitted without those keys would have no way to subscribe.

Status as of **3 December 2026**:
- Completed locally: full codebase typecheck/build, Firebase Emulator suites (rules, deletion, rate limits, Part 3/4), Part 2/3/5/6/accessibility/modal-focus/privacy/RevenueCat unit tests, `npm run cap:sync`, local Android debug APK (`assembleDebug`), Pocket Tilt Sand cross-device fixes, and Track 1 Cloudflare deploy + live smoke verification.
- Remaining before Store launch:

1. Worker secrets (§A4) in Cloudflare dashboard.
2. RevenueCat project, products, entitlement, offering (§A2).
3. Store introductory offers (§A3) in App Store Connect & Google Play Console.
4. Client build keys (`VITE_REVENUECAT_IOS_KEY`, `VITE_REVENUECAT_ANDROID_KEY`), then `npm run cap:sync` and signed release native builds (§A6).
5. Sandbox verification (§A7).
6. Store submission (plus pointing DNS/custom domain `beeyouapp.com` if routing custom domain to Worker).

### A2. RevenueCat account and project

- Create or grant access to the BeeYou RevenueCat project.
- Add iOS and Android apps for `com.beeyou.app`.
- Import `app.beeyou.subscription.monthly`, `.annual` and `.lifetime` — **these must already exist in App Store Connect and Play Console first**; RevenueCat cannot create store products.
- Note: the current project uses Test Store products (`monthly`, `yearly`, `lifetime`). Real store products are a separate import and replace them in the offering at release time.
- Entitlement `beeyou_pro` with all three products attached — **already configured and verified** (`entlfb18529931`).
- Offering `default`, marked current, with monthly / yearly / lifetime packages — **already configured and verified** (`$rc_monthly`, `$rc_annual`, `$rc_lifetime`, each with its product attached).
- Upload the App Store Connect in-app purchase key.
- Upload the Google Play service-account JSON.

### A3. Store configuration

- Configure a **15-day introductory offer** on both platforms.
  **Why this is a store task, not a RevenueCat task:** the current products are Test Store products, and RevenueCat does not allow editing a Test Store product's duration, price or trial after creation. The trial must be set on the real store products in App Store Connect / Play Console, then imported.
  **Status 29 Nov:** the Test Store `monthly` product carries a **2-week (14-day)** free trial. Two caveats: (a) 14 days is not the agreed 15, and (b) the v2 API does not report Test Store trials at all, so this was confirmed from the dashboard, not the API. Set the exact 15-day offer on the real store products. Without it, the trial disappears at cutover — this cannot be fixed in code afterwards.
- Decide whether the annual product also carries an introductory offer (not assumed).
- Confirm there are **no existing subscribers**. If any exist, stop: receipt import becomes a prerequisite, and D3 in the decision record is invalidated.

### A4. Secrets and build environment

**Worker secrets** (Cloudflare dashboard — `wrangler.jsonc` declares none; all are dashboard-managed):

| Secret | Needed for |
|---|---|
| `REVENUECAT_SECRET_KEY` | `/api/subscription/sync` |
| `REVENUECAT_WEBHOOK_SECRET` | `/api/subscription/rc-webhook` |
| `FIREBASE_WEB_API_KEY` | Server-side password reset dispatch |

> **Key rotation: done (29 Nov).** The secret key that appeared in a chat transcript was revoked — it now returns HTTP 401. The replacement lives only in `.dev.vars`, which is gitignored and excluded from the handoff archive. Dhen must set his own `REVENUECAT_SECRET_KEY` for production; no key is included in this package.

**Client build variables** (public SDK keys):

- `VITE_REVENUECAT_IOS_KEY`
- `VITE_REVENUECAT_ANDROID_KEY`

Until these exist, `isRevenueCatAvailable()` is false and purchases return `STORE_UNAVAILABLE` — a deliberate, honest failure.

### A5. Webhook registration

Point RevenueCat's webhook at:

```
https://beeyou.dhendpanda.workers.dev/api/subscription/rc-webhook
```

with `Authorization: Bearer <REVENUECAT_WEBHOOK_SECRET>`.

### A6. Native builds

```bash
npm ci
npm run build
npm run cap:sync
npm run cap:ios      # Xcode → archive → TestFlight
npm run cap:android  # Android Studio → bundle → internal testing
```

Required because the purchase plugin changed. Both stores need review.

### A7. Sandbox verification

On both platforms: purchase monthly, purchase annual, cancel the sheet, decline payment, restore, cancel the subscription, let it expire. Confirm the app unlocks and locks at the right moments.

### A8. Rollback window (duration still undecided — D6)

Keeping `/api/subscription/verify`, `/restore`, `/status` and the legacy store webhook live through cutover **is decided** — they are the rollback path and are already in the code. What remains open is only the **duration**: how long they stay live after RevenueCat is proven. Proposed default: one full billing cycle. **Not yet agreed.**

---

## B. Code-level limitations

These are known, deliberate, or unmeasured. None is a confirmed defect in shipping behaviour.

### B1. Caregiver SSE is not a real stream

`GET /api/caregiver/events/:code` returns a single `connected` event and closes. Caregiver updates rely on Firebase listeners, polling (`/api/caregiver/poll`), and WebRTC. Implementing true streaming on Workers requires Durable Objects — a design change, not a bug fix.

### B2. Express server and Worker are not at parity

`server.ts` (local development) and `src/workerApi.ts` (deployed) implement the same API separately. The Express server maintains in-memory caregiver session fields the Worker does not replicate. Development behaviour can therefore differ from production. The Worker is what ships.

### B3. Recovery endpoint is unauthenticated

It must be — it is used before sign-in. Enumeration is prevented by constant responses, and abuse is throttled per address via RTDB conditional writes. Not measured: response-time differences between existing and non-existing addresses. No global IP-level rate limit exists; that would need a KV or Durable Object binding.

### B4. Backup-email index has no backfill

`/beeyou/backupEmailIndex/{emailKey}` is written when family state saves a `backupEmail`. Families that registered before this existed have no entry until they next open the app and save state. A one-off backfill script would need Firebase write access and was not created.

### B5. No screen-reader, contrast or focus testing

The accessibility pass was programmatic: accessible names, `alt` attributes, and tap-target dimensions. Colour contrast, focus order, keyboard traps, and actual NVDA/TalkBack announcements were **not** tested.

### B6. `vite preview` may still fail on Windows

Round 6 fixed `npm run dev` by skipping the Cloudflare Vite plugin on the Express path. `vite preview` loads the same config without that flag and may still hit the Miniflare `spawn EFTYPE` error. Use the Express dev server or serve `dist/client` statically.

### B7. `@capgo/native-purchases` is still installed

Retained deliberately as the rollback path. It is no longer imported. Remove it only after RevenueCat is proven in production.

### B8. Entitlement key rotation requires a release

The public JWK is compiled into the client (`subscriptionService.ts:58`). Rotating `SERVER_ENTITLEMENT_PRIVATE_KEY_JWK` without shipping a new client invalidates every entitlement check. Coordinate rotations.

---

## C. External verification

None of the following can be verified from this repository. Each is implemented but unproven against a real system.

| Item | What is needed |
|---|---|
| Real purchase (monthly / annual) | Store sandbox account on a device |
| Restore purchases | Device with a prior sandbox purchase |
| Renewal | Waiting a full billing cycle, or RevenueCat's accelerated sandbox |
| Cancellation | Sandbox subscription management |
| Expiration | Waiting out the period |
| Refund | Store-side refund flow |
| Billing issue / grace period | Store-side payment failure simulation |
| Production webhook delivery | Configured RevenueCat project + deployed Worker |
| Webhook retry and duplicate handling | Real delivery, or RevenueCat's resend |
| Native device behaviour (iOS / Android) | Built apps on hardware |
| RevenueCat offering prices on the paywall | Configured offerings |

The code paths for all of these are covered by `test:revenuecat` with mocked inputs, but a passing mock is not the same as a completed store transaction.

---

## Summary

**Ready now:** the code. Typecheck clean, Vite + Android debug builds succeed, Capacitor is synced (`cap:sync`), and Track 1 web/Worker deployment ships cleanly with zero blockers.

**Blocking a real App Store / Google Play launch:** external 3rd-party setup only — App Store Connect & Play Console subscription products + 15-day introductory offers, RevenueCat project production keys (`appl_` / `goog_`), three Cloudflare Worker secrets (`REVENUECAT_SECRET_KEY`, `REVENUECAT_WEBHOOK_SECRET`, `FIREBASE_WEB_API_KEY`), signed native release builds (`cap:sync` + Xcode/Android Studio archive), sandbox purchase tests, and agreeing on the legacy-route rollback window duration.

**Unproven:** every real-money path. That is a consequence of not having store accounts configured yet, not of missing implementation.
