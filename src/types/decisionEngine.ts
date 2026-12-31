import type { PainZoneId } from './clinicalExtensions';

// =============================================================================
// M11 CLINICAL DIAGNOSIS & TREATMENT DECISION ENGINE — DATA & RULE TYPES
// Architecture: Decoupled Clinical Pathway + Versioned Rule Engine + Snapshots
// =============================================================================

export type CaseStatus =
  | 'created'
  | 'screening'
  | 'history_collecting'
  | 'examination_pending'
  | 'imaging_pending'
  | 'diagnostic_review'
  | 'diagnosis_uncertain'
  | 'treatment_planning'
  | 'safety_review'
  | 'treating'
  | 'follow_up'
  | 'reassessment'
  | 'completed'
  | 'referred';

export type M11WorkbenchView =
  | 'overview'
  | 'three_step'
  | 'diagnosis'
  | 'four_methods'
  | 'safety_rules'
  | 'followup_retro'
  | 'architecture_specs';

export type ClinicianRole = 'admin' | 'clinician' | 'reviewer' | 'learner';

export type RuleCategory =
  | 'history_rules'
  | 'localization_rules'
  | 'examination_rules'
  | 'imaging_rules'
  | 'diagnostic_rules'
  | 'treatment_rules'
  | 'safety_rules';

export type RulePriority = 'P0' | 'P1' | 'P2' | 'P3' | 'P4' | 'P5';

export type RuleReviewStatus = 'draft' | 'pending_review' | 'approved' | 'deprecated';

export type RuleOperator =
  | 'equals'
  | 'not_equals'
  | 'contains'
  | 'not_contains'
  | 'gte'
  | 'lte'
  | 'exists'
  | 'not_exists';

export interface RuleConditionLeaf {
  field: string;
  operator: RuleOperator;
  value?: string | number | boolean;
}

export interface RuleConditionGroup {
  all?: RuleConditionLeaf[];
  any?: RuleConditionLeaf[];
  not?: RuleConditionLeaf[];
}

export interface DecisionRule {
  rule_code: string;
  rule_name: string;
  rule_category: RuleCategory;
  priority: RulePriority;
  version: string;
  status: RuleReviewStatus;
  enabled: boolean;
  effective_date: string;
  scope: {
    body_region: string;
    clinical_context: string;
  };
  conditions: RuleConditionGroup;
  affected_procedures?: string[];
  result: {
    type:
      | 'urgent_red_flag'
      | 'procedure_contraindication'
      | 'missing_info_block'
      | 'relative_risk'
      | 'supporting_evidence'
      | 'contradicting_evidence'
      | 'treatment_consideration'
      | 'reassessment_trigger';
    target: string;
    target_structure_keys?: string[];
    target_nerve_ids?: string[];
    message: string;
    action: string;
    certainty: 'not_estimated' | 'hypothesis' | 'requires_verification';
  };
  limitations: string[];
  source: Array<{
    title: string;
    evidence_level: string;
  }>;
  review: {
    reviewer: string | null;
    review_date: string | null;
  };
}

export interface ClinicalPathwayStep {
  id: M11WorkbenchView;
  stepOrder: number;
  title: string;
  shortLabel: string;
  goal: string;
  requiredBeforeNext: string[];
}

// --- STEP 1: History & Red Flags ---
export type PainQuality =
  | '酸痛'
  | '胀痛'
  | '刺痛'
  | '灼痛'
  | '电击样痛'
  | '放射痛'
  | '麻木'
  | '感觉减退'
  | '紧绷感'
  | '无力感'
  | '活动受限';

export interface PainPropagationPath {
  origin: string;
  direction: string;
  endpoint: string;
  crossesJoint: boolean;
  patternHint: 'dermatomal' | 'peripheral_nerve' | 'myofascial' | 'articular' | 'uncertain';
}

export interface MotionImpactItem {
  dimension: string;
  movement: string;
  effect: 'aggravates' | 'relieves' | 'neutral';
}

