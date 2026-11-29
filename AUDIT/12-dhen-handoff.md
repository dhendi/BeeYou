# BeeYou Application Handoff to Dhen

**Date:** 29 November 2026  
**Handoff status:** Ready for Dhen's account/store configuration. RevenueCat implementation has not started.

## What is complete

- The RevenueCat migration architecture and compatibility constraints are documented.
- Decisions D1-D8 have been recorded.
- Web purchases are explicitly unavailable and do not fabricate successful orders.
- The 15-day introductory offer requirement is documented for both stores.
- The app is treated as unreleased with no production subscriber import planned, subject to store-console verification.
- RevenueCat entitlement `beeyou_pro` is mapped to BeeYou's existing `premium` tier (configured and verified 29 Nov).
- Existing signed `by_ent_v1.*` entitlements remain the required authority.
- Existing verification, restore, status, and store webhook routes are designated for rollback preservation.
- Onboarding remains non-blocking, with Free Plan continuation.
- Manual VIP/lifetime grants are out of scope for this migration. An operator CLI (`scripts/grant-family-premium.cjs`) already issues signed grants, so no handoff action is needed.
- No application code, dependencies, secrets, Firebase data, Cloudflare configuration, or deployment was changed for this handoff.

## Manual grants scope boundary

Manual VIP/lifetime grants are excluded from this migration. The existing demo-only behavior and fail-closed client stub remain untouched. No new grant endpoint or RevenueCat grant synchronization is part of this handoff. Note that `scripts/grant-family-premium.cjs` already exists and issues signed grants; it is unaffected by this migration.

## Current deployment state — read before configuring stores

**Nothing built since Round 2 is live.** The deployed build is `v1.0.4-20261103` and predates every fix in this engagement, including the removal of the fabricated web purchase.

Consequences for Phase 0:

- Configuring a 15-day introductory offer in the store consoles will not change behaviour on the live site until a new build is deployed.
- Store sandbox testing of the offer requires a native build containing the RevenueCat SDK — that is Phase 2, not Phase 0.
- Deployment needs Cloudflare authentication (`wrangler login`), which has not been performed.

## Store prerequisite

Before RevenueCat can import anything, both subscription products must already exist in the store consoles with these exact identifiers:

- `app.beeyou.subscription.monthly`
- `app.beeyou.subscription.annual`

If the products do not exist yet, create them first. Importing into RevenueCat cannot invent store products.

## Dhen's required actions

### 1. Account access

- Invite the user to the correct RevenueCat project with setup permissions.
- Confirm Dhen remains the account owner.
- Provide the appropriate App Store Connect and Google Play access or complete those steps directly.

### 2. Store and RevenueCat setup

- Add iOS and Android apps using the existing identifier `com.beeyou.app`.
- Import:
  - `app.beeyou.subscription.monthly`
  - `app.beeyou.subscription.annual`
  - `app.beeyou.subscription.lifetime`
- Entitlement `beeyou_pro` with all three products attached — **done** (Test Store).
- Offering `default` (current) with `$rc_monthly`, `$rc_annual`, `$rc_lifetime` — **done** (Test Store).
- Test Store `monthly` has a 2-week (14-day) free trial. The agreed 15-day offer must be configured on the real store products — 14 days is not 15.
- Configure the 15-day introductory offer on both stores.
- Confirm annual-product treatment; do not assume D2 applies to annual pricing without deciding it.
- Configure the App Store Connect key and Google Play service-account credentials in RevenueCat.
- Verify the store consoles contain no production subscribers. If any exist, stop and revisit D3.

## What must not be changed during handoff

- Do not replace the `premium` tier with `plus` in BeeYou's existing entitlement model. `plus` is the RevenueCat identifier; `premium` remains BeeYou's application tier.
- Do not make the client trust RevenueCat `CustomerInfo` directly.
- Do not remove the `by_ent_v1.*` signature requirement.
- Do not remove `/api/subscription/verify`, `/api/subscription/restore`, `/api/subscription/status`, or `/api/subscription/webhook` until RevenueCat is proven and rollback is approved.
- Do not add web purchasing as part of this migration.
- Do not expand this migration to include manual-grant tooling.

## Open decision before cutover

**D6 — rollback window.** How long `/api/subscription/verify`, `/restore`, `/status`, and the store webhook remain live after RevenueCat is proven. Proposed default: one full billing cycle. This does not block Phase 0, but it must be agreed before Phase 3.

## Resume order after Dhen responds

1. Finish and evidence RevenueCat/store Phase 0 configuration.
2. Add the Worker sync and RevenueCat webhook paths additively.
3. Verify signed RTDB entitlement issuance in sandbox.
4. Switch the native client purchase bridge behind a controlled flag.
5. Test purchase, restore, cancellation, expiry, grace period, webhook duplication, and rollback on both stores.
6. Cut over only after Dhen approves the observation window.
7. Remove legacy routes and the existing purchase dependency only in a later cleanup phase.

## Source documents

- [RevenueCat pre-migration audit](./10-revenuecat-pre-migration-audit.md)
- [Phase 0 checklist](./11-revenuecat-phase-0-checklist.md)
- [Original migration assessment](../docs/revenuecat-migration-assessment.md)

## Handoff verification

- Repository inspected directly.
- Phase 0 ownership and blockers documented.
- Manual-grant work explicitly excluded.
- No application implementation or deployment performed.

*End of handoff.*
