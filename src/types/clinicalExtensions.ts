import type { BodyRegion, CameraPreset, Vec3Obj } from './anatomy';

// 1. Pain Map Painting Reverse Lookup
export type PainZoneId =
  | 'occiput_temple'
  | 'neck_lateral'
  | 'scapula_medial'
  | 'shoulder_anterior'
  | 'chest_anterior'
  | 'lumbar_paraspinal'
  | 'gluteal_deep'
  | 'thigh_lateral'
  | 'elbow_lateral'
  | 'knee_anterior'
  | 'calf_posterior'
  | 'heel_plantar';

export interface PainZoneMeta {
  id: PainZoneId;
  label: string;
  view: 'anterior' | 'posterior';
  region: BodyRegion;
  nerveEntrapments: string[];
  /** Weighted muscle & trigger point associations (higher = primary culprit) */
  muscles: Array<{
    structureKey: string;
    weight: number;
    reason: string;
    pointIds: string[];
  }>;
}

export interface PainMapLookupResult {
  structureKey: string;
  score: number;
  matchedZoneLabels: string[];
  reasons: string[];
  pointIds: string[];
  nerveEntrapments: string[];
}

// 2. Needle Safety Depth & Anatomy Layers Card
export type TissueLayerType = 'skin' | 'fascia' | 'muscle' | 'deep_muscle' | 'danger';

export interface AnatomyLayerStep {
  depthRangeMm: string;
  layerName: string;
  tissueType: TissueLayerType;
  note: string;
}

export interface NeedleSafetyProfile {
  pointId: string;
  insertionAngle: string;
  safeDepthMm: string;
  dangerLevel: 'high' | 'moderate' | 'low';
  dangerNotes: string;
  nearbyDangerStructures: string[];
  layers: AnatomyLayerStep[];
}

// 3. Muscle Physical Examination & Dynamic Screening
export type MuscleTestCategory = 'stretch' | 'resisted' | 'special';

export type MotionDemoPreset =
  | 'fair-piriformis'
  | 'trendelenburg-glute'
  | 'thomas-iliopsoas'
  | 'mills-tennis-elbow'
  | 'external-rotation-cuff'
  | 'pec-doorway-stretch'
  | 'trapezius-sidebend'
  | 'quadratus-sidebend'
  | 'calf-dorsiflexion'
  | 'quad-ely-test';

export interface MuscleTestRecord {
  id: string;
  structureBaseKeys: string[];
  testName: string;
  enName: string;
  category: MuscleTestCategory;
  patientPosition: string;
  procedure: string;
  positiveSign: string;
  differentialNote: string;
  motionPreset: MotionDemoPreset;
  motionSteps: [string, string, string];
  /** Reserved for future 3-5s MP4/WebM clinical demonstration loops */
  videoUrl?: string;
}

// 4. Anki-style Spaced Repetition Queue (mirrors MySQL `user_review_queue`)
export type ReviewRating = 'forgot' | 'fuzzy' | 'mastered';

export interface ReviewQueueItem {
  question_id: string;
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  next_review_at: number; // epoch ms
  last_rating: ReviewRating;
  updated_at: number;
}

// 5. 3D Origin / Insertion / Point Blind-Tap Challenge
export interface Blind3DChallenge {
  id: string;
  category: 'origin' | 'insertion' | 'acupoint' | 'trigger_point';
  title: string;
  prompt: string;
  hint: string;
  structureKey: string;
  pointId?: string;
  /** Standard 3D coordinate on male open-anatomy-3d model (meters) */
  targetPosition: Vec3Obj;
  /** Hit tolerance radius in meters (e.g. 0.048 = 4.8 cm) */
  toleranceMeters: number;
  recommendedView: CameraPreset;
  explanation: string;
}

export interface Blind3DEvaluation {
  challengeId: string;
  clickedPosition: Vec3Obj;
  targetPosition: Vec3Obj;
  distanceMeters: number;
  distanceCm: number;
  accuracyGrade: 'exact' | 'close' | 'miss';
  hit: boolean;
}

export interface Blind3DSessionState {
  challenges: Blind3DChallenge[];
  currentIndex: number;
  results: Record<string, Blind3DEvaluation>;
  finished: boolean;
}

// 6. Integrative East-West Same-Zone Overlay
export interface EastWestSynergyNote {
  structureBaseKey: string;
  mechanismSummary: string;
  pointPairingStrategy: string;
  featuredPointIds: string[];
}

