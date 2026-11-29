# BeeYou RevenueCat Migration — Phase 0 Checklist

**Date:** 29 November 2026  
**Scope:** configuration and readiness only. No application implementation, dependency change, secret change, Firebase write, Cloudflare change, deployment, or store release is authorized by this checklist.

## Exit criteria

Phase 0 is complete only when every required item is checked, evidence is recorded, and Dhen has completed the final RevenueCat/store configuration. Any item requiring account access, credentials, store-console access, or a new product decision remains **BLOCKED**, not assumed complete.

## Ownership split

| Owner              | Responsibilities                                                                                                                                                                                                     |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **User**           | Perform the initial RevenueCat project setup after access is granted; record product, entitlement, offering, and environment details; prepare the migration evidence and QA record; do not expose or commit secrets. |
| **Dhen**           | Own the RevenueCat account; provide/invite the required access; complete final App Store Connect, Google Play, and RevenueCat account/store configuration; provide or configure store credentials.                   |
| **Joint approval** | Confirm sandbox purchase/restore test identities, the exact rollback observation window, and the Phase 0 exit evidence before any code implementation begins.                                                        |

## Confirmed product decisions

- [x] **D1:** Web purchases remain unavailable. No RevenueCat Web Billing scope is included.
- [x] **D2:** A 15-day introductory offer is required on both iOS and Android. Store-side setup and verification are still pending.
- [x] **D3:** The app is unreleased, so there are no existing production subscribers to import. This remains a migration assumption until Dhen checks the store consoles.
- [x] **D4:** Manual VIP/lifetime grants are out of scope for this migration. No new tooling required — `scripts/grant-family-premium.cjs` already issues signed manual grants.
- [x] **D5:** RevenueCat entitlement identifier is `beeyou_pro` (configured 29 Nov), mapped to BeeYou's existing `premium` tier.
- [ ] **D6 (OPEN):** Rollback window after cutover — how long `/api/subscription/verify`, `/api/subscription/restore`, `/api/subscription/status` and the store webhook stay live once RevenueCat is proven. Proposed default: one full billing cycle. Not yet approved.
- [x] **D7:** Keep the onboarding plan card if retained in the intended UX; preserve Free Plan continuation and do not show an interruptive paywall during registration/onboarding.
- [x] **D8:** Dhen owns the RevenueCat account. The user performs initial setup; Dhen completes final store/account configuration.

## RevenueCat project setup

**Owner: User after Dhen grants access; Dhen completes final account configuration.**

- [ ] **BLOCKED: account access.** Dhen invites the user to the correct RevenueCat project/account with enough permission to create and configure the project.
- [ ] Create or select the BeeYou RevenueCat project.
- [ ] Add the iOS app using the repository's existing bundle identifier: `com.beeyou.app`.
- [ ] Add the Android app using the repository's existing package identifier: `com.beeyou.app`.
- [ ] Import the existing monthly product: `app.beeyou.subscription.monthly`.
- [ ] Import the existing annual product: `app.beeyou.subscription.annual`.
- [x] Entitlement `beeyou_pro` created with monthly, yearly and lifetime attached — verified via API.
- [x] Confirm the Worker/client mapping is `beeyou_pro` -> `premium`; do not replace the existing `by_ent_v1.*` signed entitlement gate with direct client trust of `CustomerInfo`.
- [x] Offering `default` (marked current) with `$rc_monthly`, `$rc_annual`, `$rc_lifetime` — verified via API 29 Nov.
- [ ] Record the resulting product, entitlement, package, and offering identifiers in the private setup record. Do not commit secret keys.

## Store configuration

**Owner: Dhen.**

- [ ] **BLOCKED: App Store Connect access/configuration.** Configure the 15-day introductory offer for the monthly product, or document the exact store product to which the offer applies.
- [ ] **BLOCKED: Google Play Console access/configuration.** Configure the 15-day introductory offer for the monthly product, or document the exact store product to which the offer applies.
- [ ] Confirm annual-product treatment and whether the introductory offer is intentionally available on the annual product as well. Do not infer this from D2.
- [ ] Upload/configure the App Store Connect in-app purchase key in RevenueCat.
- [ ] Upload/configure the Google Play service-account credentials in RevenueCat.
- [ ] Confirm both stores are attached to the intended RevenueCat apps and product identifiers.
- [ ] Confirm the app is unreleased and no production subscriber migration/receipt import is needed. If the console shows any subscriber, stop and update D3 before implementation.

## D4 scope boundary

Manual VIP/lifetime grants are excluded from this migration. The existing demo-only path and fail-closed client stub remain unchanged. Do not add grant endpoints, grant tooling, or RevenueCat grant synchronization as part of this work. Note: `scripts/grant-family-premium.cjs` already issues signed manual grants and is unaffected by this migration.

## Legacy and rollback protection

**Owner: User to document; Dhen to approve operational window.**

- [x] Keep old verification routes during development and rollback: `/api/subscription/verify`, `/api/subscription/restore`, `/api/subscription/status`, and the current `/api/subscription/webhook`.
- [ ] Define the observation window after RevenueCat proof, including at least one sandbox purchase/renewal and cancellation/expiry path on each native store.
- [ ] Do not remove `@capgo/native-purchases`, old store verification, or current webhook handling during Phase 0.
- [ ] Define the rollback switch/release procedure before Phase 2 implementation.

## Phase 0 blockers requiring external state

1. Dhen must grant RevenueCat project access.
2. Dhen must complete App Store Connect and Google Play configuration for the 15-day offer.
3. Dhen must provide/configure the RevenueCat store credentials.
4. Store-console state must confirm D3 before any receipt-import assumptions are finalized.

## Verification performed for this checklist

- Read `QA/10-revenuecat-pre-migration-audit.md` and the prior migration assessment.
- Inspected the client grant stub, demo lifetime path, Worker subscription routes, admin-named grant script, and Firebase database rules.
- Confirmed no RevenueCat implementation or RevenueCat dependency exists in the repository.
- Confirmed no grant script, Firebase record, Cloudflare configuration, secret, or deployment action was executed.

*End of checklist.*
