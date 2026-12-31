import type { BodyRegion, CameraPreset, ReviewStatus, Vec3Obj } from './anatomy';

/**
 * v3.0 Top-level Workbench Entrances (mapping W1–W5 + independent M09 Fu's Subcutaneous Needling).
 */
export type V3Workbench =
  | 'anatomy-imaging' // W1: M01 解剖知识 + M02 动态功能 + M07 影像操作
  | 'pain-exam'       // W2: M03 疼痛定位 + M04 体格检查与触诊
  | 'diagnosis'       // W3: M05 临床诊断中心（腰痛五步诊断专题 + 个人病例库）
  | 'tcm-meridians'   // W4: M06 中医经络腧穴中心（独立管理）
  | 'fuzhen'          // M09: 浮针医学与临床应用中心（独立一级模块）
  | 'learning-ai';    // W5: M08 学习考核与 AI 出题审核中心

/**
 * Section VII: Medical Knowledge Quality Control — strictly separates facts, evidence, views & hypotheses.
 */
export type KnowledgeType =
  | 'anatomical_fact'        // 解剖事实
  | 'clinical_evidence'      // 临床证据
  | 'academic_view'          // 学术观点
  | 'theoretical_hypothesis'; // 理论假设

export interface KnowledgeQualityMeta {
  knowledgeType: KnowledgeType;
  evidenceGrade: string;
  sourceReference: string;
  reviewStatus: ReviewStatus;
  version: string;
  scopeNote: string;
}

/**
 * M02: Dynamic Functional Anatomy (Joint ROM, Agonist/Antagonist/Synergist, Motion Chains)
 */
export interface JointMotionRecord {
  id: string;
  jointName: string;
  enName: string;
  region: BodyRegion;
  movementName: string;
  normalRom: string;
  recommendedView: CameraPreset;
  agonistKeys: string[];
  antagonistKeys: string[];
  synergistKeys: string[];
  motionChainNote: string;
  compensationPattern: string;
  quality: KnowledgeQualityMeta;
}

/**
 * M03: Dermatome / Myotome / Peripheral Nerve Reference
 */
export interface DermatomeMyotomeRecord {
  root: string;
  region: '颈神经根' | '腰骶神经根';
  dermatomeArea: string;
  keyMuscleName: string;
  structureKey: string;
  reflex: string;
  clinicalNote: string;
}

/**
 * M04: Physical Examination & Palpation Center
 */
export type PhysicalExamCategory =
  | 'palpation'
  | 'strength'
  | 'sensation'
  | 'reflex'
  | 'neuro_tension'
  | 'rom'
  | 'special';

export interface PhysicalExamRecord {
  id: string;
  category: PhysicalExamCategory;
  name: string;
  enName: string;
  region: BodyRegion;
  targetStructureKeys: string[];
  targetNerveIds: string[];
  purpose: string;
  steps: string[];
  positiveCriteria: string;
  diagnosticValue: string;
  limitations: string;
  quality: KnowledgeQualityMeta;
}

/**
 * M05: Clinical Diagnosis Center — 5-Step Lumbar Pain Reasoning Engine
 */
export type LumbarEtiologyId =
  | 'myofascial_lbp'
  | 'radiculopathy'
  | 'facet_joint'
  | 'sacroiliac_joint'
  | 'hip_gluteal_referred'
  | 'non_msk_red_flag';

export interface LumbarSymptomFlag {
  id: string;
  label: string;
  category: 'pain_nature' | 'provoking' | 'accompanying' | 'red_flag';
  description: string;
}

export interface LumbarExamFindingOption {
  id: string;
  examId: string;
  label: string;
  positiveMeaning: string;
  negativeMeaning: string;
}

export interface LumbarEtiologyProfile {
  id: LumbarEtiologyId;
  name: string;
  enName: string;
  compartment: '椎管内' | '椎管外' | '关节/骨盆结构' | '非肌肉骨骼系统（红旗警示）';
  isRadicular: boolean;
  isRedFlag?: boolean;
  summary: string;
  supportingClues: string[];
  opposingClues: string[];
  recommendedNextSteps: string[];
  linkedStructureKeys: string[];
  linkedNerveIds: string[];
  linkedLandmarkIds: string[];
  quality: KnowledgeQualityMeta;
}

export interface LumbarDifferentialScore {
  profile: LumbarEtiologyProfile;
  score: number;
  supportingMatches: string[];
  opposingMatches: string[];
  likelihood: 'high' | 'moderate' | 'low' | 'urgent_rule_out';
}

