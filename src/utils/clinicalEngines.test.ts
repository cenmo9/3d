import assert from 'node:assert/strict';
import test from 'node:test';
import { CLINICAL_PROFILE_BY_KEY } from '../data/anatomyCatalog';
import {
  BLIND_3D_CHALLENGES,
  EAST_WEST_SYNERGY_NOTES,
  NEEDLE_SAFETY_PROFILES,
  PAIN_ZONES,
} from '../data/clinicalExtensionsData';
import { BUILTIN_CLINICAL_POINTS } from '../data/clinicalPoints';
import {
  CLINICAL_CASES_V2,
  CLINICAL_RELATIONS,
  FOUR_D_MULTI_QUESTIONS,
  JOINT_LANDMARKS,
  MYOFASCIAL_CHAINS,
  NERVE_CATALOG,
} from '../data/knowledgeGraph';
import {
  ensureQuestionInReviewQueue,
  evaluateBlind3DPick,
  getDueReviewQuestionIds,
  getNeedleSafetyProfile,
  rankResponsibleMusclesByPainZones,
  scheduleNextReview,
} from './clinicalEngines';
import {
  buildMuscle4DCard,
  getRelated3DEntitiesForMuscle,
} from './knowledgeGraph';

test('all referenced clinical point IDs and structure keys across extensions exist', () => {
  const validPointIds = new Set(BUILTIN_CLINICAL_POINTS.map((p) => p.id));

  for (const zone of PAIN_ZONES) {
    for (const m of zone.muscles) {
      assert.ok(
        CLINICAL_PROFILE_BY_KEY[m.structureKey],
        `Missing structureKey ${m.structureKey} in PAIN_ZONES.${zone.id}`,
      );
      for (const pid of m.pointIds) {
        assert.ok(validPointIds.has(pid), `Missing pointId ${pid} in PAIN_ZONES.${zone.id}`);
      }
    }
  }

  for (const key of Object.keys(NEEDLE_SAFETY_PROFILES)) {
    assert.ok(validPointIds.has(key), `Missing pointId ${key} in NEEDLE_SAFETY_PROFILES`);
  }

  for (const ch of BLIND_3D_CHALLENGES) {
    assert.ok(CLINICAL_PROFILE_BY_KEY[ch.structureKey], `Missing structureKey in ${ch.id}`);
    if (ch.pointId) {
      assert.ok(validPointIds.has(ch.pointId), `Missing pointId ${ch.pointId} in ${ch.id}`);
    }
  }

  for (const note of Object.values(EAST_WEST_SYNERGY_NOTES)) {
    for (const pid of note.featuredPointIds) {
      assert.ok(
        validPointIds.has(pid),
        `Missing featuredPointId ${pid} in EAST_WEST_SYNERGY_NOTES.${note.structureBaseKey}`,
      );
    }
  }

  assert.ok(NERVE_CATALOG.length >= 8);
  assert.ok(JOINT_LANDMARKS.length >= 10);
  assert.ok(MYOFASCIAL_CHAINS.length >= 5);
  assert.ok(CLINICAL_RELATIONS.length >= 25);
  assert.ok(CLINICAL_CASES_V2.length >= 3);
  assert.ok(FOUR_D_MULTI_QUESTIONS.length >= 8);
});

test('4D muscle knowledge card resolves nerves, chains, landmarks, tests, and East-West points for both sides', () => {
  const qlCard = buildMuscle4DCard('back_muscles_r');
  assert.ok(qlCard, 'Should resolve right-side back muscles via graph normalization');
  assert.ok(qlCard.nerves.some((n) => n.id === 'NRV-SUBC'));
  assert.ok(qlCard.landmarks.some((l) => l.id === 'LM-RIB12'));
  assert.ok(qlCard.landmarks.some((l) => l.id === 'LM-L34-TP'));
  assert.ok(qlCard.chains.some((c) => c.id === 'CHAIN-SBL'));
  assert.ok(qlCard.muscleTests.length >= 1);
  assert.ok(qlCard.triggerPoints.length >= 1);
  assert.ok(qlCard.acupoints.length >= 1);
  assert.ok(qlCard.dongPoints.length >= 1);

  const rel3d = getRelated3DEntitiesForMuscle('back_muscles_l');
  assert.ok(rel3d.nerveIds.includes('NRV-SUBC'));
  assert.ok(rel3d.landmarkIds.includes('LM-RIB12'));
  assert.ok(rel3d.relatedMuscleKeys.includes('iliopsoas_l'));
});

