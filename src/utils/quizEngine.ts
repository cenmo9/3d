import { ANATOMY_CLINICAL_CATALOG, CLINICAL_PROFILE_BY_KEY } from '../data/anatomyCatalog';
import { HANDCRAFTED_QUIZ_QUESTIONS, QUIZ_CHAPTERS } from '../data/quizData';
import type { BodyRegion, StructureClinicalProfile } from '../types/anatomy';
import type {
  QuizChapter,
  QuizOption,
  QuizQuestion,
  QuizQuestionType,
  QuizRegionName,
} from '../types/quiz';

const OPTION_KEYS: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];

function mapRegionToChapterId(region: BodyRegion, key: string): number {
  if (region === 'head-neck') return 1;
  if (region === 'thorax-back') {
    if (key.includes('chest') || key.includes('intercostal') || key.includes('diaphragm')) {
      return 3;
    }
    return 4;
  }
  if (region === 'abdomen-lumbar') return 5;
  if (region === 'upper-limb') {
    if (key.includes('deltoid')) return 4;
    return 7;
  }
  if (region === 'lower-limb') {
    if (key.includes('gluteal')) return 6;
    if (key.includes('calf') || key.includes('shin') || key.includes('foot')) return 9;
    return 8;
  }
  return 3;
}

/**
 * Deterministic hash so auto-generated 3D muscle ID questions always produce
 * stable option ordering without hydration or reload jitter.
 */
function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Cold-start 3D Muscle ID Question Generator (Section V of spec):
 * Automatically builds `muscle_id_3d` questions from the structured anatomy catalog,
 * choosing plausible distractors from the same or neighboring body region and
 * auto-populating explanations with origin, insertion, action, and innervation.
 */
export function generate3DMuscleQuestions(
  catalog: StructureClinicalProfile[] = ANATOMY_CLINICAL_CATALOG,
): QuizQuestion[] {
  // Use midline + left-side representative muscles so every major muscle group gets a clean 3D question
  const uniqueMuscles = catalog.filter(
    (item) =>
      item.system === 'muscles' &&
      !item.key.endsWith('_r') &&
      Boolean(item.origin || item.action || item.clinicalSummary),
  );

  return uniqueMuscles.map((target, idx) => {
    const cleanTargetName = target.zhName.replace(/（左）$/, '');

    // Prefer distractors from the same body region first, then fill from other muscles
    const sameRegionPool = uniqueMuscles.filter(
      (m) => m.key !== target.key && m.region === target.region,
    );
    const otherRegionPool = uniqueMuscles.filter(
      (m) => m.key !== target.key && m.region !== target.region,
    );

    const sortSeed = (m: StructureClinicalProfile) =>
      deterministicHash(`${target.key}::${m.key}`);

    const orderedDistractors = [
      ...[...sameRegionPool].sort((a, b) => sortSeed(a) - sortSeed(b)),
      ...[...otherRegionPool].sort((a, b) => sortSeed(a) - sortSeed(b)),
    ].slice(0, 3);

    const candidateNames = [
      { key: target.key, name: cleanTargetName, isCorrect: true },
      ...orderedDistractors.map((d) => ({
        key: d.key,
        name: d.zhName.replace(/（左）$/, ''),
        isCorrect: false,
      })),
    ];

    // Deterministically shuffle the 4 choices
    candidateNames.sort(
      (a, b) =>
        deterministicHash(`${target.key}:pos:${a.key}`) -
        deterministicHash(`${target.key}:pos:${b.key}`),
    );

    let correctKey: 'A' | 'B' | 'C' | 'D' = 'A';
    const options: QuizOption[] = candidateNames.map((cand, i) => {
      const optKey = OPTION_KEYS[i];
      if (cand.isCorrect) correctKey = optKey;
      return { key: optKey, text: cand.name };
    });

    const parts: string[] = [];
    if (target.origin) parts.push(`起点：${target.origin}`);
    if (target.insertion) parts.push(`止点：${target.insertion}`);
    if (target.action) parts.push(`功能：${target.action}`);
    if (target.innervation) parts.push(`神经支配：${target.innervation}`);
    if (parts.length === 0) parts.push(target.clinicalSummary);

    return {
      id: `Q-3D-${String(idx + 1).padStart(3, '0')}`,
      chapter_id: mapRegionToChapterId(target.region, target.key),
      question_type: 'muscle_id_3d',
      stem: '请在三维人体模型中观察高亮红色目标肌肉（支持旋转缩放查看深浅层次与起止附着），判断它是哪块肌肉？',
      structure_key: target.key,
      options,
      correct_key: correctKey,
      explanation: `${cleanTargetName}（${target.enName}）—— ${parts.join('；')}。`,
      difficulty: target.layer === '深层' ? 3 : target.layer === '中层' ? 2 : 1,
    };
  });
}