export interface PersonalClinicalCaseNote {
  id: string;
  createdAt: string;
  title: string;
  region: BodyRegion;
  chiefComplaint: string;
  localization: string;
  examSummary: string;
  workingDiagnosis: string;
  uncertainties: string;
  linkedStructureKeys: string[];
}

/**
 * M07: Medical Imaging & Procedural Anatomy Center
 */
export type ImagingModality = 'X-ray' | 'CT' | 'MRI' | 'Ultrasound';

export interface ImagingAnnotation {
  id: string;
  x: number; // SVG 0..240
  y: number; // SVG 0..170
  label: string;
  detail: string;
  structureKey?: string;
  nerveId?: string;
  landmarkId?: string;
  isDanger?: boolean;
}

export interface ImagingCaseRecord {
  id: string;
  modality: ImagingModality;
  plane: string;
  title: string;
  region: BodyRegion;
  recommendedView: CameraPreset;
  summary: string;
  proceduralRiskNote: string;
  svgPreset: 'lumbar_mri_sagittal' | 'lumbar_ct_axial' | 'shoulder_us_cuff' | 'pelvis_xray_ap';
  linkedStructureKeys: string[];
  linkedNerveIds: string[];
  linkedLandmarkIds: string[];
  annotations: ImagingAnnotation[];
  quality: KnowledgeQualityMeta;
}

/**
 * M09: Fu's Subcutaneous Needling (浮针医学) — Independent First-Level Module
 */
export interface FuTheoryRecord {
  id: string;
  title: string;
  enTerm: string;
  category: '核心概念' | '机制学说' | '临床原则';
  summary: string;
  keyPoints: string[];
  clinicalBoundary: string;
  quality: KnowledgeQualityMeta;
}

export interface FuAffectedMuscleRecord {
  id: string;
  name: string;
  structureKey: string;
  region: BodyRegion;
  symptomTags: string[];
  provokingActions: string[];
  palpationFeature: string;
  functionalCheck: string;
  diagnosticBasis: string;
  subcutaneousLayers: Array<{
    layer: string;
    detail: string;
    isDanger?: boolean;
  }>;
  nearbyDangerStructures: string[];
  teachingMarkerPos: Vec3Obj;
  recommendedView: CameraPreset;
  quality: KnowledgeQualityMeta;
}

export interface FuTechniqueStandard {
  id: string;
  regionLabel: string;
  title: string;
  standardProtocolSteps: string[];
  regionalDifferences: string;
  riskManagement: string;
  complianceNotice: string;
  quality: KnowledgeQualityMeta;
}

export interface FuRapProtocol {
  id: string;
  title: string;
  targetAffectedMuscleId: string;
  structureKey: string;
  relatedJoint: string;
  patientPosture: string;
  resistanceInstruction: string;
  cyclesAndDuration: string;
  prePostComparisonMetrics: string[];
  precautions: string;
}

export interface FuOutcomeEntry {
  id: string;
  caseId: string;
  date: string;
  nrsBefore: number;
  nrsAfter: number;
  romBeforeDeg: number;
  romAfterDeg: number;
  functionalScaleName: string;
  functionalScoreText: string;
  followUpNote: string;
  adverseEvent: string;
}

export interface FuClinicalCase {
  id: string;
  regionGroup: '颈肩痛' | '腰痛' | '髋臀痛' | '膝痛' | '肘腕痛' | '踝足痛';
  title: string;
  chiefComplaint: string;
  affectedMuscleIds: string[];
  structureKeys: string[];
  rapProtocolId: string;
  examinationFindings: string;
  clinicalCourse: string;
  initialOutcome: Omit<FuOutcomeEntry, 'id' | 'caseId'>;
  isUserCreated?: boolean;
}

/**
 * M08: AI-Assisted Drafting with Mandatory Human Review Queue
 */
export interface AiDraftQuizPayload {
  stem: string;
  options: Array<{ key: 'A' | 'B' | 'C' | 'D'; text: string }>;
  correct_key: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  structure_key: string;
  topicTag: string;
}

export interface AiDraftItem {
  id: string;
  createdAt: string;
  topic: string;
  knowledgeType: KnowledgeType;
  sourceReference: string;
  status: 'pending_review' | 'approved' | 'rejected';
  payload: AiDraftQuizPayload;
}

/**
 * 3D Engine: Saved Custom Camera Perspective
 */
export interface SavedCameraView {
  id: string;
  label: string;
  position: Vec3Obj;
  target: Vec3Obj;
  createdAt: string;
}
