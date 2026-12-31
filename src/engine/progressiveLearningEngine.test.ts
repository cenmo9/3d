import assert from 'node:assert/strict';
import test from 'node:test';
import { CLINICAL_PROFILE_BY_KEY } from '../data/anatomyCatalog.ts';
import { JOINT_LANDMARKS, NERVE_CATALOG } from '../data/knowledgeGraph.ts';
import {
  LUMBAR_GLUTEAL_STRUCTURES,
  PROGRESSIVE_LEARNING_MYSQL_DDL,
  PROGRESSIVE_QUESTIONS,
  STAGE_DEFINITIONS,
} from '../data/progressiveLearningData.ts';
import {
  buildProgressiveDeck,
  computeRegionStageMap,
  DAY_MS,
  evaluateProgressiveStageCompletion,
  getDueProgressiveQuestionIds,
  gradeSingleProgressiveAnswer,
  makeStageProgressKey,
  PROGRESSIVE_SRS_LADDER_DAYS,
  recordWrongAnswerToSrs,
  scheduleProgressiveSrs,
  selectSmartDistractors,
  shuffleQuestionOptions,
  validateLv4NoMultiAnswer,
} from './progressiveLearningEngine.ts';
import type { StageLevel, StageProgressRecord } from '../types/progressiveLearning.ts';

test('Lumbar-Gluteal pilot bank has 15 core structures and >=10 questions per stage Lv.1-Lv.5', () => {
  assert.equal(LUMBAR_GLUTEAL_STRUCTURES.length, 15);

  const nerveIds = new Set(NERVE_CATALOG.map((n) => n.id));
  const landmarkIds = new Set(JOINT_LANDMARKS.map((l) => l.id));

  for (const level of [1, 2, 3, 4, 5] as StageLevel[]) {
    const stageQuestions = PROGRESSIVE_QUESTIONS.filter(
      (q) => q.region === 'lumbar_gluteal' && q.stageLevel === level,
    );
    assert.ok(
      stageQuestions.length >= 10,
      `Stage Lv.${level} must have >=10 questions, found ${stageQuestions.length}`,
    );

    for (const q of stageQuestions) {
      // Every structureKey must resolve in the real 3D anatomy catalog
      assert.ok(
        Boolean(CLINICAL_PROFILE_BY_KEY[q.structureKey]),
        `Question ${q.id} has unknown 3D structureKey: ${q.structureKey}`,
      );
      if (q.nerveId) {
        assert.ok(
          nerveIds.has(q.nerveId),
          `Question ${q.id} has unknown nerveId: ${q.nerveId}`,
        );
      }
      if (q.landmarkId) {
        assert.ok(
          landmarkIds.has(q.landmarkId),
          `Question ${q.id} has unknown landmarkId: ${q.landmarkId}`,
        );
      }

      // 4 distinct options & valid correctKey
      assert.equal(q.options.length, 4, `${q.id} must have 4 options`);
      const uniqueTexts = new Set(q.options.map((o) => o.text));
      assert.equal(uniqueTexts.size, 4, `${q.id} options must be unique`);
      assert.ok(
        q.options.some((o) => o.key === q.correctKey),
        `${q.id} correctKey must exist in options`,
      );
      assert.ok(q.mnemonic.trim().length > 0, `${q.id} must include mnemonic`);
      assert.ok(
        ['解剖事实', '课程观点', '待审核'].includes(q.knowledgeTag),
        `${q.id} has invalid knowledgeTag`,
      );

      if (level === 5) {
        assert.ok(
          q.clinicalReview &&
            q.clinicalReview.supportingEvidence.length > 0 &&
            q.clinicalReview.contradictingEvidence.length > 0 &&
            q.clinicalReview.safetyBoundary.length > 0,
          `Lv.5 question ${q.id} must include 3-section clinicalReview`,
        );
      }
    }
  }
});