export interface HistoryRecord {
  primaryLocation: string;
  worstPoint: string;
  onsetDate: string;
  durationText: string;
  laterality: 'left' | 'right' | 'bilateral' | 'central';
  nrsPain: number; // 0-10
  mainFunctionalLimitation: string;
  painZoneIds: PainZoneId[];
  painQualities: PainQuality[];
  propagation: PainPropagationPath;
  motionMatrix: MotionImpactItem[];
  sensoryAbnormalArea: string;
  motorWeaknessNotes: string;
  coordinationChange: boolean;
  reflexHistoryNote: string;
  isProgressiveWorsening: boolean;
  redFlags: string[];
}

// --- STEP 2: Physical Examination (一看二摸三按四叩五量) ---
export interface PalpationFindingRecord {
  id: string;
  structureKey: string;
  structureLabel: string;
  tissueType: '肌肉' | '肌腱' | '筋膜' | '韧带' | '骨性标志' | '神经通道' | '关节间隙';
  tendernessGrade: 0 | 1 | 2 | 3;
  tissueTension: '正常' | '轻度紧张' | '条索硬结' | '板状僵硬';
  reproducesFamiliarSymptom: boolean;
  crossValidatedByMovement: boolean;
  bilateralAsymmetry: boolean;
  verificationLevel: 'highly_related' | 'possibly_related' | 'insufficient' | 'not_supported';
  notes: string;
}

export interface ProvocationTestFinding {
  id: string;
  name: string;
  purpose: string;
  positiveCriteria: string;
  limitations: string;
  safetyNote: string;
  status: 'untested' | 'positive' | 'negative';
  targetStructureKeys: string[];
  targetNerveIds: string[];
}

export interface MeasurementRecord {
  id: string;
  kind: 'ROM' | 'MMT' | 'Circumference' | 'Scale';
  name: string;
  side: '左' | '右' | '双侧' | '中线';
  value: number;
  unit: string;
  normalRef: string;
  posture: string;
  measuredAt: string;
}

export interface NeuroRootVsPeripheralState {
  suspectedRoots: string[]; // e.g. ['L5', 'S1']
  suspectedPeripheralNerves: string[]; // e.g. ['NRV-SCI']
  dermatomeSensoryMatch: 'positive' | 'negative' | 'untested';
  myotomeWeaknessMatch: 'positive' | 'negative' | 'untested';
  deepTendonReflexChange: 'diminished' | 'normal' | 'hyperactive' | 'untested';
  peripheralTinelOrChannelPos: 'positive' | 'negative' | 'untested';
  hypothesisType: 'radicular' | 'peripheral' | 'mixed' | 'uncertain';
}

export interface JointIntraExtraState {
  targetJoint: string;
  intraArticularFindings: string[]; // e.g. joint line tenderness, effusion, mechanical locking
  extraArticularFindings: string[]; // e.g. periarticular myofascial tenderness, tendon load pain
  stabilityAssessed: boolean;
  stabilityStatus: 'stable' | 'laxity_suspected' | 'untested';
  summaryHint: 'intra_likely' | 'extra_likely' | 'coexisting' | 'insufficient';
}

export interface ExaminationRecord {
  inspectionNotes: string; // 一看
  palpationRecords: PalpationFindingRecord[]; // 二摸（含触诊三步验证）
  provocationTests: ProvocationTestFinding[]; // 三按
  percussionNotes: string; // 四叩
  percussionReproducesSymptom: boolean;
  measurements: MeasurementRecord[]; // 五量
  neuroAssessment: NeuroRootVsPeripheralState;
  jointAssessment: JointIntraExtraState;
}

// --- STEP 3: Imaging & Clinical-Imaging Match ---
export type ImagingMatchCategory =
  | 'A_match'
  | 'B_incidental'
  | 'C_imaging_negative'
  | 'D_multilevel'
  | 'not_performed';