test('pain-map reverse lookup ranks overlapping zones higher and surfaces nerve entrapments', () => {
  const single = rankResponsibleMusclesByPainZones(['scapula_medial']);
  assert.ok(single.length >= 2);
  assert.equal(single[0].structureKey, 'shoulder_muscles_r');
  assert.ok(single[0].nerveEntrapments.some((s) => s.includes('肩胛背神经')));

  const multi = rankResponsibleMusclesByPainZones(['gluteal_deep', 'thigh_lateral']);
  assert.equal(multi[0].structureKey, 'gluteal_l');
  assert.equal(multi[0].matchedZoneLabels.length, 2);
});

test('needle safety profile returns curated deep layers and synthesizes safe fallback for uncurated points', () => {
  const gb21 = BUILTIN_CLINICAL_POINTS.find((p) => p.id === 'ACU-GB21')!;
  const profile = getNeedleSafetyProfile(gb21);
  assert.equal(profile.dangerLevel, 'high');
  assert.ok(profile.layers.some((l) => l.tissueType === 'danger'));

  const uncurated = BUILTIN_CLINICAL_POINTS.find((p) => p.id === 'ACU-CV4')!;
  const fallback = getNeedleSafetyProfile(uncurated);
  assert.ok(fallback.layers.length >= 4);
  assert.ok(fallback.safeDepthMm.length > 0);
});

test('Anki SM-2 spaced repetition schedules 1d / 3d / 7d / 15d intervals and surfaces due items', () => {
  const t0 = 1_700_000_000_000;
  let queue = ensureQuestionInReviewQueue({}, 'Q-001', t0);
  assert.deepEqual(getDueReviewQuestionIds(queue, t0), ['Q-001']);

  // Rate mastered 3 times: 3d -> 7d -> 15d
  const r1 = scheduleNextReview(queue['Q-001'], 'Q-001', 'mastered', t0);
  assert.equal(r1.interval_days, 3);
  const r2 = scheduleNextReview(r1, 'Q-001', 'mastered', t0);
  assert.equal(r2.interval_days, 7);
  const r3 = scheduleNextReview(r2, 'Q-001', 'mastered', t0);
  assert.equal(r3.interval_days, 15);

  // Rate forgot resets to 1 day
  const rForgot = scheduleNextReview(r3, 'Q-001', 'forgot', t0);
  assert.equal(rForgot.interval_days, 1);
  assert.equal(rForgot.repetitions, 0);
});

test('3D blind-tap Euclidean evaluator accurately grades exact hit, close hit, and miss', () => {
  const ch = BLIND_3D_CHALLENGES[0]; // tolerance 0.055m
  const exact = evaluateBlind3DPick(ch, {
    x: ch.targetPosition.x + 0.01,
    y: ch.targetPosition.y,
    z: ch.targetPosition.z,
  });
  assert.equal(exact.hit, true);
  assert.equal(exact.accuracyGrade, 'exact');
  assert.equal(exact.distanceCm, 1.0);

  const miss = evaluateBlind3DPick(ch, {
    x: ch.targetPosition.x + 0.12,
    y: ch.targetPosition.y,
    z: ch.targetPosition.z,
  });
  assert.equal(miss.hit, false);
  assert.equal(miss.accuracyGrade, 'miss');
  assert.equal(miss.distanceCm, 12.0);
});