test('Lv.4 nerve questions have zero multi-answer innervation collisions', () => {
  const lv4Questions = PROGRESSIVE_QUESTIONS.filter((q) => q.stageLevel === 4);
  assert.ok(lv4Questions.length >= 10);

  for (const q of lv4Questions) {
    const check = validateLv4NoMultiAnswer(q);
    assert.equal(
      check.valid,
      true,
      `Lv.4 question ${q.id} has colliding distractor(s): ${check.collidingOptionKeys.join(',')}`,
    );
  }

  // Smart distractor helper also excludes same nerve innervation
  const distractors = selectSmartDistractors({
    targetAssetId: 'LG-GMED',
    count: 3,
    excludeNerveCode: 'SUP_GLUTEAL_L4_S1',
    seed: 42,
  });
  assert.equal(distractors.length, 3);
  for (const d of distractors) {
    assert.equal(d.region, 'lumbar_gluteal');
    assert.ok(!d.innervationCodes.includes('SUP_GLUTEAL_L4_S1'));
  }
});

test('Smart deck builder shuffles A/B/C/D options and preserves correct answer semantics', () => {
  const deck = buildProgressiveDeck({
    mode: 'stage',
    region: 'lumbar_gluteal',
    stageLevel: 1,
    limit: 10,
    seed: 2026,
  });
  assert.equal(deck.length, 10);

  // Verify correct answers are distributed across options rather than all A
  const correctKeys = new Set(deck.map((q) => q.correctKey));
  assert.ok(correctKeys.size >= 2, 'Shuffled deck should distribute correct keys across A/B/C/D');

  // Verify option remapping points to exact original correct text
  for (const shuffledQ of deck) {
    const orig = PROGRESSIVE_QUESTIONS.find((q) => q.id === shuffledQ.id)!;
    const origCorrectText = orig.options.find((o) => o.key === orig.correctKey)!.text;
    const shuffledCorrectText = shuffledQ.options.find((o) => o.key === shuffledQ.correctKey)!.text;
    assert.equal(shuffledCorrectText, origCorrectText);
  }

  // Deterministic option shuffle check
  const sample = PROGRESSIVE_QUESTIONS[0];
  const s1 = shuffleQuestionOptions(sample, 123);
  const s2 = shuffleQuestionOptions(sample, 123);
  assert.deepEqual(s1.options, s2.options);
  assert.equal(s1.correctKey, s2.correctKey);
});

test('70% stage pass gate controls automatic unlock and respects free practice mode', () => {
  // Initially only Lv.1 is unlocked
  const initialMap = computeRegionStageMap({
    region: 'lumbar_gluteal',
    progressMap: {},
    srsQueue: {},
    freePracticeMode: false,
  });
  assert.equal(initialMap.stages[0].unlocked, true);
  assert.equal(initialMap.stages[1].unlocked, false);
  assert.equal(initialMap.stages[4].unlocked, false);

  // Score 6/10 (60%) -> fails 70% threshold -> Lv.2 stays locked
  const failEval = evaluateProgressiveStageCompletion({
    region: 'lumbar_gluteal',
    stageLevel: 1,
    totalQuestions: 10,
    correctCount: 6,
  });
  assert.equal(failEval.accuracyPct, 60);
  assert.equal(failEval.passed, false);
  assert.equal(failEval.nextUnlockedLevel, null);

  const progressAfterFail: Record<string, StageProgressRecord> = {
    [makeStageProgressKey('lumbar_gluteal', 1)]: failEval.updatedRecord,
  };
  const mapAfterFail = computeRegionStageMap({
    region: 'lumbar_gluteal',
    progressMap: progressAfterFail,
    srsQueue: {},
    freePracticeMode: false,
  });
  assert.equal(mapAfterFail.stages[1].unlocked, false);

  // Free practice mode opens Lv.5 without falsely marking Lv.1 passed
  const mapWithFreeMode = computeRegionStageMap({
    region: 'lumbar_gluteal',
    progressMap: progressAfterFail,
    srsQueue: {},
    freePracticeMode: true,
  });
  assert.equal(mapWithFreeMode.stages[4].unlocked, true);
  assert.equal(mapWithFreeMode.stages[4].unlockedByFreeMode, true);
  assert.equal(mapWithFreeMode.stages[0].passed, false);

  // Score 7/10 (70%) -> passes -> Lv.2 unlocks automatically
  const passEval = evaluateProgressiveStageCompletion({
    region: 'lumbar_gluteal',
    stageLevel: 1,
    totalQuestions: 10,
    correctCount: 7,
    existingProgress: failEval.updatedRecord,
  });
  assert.equal(passEval.accuracyPct, 70);
  assert.equal(passEval.passed, true);
  assert.equal(passEval.newlyPassed, true);
  assert.equal(passEval.nextUnlockedLevel, 2);
  assert.equal(passEval.updatedRecord.bestAccuracyPct, 70);

  const progressAfterPass: Record<string, StageProgressRecord> = {
    [makeStageProgressKey('lumbar_gluteal', 1)]: passEval.updatedRecord,
  };
  const mapAfterPass = computeRegionStageMap({
    region: 'lumbar_gluteal',
    progressMap: progressAfterPass,
    srsQueue: {},
    freePracticeMode: false,
  });
  assert.equal(mapAfterPass.stages[1].unlocked, true);
  assert.equal(mapAfterPass.stages[2].unlocked, false);
});