export interface ImagingEntry {
  id: string;
  modality: 'X-ray' | 'CT' | 'MRI' | 'Ultrasound' | 'Other';
  examDate: string;
  bodyRegion: string;
  reportOriginal: string;
  clinicianInterpretation: string;
  keyFindings: string[];
  involvedSegments: string[];
  linkedStructureKeys: string[];
  linkedNerveIds: string[];
  linkedLandmarkIds: string[];
  sideConsistentWithSymptoms: boolean;
  segmentConsistentWithSigns: boolean;
  multilevelAbnormality: boolean;
  safetyAlertNotes: string;
}

// --- COMPREHENSIVE 5-LAYER DIAGNOSIS ---
export type DiagnosisConclusionStatus =
  | 'confirmed_by_clinician'
  | 'probable'
  | 'possible'
  | 'uncertain'
  | 'excluded'
  | 'pending_review';

export interface EvidenceTriple {
  supporting: string[];
  contradicting: string[];
  missing: string[];
}

export interface DiagnosticCandidate {
  id: string;
  name: string;
  compartment: string;
  structureKeys: string[];
  nerveIds: string[];
  status: DiagnosisConclusionStatus;
  evidence: EvidenceTriple;
  isPrimary: boolean;
  clinicianNote: string;
}

export interface DiagnosticRevisionEntry {
  id: string;
  timestamp: string;
  actor: string;
  previousDiagnosis: string;
  newDiagnosis: string;
  reason: string;
  evidenceChanged: string;
}

export interface DiagnosisWorkspaceState {
  symptomLayer: string;
  functionLayer: string;
  structureLayer: string[];
  pathologyLayer: string;
  diseaseLayer: string;
  uncertaintyStatement: string;
  candidates: DiagnosticCandidate[];
  revisions: DiagnosticRevisionEntry[];
}

// --- FOUR-METHOD TREATMENT DECISION ENGINE (辨松正固) ---
export interface TreatmentMethodDefinition {
  code: string;
  name: string;
  stage: 'song' | 'zheng' | 'gu';
  targetTissue: string;
  indications: string;
  contraindications: string;
  riskLevel: 'low' | 'moderate' | 'high_invasive';
  qualificationRequired: string;
  standardSource: string;
  requiresFuStandardNote?: boolean;
}

export interface FourMethodPlan {
  bian: {
    acuity: '急性期' | '亚急性期' | '慢性期' | '反复发作期' | '功能恢复期';
    traumaRelated: boolean;
    natureTags: string[];
    tissueLayers: string[];
    riskGrade: 'low' | 'moderate' | 'high';
    treatmentGoals: string;
    deferredApproaches: string;
  };
  song: {
    applicable: boolean;
    notApplicableReason: string;
    targetStructureKeys: string[];
    selectedMethodCodes: string[];
    doubleCrushHypothesis: 'none' | 'proximal' | 'distal' | 'double_crush_to_verify';
    linkedFuMuscleId?: string;
    planNotes: string;
  };
  zheng: {
    applicable: boolean;
    notApplicableReason: string;
    jointIssueSummary: string;
    selectedMethodCodes: string[];
    preCheckConfirmed: {
      diagnosisSufficient: boolean;
      noRedFlags: boolean;
      noContraindications: boolean;
      stabilityEvaluated: boolean;
      informedConsent: boolean;
    };
    expectedMetric: string;
  };
  gu: {
    applicable: boolean;
    notApplicableReason: string;
    prescriptions: Array<{
      id: string;
      name: string;
      targetMuscles: string;
      dosage: string;
      frequency: string;
      progressionCriteria: string;
      stopCriteria: string;
    }>;
    lifestyleAndBreathing: string;
    followUpSchedule: string;
  };
}

// --- OUTCOMES, SNAPSHOTS, RETROSPECTIVES & AUDIT ---
export type OutcomeClassification =
  | 'marked_improvement'
  | 'partial_improvement'
  | 'no_change'
  | 'worsening'
  | 'adverse_event'
  | 'not_evaluable';

export interface TreatmentSessionOutcome {
  id: string;
  sessionNo: number;
  date: string;
  appliedMethods: string[];
  targetStructureKeys: string[];
  preNrs: number;
  postNrs: number;
  preRomDeg: number;
  postRomDeg: number;
  functionalChangeNote: string;
  classification: OutcomeClassification;
  adverseEvent: string;
  newRedFlagDetected: boolean;
  patientFeedback: string;
}

