import type { BodyRegion, CameraPreset, ReviewStatus, Vec3Obj } from './anatomy';

export type WorkspaceEntrance =
  | 'muscles'
  | 'nerves'
  | 'joints'
  | 'chains'
  | 'clinical-lab';

export type ViewerInteractionMode =
  | 'standard'
  | 'single'
  | 'related'
  | 'clinical'
  | 'layered';

export type EvidenceLevel =
  | 'anatomical_fact'
  | 'clinical_consensus'
  | 'teaching_theory'
  | 'hypothesis';

export type ClinicalRelationType =
  | 'innervated_by'
  | 'compresses'
  | 'adjacent_to'
  | 'origin_at'
  | 'inserts_at'
  | 'synergist_with'
  | 'antagonist_with'
  | 'compensation_for'
  | 'part_of_chain'
  | 'associated_with';

/**
 * Mirrors MySQL `clinical_relations` unified graph table.
 * Explicitly separates anatomical facts from teaching heuristics & clinical hypotheses.
 */
export interface ClinicalRelation {
  id: string;
  sourceId: string;
  targetId: string;
  relationType: ClinicalRelationType;
  description: string;
  sourceReference: string;
  evidenceLevel: EvidenceLevel;
  reviewStatus: ReviewStatus;
}

export type NervePlexus = '颈丛' | '臂丛' | '腰丛' | '骶丛';

export interface NerveEntrapmentSite {
  id: string;
  label: string;
  anatomicalLocation: string;
  provokingMechanism: string;
  position: Vec3Obj;
}

/**
 * Mirrors `nerve_details` entity.
 */
export interface NerveDetailRecord {
  id: string;
  name: string;
  enName: string;
  plexus: NervePlexus;
  spinalRoots: string;
  region: BodyRegion;
  color: string;
  pathwaySummary: string;
  innervatedStructureKeys: string[];
  entrapmentSites: NerveEntrapmentSite[];
  sensoryDistribution: string;
  motorSigns: string;
  reflexChanges: string;
  differentialTips: string;
  recommendedView: CameraPreset;
  curvePoints: Vec3Obj[];
  evidenceLevel: EvidenceLevel;
  sourceReference: string;
}

/**
 * Mirrors `joint_landmarks` entity (bony landmarks, facet joints, transverse/spinous processes).
 */
export interface JointLandmarkRecord {
  id: string;
  name: string;
  enName: string;
  region: BodyRegion;
  category: '骨性标志' | '关节突与脊柱' | '关节囊与韧带';
  boneStructureKey: string;
  position: Vec3Obj;
  recommendedView: CameraPreset;
  palpationGuide: string;
  attachedMuscleKeys: string[];
  jointMechanics: string;
  clinicalSignificance: string;
}

/**
 * Mirrors `myofascial_relations` & Myofascial Chain visual continuity.
 */
export interface MyofascialChainRecord {
  id: string;
  name: string;
  enName: string;
  code: string;
  color: string;
  recommendedView: CameraPreset;
  summary: string;
  orderedMuscleKeys: string[];
  agonistAntagonistPairs: Array<{
    agonist: string;
    antagonist: string;
    biomechanicalNote: string;
  }>;
  compensationPattern: string;
  tcmMeridianSinewLink: string;
  curvePoints: Vec3Obj[];
  evidenceLevel: EvidenceLevel;
}

/**
 * 3-Step Clinical Reasoning Case (Section IV: symptom -> next exam -> differential).
 */
export interface ClinicalReasoningStep {
  prompt: string;
  options: Array<{
    key: 'A' | 'B' | 'C' | 'D';
    text: string;
    isBest: boolean;
    feedback: string;
  }>;
}

export interface ClinicalCaseV2 {
  id: string;
  code: string;
  title: string;
  category: '肌肉损伤' | '神经卡压' | '关节与结构异常' | '综合鉴别';
  region: BodyRegion;
  chiefComplaint: string;
  symptomProfile: {
    painDistribution: string;
    tenderness: string;
    sensation: string;
    muscleStrength: string;
    neuroSigns: string;
  };
  linkedMuscleKeys: string[];
  linkedNerveIds: string[];
  linkedLandmarkIds: string[];
  steps: ClinicalReasoningStep[];
  clinicalPearl: string;
  evidenceNote: string;
}

/**
 * Four-Dimensional Multi-Angle Quiz Question (1 structure/scene -> 4 test dimensions).
 */
export type FourDQuestionDimension = 'muscle' | 'nerve' | 'landmark' | 'chain';

export interface FourDMultiQuestion {
  id: string;
  anchorStructureKey: string;
  anchorTitle: string;
  dimension: FourDQuestionDimension;
  stem: string;
  options: Array<{ key: 'A' | 'B' | 'C' | 'D'; text: string }>;
  correct_key: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  evidenceLevel: EvidenceLevel;
}
