/**
 * Comprehensive Automated Verification Suite for Firebase Security Rules
 * Evaluates Firebase Realtime Database and Cloud Storage rules against the
 * official Firebase Emulator Suite runtime.
 *
 * Verifies:
 * 1. Unauthenticated read/write denials across all nodes
 * 2. Pairing records protection, field immutability, authorized state transitions
 * 3. Family ownership, permissions, and privilege escalation prevention
 * 4. Child member authorized actions and restriction enforcement
 * 5. Revocation enforcement and immediate access severance
 * 6. Cross-family read/write isolation
 * 7. BEE-DEMO sandbox isolation from real families
 * 8. Schema validation and oversized payload rejection
 * 9. Firebase Cloud Storage rules: backend-only TTS cache writes, revocation-aware family access, direct client uploads
 */

import { initializeTestEnvironment, assertFails, assertSucceeds, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import fs from 'fs';
import path from 'path';

let passed = 0;
let failed = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  if (condition) {
    console.log(`  [PASS] ${testName}`);
    passed++;
  } else {
    console.error(`  [FAIL] ${testName}${detail ? ` (${detail})` : ''}`);
    failed++;
  }
}

async function runRulesVerification() {
  console.log('\n======================================================');
  console.log('BeeYou Firebase Security Rules Verification Suite');
  console.log('======================================================\n');

  const databaseRules = fs.readFileSync(path.join(process.cwd(), 'database.rules.json'), 'utf8');
  const firestoreRules = fs.readFileSync(path.join(process.cwd(), 'firestore.rules'), 'utf8');
  const storageRules = fs.readFileSync(path.join(process.cwd(), 'storage.rules'), 'utf8');

  const testEnv: RulesTestEnvironment = await initializeTestEnvironment({
    projectId: 'beeyou-23d7d',
    database: {
      rules: databaseRules,
      host: '127.0.0.1',
      port: 9000,
    },
    firestore: {
      rules: firestoreRules,
      host: '127.0.0.1',
      port: 8080,
    },
    storage: {
      rules: storageRules,
      host: '127.0.0.1',
      port: 9199,
    },
  });

  try {
    // -------------------------------------------------------------------------
    // Suite 1: Unauthenticated Access Denials
    // -------------------------------------------------------------------------
    console.log('--- Suite 1: Unauthenticated Access Denials ---');
    const unauthed = testEnv.unauthenticatedContext();
    const unauthedDb = unauthed.database();

    try {
      await assertFails(unauthedDb.ref('beeyou/users/user1').get());
      assert(true, 'Unauthenticated read to users/$uid is denied');
    } catch (e: any) {
      assert(false, 'Unauthenticated read to users/$uid is denied', e?.message);
    }

    try {
      await assertFails(unauthedDb.ref('beeyou/users/user1').set({ familyCode: 'BEE-SEC1' }));
      assert(true, 'Unauthenticated write to users/$uid is denied');
    } catch (e: any) {
      assert(false, 'Unauthenticated write to users/$uid is denied', e?.message);
    }

    try {
      await assertFails(unauthedDb.ref('beeyou/families/BEE-SEC1').get());
      assert(true, 'Unauthenticated read to families/$familyCode is denied');
    } catch (e: any) {
      assert(false, 'Unauthenticated read to families/$familyCode is denied', e?.message);
    }

    try {
      await assertFails(unauthedDb.ref('beeyou/families/BEE-SEC1').set({ familyCode: 'BEE-SEC1' }));
      assert(true, 'Unauthenticated write to families/$familyCode is denied');
    } catch (e: any) {
      assert(false, 'Unauthenticated write to families/$familyCode is denied', e?.message);
    }

    try {
      await assertFails(unauthedDb.ref('beeyou/sessions/BEE-SEC1').get());
      assert(true, 'Unauthenticated read to sessions/$familyCode is denied');
    } catch (e: any) {
      assert(false, 'Unauthenticated read to sessions/$familyCode is denied', e?.message);
    }

    try {
      await assertFails(unauthedDb.ref('beeyou/sessions/BEE-SEC1/pings/child').set({ timestamp: Date.now() }));
      assert(true, 'Unauthenticated write to sessions/$familyCode is denied');
    } catch (e: any) {
      assert(false, 'Unauthenticated write to sessions/$familyCode is denied', e?.message);
    }

    try {
      await assertFails(unauthedDb.ref('beeyou/events/BEE-SEC1').get());
      assert(true, 'Unauthenticated read to events/$familyCode is denied');
    } catch (e: any) {
      assert(false, 'Unauthenticated read to events/$familyCode is denied', e?.message);
    }

    try {
      await assertFails(unauthedDb.ref('beeyou/pairings/PAIR-777').get());
      assert(true, 'Unauthenticated read to pairings/$pairingCode is denied');
    } catch (e: any) {
      assert(false, 'Unauthenticated read to pairings/$pairingCode is denied', e?.message);
    }

    try {
      await assertFails(unauthedDb.ref('beeyou/pairings/PAIR-777').set({ pairingCode: 'PAIR-777', status: 'pending', expiresAt: Date.now() + 60000 }));
      assert(true, 'Unauthenticated write to pairings/$pairingCode is denied');
    } catch (e: any) {
      assert(false, 'Unauthenticated write to pairings/$pairingCode is denied', e?.message);
    }

    // -------------------------------------------------------------------------
    // Suite 2: Pairing Protection, Field Immutability & Authorized State Transitions
    // -------------------------------------------------------------------------
    console.log('\n--- Suite 2: Pairing Protection, Field Immutability & State Transitions ---');

    const ownerUid = 'caregiver-owner-101';
    const ownerContext = testEnv.authenticatedContext(ownerUid, { email: 'owner@family.com' });
    const ownerDb = ownerContext.database();

    const pairingCode = 'PAIR-884920';
    const targetFamilyCode = 'BEE-SEC101';

    // Seed target family structure with SecurityRulesDisabled
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.database();
      await db.ref(`beeyou/families/${targetFamilyCode}`).set({
        familyCode: targetFamilyCode,
        ownerUid: ownerUid,
        caregiverName: 'Sarah Jenkins',
        email: 'owner@family.com',
        members: {
          [ownerUid]: true,
        },
      });
    });

    // 2.1 Owner CANNOT initialize pairing directly with status 'paired' (self-approval at creation rejected)
    try {
      await assertFails(
        ownerDb.ref(`beeyou/pairings/${pairingCode}`).set({
          pairingCode,
          status: 'paired',
          expiresAt: Date.now() + 900000,
          ownerUid,
          targetFamilyCode,
        })
      );
      assert(true, 'Cannot initialize pairing directly with status paired (self-approval rejected)');
    } catch (e: any) {
      assert(false, 'Cannot initialize pairing directly with status paired (self-approval rejected)', e?.message);
    }

    // 2.2 Owner can create a pairing record with initial status pending
    try {
      await assertSucceeds(
        ownerDb.ref(`beeyou/pairings/${pairingCode}`).set({
          pairingCode,
          status: 'pending',
          expiresAt: Date.now() + 900000,
          ownerUid,
          targetFamilyCode,
          caregiverName: 'Sarah Jenkins',
          caregiverEmail: 'owner@family.com',
        })
      );
      assert(true, 'Owner can create pairing record with initial status pending');
    } catch (e: any) {
      assert(false, 'Owner can create pairing record with initial status pending', e?.message);
    }

    // 2.3 Owner can read their pairing record
    try {
      await assertSucceeds(ownerDb.ref(`beeyou/pairings/${pairingCode}`).get());
      assert(true, 'Owner can read their pairing record');
    } catch (e: any) {
      assert(false, 'Owner can read their pairing record', e?.message);
    }

    // 2.4 Arbitrary third-party authenticated user CANNOT read pairing record
    const attackerUid = 'unrelated-attacker-999';
    const attackerContext = testEnv.authenticatedContext(attackerUid, { email: 'attacker@evil.com' });
    const attackerDb = attackerContext.database();

    try {
      await assertFails(attackerDb.ref(`beeyou/pairings/${pairingCode}`).get());
      assert(true, 'Arbitrary authenticated user CANNOT read pairing record');
    } catch (e: any) {
      assert(false, 'Arbitrary authenticated user CANNOT read pairing record', e?.message);
    }

    // 2.5 Companion device CANNOT claim and jump directly to status 'paired' (self-approval rejected)
    const childUid = 'companion-child-202';
    const childContext = testEnv.authenticatedContext(childUid, { email: 'child@family.com' });
    const childDb = childContext.database();

    try {
      await assertFails(
        childDb.ref(`beeyou/pairings/${pairingCode}`).update({
          requestingUid: childUid,
          status: 'paired',
          childName: 'Tommy',
        })
      );
      assert(true, 'Companion device CANNOT claim and self-approve to status paired');
    } catch (e: any) {
      assert(false, 'Companion device CANNOT claim and self-approve to status paired', e?.message);
    }

    // 2.6 Companion device can claim an unclaimed pairing record with status 'claimed'
    try {
      await assertSucceeds(
        childDb.ref(`beeyou/pairings/${pairingCode}`).update({
          requestingUid: childUid,
          status: 'claimed',
          childName: 'Tommy',
        })
      );
      assert(true, 'Companion device can claim an unclaimed pairing record');
    } catch (e: any) {
      assert(false, 'Companion device can claim an unclaimed pairing record', e?.message);
    }

    // 2.7 Claimed companion can read the pairing record
    try {
      await assertSucceeds(childDb.ref(`beeyou/pairings/${pairingCode}`).get());
      assert(true, 'Claimed companion can read the pairing record');
    } catch (e: any) {
      assert(false, 'Claimed companion can read the pairing record', e?.message);
    }

    // 2.8 Claimant CANNOT alter ownerUid (field immutability)
    try {
      await assertFails(
        childDb.ref(`beeyou/pairings/${pairingCode}/ownerUid`).set(childUid)
      );
      assert(true, 'Claimant CANNOT alter ownerUid (field immutability)');
    } catch (e: any) {
      assert(false, 'Claimant CANNOT alter ownerUid (field immutability)', e?.message);
    }

    // 2.9 Claimant CANNOT alter targetFamilyCode (field immutability)
    try {
      await assertFails(
        childDb.ref(`beeyou/pairings/${pairingCode}/targetFamilyCode`).set('BEE-OTHER99')
      );
      assert(true, 'Claimant CANNOT alter targetFamilyCode (field immutability)');
    } catch (e: any) {
      assert(false, 'Claimant CANNOT alter targetFamilyCode (field immutability)', e?.message);
    }

    // 2.10 Claimant CANNOT alter requestingUid once claimed (requesting identity immutability)
    try {
      await assertFails(
        childDb.ref(`beeyou/pairings/${pairingCode}/requestingUid`).set('impostor-uid-777')
      );
      assert(true, 'Claimant CANNOT alter requestingUid once claimed (identity immutability)');
    } catch (e: any) {
      assert(false, 'Claimant CANNOT alter requestingUid once claimed (identity immutability)', e?.message);
    }

    // 2.11 Second uninvited attacker CANNOT overwrite or claim an already-claimed pairing
    try {
      await assertFails(
        attackerDb.ref(`beeyou/pairings/${pairingCode}`).update({
          requestingUid: attackerUid,
          childName: 'Malicious Hijacker',
        })
      );
      assert(true, 'Second uninvited attacker CANNOT overwrite or claim an already-claimed pairing');
    } catch (e: any) {
      assert(false, 'Second uninvited attacker CANNOT overwrite or claim an already-claimed pairing', e?.message);
    }

    // 2.12 Target family member can read the pairing record
    const caregiverMemberUid = 'caregiver-helper-303';
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.database();
      await db.ref(`beeyou/families/${targetFamilyCode}/members/${caregiverMemberUid}`).set(true);
    });

    const memberContext = testEnv.authenticatedContext(caregiverMemberUid, { email: 'helper@family.com' });
    const memberDb = memberContext.database();

    try {
      await assertSucceeds(memberDb.ref(`beeyou/pairings/${pairingCode}`).get());
      assert(true, 'Target family member can read pairing record');
    } catch (e: any) {
      assert(false, 'Target family member can read pairing record', e?.message);
    }

    // 2.13 Authorized family owner CAN transition status from 'claimed' to 'paired'
    try {
      await assertSucceeds(
        ownerDb.ref(`beeyou/pairings/${pairingCode}/status`).set('paired')
      );
      assert(true, 'Authorized family owner CAN transition status to paired');
    } catch (e: any) {
      assert(false, 'Authorized family owner CAN transition status to paired', e?.message);
    }

    // 2.14 Once paired, non-owner CANNOT transition status back to pending
    try {
      await assertFails(
        childDb.ref(`beeyou/pairings/${pairingCode}/status`).set('pending')
      );
      assert(true, 'Once paired, non-owner CANNOT transition status back to pending');
    } catch (e: any) {
      assert(false, 'Once paired, non-owner CANNOT transition status back to pending', e?.message);
    }

    // 2.15 Revoked family member CANNOT read the pairing record
    const revokedUid = 'revoked-user-404';
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.database();
      await db.ref(`beeyou/families/${targetFamilyCode}/revokedMembers/${revokedUid}`).set({
        revokedAt: Date.now(),
        reason: 'Revoked by owner',
      });
    });

    const revokedContext = testEnv.authenticatedContext(revokedUid, { email: 'revoked@family.com' });
    const revokedDb = revokedContext.database();

    try {
      await assertFails(revokedDb.ref(`beeyou/pairings/${pairingCode}`).get());
      assert(true, 'Revoked family member CANNOT read the pairing record');
    } catch (e: any) {
      assert(false, 'Revoked family member CANNOT read the pairing record', e?.message);
    }

    // -------------------------------------------------------------------------
    // Suite 3: Family Creation, Ownership & Management
    // -------------------------------------------------------------------------
    console.log('\n--- Suite 3: Family Creation, Ownership & Management ---');

    const freshFamilyCode = 'BEE-SEC202';
    const freshOwnerUid = 'fresh-owner-505';
    const freshOwnerContext = testEnv.authenticatedContext(freshOwnerUid, { email: 'freshowner@family.com' });
    const freshOwnerDb = freshOwnerContext.database();

    // 3.1 Owner can initialize new family node with valid format
    try {
      await assertSucceeds(
        freshOwnerDb.ref(`beeyou/families/${freshFamilyCode}`).set({
          familyCode: freshFamilyCode,
          ownerUid: freshOwnerUid,
          caregiverName: 'David Miller',
          email: 'freshowner@family.com',
          members: {
            [freshOwnerUid]: true,
          },
        })
      );
      assert(true, 'Owner can initialize new family node with valid format');
    } catch (e: any) {
      assert(false, 'Owner can initialize new family node with valid format', e?.message);
    }

    // 3.1b Owner can initialize family with default free subscription
    const regFamilyCode = 'BEE-REG101';
    const regOwnerUid = 'reg-owner-707';
    const regOwnerContext = testEnv.authenticatedContext(regOwnerUid, { email: 'regowner@family.com' });
    try {
      await assertSucceeds(
        regOwnerContext.database().ref(`beeyou/families/${regFamilyCode}`).set({
          familyCode: regFamilyCode,
          ownerUid: regOwnerUid,
          caregiverName: 'Registered Parent',
          email: 'regowner@family.com',
          members: { [regOwnerUid]: true },
          subscription: { tier: 'free', status: 'active' },
        })
      );
      assert(true, 'Owner can initialize new family node with default free subscription');
    } catch (e: any) {
      assert(false, 'Owner can initialize new family node with default free subscription', e?.message);
    }

    // 3.1c Owner CANNOT initialize family with forged premium subscription
    const forgeFamilyCode = 'BEE-FORGE99';
    const forgeOwnerUid = 'forge-owner-808';
    const forgeOwnerContext = testEnv.authenticatedContext(forgeOwnerUid, { email: 'forge@family.com' });
    try {
      await assertFails(
        forgeOwnerContext.database().ref(`beeyou/families/${forgeFamilyCode}`).set({
          familyCode: forgeFamilyCode,
          ownerUid: forgeOwnerUid,
          caregiverName: 'Attacker Parent',
          email: 'forge@family.com',
          members: { [forgeOwnerUid]: true },
          subscription: { tier: 'premium', status: 'active' },
        })
      );
      assert(true, 'Owner CANNOT initialize new family node with forged premium subscription');
    } catch (e: any) {
      assert(false, 'Owner CANNOT initialize new family node with forged premium subscription', e?.message);
    }

    // 3.2 Owner can read family state
    try {
      await assertSucceeds(freshOwnerDb.ref(`beeyou/families/${freshFamilyCode}`).get());
      assert(true, 'Owner can read family state');
    } catch (e: any) {
      assert(false, 'Owner can read family state', e?.message);
    }

    // 3.3 Owner can add members
    const newMemberUid = 'new-member-606';
    try {
      await assertSucceeds(freshOwnerDb.ref(`beeyou/families/${freshFamilyCode}/members/${newMemberUid}`).set(true));
      assert(true, 'Owner can add members');
    } catch (e: any) {
      assert(false, 'Owner can add members', e?.message);
    }

    // 3.4 Owner can update caregiver metadata
    try {
      await assertSucceeds(
        freshOwnerDb.ref(`beeyou/families/${freshFamilyCode}`).update({
          caregiverName: 'David Miller Jr.',
          caregiverRole: 'Father',
        })
      );
      assert(true, 'Owner can update caregiver metadata');
    } catch (e: any) {
      assert(false, 'Owner can update caregiver metadata', e?.message);
    }

    // 3.5 Owner can update child profile
    try {
      await assertSucceeds(
        freshOwnerDb.ref(`beeyou/families/${freshFamilyCode}/childProfile`).set({
          name: 'Leo',
          pronouns: 'he/him',
        })
      );
      assert(true, 'Owner can update child profile');
    } catch (e: any) {
      assert(false, 'Owner can update child profile', e?.message);
    }

    // 3.6 Non-owner member CANNOT change family ownerUid (privilege escalation blocked)
    const ordinaryMemberContext = testEnv.authenticatedContext(newMemberUid, { email: 'ordinary@family.com' });
    const ordinaryMemberDb = ordinaryMemberContext.database();

    try {
      await assertFails(ordinaryMemberDb.ref(`beeyou/families/${freshFamilyCode}/ownerUid`).set(newMemberUid));
      assert(true, 'Non-owner member CANNOT change family ownerUid (privilege escalation blocked)');
    } catch (e: any) {
      assert(false, 'Non-owner member CANNOT change family ownerUid (privilege escalation blocked)', e?.message);
    }

    // 3.7 Non-owner member CANNOT add members (privilege escalation blocked)
    try {
      await assertFails(ordinaryMemberDb.ref(`beeyou/families/${freshFamilyCode}/members/attacker-999`).set(true));
      assert(true, 'Non-owner member CANNOT add members (privilege escalation blocked)');
    } catch (e: any) {
      assert(false, 'Non-owner member CANNOT add members (privilege escalation blocked)', e?.message);
    }

    // 3.8 Non-owner member CANNOT update caregiver metadata
    try {
      await assertFails(ordinaryMemberDb.ref(`beeyou/families/${freshFamilyCode}/caregiverName`).set('Hacked Name'));
      assert(true, 'Non-owner member CANNOT update caregiver metadata');
    } catch (e: any) {
      assert(false, 'Non-owner member CANNOT update caregiver metadata', e?.message);
    }

    // -------------------------------------------------------------------------
    // Suite 4: Child Device Permissions & Bounds
    // -------------------------------------------------------------------------
    console.log('\n--- Suite 4: Child Device Permissions & Bounds ---');

    // Add child device as a valid family member
    const childDeviceUid = 'child-device-707';
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.database();
      await db.ref(`beeyou/families/${freshFamilyCode}/members/${childDeviceUid}`).set(true);
    });

    const childDevContext = testEnv.authenticatedContext(childDeviceUid, { email: 'childdevice@family.com' });
    const childDevDb = childDevContext.database();

    // 4.1 Child member can read family state
    try {
      await assertSucceeds(childDevDb.ref(`beeyou/families/${freshFamilyCode}`).get());
      assert(true, 'Child member can read family state');
    } catch (e: any) {
      assert(false, 'Child member can read family state', e?.message);
    }

    // 4.2 Child member can trigger SOS alert with active status
    try {
      await assertSucceeds(
        childDevDb.ref(`beeyou/sessions/${freshFamilyCode}/activeAlert`).set({
          status: 'active',
          childName: 'Leo',
          sentAt: Date.now(),
        })
      );
      assert(true, 'Child member can trigger SOS alert with active status');
    } catch (e: any) {
      assert(false, 'Child member can trigger SOS alert with active status', e?.message);
    }

    // 4.3 Child member can update childState (mood, activity)
    try {
      await assertSucceeds(
        childDevDb.ref(`beeyou/families/${freshFamilyCode}/childState`).set({
          currentMood: 'calm',
          currentActivity: 'drawing',
        })
      );
      assert(true, 'Child member can update childState');
    } catch (e: any) {
      assert(false, 'Child member can update childState', e?.message);
    }

    // 4.4 Child member can send message
    try {
      await assertSucceeds(
        childDevDb.ref(`beeyou/families/${freshFamilyCode}/messages/msg-1`).set({
          text: 'I want a snack please',
          timestamp: Date.now(),
          senderName: 'Leo',
        })
      );
      assert(true, 'Child member can send message');
    } catch (e: any) {
      assert(false, 'Child member can send message', e?.message);
    }

    // 4.5 Child member can update child heartbeat ping
    try {
      await assertSucceeds(
        childDevDb.ref(`beeyou/sessions/${freshFamilyCode}/pings/child`).set({
          timestamp: Date.now(),
          name: 'Leo Tablet',
        })
      );
      assert(true, 'Child member can update child heartbeat ping');
    } catch (e: any) {
      assert(false, 'Child member can update child heartbeat ping', e?.message);
    }

    // 4.6 Child member CANNOT revoke other members
    try {
      await assertFails(
        childDevDb.ref(`beeyou/families/${freshFamilyCode}/revokedMembers/${newMemberUid}`).set({
          revokedAt: Date.now(),
        })
      );
      assert(true, 'Child member CANNOT revoke other members');
    } catch (e: any) {
      assert(false, 'Child member CANNOT revoke other members', e?.message);
    }

    // -------------------------------------------------------------------------
    // Suite 5: Revocation Enforcement & Immediate Access Severance
    // -------------------------------------------------------------------------
    console.log('\n--- Suite 5: Revocation Enforcement & Immediate Access Severance ---');

    // Owner revokes ordinary member
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.database();
      await db.ref(`beeyou/families/${freshFamilyCode}/members/${newMemberUid}`).remove();
      await db.ref(`beeyou/families/${freshFamilyCode}/revokedMembers/${newMemberUid}`).set({
        revokedAt: Date.now(),
        reason: 'Revoked by family owner',
      });
    });

    // 5.1 Revoked member is immediately denied read from family state
    try {
      await assertFails(ordinaryMemberDb.ref(`beeyou/families/${freshFamilyCode}`).get());
      assert(true, 'Revoked member is immediately denied read from family state');
    } catch (e: any) {
      assert(false, 'Revoked member is immediately denied read from family state', e?.message);
    }

    // 5.2 Revoked member is immediately denied write to family state
    try {
      await assertFails(
        ordinaryMemberDb.ref(`beeyou/families/${freshFamilyCode}/messages/bad-msg`).set({
          text: 'Attacking after revocation',
          timestamp: Date.now(),
        })
      );
      assert(true, 'Revoked member is immediately denied write to family state');
    } catch (e: any) {
      assert(false, 'Revoked member is immediately denied write to family state', e?.message);
    }

    // 5.3 Revoked member is immediately denied read from sessions
    try {
      await assertFails(ordinaryMemberDb.ref(`beeyou/sessions/${freshFamilyCode}`).get());
      assert(true, 'Revoked member is immediately denied read from sessions');
    } catch (e: any) {
      assert(false, 'Revoked member is immediately denied read from sessions', e?.message);
    }

    // 5.4 Revoked member is immediately denied write to sessions
    try {
      await assertFails(
        ordinaryMemberDb.ref(`beeyou/sessions/${freshFamilyCode}/pings/caregiver`).set({
          timestamp: Date.now(),
        })
      );
      assert(true, 'Revoked member is immediately denied write to sessions');
    } catch (e: any) {
      assert(false, 'Revoked member is immediately denied write to sessions', e?.message);
    }

    // 5.5 Revoked member is immediately denied read from events
    try {
      await assertFails(ordinaryMemberDb.ref(`beeyou/events/${freshFamilyCode}`).get());
      assert(true, 'Revoked member is immediately denied read from events');
    } catch (e: any) {
      assert(false, 'Revoked member is immediately denied read from events', e?.message);
    }

    // 5.6 Revoked member cannot associate users/$uid with the revoked family
    try {
      await assertFails(ordinaryMemberDb.ref(`beeyou/users/${newMemberUid}`).set({ familyCode: freshFamilyCode }));
      assert(true, 'Revoked member cannot associate users/$uid with revoked family');
    } catch (e: any) {
      assert(false, 'Revoked member cannot associate users/$uid with revoked family', e?.message);
    }

    // -------------------------------------------------------------------------
    // Suite 6: Cross-Family Isolation
    // -------------------------------------------------------------------------
    console.log('\n--- Suite 6: Cross-Family Isolation ---');

    // freshOwnerUid is owner of freshFamilyCode (BEE-SEC202), not targetFamilyCode (BEE-SEC101)
    // 6.1 Member of Family A CANNOT read Family B
    try {
      await assertFails(freshOwnerDb.ref(`beeyou/families/${targetFamilyCode}`).get());
      assert(true, 'Member of Family A CANNOT read Family B');
    } catch (e: any) {
      assert(false, 'Member of Family A CANNOT read Family B', e?.message);
    }

    // 6.2 Member of Family A CANNOT write to Family B
    try {
      await assertFails(
        freshOwnerDb.ref(`beeyou/families/${targetFamilyCode}/messages/cross-msg`).set({
          text: 'Cross family inject',
          timestamp: Date.now(),
        })
      );
      assert(true, 'Member of Family A CANNOT write to Family B');
    } catch (e: any) {
      assert(false, 'Member of Family A CANNOT write to Family B', e?.message);
    }

    // 6.3 Member of Family A CANNOT read Family B sessions
    try {
      await assertFails(freshOwnerDb.ref(`beeyou/sessions/${targetFamilyCode}`).get());
      assert(true, 'Member of Family A CANNOT read Family B sessions');
    } catch (e: any) {
      assert(false, 'Member of Family A CANNOT read Family B sessions', e?.message);
    }

    // 6.4 Member of Family A CANNOT write to Family B sessions
    try {
      await assertFails(
        freshOwnerDb.ref(`beeyou/sessions/${targetFamilyCode}/pings/child`).set({
          timestamp: Date.now(),
        })
      );
      assert(true, 'Member of Family A CANNOT write to Family B sessions');
    } catch (e: any) {
      assert(false, 'Member of Family A CANNOT write to Family B sessions', e?.message);
    }

    // 6.5 Member of Family A CANNOT read Family B events
    try {
      await assertFails(freshOwnerDb.ref(`beeyou/events/${targetFamilyCode}`).get());
      assert(true, 'Member of Family A CANNOT read Family B events');
    } catch (e: any) {
      assert(false, 'Member of Family A CANNOT read Family B events', e?.message);
    }

    // -------------------------------------------------------------------------
    // Suite 7: BEE-DEMO Sandbox Isolation
    // -------------------------------------------------------------------------
    console.log('\n--- Suite 7: BEE-DEMO Sandbox Isolation ---');

    const demoContext = testEnv.authenticatedContext('demo-reviewer-uid', { email: 'demo@beeyou.app' });
    const demoDb = demoContext.database();

    // 7.1 Demo reviewer account can read BEE-DEMO family
    try {
      await assertSucceeds(demoDb.ref('beeyou/families/BEE-DEMO').get());
      assert(true, 'Demo reviewer account can read BEE-DEMO family');
    } catch (e: any) {
      assert(false, 'Demo reviewer account can read BEE-DEMO family', e?.message);
    }

    // 7.2 Demo reviewer account can write to BEE-DEMO family
    try {
      await assertSucceeds(
        demoDb.ref('beeyou/families/BEE-DEMO').set({
          familyCode: 'BEE-DEMO',
          ownerUid: 'demo-reviewer-uid',
        })
      );
      assert(true, 'Demo reviewer account can write to BEE-DEMO family');
    } catch (e: any) {
      assert(false, 'Demo reviewer account can write to BEE-DEMO family', e?.message);
    }

    // 7.3 Demo reviewer account CANNOT read real family (BEE-SEC101)
    try {
      await assertFails(demoDb.ref(`beeyou/families/${targetFamilyCode}`).get());
      assert(true, 'Demo reviewer account CANNOT read real family');
    } catch (e: any) {
      assert(false, 'Demo reviewer account CANNOT read real family', e?.message);
    }

    // 7.4 Demo reviewer account CANNOT write to real family (BEE-SEC101)
    try {
      await assertFails(
        demoDb.ref(`beeyou/families/${targetFamilyCode}/messages/demo-msg`).set({
          text: 'Demo injection into real family',
          timestamp: Date.now(),
        })
      );
      assert(true, 'Demo reviewer account CANNOT write to real family');
    } catch (e: any) {
      assert(false, 'Demo reviewer account CANNOT write to real family', e?.message);
    }

    // 7.5 Real user account CANNOT read BEE-DEMO family
    try {
      await assertFails(freshOwnerDb.ref('beeyou/families/BEE-DEMO').get());
      assert(true, 'Real user account CANNOT read BEE-DEMO family');
    } catch (e: any) {
      assert(false, 'Real user account CANNOT read BEE-DEMO family', e?.message);
    }

    // 7.6 Real user account CANNOT write to BEE-DEMO family
    try {
      await assertFails(
        freshOwnerDb.ref('beeyou/families/BEE-DEMO').set({
          familyCode: 'BEE-DEMO',
        })
      );
      assert(true, 'Real user account CANNOT write to BEE-DEMO family');
    } catch (e: any) {
      assert(false, 'Real user account CANNOT write to BEE-DEMO family', e?.message);
    }

    // 7.7 Real user account CANNOT associate users/$uid with BEE-DEMO
    try {
      await assertFails(freshOwnerDb.ref(`beeyou/users/${freshOwnerUid}`).set({ familyCode: 'BEE-DEMO' }));
      assert(true, 'Real user account CANNOT associate users/$uid with BEE-DEMO');
    } catch (e: any) {
      assert(false, 'Real user account CANNOT associate users/$uid with BEE-DEMO', e?.message);
    }

    // -------------------------------------------------------------------------
    // Suite 8: Schema & Input Validation
    // -------------------------------------------------------------------------
    console.log('\n--- Suite 8: Schema & Input Validation ---');

    // 8.1 Rejects malformed familyCode format (must match BEE-[A-Z0-9-]{3,16})
    try {
      await assertFails(
        freshOwnerDb.ref('beeyou/families/invalid_code_123').set({
          familyCode: 'invalid_code_123',
          ownerUid: freshOwnerUid,
          members: { [freshOwnerUid]: true },
        })
      );
      assert(true, 'Rejects malformed familyCode not matching BEE-[A-Z0-9-]{3,16}');
    } catch (e: any) {
      assert(false, 'Rejects malformed familyCode not matching BEE-[A-Z0-9-]{3,16}', e?.message);
    }

    // 8.2 Rejects oversized message text (> 1000 characters)
    const oversizedText = 'A'.repeat(1001);
    try {
      await assertFails(
        freshOwnerDb.ref(`beeyou/families/${freshFamilyCode}/messages/oversized`).set({
          text: oversizedText,
          timestamp: Date.now(),
        })
      );
      assert(true, 'Rejects oversized message text (> 1000 chars)');
    } catch (e: any) {
      assert(false, 'Rejects oversized message text (> 1000 chars)', e?.message);
    }

    // 8.3 Rejects malformed alert status (must be active, acknowledged, or resolved)
    try {
      await assertFails(
        freshOwnerDb.ref(`beeyou/sessions/${freshFamilyCode}/activeAlert`).set({
          status: 'invalid_malicious_status',
        })
      );
      assert(true, 'Rejects malformed alert status');
    } catch (e: any) {
      assert(false, 'Rejects malformed alert status', e?.message);
    }

    // 8.4 Rejects oversized custom icon dataUrl (> 500000 chars)
    const oversizedDataUrl = 'data:image/webp;base64,' + 'X'.repeat(500001);
    try {
      await assertFails(
        freshOwnerDb.ref(`beeyou/families/${freshFamilyCode}/customIcons/big-icon`).set({
          id: 'big-icon',
          label: 'Oversized Icon',
          dataUrl: oversizedDataUrl,
        })
      );
      assert(true, 'Rejects oversized custom icon dataUrl (> 500000 chars)');
    } catch (e: any) {
      assert(false, 'Rejects oversized custom icon dataUrl (> 500000 chars)', e?.message);
    }

    // 8.5 Rejects malformed ping role
    try {
      await assertFails(
        freshOwnerDb.ref(`beeyou/sessions/${freshFamilyCode}/pings/unauthorized_role`).set({
          timestamp: Date.now(),
        })
      );
      assert(true, 'Rejects malformed ping role');
    } catch (e: any) {
      assert(false, 'Rejects malformed ping role', e?.message);
    }

    // -------------------------------------------------------------------------
    // Suite 9: Firebase Storage Rules: Authoritative Firestore Revocation, TTS & User Uploads
    // -------------------------------------------------------------------------
    console.log('\n--- Suite 9: Firebase Storage Rules Verification ---');

    const storageOwnerUid = 'storage-owner-101';
    const storageOwnerContext = testEnv.authenticatedContext(storageOwnerUid, {
      email: 'storageowner@family.com',
      familyCode: 'BEE-SEC101',
      role: 'owner',
      isOwner: true,
    });

    const storageMemberUid = 'storage-member-202';
    // Initially valid family member token with familyCode claim
    const storageMemberContext = testEnv.authenticatedContext(storageMemberUid, {
      email: 'member@family.com',
      familyCode: 'BEE-SEC101',
      role: 'caregiver',
    });

    const storageBobUid = 'storage-bob-303';
    const storageBobContext = testEnv.authenticatedContext(storageBobUid, {
      email: 'bob@family.com',
      familyCode: 'BEE-SEC101',
      role: 'caregiver',
    });

    // Seed authoritative membership in Cloud Firestore
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const fsDb = context.firestore();
      await fsDb.doc('beeyou_families/BEE-SEC101').set({
        ownerUid: storageOwnerUid,
        createdAt: Date.now(),
      });
      await fsDb.doc(`beeyou_families/BEE-SEC101/members/${storageOwnerUid}`).set({
        uid: storageOwnerUid,
        role: 'owner',
        active: true,
      });
      await fsDb.doc(`beeyou_families/BEE-SEC101/members/${storageMemberUid}`).set({
        uid: storageMemberUid,
        role: 'caregiver',
        active: true,
      });
      await fsDb.doc(`beeyou_families/BEE-SEC101/members/${storageBobUid}`).set({
        uid: storageBobUid,
        role: 'caregiver',
        active: true,
      });

      // Seed cross-family
      await fsDb.doc('beeyou_families/BEE-OTHER99').set({
        ownerUid: 'cross-user-222',
        createdAt: Date.now(),
      });
      await fsDb.doc('beeyou_families/BEE-OTHER99/members/cross-user-222').set({
        uid: 'cross-user-222',
        role: 'owner',
        active: true,
      });
    });

    // 9.1 Unauthenticated storage access denied
    const unauthedStorage = testEnv.unauthenticatedContext().storage();
    try {
      await assertFails(unauthedStorage.ref(`users/${storageOwnerUid}/pic.png`).getDownloadURL());
      assert(true, 'Unauthenticated access to user storage denied');
    } catch (e: any) {
      assert(false, 'Unauthenticated access to user storage denied', e?.message);
    }

    // 9.2 Direct client uploads to users/{userId}/** remain fully functional
    try {
      await assertSucceeds(
        storageMemberContext.storage().ref(`users/${storageMemberUid}/icons/avatar.png`).put(Buffer.from('avatar-png-bytes'), {
          contentType: 'image/png',
        })
      );
      assert(true, 'Direct client uploads to users/{userId} remain functional');
    } catch (e: any) {
      assert(false, 'Direct client uploads to users/{userId} remain functional', e?.message);
    }

    // 9.3 Authenticated user CANNOT read another user storage
    try {
      await assertFails(
        attackerContext.storage().ref(`users/${storageMemberUid}/icons/avatar.png`).getDownloadURL()
      );
      assert(true, 'Authenticated user CANNOT read another user storage');
    } catch (e: any) {
      assert(false, 'Authenticated user CANNOT read another user storage', e?.message);
    }

    // 9.4 Family owner can write to shared family storage
    try {
      await assertSucceeds(
        storageOwnerContext.storage().ref(`beeyou/families/BEE-SEC101/icons/logo.png`).put(Buffer.from('logo-bytes'), {
          contentType: 'image/png',
          customMetadata: {
            familyCode: 'BEE-SEC101',
            userId: storageOwnerUid,
          },
        })
      );
      assert(true, 'Family owner can write to shared family storage');
    } catch (e: any) {
      assert(false, 'Family owner can write to shared family storage', e?.message);
    }

    // 9.5 Authorized family member with valid familyCode token can read shared family storage
    try {
      await assertSucceeds(
        storageMemberContext.storage().ref(`beeyou/families/BEE-SEC101/icons/logo.png`).getDownloadURL()
      );
      assert(true, 'Authorized family member can read shared family storage');
    } catch (e: any) {
      assert(false, 'Authorized family member can read shared family storage', e?.message);
    }

    // 9.6 Authorized family owner can upload custom icon to shared family storage
    try {
      await assertSucceeds(
        storageOwnerContext.storage().ref(`beeyou/families/BEE-SEC101/icons/member_shared.png`).put(Buffer.from('member-icon-bytes'), {
          contentType: 'image/png',
          customMetadata: {
            familyCode: 'BEE-SEC101',
            userId: storageOwnerUid,
          },
        })
      );
      assert(true, 'Authorized family upload to shared family storage succeeds');
    } catch (e: any) {
      assert(false, 'Authorized family upload to shared family storage succeeds', e?.message);
    }

    // 9.6b Outdated owner-role token cannot write when Firestore ownerUid differs
    const formerOwnerUid = 'former-owner-999';
    const formerOwnerContext = testEnv.authenticatedContext(formerOwnerUid, {
      email: 'formerowner@family.com',
      familyCode: 'BEE-SEC101',
      role: 'owner',
      isOwner: true,
    });
    try {
      await assertFails(
        formerOwnerContext.storage().ref(`beeyou/families/BEE-SEC101/icons/former_owner.png`).put(Buffer.from('bytes'), {
          contentType: 'image/png',
          customMetadata: {
            familyCode: 'BEE-SEC101',
            userId: formerOwnerUid,
          },
        })
      );
      assert(true, 'Outdated owner-role token CANNOT write when Firestore ownerUid differs');
    } catch (e: any) {
      assert(false, 'Outdated owner-role token CANNOT write when Firestore ownerUid differs', e?.message);
    }

    // -------------------------------------------------------------------------
    // AUTHORITATIVE REVOCATION OF MEMBER IN FIRESTORE
    // -------------------------------------------------------------------------
    // Revoke storageMemberUid in Firestore.
    // Note: storageMemberContext's token is NOT modified, NOT re-minted, and keeps familyCode claim!
    // Note: Files in Cloud Storage have NO mutable metadata changes applied!
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const fsDb = context.firestore();
      await fsDb.doc(`beeyou_families/BEE-SEC101/revokedMembers/${storageMemberUid}`).set({
        uid: storageMemberUid,
        revokedAt: Date.now(),
        reason: 'Revoked by family owner',
      });
      await fsDb.doc(`beeyou_families/BEE-SEC101/members/${storageMemberUid}`).delete();
    });

    // 9.7 Revoked member using PREVIOUSLY VALID TOKEN cannot read shared family files (authoritative check)
    try {
      await assertFails(
        storageMemberContext.storage().ref(`beeyou/families/BEE-SEC101/icons/logo.png`).getDownloadURL()
      );
      assert(true, 'Revoked member with unchanged token CANNOT read shared family file');
    } catch (e: any) {
      assert(false, 'Revoked member with unchanged token CANNOT read shared family file', e?.message);
    }

    // 9.8 Revoked member with PREVIOUSLY VALID TOKEN cannot write to shared family storage
    try {
      await assertFails(
        storageMemberContext.storage().ref(`beeyou/families/BEE-SEC101/icons/hacked.png`).put(Buffer.from('hacked-bytes'), {
          contentType: 'image/png',
          customMetadata: {
            familyCode: 'BEE-SEC101',
            userId: storageMemberUid,
          },
        })
      );
      assert(true, 'Revoked member with unchanged token CANNOT write to family storage');
    } catch (e: any) {
      assert(false, 'Revoked member with unchanged token CANNOT write to family storage', e?.message);
    }

    // 9.9 Revoked member with PREVIOUSLY VALID TOKEN cannot update metadata on shared family storage
    try {
      await assertFails(
        storageMemberContext.storage().ref(`beeyou/families/BEE-SEC101/icons/logo.png`).updateMetadata({
          customMetadata: { tampered: 'true' },
        })
      );
      assert(true, 'Revoked member with unchanged token CANNOT update shared family file');
    } catch (e: any) {
      assert(false, 'Revoked member with unchanged token CANNOT update shared family file', e?.message);
    }

    // 9.10 Revoked member with PREVIOUSLY VALID TOKEN cannot delete shared family files
    try {
      await assertFails(
        storageMemberContext.storage().ref(`beeyou/families/BEE-SEC101/icons/logo.png`).delete()
      );
      assert(true, 'Revoked member with unchanged token CANNOT delete shared family file');
    } catch (e: any) {
      assert(false, 'Revoked member with unchanged token CANNOT delete shared family file', e?.message);
    }

    // 9.11 Active non-revoked member Bob can still read shared family storage
    try {
      await assertSucceeds(
        storageBobContext.storage().ref(`beeyou/families/BEE-SEC101/icons/logo.png`).getDownloadURL()
      );
      assert(true, 'Active non-revoked member can read family storage');
    } catch (e: any) {
      assert(false, 'Active non-revoked member can read family storage', e?.message);
    }

    // 9.12 Direct client uploads for revoked member to their own users/{userId} remain functional
    try {
      await assertSucceeds(
        storageMemberContext.storage().ref(`users/${storageMemberUid}/personal/note.png`).put(Buffer.from('note-png'), {
          contentType: 'image/png',
        })
      );
      assert(true, 'Direct client uploads for revoked member to users/{userId} remain functional');
    } catch (e: any) {
      assert(false, 'Direct client uploads for revoked member to users/{userId} remain functional', e?.message);
    }

    // 9.13 Revoked member CANNOT tamper with Firestore revocation record
    try {
      await assertFails(
        storageMemberContext.firestore().doc(`beeyou_families/BEE-SEC101/revokedMembers/${storageMemberUid}`).delete()
      );
      assert(true, 'Revoked member CANNOT tamper with Firestore revocation record');
    } catch (e: any) {
      assert(false, 'Revoked member CANNOT tamper with Firestore revocation record', e?.message);
    }

    // 9.14 Cross-family storage read is denied (Family A cannot read Family B)
    const crossFamilyContext = testEnv.authenticatedContext('cross-user-222', {
      email: 'cross@other.com',
      familyCode: 'BEE-OTHER99',
    });
    try {
      await assertFails(
        crossFamilyContext.storage().ref(`beeyou/families/BEE-SEC101/icons/logo.png`).getDownloadURL()
      );
      assert(true, 'Cross-family storage read is denied (Family A cannot read Family B)');
    } catch (e: any) {
      assert(false, 'Cross-family storage read is denied (Family A cannot read Family B)', e?.message);
    }

    // 9.15 Demo reviewer account CANNOT access real family storage
    try {
      await assertFails(
        demoContext.storage().ref(`beeyou/families/BEE-SEC101/icons/logo.png`).getDownloadURL()
      );
      assert(true, 'Demo reviewer account CANNOT read real family storage');
    } catch (e: any) {
      assert(false, 'Demo reviewer account CANNOT read real family storage', e?.message);
    }

    // 9.16 Real user CANNOT access BEE-DEMO storage
    try {
      await assertFails(
        storageOwnerContext.storage().ref('beeyou/families/BEE-DEMO/icons/demo.png').getDownloadURL()
      );
      assert(true, 'Real user CANNOT access BEE-DEMO storage');
    } catch (e: any) {
      assert(false, 'Real user CANNOT access BEE-DEMO storage', e?.message);
    }

    // 9.17 Family owner CAN delete shared family file
    try {
      await assertSucceeds(
        storageOwnerContext.storage().ref(`beeyou/families/BEE-SEC101/icons/member_shared.png`).delete()
      );
      assert(true, 'Family owner CAN delete shared family file');
    } catch (e: any) {
      assert(false, 'Family owner CAN delete shared family file', e?.message);
    }

    // 9.18 Public read allowed on tts_cache
    // First, upload valid TTS audio file from trusted backend
    const backendAdminContext = testEnv.authenticatedContext('backend-worker', {
      email: 'backend@beeyou.app',
      admin: true,
      role: 'admin',
    });
    await backendAdminContext.storage().ref('tts_cache/v4/amy/en/greeting.wav').put(Buffer.from('RIFF....WAVEfmt ....data....'), {
      contentType: 'audio/wav',
    });

    try {
      await assertSucceeds(
        unauthedStorage.ref('tts_cache/v4/amy/en/greeting.wav').getDownloadURL()
      );
      assert(true, 'Public read allowed on tts_cache for fast edge distribution');
    } catch (e: any) {
      assert(false, 'Public read allowed on tts_cache for fast edge distribution', e?.message);
    }

    // 9.19 Ordinary authenticated client CANNOT write to tts_cache (cache poisoning prevented)
    try {
      await assertFails(
        storageMemberContext.storage().ref('tts_cache/v4/amy/en/poisoned.wav').put(Buffer.from('poisoned-audio'), {
          contentType: 'audio/wav',
        })
      );
      assert(true, 'Ordinary authenticated client CANNOT write to tts_cache (cache poisoning prevented)');
    } catch (e: any) {
      assert(false, 'Ordinary authenticated client CANNOT write to tts_cache (cache poisoning prevented)', e?.message);
    }

    // 9.20 Trusted backend / admin CAN write to tts_cache
    try {
      await assertSucceeds(
        backendAdminContext.storage().ref('tts_cache/v4/puck/es/hola.wav').put(Buffer.from('RIFF-audio-data-es'), {
          contentType: 'audio/wav',
        })
      );
      assert(true, 'Trusted backend / admin CAN write to tts_cache');
    } catch (e: any) {
      assert(false, 'Trusted backend / admin CAN write to tts_cache', e?.message);
    }

    // 9.21 Backend write rejected if oversized (> 10MB)
    const oversizedTts = Buffer.alloc(11 * 1024 * 1024);
    try {
      await assertFails(
        backendAdminContext.storage().ref('tts_cache/v4/amy/en/huge.wav').put(oversizedTts, {
          contentType: 'audio/wav',
        })
      );
      assert(true, 'Rejects oversized audio write to tts_cache (> 10MB)');
    } catch (e: any) {
      assert(false, 'Rejects oversized audio write to tts_cache (> 10MB)', e?.message);
    }

    // 9.22 Backend write rejected if non-audio MIME type
    try {
      await assertFails(
        backendAdminContext.storage().ref('tts_cache/v4/amy/en/malicious.exe').put(Buffer.from('MZ...'), {
          contentType: 'application/octet-stream',
        })
      );
      assert(true, 'Rejects non-audio write to tts_cache');
    } catch (e: any) {
      assert(false, 'Rejects non-audio write to tts_cache', e?.message);
    }

    // -------------------------------------------------------------------------
    // Suite 10: Shared Family Account & Code Index Privacy Isolation
    // -------------------------------------------------------------------------
    console.log('\n--- Suite 10: Family Account & Index Cross-Family Privacy ---');

    const famAEmail = 'owner_a@test.com';
    const famBEmail = 'owner_b@test.com';
    const famACode = 'BEE-FAMA';
    const famBCode = 'BEE-FAMB';
    const uidA = 'uid-owner-a';
    const uidB = 'uid-owner-b';

    // Seed authoritative records with security rules disabled
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const fs = context.firestore();
      await fs.doc(`beeyou_family_accounts/${famAEmail}`).set({
        id: 'fam-a-doc',
        email: famAEmail,
        familyCode: famACode,
        ownerUid: uidA,
        childProfileJson: JSON.stringify({ name: 'Alice', ageGroup: 'kid' }),
        caregiverName: 'Parent A',
      });
      await fs.doc(`beeyou_family_code_index/${famACode}`).set({
        familyCode: famACode,
        email: famAEmail,
        updatedAt: Date.now(),
      });

      await fs.doc(`beeyou_family_accounts/${famBEmail}`).set({
        id: 'fam-b-doc',
        email: famBEmail,
        familyCode: famBCode,
        ownerUid: uidB,
        childProfileJson: JSON.stringify({ name: 'Bob', ageGroup: 'teen' }),
        caregiverName: 'Parent B',
      });
      await fs.doc(`beeyou_family_code_index/${famBCode}`).set({
        familyCode: famBCode,
        email: famBEmail,
        updatedAt: Date.now(),
      });
    });

    const userAContext = testEnv.authenticatedContext(uidA, { familyCode: famACode, email: famAEmail });
    const userBContext = testEnv.authenticatedContext(uidB, { familyCode: famBCode, email: famBEmail });
    const unauthedContext = testEnv.unauthenticatedContext();
    const backendAdmin = testEnv.authenticatedContext('backend-service-worker', { backend: true });

    // 10.1 Unauthenticated read to beeyou_family_accounts is denied
    try {
      await assertFails(unauthedContext.firestore().doc(`beeyou_family_accounts/${famAEmail}`).get());
      assert(true, 'Unauthenticated read to beeyou_family_accounts is denied');
    } catch (e: any) {
      assert(false, 'Unauthenticated read to beeyou_family_accounts is denied', e?.message);
    }

    // 10.2 Unauthenticated read to beeyou_family_code_index is denied
    try {
      await assertFails(unauthedContext.firestore().doc(`beeyou_family_code_index/${famACode}`).get());
      assert(true, 'Unauthenticated read to beeyou_family_code_index is denied');
    } catch (e: any) {
      assert(false, 'Unauthenticated read to beeyou_family_code_index is denied', e?.message);
    }

    // 10.3 Family A owner can read their own family account
    try {
      await assertSucceeds(userAContext.firestore().doc(`beeyou_family_accounts/${famAEmail}`).get());
      assert(true, 'Family A owner can read their own family account');
    } catch (e: any) {
      assert(false, 'Family A owner can read their own family account', e?.message);
    }

    // 10.4 Family A owner can read their own family code index
    try {
      await assertSucceeds(userAContext.firestore().doc(`beeyou_family_code_index/${famACode}`).get());
      assert(true, 'Family A owner can read their own family code index');
    } catch (e: any) {
      assert(false, 'Family A owner can read their own family code index', e?.message);
    }

    // 10.5 Cross-Family Isolation: Family B owner CANNOT read Family A account
    try {
      await assertFails(userBContext.firestore().doc(`beeyou_family_accounts/${famAEmail}`).get());
      assert(true, 'Family B user cannot read Family A account (cross-family isolation enforced)');
    } catch (e: any) {
      assert(false, 'Family B user cannot read Family A account', e?.message);
    }

    // 10.6 Cross-Family Isolation: Family B owner CANNOT read Family A code index
    try {
      await assertFails(userBContext.firestore().doc(`beeyou_family_code_index/${famACode}`).get());
      assert(true, 'Family B user cannot read Family A code index (cross-family isolation enforced)');
    } catch (e: any) {
      assert(false, 'Family B user cannot read Family A code index', e?.message);
    }

    // 10.7 Family B owner can read their own family account
    try {
      await assertSucceeds(userBContext.firestore().doc(`beeyou_family_accounts/${famBEmail}`).get());
      assert(true, 'Family B owner can read their own family account');
    } catch (e: any) {
      assert(false, 'Family B owner can read their own family account', e?.message);
    }

    // 10.8 Ordinary client writes to beeyou_family_accounts are denied
    try {
      await assertFails(
        userAContext.firestore().doc(`beeyou_family_accounts/${famAEmail}`).set({
          ownerUid: uidA,
          email: famAEmail,
        })
      );
      assert(true, 'Ordinary client write to beeyou_family_accounts is denied');
    } catch (e: any) {
      assert(false, 'Ordinary client write to beeyou_family_accounts is denied', e?.message);
    }

    // 10.9 Ordinary client writes to beeyou_family_code_index are denied
    try {
      await assertFails(
        userAContext.firestore().doc(`beeyou_family_code_index/${famACode}`).set({
          familyCode: famACode,
          email: famAEmail,
        })
      );
      assert(true, 'Ordinary client write to beeyou_family_code_index is denied');
    } catch (e: any) {
      assert(false, 'Ordinary client write to beeyou_family_code_index is denied', e?.message);
    }

    // 10.10 Backend service can read and write both collections
    try {
      await assertSucceeds(backendAdmin.firestore().doc(`beeyou_family_accounts/${famAEmail}`).get());
      await assertSucceeds(backendAdmin.firestore().doc(`beeyou_family_code_index/${famACode}`).get());
      await assertSucceeds(
        backendAdmin.firestore().doc(`beeyou_family_accounts/backend_test@test.com`).set({
          ownerUid: 'uid-backend-test',
          email: 'backend_test@test.com',
          familyCode: 'BEE-BTEST',
        })
      );
      assert(true, 'Backend service can authoritatively read and write family account registries');
    } catch (e: any) {
      assert(false, 'Backend service can authoritatively read and write family account registries', e?.message);
    }

    // 10.11 User with literal UID 'owner' CANNOT read unrelated family account
    const literalOwnerContext = testEnv.authenticatedContext('owner', { email: 'unrelated_owner@stranger.com' });
    try {
      await assertFails(literalOwnerContext.firestore().doc(`beeyou_family_accounts/${famAEmail}`).get());
      assert(true, 'User with literal UID owner CANNOT read unrelated family account');
    } catch (e: any) {
      assert(false, 'User with literal UID owner CANNOT read unrelated family account', e?.message);
    }

    // 10.12 User with literal UID 'owner' CANNOT write unrelated family account
    try {
      await assertFails(
        literalOwnerContext.firestore().doc(`beeyou_family_accounts/${famAEmail}`).set({
          ownerUid: 'owner',
          email: famAEmail,
        })
      );
      assert(true, 'User with literal UID owner CANNOT write unrelated family account');
    } catch (e: any) {
      assert(false, 'User with literal UID owner CANNOT write unrelated family account', e?.message);
    }

    // 10.13 User with literal UID 'owner' CANNOT read unrelated family code index
    try {
      await assertFails(literalOwnerContext.firestore().doc(`beeyou_family_code_index/${famACode}`).get());
      assert(true, 'User with literal UID owner CANNOT read unrelated family code index');
    } catch (e: any) {
      assert(false, 'User with literal UID owner CANNOT read unrelated family code index', e?.message);
    }

    // 10.14 User with literal UID 'owner' CANNOT write unrelated family code index
    try {
      await assertFails(
        literalOwnerContext.firestore().doc(`beeyou_family_code_index/${famACode}`).set({
          familyCode: famACode,
          email: 'unrelated_owner@stranger.com',
        })
      );
      assert(true, 'User with literal UID owner CANNOT write unrelated family code index');
    } catch (e: any) {
      assert(false, 'User with literal UID owner CANNOT write unrelated family code index', e?.message);
    }

    // 10.15 User with literal UID 'owner' CANNOT read unrelated family document in beeyou_families
    try {
      await assertFails(literalOwnerContext.firestore().doc(`beeyou_families/${famACode}`).get());
      assert(true, 'User with literal UID owner CANNOT read unrelated family document');
    } catch (e: any) {
      assert(false, 'User with literal UID owner CANNOT read unrelated family document', e?.message);
    }

    // 10.16 User with literal UID 'owner' CAN read their own document where ownerUid matches
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const fs = context.firestore();
      await fs.doc('beeyou_family_accounts/legit_owner@test.com').set({
        ownerUid: 'owner',
        familyCode: 'BEE-OWN1',
        email: 'legit_owner@test.com',
      });
    });
    const legitOwnerContext = testEnv.authenticatedContext('owner', {
      email: 'legit_owner@test.com',
      familyCode: 'BEE-OWN1',
    });
    try {
      await assertSucceeds(legitOwnerContext.firestore().doc('beeyou_family_accounts/legit_owner@test.com').get());
      assert(true, 'User with UID owner CAN read their own document where ownerUid matches');
    } catch (e: any) {
      assert(false, 'User with UID owner CAN read their own document where ownerUid matches', e?.message);
    }

    // -------------------------------------------------------------------------
    // Suite 11: Realtime Database Subscription & Entitlement Security
    // -------------------------------------------------------------------------
    console.log('\n--- Suite 11: Realtime Database Subscription & Entitlement Security ---');

    const subFamilyCode = 'BEE-SUB101';
    const subOwnerUid = 'sub-owner-101';
    const subMemberUid = 'sub-member-102';
    const subAttackerUid = 'sub-attacker-103';

    // Seed test family in Realtime Database with security rules disabled
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.database();
      await db.ref(`beeyou/families/${subFamilyCode}`).set({
        familyCode: subFamilyCode,
        ownerUid: subOwnerUid,
        caregiverName: 'Owner Parent',
        members: {
          [subOwnerUid]: true,
          [subMemberUid]: true,
        },
      });
      await db.ref(`beeyou/familyAccounts/sub_owner_at_test_dot_com`).set({
        email: 'sub_owner@test.com',
        familyCode: subFamilyCode,
        ownerUid: subOwnerUid,
        subscriptionTier: 'free',
      });
    });

    const subOwnerContext = testEnv.authenticatedContext(subOwnerUid, { email: 'sub_owner@test.com' });
    const subMemberContext = testEnv.authenticatedContext(subMemberUid, { email: 'sub_member@test.com' });
    const subAttackerContext = testEnv.authenticatedContext(subAttackerUid, { email: 'sub_attacker@test.com' });
    const subAdminContext = testEnv.authenticatedContext('backend-admin-service', { admin: true });
    const subBackendContext = testEnv.authenticatedContext('backend-worker-service', { backend: true });

    // 11.1 Ordinary family member CANNOT write directly to beeyou/subscriptions/$familyCode
    try {
      await assertFails(
        subMemberContext.database().ref(`beeyou/subscriptions/${subFamilyCode}`).set({
          tier: 'premium',
          status: 'active',
        })
      );
      assert(true, 'Ordinary family member CANNOT write directly to beeyou/subscriptions/$familyCode');
    } catch (e: any) {
      assert(false, 'Ordinary family member CANNOT write directly to beeyou/subscriptions/$familyCode', e?.message);
    }

    // 11.2 Family owner CANNOT write directly to beeyou/subscriptions/$familyCode
    try {
      await assertFails(
        subOwnerContext.database().ref(`beeyou/subscriptions/${subFamilyCode}`).set({
          tier: 'premium',
          status: 'active',
        })
      );
      assert(true, 'Family owner CANNOT write directly to beeyou/subscriptions/$familyCode');
    } catch (e: any) {
      assert(false, 'Family owner CANNOT write directly to beeyou/subscriptions/$familyCode', e?.message);
    }

    // 11.3 Ordinary family member CANNOT write or alter subscription under beeyou/families/$familyCode/subscription
    try {
      await assertFails(
        subMemberContext.database().ref(`beeyou/families/${subFamilyCode}/subscription`).set({
          tier: 'premium',
          status: 'active',
        })
      );
      assert(true, 'Ordinary family member CANNOT write or alter beeyou/families/$familyCode/subscription');
    } catch (e: any) {
      assert(false, 'Ordinary family member CANNOT write or alter beeyou/families/$familyCode/subscription', e?.message);
    }

    // 11.4 Family owner parent-node write CANNOT inject or change subscription to premium
    try {
      await assertFails(
        subOwnerContext.database().ref(`beeyou/families/${subFamilyCode}`).update({
          subscription: {
            tier: 'premium',
            status: 'active',
          },
        })
      );
      assert(true, 'Parent-node write CANNOT inject or escalate subscription to premium');
    } catch (e: any) {
      assert(false, 'Parent-node write CANNOT inject or escalate subscription to premium', e?.message);
    }

    // 11.5 Account owner CANNOT change their own account subscriptionTier to premium
    try {
      await assertFails(
        subOwnerContext.database().ref(`beeyou/familyAccounts/sub_owner_at_test_dot_com`).update({
          subscriptionTier: 'premium',
        })
      );
      assert(true, 'Account owner CANNOT elevate their own account subscriptionTier to premium');
    } catch (e: any) {
      assert(false, 'Account owner CANNOT elevate their own account subscriptionTier to premium', e?.message);
    }

    // 11.6 Account owner CAN update their account while keeping subscriptionTier as free
    try {
      await assertSucceeds(
        subOwnerContext.database().ref(`beeyou/familyAccounts/sub_owner_at_test_dot_com`).update({
          caregiverName: 'Updated Name',
          subscriptionTier: 'free',
        })
      );
      assert(true, 'Account owner CAN update their account with free tier');
    } catch (e: any) {
      assert(false, 'Account owner CAN update their account with free tier', e?.message);
    }

    // 11.7 Authorized backend service (admin: true) CAN write to beeyou/subscriptions/$familyCode
    try {
      await assertSucceeds(
        subAdminContext.database().ref(`beeyou/subscriptions/${subFamilyCode}`).set({
          tier: 'premium',
          status: 'active',
          productId: 'app.beeyou.subscription.annual',
          expiresAt: '2027-12-31T23:59:59.999Z',
        })
      );
      assert(true, 'Authorized backend service (admin: true) CAN write to beeyou/subscriptions/$familyCode');
    } catch (e: any) {
      assert(false, 'Authorized backend service (admin: true) CAN write to beeyou/subscriptions/$familyCode', e?.message);
    }

    // 11.8 Authorized backend service (backend: true) CAN write to beeyou/families/$familyCode/subscription
    try {
      await assertSucceeds(
        subBackendContext.database().ref(`beeyou/families/${subFamilyCode}/subscription`).set({
          tier: 'premium',
          status: 'active',
          productId: 'app.beeyou.subscription.annual',
          expiresAt: '2027-12-31T23:59:59.999Z',
        })
      );
      assert(true, 'Authorized backend service (backend: true) CAN write to beeyou/families/$familyCode/subscription');
    } catch (e: any) {
      assert(false, 'Authorized backend service (backend: true) CAN write to beeyou/families/$familyCode/subscription', e?.message);
    }

    // 11.9 Authorized backend service CAN update familyAccount subscriptionTier to premium
    try {
      await assertSucceeds(
        subAdminContext.database().ref(`beeyou/familyAccounts/sub_owner_at_test_dot_com`).update({
          subscriptionTier: 'premium',
        })
      );
      assert(true, 'Authorized backend service CAN update familyAccount subscriptionTier to premium');
    } catch (e: any) {
      assert(false, 'Authorized backend service CAN update familyAccount subscriptionTier to premium', e?.message);
    }

    // 11.10 Authorized family member CAN read their family's subscription
    try {
      await assertSucceeds(subMemberContext.database().ref(`beeyou/subscriptions/${subFamilyCode}`).get());
      assert(true, 'Authorized family member CAN read their family subscription');
    } catch (e: any) {
      assert(false, 'Authorized family member CAN read their family subscription', e?.message);
    }

    // 11.11 Unrelated attacker CANNOT read another family's subscription
    try {
      await assertFails(subAttackerContext.database().ref(`beeyou/subscriptions/${subFamilyCode}`).get());
      assert(true, 'Unrelated user CANNOT read another family subscription');
    } catch (e: any) {
      assert(false, 'Unrelated user CANNOT read another family subscription', e?.message);
    }

    // -------------------------------------------------------------------------
    // Suite 12: Caregiver Hub Permissions, Atomic Vault Key & Encrypted Profile Snapshots
    // -------------------------------------------------------------------------
    console.log('\n--- Suite 12: Caregiver Hub Permissions, Atomic Vault Key & Snapshots ---');

    const permFamilyCode = 'BEE-PRM12';
    const permOwnerUid = 'perm-owner-12';
    const permReadOnlyUid = 'perm-readonly-12';
    const permEditorUid = 'perm-editor-12';
    const permMissingUid = 'perm-missing-12';
    const permRevokedUid = 'perm-revoked-12';
    const permOtherUid = 'perm-other-12';

    // Seed RTDB with family, members, permissions, and vaultKey
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.database();
      await db.ref(`beeyou/families/${permFamilyCode}`).set({
        familyCode: permFamilyCode,
        ownerUid: permOwnerUid,
        caregiverName: 'Perm Parent',
        subscription: { tier: 'free', status: 'active' },
        vaultKey: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
        members: {
          [permOwnerUid]: true,
          [permReadOnlyUid]: true,
          [permEditorUid]: true,
          [permMissingUid]: true,
        },
        memberPermissions: {
          [permReadOnlyUid]: { canEditRoutines: false, canEditAac: false },
          [permEditorUid]: { canEditRoutines: true, canEditAac: true },
        },
        revokedMembers: {
          [permRevokedUid]: true,
        },
      });
    });

    const permOwnerDb = testEnv.authenticatedContext(permOwnerUid, { email: 'owner@perm.com' }).database();
    const permReadOnlyDb = testEnv.authenticatedContext(permReadOnlyUid, { email: 'readonly@perm.com' }).database();
    const permEditorDb = testEnv.authenticatedContext(permEditorUid, { email: 'editor@perm.com' }).database();
    const permMissingDb = testEnv.authenticatedContext(permMissingUid, { email: 'missing@perm.com' }).database();
    const permRevokedDb = testEnv.authenticatedContext(permRevokedUid, { email: 'revoked@perm.com' }).database();
    const permOtherDb = testEnv.authenticatedContext(permOtherUid, { email: 'other@other.com' }).database();

    // 12.1 Read-only caregiver direct write to /routines is DENIED
    try {
      await assertFails(permReadOnlyDb.ref(`beeyou/families/${permFamilyCode}/routines`).set({ id: 'rtn-hacked', title: 'Hacked' }));
      assert(true, 'Read-only caregiver direct write to /routines is denied by Firebase rules');
    } catch (e: any) {
      assert(false, 'Read-only caregiver direct write to /routines is denied by Firebase rules', e?.message);
    }

    // 12.2 Read-only caregiver direct write to /aac is DENIED
    try {
      await assertFails(permReadOnlyDb.ref(`beeyou/families/${permFamilyCode}/aac`).set({ id: 'aac-hacked', label: 'Hacked' }));
      assert(true, 'Read-only caregiver direct write to /aac is denied by Firebase rules');
    } catch (e: any) {
      assert(false, 'Read-only caregiver direct write to /aac is denied by Firebase rules', e?.message);
    }

    // 12.3 Read-only caregiver write to /encryptedProfileSnapshots is DENIED
    try {
      await assertFails(permReadOnlyDb.ref(`beeyou/families/${permFamilyCode}/encryptedProfileSnapshots/child-1`).set({
        profileId: 'child-1',
        encryptedData: 'by_enc:v1:sample',
      }));
      assert(true, 'Read-only caregiver write to /encryptedProfileSnapshots is denied by Firebase rules');
    } catch (e: any) {
      assert(false, 'Read-only caregiver write to /encryptedProfileSnapshots is denied by Firebase rules', e?.message);
    }

    // 12.4 Member with missing permission data (fails closed) write to /routines is DENIED
    try {
      await assertFails(permMissingDb.ref(`beeyou/families/${permFamilyCode}/routines`).set({ id: 'rtn-missing', title: 'Missing' }));
      assert(true, 'Member with missing permission data write to /routines is denied (fails closed)');
    } catch (e: any) {
      assert(false, 'Member with missing permission data write to /routines is denied (fails closed)', e?.message);
    }

    // 12.5 Authorized editor caregiver write to /routines is ALLOWED
    try {
      await assertSucceeds(permEditorDb.ref(`beeyou/families/${permFamilyCode}/routines`).set({ id: 'rtn-valid', title: 'Morning Routine' }));
      assert(true, 'Authorized editor caregiver write to /routines is allowed');
    } catch (e: any) {
      assert(false, 'Authorized editor caregiver write to /routines is allowed', e?.message);
    }

    // 12.6 Authorized editor caregiver write to /aac is ALLOWED
    try {
      await assertSucceeds(permEditorDb.ref(`beeyou/families/${permFamilyCode}/aac`).set({ id: 'aac-valid', label: 'More water' }));
      assert(true, 'Authorized editor caregiver write to /aac is allowed');
    } catch (e: any) {
      assert(false, 'Authorized editor caregiver write to /aac is allowed', e?.message);
    }

    // 12.7 Authorized editor caregiver write to /encryptedProfileSnapshots is ALLOWED
    try {
      await assertSucceeds(permEditorDb.ref(`beeyou/families/${permFamilyCode}/encryptedProfileSnapshots/child-1`).set({
        profileId: 'child-1',
        encryptedData: 'by_enc:v1:sample_editor_payload',
      }));
      assert(true, 'Authorized editor caregiver write to /encryptedProfileSnapshots is allowed');
    } catch (e: any) {
      assert(false, 'Authorized editor caregiver write to /encryptedProfileSnapshots is allowed', e?.message);
    }

    // 12.8 Family owner has full editing rights on routines, aac, and encryptedProfileSnapshots
    try {
      await assertSucceeds(permOwnerDb.ref(`beeyou/families/${permFamilyCode}/routines`).set({ id: 'rtn-owner', title: 'Owner Routine' }));
      await assertSucceeds(permOwnerDb.ref(`beeyou/families/${permFamilyCode}/aac`).set({ id: 'aac-owner', label: 'Owner AAC' }));
      await assertSucceeds(permOwnerDb.ref(`beeyou/families/${permFamilyCode}/encryptedProfileSnapshots/child-1`).set({
        profileId: 'child-1',
        encryptedData: 'by_enc:v1:sample_owner_payload',
      }));
      assert(true, 'Family owner has full rights on routines, aac, and snapshots');
    } catch (e: any) {
      assert(false, 'Family owner has full rights on routines, aac, and snapshots', e?.message);
    }

    // 12.9 Revoked member cannot read /vaultKey
    try {
      await assertFails(permRevokedDb.ref(`beeyou/families/${permFamilyCode}/vaultKey`).get());
      assert(true, 'Revoked member cannot read family vaultKey');
    } catch (e: any) {
      assert(false, 'Revoked member cannot read family vaultKey', e?.message);
    }

    // 12.10 Unrelated user cannot read /vaultKey
    try {
      await assertFails(permOtherDb.ref(`beeyou/families/${permFamilyCode}/vaultKey`).get());
      assert(true, 'Unrelated user cannot read family vaultKey');
    } catch (e: any) {
      assert(false, 'Unrelated user cannot read family vaultKey', e?.message);
    }

    // 12.11 Two distinct authorized family members can both read the shared vaultKey
    try {
      const ownerSnap = await assertSucceeds(permOwnerDb.ref(`beeyou/families/${permFamilyCode}/vaultKey`).get());
      const editorSnap = await assertSucceeds(permEditorDb.ref(`beeyou/families/${permFamilyCode}/vaultKey`).get());
      const keyVal = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
      assert(ownerSnap.val() === keyVal && editorSnap.val() === keyVal, 'Two distinct authenticated family members can both read identical shared vaultKey');
    } catch (e: any) {
      assert(false, 'Two distinct authenticated family members can both read identical shared vaultKey', e?.message);
    }

    // -------------------------------------------------------------------------
    // Suite 13: Firestore Revocation Collections Access & Isolation (P4-06)
    // -------------------------------------------------------------------------
    console.log('\n--- Suite 13: Firestore Revocation Collections Access & Isolation (P4-06) ---');
    const revFamCodeA = 'BEE-REV1';
    const revFamCodeB = 'BEE-REV2';
    const revUserA = 'usr-rev-a';
    const revUserB = 'usr-rev-b';

    const clientUserA = testEnv.authenticatedContext(revUserA, { familyCode: revFamCodeA });
    const clientUserB = testEnv.authenticatedContext(revUserB, { familyCode: revFamCodeB });
    const adminBackendCtx = testEnv.authenticatedContext('admin-worker', { backend: true, admin: true });

    // Seed test documents with admin
    await adminBackendCtx.firestore().doc(`beeyou_revoked_families/${revFamCodeA}`).set({
      familyCode: revFamCodeA,
      revokedAt: Date.now(),
      reason: 'test_family_revocation',
    });
    await adminBackendCtx.firestore().doc(`beeyou_revoked_users/${revUserA}`).set({
      uid: revUserA,
      revokedAt: Date.now(),
      reason: 'test_user_revocation',
    });
    await adminBackendCtx.firestore().doc(`beeyou_revoked_tokens/tok_hash_rev_1`).set({
      tokenHash: 'tok_hash_rev_1',
      revokedAt: Date.now(),
      reason: 'test_token_revocation',
    });

    // 13.1 Cross-family revocation read isolation (P4-06-A)
    try {
      await assertFails(clientUserB.firestore().doc(`beeyou_revoked_families/${revFamCodeA}`).get());
      assert(true, 'User from Family B CANNOT read Family A private revocation document');
    } catch (e: any) {
      assert(false, 'User from Family B CANNOT read Family A private revocation document', e?.message);
    }

    try {
      await assertFails(clientUserB.firestore().doc(`beeyou_revoked_users/${revUserA}`).get());
      assert(true, 'User B CANNOT read User A private user-revocation document');
    } catch (e: any) {
      assert(false, 'User B CANNOT read User A private user-revocation document', e?.message);
    }

    try {
      await assertFails(clientUserA.firestore().doc('beeyou_revoked_tokens/tok_hash_rev_1').get());
      assert(true, 'Ordinary client CANNOT read arbitrary revoked token documents');
    } catch (e: any) {
      assert(false, 'Ordinary client CANNOT read arbitrary revoked token documents', e?.message);
    }

    // 13.2 Own identity revocation read is permitted
    try {
      await assertSucceeds(clientUserA.firestore().doc(`beeyou_revoked_families/${revFamCodeA}`).get());
      assert(true, 'Family A member can read their own family revocation status');
    } catch (e: any) {
      assert(false, 'Family A member can read their own family revocation status', e?.message);
    }

    try {
      await assertSucceeds(clientUserA.firestore().doc(`beeyou_revoked_users/${revUserA}`).get());
      assert(true, 'User A can read their own user revocation document');
    } catch (e: any) {
      assert(false, 'User A can read their own user revocation document', e?.message);
    }

    // 13.3 Unauthorized clients cannot modify revocation records (P4-06-B)
    try {
      await assertFails(clientUserA.firestore().doc(`beeyou_revoked_families/${revFamCodeA}`).set({
        familyCode: revFamCodeA,
        revokedAt: 0,
      }));
      assert(true, 'Ordinary client CANNOT write or alter family revocation documents');
    } catch (e: any) {
      assert(false, 'Ordinary client CANNOT write or alter family revocation documents', e?.message);
    }

    try {
      await assertFails(clientUserA.firestore().doc(`beeyou_revoked_users/${revUserA}`).set({
        uid: revUserA,
        revokedAt: 0,
      }));
      assert(true, 'Ordinary client CANNOT write or alter user revocation documents');
    } catch (e: any) {
      assert(false, 'Ordinary client CANNOT write or alter user revocation documents', e?.message);
    }

    try {
      await assertFails(clientUserA.firestore().doc('beeyou_revoked_tokens/tok_hash_rev_1').set({
        tokenHash: 'tok_hash_rev_1',
        revokedAt: 0,
      }));
      assert(true, 'Ordinary client CANNOT write or alter token revocation documents');
    } catch (e: any) {
      assert(false, 'Ordinary client CANNOT write or alter token revocation documents', e?.message);
    }

    // 13.4 Backend admin can authoritatively read and write all revocation records (P4-06-C)
    try {
      await assertSucceeds(adminBackendCtx.firestore().doc(`beeyou_revoked_families/${revFamCodeA}`).get());
      await assertSucceeds(adminBackendCtx.firestore().doc(`beeyou_revoked_users/${revUserA}`).get());
      await assertSucceeds(adminBackendCtx.firestore().doc('beeyou_revoked_tokens/tok_hash_rev_1').get());
      assert(true, 'Authoritative backend admin can read all revocation collections');
    } catch (e: any) {
      assert(false, 'Authoritative backend admin can read all revocation collections', e?.message);
    }

    // Cleanup environment
    await testEnv.cleanup();

    console.log('\n======================================================');
    console.log(`Verification Complete: ${passed} passed, ${failed} failed`);
    console.log('======================================================\n');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('[Firebase Rules Test Execution Error]:', err);
    try {
      await testEnv.cleanup();
    } catch {}
    process.exit(1);
  }
}

runRulesVerification();
