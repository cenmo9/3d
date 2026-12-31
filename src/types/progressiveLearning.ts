import type { CameraPreset } from './anatomy';

/**
 * Layer 5 — Decoupled Progressive Learning & Assessment Types
 * Connected to the 3D viewer and knowledge base solely via unified `structureKey` / `nerveId` / `landmarkId`.
 */

export type LearningRegionId =
  | 'lumbar_gluteal'
  | 'head_neck'
  | 'shoulder_back'
  | 'thorax_abdomen'
  | 'upper_limb'
  | 'lower_limb';

export type StageLevel = 1 | 2 | 3 | 4 | 5;

export type KnowledgeAttributeTag = '解剖事实' | '课程观点' | '待审核';

export type ProgressiveVisualType = '3d_mesh' | '2d_anatomy' | '2d_pain' | 'text_case';

export type MasteryRating = 'forgot' | 'fuzzy' | 'mastered';

export type AnswerKey = 'A' | 'B' | 'C' | 'D';

export type ProgressiveDrawMode = 'stage' | 'free' | 'due_review' | 'structure';

export type StructureLayerGroup = '浅层肌肉' | '中层肌肉' | '深层肌肉' | '神经通道' | '骨性标志';

export type ProgressiveDiagramId =
  | 'lg_ql_anatomy'
  | 'lg_psoas_anatomy'
  | 'lg_erector_anatomy'
  | 'lg_multifidus_anatomy'
  | 'lg_glut_max_anatomy'
  | 'lg_glut_med_anatomy'
  | 'lg_glut_min_anatomy'
  | 'lg_piriformis_anatomy'
  | 'lg_landmarks_rib12'
  | 'lg_landmarks_iliac_crest'
  | 'lg_landmarks_facet_sij'
  | 'lg_landmarks_ischial_gt'
  | 'lg_pain_ql'
  | 'lg_pain_glut_med'
  | 'lg_pain_glut_min'
  | 'lg_pain_piriformis'
  | 'lg_pain_psoas'
  | 'lg_pain_erector'
  | 'lg_pain_multifidus'
  | 'lg_pain_glut_max'
  | 'lg_nerve_l4_l5_s1'
  | 'lg_nerve_sciatic_piriformis'
  | 'lg_nerve_sup_gluteal';

export interface LearningRegionMeta {
  id: LearningRegionId;
  name: string;
  shortName: string;
  status: 'pilot_ready' | 'planned';
  summary: string;
  coreStructureCount: number;
}

export interface StageDefinition {
  level: StageLevel;
  code: string;
  title: string;
  subtitle: string;
  cognitiveGoal: string;
  questionCountPerRun: number;
  passThresholdPct: number;
  accentColor: string;
}

export interface PilotStructureAsset {
  id: string;
  name: string;
  enName: string;
  region: LearningRegionId;
  layerGroup: StructureLayerGroup;
  structureKey: string;
  nerveIds: string[];
  landmarkIds: string[];
  /** Nerve root / peripheral nerve tags used for Lv.4 single-answer conflict detection */
  innervationCodes: string[];
  recommendedView: CameraPreset;
  mnemonic: string;
  clinicalRole: string;
}

export interface ProgressiveOption {
  key: AnswerKey;
  text: string;
  /** Optional structure asset ID so smart engine can verify same-region / non-colliding distractors */
  structureAssetId?: string;
}

export interface Lv5ClinicalReview {
  supportingEvidence: string[];
  contradictingEvidence: string[];
  safetyBoundary: string;
}

export interface ProgressiveQuestion {
  id: string;
  region: LearningRegionId;
  stageLevel: StageLevel;
  /** Unified 3D catalog key (e.g., back_muscles_l, gluteal_l, iliopsoas_l, pelvis, spine_lumbar) */
  structureKey: string;
  /** Granular pilot structure asset ID (e.g., LG-QL, LG-GMED, LG-PIR) */
  structureAssetId: string;
  structureLabel: string;
  nerveId?: string;
  landmarkId?: string;
  recommendedView: CameraPreset;
  visualType: ProgressiveVisualType;
  visualDiagramId?: ProgressiveDiagramId;
  stem: string;
  options: ProgressiveOption[];
  correctKey: AnswerKey;
  /** Short clinical / beginner explanation */
  explanation: string;
  /** Beginner friendly memory hook (小白口诀) */
  mnemonic: string;
  /** Knowledge attribute tag (解剖事实 / 课程观点 / 待审核) */
  knowledgeTag: KnowledgeAttributeTag;
  sourceReference: string;
  /** For Lv.4 questions: nerve code tested in stem to guard against multi-answer distractors */
  testedNerveCode?: string;
  /** For Lv.5 clinical micro-cases: 3-column structured clinical breakdown */
  clinicalReview?: Lv5ClinicalReview;
  /** Flag for safety red-line cases (e.g. cord compression >=50%, JOA <=14, Hoffmann+) */
  isRedLineCase?: boolean;
}

export interface StageProgressRecord {
  region: LearningRegionId;
  stageLevel: StageLevel;
  attempts: number;
  bestAccuracyPct: number;
  passed: boolean;
  lastPlayedAt: string | null;
}

export interface ProgressiveSrsItem {
  questionId: string;
  region: LearningRegionId;
  stageLevel: StageLevel;
  structureAssetId: string;
  /** Index into [1, 3, 7, 15, 30] day ladder */
  intervalStep: number;
  intervalDays: number;
  dueAt: number;
  wrongCount: number;
  lastRating: MasteryRating | 'wrong_auto';
  updatedAt: number;
}

export interface ProgressiveStageMapItem {
  definition: StageDefinition;
  totalBankQuestions: number;
  unlocked: boolean;
  unlockedByFreeMode: boolean;
  attempts: number;
  bestAccuracyPct: number;
  passed: boolean;
  dueReviewCount: number;
}

export interface ProgressiveSessionAnswerRecord {
  pickedKey: AnswerKey;
  isCorrect: boolean;
  masteryRating?: MasteryRating;
  answeredAt: number;
}

export interface ProgressiveSessionState {
  sessionId: string;
  mode: ProgressiveDrawMode;
  region: LearningRegionId;
  stageLevel: StageLevel | null;
  structureAssetId?: string;
  title: string;
  questions: ProgressiveQuestion[];
  currentIndex: number;
  answers: Record<string, ProgressiveSessionAnswerRecord>;
  finished: boolean;
  startedAt: number;
  newlyUnlockedLevel?: StageLevel | null;
}
