import type { AnatomySex, AnatomySystem } from 'open-anatomy-3d';

export type ClinicalModule =
  | 'anatomy'
  | 'trigger-points'
  | 'meridians'
  | 'dong-points'
  | 'massage'
  | 'diseases'
  | 'quiz';

export type BodyRegion =
  | 'head-neck'
  | 'thorax-back'
  | 'abdomen-lumbar'
  | 'upper-limb'
  | 'lower-limb'
  | 'viscera-systemic';

export type MuscleLayer = '浅层' | '中层' | '深层' | '非肌性';

export type AnatomicalSide = 'left' | 'right' | 'midline' | 'bilateral';

export type ReviewStatus = 'verified' | 'draft';

export type CameraPreset =
  | 'anterior'
  | 'posterior'
  | 'left'
  | 'right'
  | 'superior'
  | 'inferior'
  | 'reset';

export type LayerPresetId =
  | 'musculoskeletal'
  | 'muscles-only'
  | 'skeleton-only'
  | 'internal-organs'
  | 'neurovascular'
  | 'full-xray';

export interface Vec3Obj {
  x: number;
  y: number;
  z: number;
}

export interface StructureClinicalProfile {
  key: string;
  zhName: string;
  enName: string;
  system: AnatomySystem;
  category: string;
  region: BodyRegion;
  side: AnatomicalSide;
  color: string;
  sex?: AnatomySex;
  anchor?: [number, number, number];
  anchorFemale?: [number, number, number];
  layer: MuscleLayer;
  origin?: string;
  insertion?: string;
  action?: string;
  innervation?: string;
  bloodSupply?: string;
  clinicalSummary: string;
  palpationTips?: string;
}

export type ClinicalPointType =
  | 'trigger_point'
  | 'acupoint'
  | 'dong_point'
  | 'massage_zone'
  | 'custom';

export interface ReferredPainZone {
  center: Vec3Obj;
  radius: number;
  intensity: 'primary' | 'spillover';
  label: string;
}

export interface ClinicalPointRecord {
  id: string;
  code?: string;
  name: string;
  enName?: string;
  type: ClinicalPointType;
  structure: string;
  side: AnatomicalSide;
  position: Vec3Obj;
  surfaceNormalHint?: 'anterior' | 'posterior' | 'lateral-l' | 'lateral-r' | 'superior';
  model_version: string;
  source: string;
  review_status: ReviewStatus;
  region: BodyRegion;
  // Trigger point specific
  painAreas?: string[];
  referredPainDescription?: string;
  referredZones?: ReferredPainZone[];
  perpetuatingFactors?: string;
  releaseTechnique?: string;
  // Meridian / Acupoint specific
  meridianId?: string;
  meridianName?: string;
  locationGuide?: string;
  needlingDepth?: string;
  indications?: string[];
  // Dong's point specific
  dongZone?: string;
  reactionArea?: string;
  // Massage / Tuina specific
  massageTechnique?: string;
  pressureDirection?: string;
  duration?: string;
  contraindications?: string;
  // Freeform clinical notes
  notes?: string;
}

export interface MeridianRoute {
  id: string;
  code: string;
  name: string;
  enName: string;
  color: string;
  organRelation: string;
  pathwaySummary: string;
  clinicalFocus: string;
  pointIds: string[];
  curvePoints: Vec3Obj[];
}

export interface ClinicalDiseaseRecord {
  id: string;
  name: string;
  enName: string;
  region: BodyRegion;
  painAreas: string[];
  overview: string;
  relatedStructures: string[];
  relatedPointIds: string[];
  physicalExams: Array<{
    name: string;
    method: string;
    positiveSign: string;
  }>;
  differentialDiagnosis: string[];
  treatmentProtocol: string[];
  tcmDifferentiation: string;
  source: string;
  review_status: ReviewStatus;
}

export type ActiveSelection =
  | { kind: 'structure'; key: string }
  | { kind: 'point'; id: string }
  | { kind: 'meridian'; id: string }
  | { kind: 'disease'; id: string }
  | { kind: 'nerve'; id: string }
  | { kind: 'landmark'; id: string }
  | { kind: 'chain'; id: string }
  | { kind: 'motion'; id: string }
  | { kind: 'exam'; id: string }
  | { kind: 'imaging'; id: string }
  | { kind: 'fu-muscle'; id: string }
  | { kind: 'fu-case'; id: string }
  | null;

export interface SystemVisibility {
  skin: boolean;
  muscles: boolean;
  skeleton: boolean;
  joints: boolean;
  organs: boolean;
  vessels: boolean;
  nerves: boolean;
}

export interface PinDraft {
  position: Vec3Obj;
  structure: string;
  side: AnatomicalSide;
}