export interface DecisionSnapshot {
  id: string;
  createdAt: string;
  trigger: 'diagnosis_confirmed' | 'treatment_planned' | 'reassessment_revision';
  caseStatus: CaseStatus;
  ruleVersionsUsed: string[];
  historySummary: string;
  examSummary: string;
  imagingMatchSummary: string;
  confirmedDiagnoses: string[];
  treatmentSummary: string;
  clinicianRationale: string;
}

export interface DiagnosticRetrospective {
  id: string;
  createdAt: string;
  initialLocalization: string;
  initialDiagnosis: string;
  revisedDiagnosis: string;
  evidenceChanged: string;
  missedExamination: string;
  overReliedOnImaging: boolean;
  missedAnatomyStructures: string;
  treatmentFailureCause: string;
  reusableLesson: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  role: ClinicianRole;
  action: string;
  detail: string;
  ruleVersionRef?: string;
}

export interface ClinicalEncounter {
  id: string;
  date: string;
  type: '初诊' | '复诊' | '疗效复核' | '转诊评估';
  summary: string;
}

export interface ClinicalCaseRecord {
  id: string;
  caseCode: string;
  patientCode: string; // De-identified code
  caseTitle: string;
  caseDate: string;
  caseStatus: CaseStatus;
  encounters: ClinicalEncounter[];
  history: HistoryRecord;
  examination: ExaminationRecord;
  imaging: ImagingEntry[];
  diagnosis: DiagnosisWorkspaceState;
  treatmentPlan: FourMethodPlan;
  baseline: {
    nrsPain: number;
    romLabel: string;
    romDeg: number;
    keyFunctionalAction: string;
    standardizedScale: string;
  };
  sessions: TreatmentSessionOutcome[];
  safetyClinicianSignOff: {
    signed: boolean;
    signedAt: string | null;
    note: string;
  };
  snapshots: DecisionSnapshot[];
  retrospectives: DiagnosticRetrospective[];
  auditLogs: AuditLogEntry[];
}

// --- ENGINE OUTPUTS ---
export interface RuleExecutionLog {
  rule_code: string;
  rule_name: string;
  rule_category: RuleCategory;
  priority: RulePriority;
  version: string;
  triggered: boolean;
  result_type: DecisionRule['result']['type'];
  message: string;
  action: string;
  affected_procedures: string[];
  limitations: string[];
  sources: DecisionRule['source'];
}

export interface SafetyEvaluationResult {
  canProceedRoutineTreatment: boolean;
  requiresUrgentReferral: boolean;
  blockedProcedures: Array<{
    procedureCode: string;
    ruleCode: string;
    reason: string;
    evidenceSource: string;
  }>;
  p0UrgentAlerts: RuleExecutionLog[];
  p1Contraindications: RuleExecutionLog[];
  p2MissingInfoBlocks: RuleExecutionLog[];
  p3RelativeWarnings: RuleExecutionLog[];
  ruleConflicts: string[];
  evaluatedAt: string;
}

export interface ImagingMatchResult {
  category: ImagingMatchCategory;
  label: string;
  summary: string;
  warnings: string[];
  nextSteps: string[];
}

export interface OutcomeTrendEvaluation {
  latestClassification: OutcomeClassification | null;
  nrsDeltaFromBaseline: number | null;
  romDeltaFromBaseline: number | null;
  consecutiveNoChangeCount: number;
  triggerTwoNoChangeAlert: boolean;
  triggerWorseningSafetyAlert: boolean;
  alertMessage: string | null;
}

export interface AiClinicalAssistResponse {
  case_summary: string;
  localization_hypotheses: string[];
  candidate_structures: string[];
  supporting_evidence: string[];
  contradicting_evidence: string[];
  missing_information: string[];
  suggested_examinations: string[];
  safety_concerns: string[];
  treatment_considerations: string[];
  uncertainties: string[];
  source_references: string[];
  requires_clinician_review: true;
}
