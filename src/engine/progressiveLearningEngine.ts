import {
  LEARNING_REGIONS,
  LUMBAR_GLUTEAL_STRUCTURES,
  PROGRESSIVE_QUESTIONS,
  STAGE_DEFINITIONS,
} from '../data/progressiveLearningData.ts';
import type {
  AnswerKey,
  LearningRegionId,
  MasteryRating,
  ProgressiveDrawMode,
  ProgressiveOption,
  ProgressiveQuestion,
  ProgressiveSrsItem,
  ProgressiveStageMapItem,
  StageLevel,
  StageProgressRecord,
} from '../types/progressiveLearning.ts';

/** Fixed spaced-repetition review intervals (days): 1d -> 3d -> 7d -> 15d -> 30d */
export const PROGRESSIVE_SRS_LADDER_DAYS = [1, 3, 7, 15, 30] as const;

export const DAY_MS = 24 * 60 * 60 * 1000;
const ANSWER_KEYS: AnswerKey[] = ['A', 'B', 'C', 'D'];

const STRUCTURE_ASSET_BY_ID = new Map(
  LUMBAR_GLUTEAL_STRUCTURES.map((asset) => [asset.id, asset]),
);

/** Deterministic PRNG (mulberry32) so tests and server draws stay reproducible when seeded */
function createRng(seed?: number): () => number {
  if (typeof seed !== 'number') return Math.random;
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Shuffles A/B/C/D options cleanly while accurately remapping `correctKey`
 * so the answer is never stuck on option A.
 */
export function shuffleQuestionOptions(
  question: ProgressiveQuestion,
  seed?: number,
): ProgressiveQuestion {
  const rng = createRng(seed);
  const correctOriginal = question.options.find((o) => o.key === question.correctKey);
  if (!correctOriginal) return question;

  const shuffled = shuffleWithRng(question.options, rng);
  let newCorrectKey: AnswerKey = 'A';
  const remappedOptions: ProgressiveOption[] = shuffled.map((opt, idx) => {
    const key = ANSWER_KEYS[idx];
    if (opt.text === correctOriginal.text && opt.key === correctOriginal.key) {
      newCorrectKey = key;
    }
    return {
      ...opt,
      key,
    };
  });

  return {
    ...question,
    options: remappedOptions,
    correctKey: newCorrectKey,
  };
}

/**
 * Layer 3 Guard — Validates Lv.4 nerve-to-muscle questions so no distractor muscle
 * shares the exact same tested nerve innervation code as the correct answer (prevents multi-answer bugs).
 */
export function validateLv4NoMultiAnswer(question: ProgressiveQuestion): {
  valid: boolean;
  collidingOptionKeys: AnswerKey[];
} {
  if (question.stageLevel !== 4 || !question.testedNerveCode) {
    return { valid: true, collidingOptionKeys: [] };
  }

  const collidingOptionKeys: AnswerKey[] = [];
  for (const opt of question.options) {
    if (opt.key === question.correctKey) continue;
    if (!opt.structureAssetId) continue;
    const asset = STRUCTURE_ASSET_BY_ID.get(opt.structureAssetId);
    if (asset && asset.innervationCodes.includes(question.testedNerveCode)) {
      collidingOptionKeys.push(opt.key);
    }
  }

  return {
    valid: collidingOptionKeys.length === 0,
    collidingOptionKeys,
  };
}

/**
 * Layer 3 Smart Distractor Pool Selector —
 * Filters candidate distractors strictly by same region, near anatomical layer, and
 * optional nerve-code exclusion for automated question expansion.
 */
export function selectSmartDistractors(params: {
  targetAssetId: string;
  count?: number;
  excludeNerveCode?: string;
  seed?: number;
}): typeof LUMBAR_GLUTEAL_STRUCTURES {
  const target = STRUCTURE_ASSET_BY_ID.get(params.targetAssetId);
  if (!target) return [];
  const count = params.count ?? 3;
  const rng = createRng(params.seed);

  const sameRegionCandidates = LUMBAR_GLUTEAL_STRUCTURES.filter((asset) => {
    if (asset.id === target.id) return false;
    if (asset.region !== target.region) return false;
    if (
      params.excludeNerveCode &&
      asset.innervationCodes.includes(params.excludeNerveCode)
    ) {
      return false;
    }
    return true;
  });

  // Prioritize same layerGroup (same type / near layer), then other muscle/structure layers in same region
  const sameLayer = shuffleWithRng(
    sameRegionCandidates.filter((a) => a.layerGroup === target.layerGroup),
    rng,
  );
  const otherSameRegion = shuffleWithRng(
    sameRegionCandidates.filter((a) => a.layerGroup !== target.layerGroup),
    rng,
  );

  return [...sameLayer, ...otherSameRegion].slice(0, count);
}

/**
 * Layer 3 Smart Deck Builder —
 * Supports stage progression (default 10 Qs), free cross-level practice,
 * due SRS review queue, and single-structure targeted drills.
 */
export interface BuildProgressiveDeckParams {
  mode: ProgressiveDrawMode;
  region: LearningRegionId;
  stageLevel?: StageLevel;
  limit?: number;
  structureAssetId?: string;
  dueQuestionIds?: string[];
  seed?: number;
}

export function buildProgressiveDeck(
  params: BuildProgressiveDeckParams,
): ProgressiveQuestion[] {
  const rng = createRng(params.seed);
  const limit = Math.max(1, Math.min(params.limit ?? 10, 50));

  let pool: ProgressiveQuestion[] = [];

  if (params.mode === 'due_review') {
    const dueSet = new Set(params.dueQuestionIds ?? []);
    pool = PROGRESSIVE_QUESTIONS.filter(
      (q) => q.region === params.region && dueSet.has(q.id),
    );
    // If specific region has none due, allow cross-region due items
    if (pool.length === 0 && dueSet.size > 0) {
      pool = PROGRESSIVE_QUESTIONS.filter((q) => dueSet.has(q.id));
    }
  } else if (params.mode === 'structure' && params.structureAssetId) {
    pool = PROGRESSIVE_QUESTIONS.filter(
      (q) =>
        q.region === params.region &&
        q.structureAssetId === params.structureAssetId,
    );
  } else if (params.mode === 'stage') {
    const level = params.stageLevel ?? 1;
    pool = PROGRESSIVE_QUESTIONS.filter(
      (q) => q.region === params.region && q.stageLevel === level,
    );
  } else {
    // Free practice mode: optional stageLevel filter or cross-stage mixed deck
    pool = PROGRESSIVE_QUESTIONS.filter(
      (q) =>
        q.region === params.region &&
        (params.stageLevel ? q.stageLevel === params.stageLevel : true),
    );
  }

  const ordered = shuffleWithRng(pool, rng).slice(0, limit);
  return ordered.map((q, idx) =>
    shuffleQuestionOptions(
      q,
      typeof params.seed === 'number' ? params.seed + (idx + 1) * 97 : undefined,
    ),
  );
}

/**
 * Layer 4 Spaced Repetition Engine —
 * Exact 1d -> 3d -> 7d -> 15d -> 30d ladder.
 * - Answering wrong automatically inserts into `今日待复习` immediately (`dueAt = now`).
 * - Rating `forgot` resets to step 0 (1 day).
 * - Rating `fuzzy` holds/sets step 0–1 (1–3 days).
 * - Rating `mastered` advances along 1 -> 3 -> 7 -> 15 -> 30 days.
 */
export function recordWrongAnswerToSrs(
  queue: Record<string, ProgressiveSrsItem>,
  question: ProgressiveQuestion,
  now: number = Date.now(),
): Record<string, ProgressiveSrsItem> {
  const existing = queue[question.id];
  return {
    ...queue,
    [question.id]: {
      questionId: question.id,
      region: question.region,
      stageLevel: question.stageLevel,
      structureAssetId: question.structureAssetId,
      intervalStep: 0,
      intervalDays: PROGRESSIVE_SRS_LADDER_DAYS[0],
      dueAt: now, // Immediately enters today's due review queue!
      wrongCount: (existing?.wrongCount ?? 0) + 1,
      lastRating: 'wrong_auto',
      updatedAt: now,
    },
  };
}

export function scheduleProgressiveSrs(
  existing: ProgressiveSrsItem | undefined,
  question: ProgressiveQuestion,
  rating: MasteryRating,
  now: number = Date.now(),
): ProgressiveSrsItem {
  const prevStep = existing?.intervalStep ?? -1;
  let nextStep: number;

  if (rating === 'forgot') {
    nextStep = 0; // Reset to 1 day
  } else if (rating === 'fuzzy') {
    nextStep = existing ? Math.min(prevStep <= 0 ? 0 : 1, 1) : 0; // 1d or 3d
  } else {
    // mastered: advance along 0(1d) -> 1(3d) -> 2(7d) -> 3(15d) -> 4(30d)
    nextStep = Math.min(
      prevStep < 0 ? 0 : prevStep + 1,
      PROGRESSIVE_SRS_LADDER_DAYS.length - 1,
    );
  }

  const intervalDays = PROGRESSIVE_SRS_LADDER_DAYS[nextStep];
  // If user answered wrong and rated 'forgot', keep due immediately for same-day reinforcement if already due,
  // or schedule strictly +intervalDays for review queue progression.
  // Spec: wrong answer goes immediately into today's due queue; mastery rating schedules next review on 1/3/7/15/30d.
  const dueAt =
    rating === 'forgot' && existing?.lastRating === 'wrong_auto'
      ? now
      : now + intervalDays * DAY_MS;

  return {
    questionId: question.id,
    region: question.region,
    stageLevel: question.stageLevel,
    structureAssetId: question.structureAssetId,
    intervalStep: nextStep,
    intervalDays,
    dueAt,
    wrongCount: existing?.wrongCount ?? 0,
    lastRating: rating,
    updatedAt: now,
  };
}

export function getDueProgressiveQuestionIds(
  queue: Record<string, ProgressiveSrsItem>,
  region?: LearningRegionId,
  now: number = Date.now(),
): string[] {
  return Object.values(queue)
    .filter((item) => {
      if (region && item.region !== region) return false;
      return item.dueAt <= now;
    })
    .sort((a, b) => a.dueAt - b.dueAt)
    .map((item) => item.questionId);
}

/**
 * Layer 2 Progression & Unlock Scheduler —
 * Computes Region x Stage (Lv.1-5) status matrix.
 * Rule: Lv.1 is unlocked by default (for ready regions); passing Lv.N with >=70% unlocks Lv.(N+1).
 * Free practice mode lets user enter any stage without altering official unlock progression.
 */
export function makeStageProgressKey(
  region: LearningRegionId,
  level: StageLevel,
): string {
  return `${region}:${level}`;
}

export function computeRegionStageMap(params: {
  region: LearningRegionId;
  progressMap: Record<string, StageProgressRecord>;
  srsQueue: Record<string, ProgressiveSrsItem>;
  freePracticeMode: boolean;
  now?: number;
}): {
  regionMeta: (typeof LEARNING_REGIONS)[number];
  stages: ProgressiveStageMapItem[];
  totalDueCount: number;
  passedStagesCount: number;
} {
  const now = params.now ?? Date.now();
  const regionMeta =
    LEARNING_REGIONS.find((r) => r.id === params.region) ?? LEARNING_REGIONS[0];
  const dueIds = new Set(
    getDueProgressiveQuestionIds(params.srsQueue, params.region, now),
  );

  let previousPassed = true; // Lv.1 is always open on ready regions
  let passedStagesCount = 0;

  const stages: ProgressiveStageMapItem[] = STAGE_DEFINITIONS.map((def) => {
    const bankForStage = PROGRESSIVE_QUESTIONS.filter(
      (q) => q.region === params.region && q.stageLevel === def.level,
    );
    const key = makeStageProgressKey(params.region, def.level);
    const record = params.progressMap[key];
    const passed = Boolean(record?.passed);
    if (passed) passedStagesCount += 1;

    const officiallyUnlocked =
      bankForStage.length > 0 && (def.level === 1 || previousPassed);
    const unlockedByFreeMode =
      bankForStage.length > 0 && !officiallyUnlocked && params.freePracticeMode;

    const dueReviewCount = bankForStage.filter((q) => dueIds.has(q.id)).length;

    // Update chain for next level
    previousPassed = passed;

    return {
      definition: def,
      totalBankQuestions: bankForStage.length,
      unlocked: officiallyUnlocked || unlockedByFreeMode,
      unlockedByFreeMode,
      attempts: record?.attempts ?? 0,
      bestAccuracyPct: record?.bestAccuracyPct ?? 0,
      passed,
      dueReviewCount,
    };
  });

  return {
    regionMeta,
    stages,
    totalDueCount: dueIds.size,
    passedStagesCount,
  };
}

/**
 * Evaluates a completed progressive stage run and computes whether the >=70% threshold
 * unlocks the next ladder level.
 */
export function evaluateProgressiveStageCompletion(params: {
  region: LearningRegionId;
  stageLevel: StageLevel;
  totalQuestions: number;
  correctCount: number;
  existingProgress?: StageProgressRecord;
  nowIso?: string;
}): {
  accuracyPct: number;
  passed: boolean;
  newlyPassed: boolean;
  nextUnlockedLevel: StageLevel | null;
  updatedRecord: StageProgressRecord;
} {
  const def =
    STAGE_DEFINITIONS.find((s) => s.level === params.stageLevel) ??
    STAGE_DEFINITIONS[0];
  const accuracyPct =
    params.totalQuestions > 0
      ? Math.round((params.correctCount / params.totalQuestions) * 100)
      : 0;
  const passedNow = accuracyPct >= def.passThresholdPct;
  const wasPassedBefore = Boolean(params.existingProgress?.passed);
  const newlyPassed = passedNow && !wasPassedBefore;

  const updatedRecord: StageProgressRecord = {
    region: params.region,
    stageLevel: params.stageLevel,
    attempts: (params.existingProgress?.attempts ?? 0) + 1,
    bestAccuracyPct: Math.max(
      params.existingProgress?.bestAccuracyPct ?? 0,
      accuracyPct,
    ),
    passed: wasPassedBefore || passedNow,
    lastPlayedAt: params.nowIso ?? new Date().toISOString(),
  };

  const nextUnlockedLevel: StageLevel | null =
    passedNow && params.stageLevel < 5
      ? ((params.stageLevel + 1) as StageLevel)
      : null;

  return {
    accuracyPct,
    passed: passedNow,
    newlyPassed,
    nextUnlockedLevel,
    updatedRecord,
  };
}

/**
 * Server & Client shared grading helper for POST /api/v1/learning/grade
 */
export function gradeSingleProgressiveAnswer(params: {
  questionId: string;
  pickedKey: AnswerKey;
  correctKey?: AnswerKey;
  masteryRating?: MasteryRating;
  existingSrs?: ProgressiveSrsItem;
  now?: number;
}): {
  ok: true;
  question: ProgressiveQuestion;
  isCorrect: boolean;
  srsItem: ProgressiveSrsItem | null;
} | {
  ok: false;
  error: string;
} {
  const question = PROGRESSIVE_QUESTIONS.find((q) => q.id === params.questionId);
  if (!question) {
    return { ok: false, error: `未找到题目 ID：${params.questionId}` };
  }
  const effectiveCorrectKey = params.correctKey ?? question.correctKey;
  const isCorrect = params.pickedKey === effectiveCorrectKey;
  const now = params.now ?? Date.now();

  let srsItem: ProgressiveSrsItem | null = null;
  if (params.masteryRating) {
    srsItem = scheduleProgressiveSrs(
      params.existingSrs,
      question,
      params.masteryRating,
      now,
    );
  } else if (!isCorrect) {
    const map = recordWrongAnswerToSrs(
      params.existingSrs ? { [question.id]: params.existingSrs } : {},
      question,
      now,
    );
    srsItem = map[question.id];
  }

  return {
    ok: true,
    question,
    isCorrect,
    srsItem,
  };
}
