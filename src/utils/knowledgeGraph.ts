import { CLINICAL_PROFILE_BY_KEY } from '../data/anatomyCatalog';
import {
  EAST_WEST_SYNERGY_NOTES,
  MUSCLE_TESTS,
} from '../data/clinicalExtensionsData';
import { BUILTIN_CLINICAL_POINTS } from '../data/clinicalPoints';
import {
  CLINICAL_RELATIONS,
  JOINT_LANDMARKS,
  MYOFASCIAL_CHAINS,
  NERVE_CATALOG,
} from '../data/knowledgeGraph';
import type { ClinicalPointRecord, StructureClinicalProfile } from '../types/anatomy';
import type { EastWestSynergyNote, MuscleTestRecord } from '../types/clinicalExtensions';
import type {
  ClinicalRelation,
  ClinicalRelationType,
  EvidenceLevel,
  JointLandmarkRecord,
  MyofascialChainRecord,
  NerveDetailRecord,
} from '../types/knowledgeGraph';

export function stripSideSuffix(key: string): string {
  return key.replace(/_(l|r)$/, '');
}

export function normalizeGraphKey(key: string): string {
  // Graph canonical edges are keyed on midline or `_l` representative structures
  if (key.endsWith('_r')) {
    const leftCandidate = `${key.slice(0, -2)}_l`;
    if (CLINICAL_PROFILE_BY_KEY[leftCandidate]) return leftCandidate;
  }
  return key;
}

export function formatEvidenceLevelZh(level: EvidenceLevel): string {
  switch (level) {
    case 'anatomical_fact':
      return '解剖事实';
    case 'clinical_consensus':
      return '临床共识';
    case 'teaching_theory':
      return '教学体系/理论模型';
    case 'hypothesis':
      return '临床假设/待验证';
  }
}

export function formatRelationTypeZh(type: ClinicalRelationType): string {
  switch (type) {
    case 'innervated_by':
      return '神经支配';
    case 'compresses':
      return '潜在卡压';
    case 'adjacent_to':
      return '解剖邻近';
    case 'origin_at':
      return '起点附着';
    case 'inserts_at':
      return '止点附着';
    case 'synergist_with':
      return '功能协同';
    case 'antagonist_with':
      return '功能拮抗';
    case 'compensation_for':
      return '代偿关系';
    case 'part_of_chain':
      return '肌筋膜链归属';
    case 'associated_with':
      return '临床关联';
  }
}

export interface Muscle4DCardData {
  profile: StructureClinicalProfile;
  baseKey: string;
  // Dimension 2: Nerves
  nerves: NerveDetailRecord[];
  nerveRelations: ClinicalRelation[];
  // Dimension 3: Myofascial Chains & Synergists/Antagonists
  chains: MyofascialChainRecord[];
  muscleRelations: Array<{
    relation: ClinicalRelation;
    relatedProfile: StructureClinicalProfile;
  }>;
  // Dimension 4: Bones & Joint Landmarks
  landmarks: JointLandmarkRecord[];
  landmarkRelations: ClinicalRelation[];
  adjacentBoneKeys: string[];
  // Clinical Practice & East-West Overlay
  muscleTests: MuscleTestRecord[];
  synergyNote: EastWestSynergyNote | null;
  triggerPoints: ClinicalPointRecord[];
  acupoints: ClinicalPointRecord[];
  dongPoints: ClinicalPointRecord[];
}

/**
 * Builds the complete Four-Dimensional Muscle Knowledge Card for any structure key
 * from the unified `clinical_relations` graph, nerves, landmarks, chains, and clinical points.
 */