test('Wrong answer enters today due queue immediately and SRS follows 1->3->7->15->30 day ladder', () => {
  const now = 1_760_000_000_000;
  const q = PROGRESSIVE_QUESTIONS[0];

  // Wrong answer -> immediately due now
  const queueAfterWrong = recordWrongAnswerToSrs({}, q, now);
  const dueNow = getDueProgressiveQuestionIds(queueAfterWrong, 'lumbar_gluteal', now);
  assert.deepEqual(dueNow, [q.id]);
  assert.equal(queueAfterWrong[q.id].intervalDays, 1);

  // Step through mastered ratings: 1 -> 3 -> 7 -> 15 -> 30 days
  let item = scheduleProgressiveSrs(undefined, q, 'mastered', now);
  assert.equal(item.intervalDays, PROGRESSIVE_SRS_LADDER_DAYS[0]); // 1d
  assert.equal(item.dueAt, now + 1 * DAY_MS);

  item = scheduleProgressiveSrs(item, q, 'mastered', now);
  assert.equal(item.intervalDays, PROGRESSIVE_SRS_LADDER_DAYS[1]); // 3d

  item = scheduleProgressiveSrs(item, q, 'mastered', now);
  assert.equal(item.intervalDays, PROGRESSIVE_SRS_LADDER_DAYS[2]); // 7d

  item = scheduleProgressiveSrs(item, q, 'mastered', now);
  assert.equal(item.intervalDays, PROGRESSIVE_SRS_LADDER_DAYS[3]); // 15d

  item = scheduleProgressiveSrs(item, q, 'mastered', now);
  assert.equal(item.intervalDays, PROGRESSIVE_SRS_LADDER_DAYS[4]); // 30d

  // Rating forgot resets interval back to 1 day
  const resetItem = scheduleProgressiveSrs(item, q, 'forgot', now);
  assert.equal(resetItem.intervalDays, 1);
  assert.equal(resetItem.intervalStep, 0);

  // Single-question grade API helper works cleanly
  const gradedWrong = gradeSingleProgressiveAnswer({
    questionId: q.id,
    pickedKey: q.correctKey === 'A' ? 'B' : 'A',
    now,
  });
  assert.equal(gradedWrong.ok, true);
  if (gradedWrong.ok) {
    assert.equal(gradedWrong.isCorrect, false);
    assert.ok(gradedWrong.srsItem && gradedWrong.srsItem.dueAt <= now);
  }
});

test('4-table MySQL DDL includes required tables and composite index (stage_level, region_code, structure_key)', () => {
  assert.equal(STAGE_DEFINITIONS.length, 5);
  assert.ok(PROGRESSIVE_LEARNING_MYSQL_DDL.includes('CREATE TABLE learning_stages'));
  assert.ok(PROGRESSIVE_LEARNING_MYSQL_DDL.includes('CREATE TABLE learning_questions'));
  assert.ok(PROGRESSIVE_LEARNING_MYSQL_DDL.includes('CREATE TABLE learning_attempt_logs'));
  assert.ok(PROGRESSIVE_LEARNING_MYSQL_DDL.includes('CREATE TABLE learning_srs_queue'));
  assert.ok(
    PROGRESSIVE_LEARNING_MYSQL_DDL.includes('(stage_level, region_code, structure_key)'),
  );
});