export const AUTO_3D_MUSCLE_QUESTIONS: QuizQuestion[] = generate3DMuscleQuestions();

export const ALL_QUIZ_QUESTIONS: QuizQuestion[] = [
  ...HANDCRAFTED_QUIZ_QUESTIONS,
  ...AUTO_3D_MUSCLE_QUESTIONS,
];

export interface ChapterWithCount extends QuizChapter {
  question_count: number;
  clinical_diff_count: number;
  muscle_id_count: number;
}

export function getChaptersWithCounts(
  chapters: QuizChapter[] = QUIZ_CHAPTERS,
  questions: QuizQuestion[] = ALL_QUIZ_QUESTIONS,
): ChapterWithCount[] {
  return [...chapters]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((ch) => {
      const chQs = questions.filter((q) => q.chapter_id === ch.id);
      return {
        ...ch,
        question_count: chQs.length,
        clinical_diff_count: chQs.filter((q) => q.question_type === 'clinical_diff').length,
        muscle_id_count: chQs.filter((q) => q.question_type !== 'clinical_diff').length,
      };
    });
}

export function groupChaptersByRegion(
  chapters: ChapterWithCount[],
): Array<{ region: QuizRegionName; chapters: ChapterWithCount[] }> {
  const order: QuizRegionName[] = [
    '头颈与五官',
    '胸背与肩部',
    '腰腹与骨盆',
    '上肢与肘腕',
    '下肢与足部',
  ];
  return order
    .map((region) => ({
      region,
      chapters: chapters.filter((c) => c.region === region),
    }))
    .filter((g) => g.chapters.length > 0);
}

export function buildQuizDeck(params: {
  mode: 'chapter' | 'random' | 'muscle_3d' | 'muscle_2d' | 'mistakes';
  chapterId?: number;
  limit?: number;
  typeFilter?: QuizQuestionType | 'all';
  wrongIds?: string[];
  questions?: QuizQuestion[];
  shuffleSeed?: number;
}): QuizQuestion[] {
  const pool = params.questions ?? ALL_QUIZ_QUESTIONS;
  let filtered: QuizQuestion[] = [];

  if (params.mode === 'chapter' && params.chapterId !== undefined) {
    filtered = pool.filter((q) => q.chapter_id === params.chapterId);
  } else if (params.mode === 'muscle_3d') {
    filtered = pool.filter((q) => q.question_type === 'muscle_id_3d');
  } else if (params.mode === 'muscle_2d') {
    filtered = pool.filter((q) => q.question_type === 'muscle_id_2d');
  } else if (params.mode === 'mistakes') {
    const wrongSet = new Set(params.wrongIds ?? []);
    filtered = pool.filter((q) => wrongSet.has(q.id));
  } else {
    // Random cross-chapter exam
    filtered =
      params.typeFilter && params.typeFilter !== 'all'
        ? pool.filter((q) => q.question_type === params.typeFilter)
        : [...pool];
  }

  // Shuffle (deterministic if shuffleSeed passed, else Math.random)
  const copy = [...filtered];
  let seed = params.shuffleSeed;
  const nextRand = () => {
    if (seed === undefined) return Math.random();
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };

  if (params.mode !== 'chapter') {
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(nextRand() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
  }

  if (params.limit && params.limit > 0) {
    return copy.slice(0, params.limit);
  }
  return copy;
}

export function evaluateQuizSession(
  questions: QuizQuestion[],
  answers: Record<string, 'A' | 'B' | 'C' | 'D'>,
): {
  total: number;
  answered: number;
  correct: number;
  accuracyPct: number;
  wrongIds: string[];
} {
  let answered = 0;
  let correct = 0;
  const wrongIds: string[] = [];

  for (const q of questions) {
    const picked = answers[q.id];
    if (!picked) continue;
    answered++;
    if (picked === q.correct_key) {
      correct++;
    } else {
      wrongIds.push(q.id);
    }
  }

  return {
    total: questions.length,
    answered,
    correct,
    accuracyPct: answered > 0 ? Math.round((correct / answered) * 100) : 0,
    wrongIds,
  };
}

export function getChapterLabelForQuestion(question: QuizQuestion): string {
  const ch = QUIZ_CHAPTERS.find((c) => c.id === question.chapter_id);
  const typeLabel =
    question.question_type === 'clinical_diff'
      ? '临床鉴别'
      : question.question_type === 'muscle_id_2d'
        ? '2D 识肌图谱'
        : '3D 实时识肌';
  if (!ch) return typeLabel;
  return `第 ${ch.chapter_no} 章 ${typeLabel}`;
}

export function getStructureDisplayName(structureKey: string): string {
  return CLINICAL_PROFILE_BY_KEY[structureKey]?.zhName ?? structureKey;
}