export function buildMuscle4DCard(
  structureKey: string,
  allPoints: ClinicalPointRecord[] = BUILTIN_CLINICAL_POINTS,
): Muscle4DCardData | null {
  const profile = CLINICAL_PROFILE_BY_KEY[structureKey];
  if (!profile) return null;

  const canonicalKey = normalizeGraphKey(structureKey);
  const baseKey = stripSideSuffix(structureKey);

  // Find all graph edges touching this structure (as source or target)
  const edges = CLINICAL_RELATIONS.filter(
    (rel) =>
      rel.sourceId === canonicalKey ||
      rel.targetId === canonicalKey ||
      stripSideSuffix(rel.sourceId) === baseKey ||
      stripSideSuffix(rel.targetId) === baseKey,
  );

  // Dimension 2: Nerves
  const nerveIdSet = new Set<string>();
  const nerveRelations: ClinicalRelation[] = [];
  edges.forEach((e) => {
    const candidate =
      e.targetId.startsWith('NRV-')
        ? e.targetId
        : e.sourceId.startsWith('NRV-')
          ? e.sourceId
          : null;
    if (candidate) {
      nerveIdSet.add(candidate);
      nerveRelations.push(e);
    }
  });
  NERVE_CATALOG.forEach((n) => {
    if (n.innervatedStructureKeys.some((k) => stripSideSuffix(k) === baseKey)) {
      nerveIdSet.add(n.id);
    }
  });
  const nerves = NERVE_CATALOG.filter((n) => nerveIdSet.has(n.id));

  // Dimension 3: Myofascial Chains & Synergists/Antagonists/Adjacent Muscles
  const chains = MYOFASCIAL_CHAINS.filter((ch) =>
    ch.orderedMuscleKeys.some((k) => stripSideSuffix(k) === baseKey),
  );
  const muscleRelations: Array<{
    relation: ClinicalRelation;
    relatedProfile: StructureClinicalProfile;
  }> = [];
  edges.forEach((e) => {
    if (
      e.relationType === 'synergist_with' ||
      e.relationType === 'antagonist_with' ||
      e.relationType === 'compensation_for' ||
      e.relationType === 'adjacent_to'
    ) {
      const otherId =
        e.sourceId === structureKey || stripSideSuffix(e.sourceId) === baseKey
          ? e.targetId
          : e.sourceId;
      const otherProf = CLINICAL_PROFILE_BY_KEY[otherId];
      if (otherProf && otherProf.system === 'muscles') {
        muscleRelations.push({ relation: e, relatedProfile: otherProf });
      }
    }
  });

  // Dimension 4: Landmarks & Adjacent Bones
  const landmarkIdSet = new Set<string>();
  const landmarkRelations: ClinicalRelation[] = [];
  edges.forEach((e) => {
    const candidate =
      e.targetId.startsWith('LM-')
        ? e.targetId
        : e.sourceId.startsWith('LM-')
          ? e.sourceId
          : null;
    if (candidate) {
      landmarkIdSet.add(candidate);
      landmarkRelations.push(e);
    }
  });
  JOINT_LANDMARKS.forEach((lm) => {
    if (lm.attachedMuscleKeys.some((k) => stripSideSuffix(k) === baseKey)) {
      landmarkIdSet.add(lm.id);
    }
  });
  const landmarks = JOINT_LANDMARKS.filter((lm) => landmarkIdSet.has(lm.id));
  const adjacentBoneKeys = Array.from(
    new Set(landmarks.map((lm) => lm.boneStructureKey)),
  );

  // Clinical tests
  const muscleTests = MUSCLE_TESTS.filter((t) =>
    t.structureBaseKeys.includes(baseKey),
  );

  // Integrative East-West Same-Zone Points
  const synergyNote = EAST_WEST_SYNERGY_NOTES[baseKey] ?? null;
  const featuredIds = new Set(synergyNote?.featuredPointIds ?? []);
  const matchingPoints = allPoints.filter(
    (p) =>
      stripSideSuffix(p.structure) === baseKey ||
      featuredIds.has(p.id),
  );

  const triggerPoints = matchingPoints.filter((p) => p.type === 'trigger_point');
  const acupoints = matchingPoints.filter((p) => p.type === 'acupoint');
  const dongPoints = matchingPoints.filter((p) => p.type === 'dong_point');

  return {
    profile,
    baseKey,
    nerves,
    nerveRelations,
    chains,
    muscleRelations,
    landmarks,
    landmarkRelations,
    adjacentBoneKeys,
    muscleTests,
    synergyNote,
    triggerPoints,
    acupoints,
    dongPoints,
  };
}

/**
 * Resolves all 3D entities to highlight in "关联模式 (Related Mode)" for a selected muscle.
 */
export function getRelated3DEntitiesForMuscle(structureKey: string): {
  relatedMuscleKeys: string[];
  boneKeys: string[];
  nerveIds: string[];
  landmarkIds: string[];
  chainIds: string[];
} {
  const card = buildMuscle4DCard(structureKey);
  if (!card) {
    return {
      relatedMuscleKeys: [],
      boneKeys: [],
      nerveIds: [],
      landmarkIds: [],
      chainIds: [],
    };
  }
  const relatedMuscleKeys = Array.from(
    new Set(card.muscleRelations.map((mr) => mr.relatedProfile.key)),
  );
  return {
    relatedMuscleKeys,
    boneKeys: card.adjacentBoneKeys,
    nerveIds: card.nerves.map((n) => n.id),
    landmarkIds: card.landmarks.map((l) => l.id),
    chainIds: card.chains.map((c) => c.id),
  };
}
