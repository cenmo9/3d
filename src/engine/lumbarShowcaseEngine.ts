import { CLINICAL_PROFILE_BY_KEY } from '../data/anatomyCatalog';
import { BUILTIN_CLINICAL_POINTS } from '../data/clinicalPoints';
import {
  CLINICAL_RELATIONS,
  JOINT_LANDMARKS,
  MYOFASCIAL_CHAINS,
  NERVE_CATALOG,
} from '../data/knowledgeGraph';
import {
  LUMBAR_CALIBRATION_TARGETS,
  LUMBAR_CODE_BY_STRUCTURE_KEY,
  LUMBAR_ENTITY_BY_CODE,
  LUMBAR_MODEL_VERSION,
  LUMBAR_SHOWCASE_ENTITIES,
  LUMBAR_TCM_ACUPOINT_IDS,
  type LumbarShowcaseEntity,
} from '../data/lumbarShowcaseData';
import { PHYSICAL_EXAMS_V3 } from '../data/v3ClinicalData';
import type { ClinicalPointRecord } from '../types/anatomy';
import type { NeedleSafetyProfile, PainZoneId } from '../types/clinicalExtensions';
import type {
  ClinicalRelation,
  ClinicalRelationType,
  JointLandmarkRecord,
  MyofascialChainRecord,
  NerveDetailRecord,
} from '../types/knowledgeGraph';
import {
  getNeedleSafetyProfile,
  rankResponsibleMusclesByPainZones,
} from '../utils/clinicalEngines';
import {
  buildMuscle4DCard,
  formatRelationTypeZh,
  stripSideSuffix,
} from '../utils/knowledgeGraph';

export interface ApiEnvelope<T> {
  code: number;
  msg: string;
  data: T;
  meta: {
    version: string;
    modelVersion: string;
    timestamp: string;
    [key: string]: unknown;
  };
}

export function buildApiEnvelope<T>(
  data: T,
  metaExtra: Record<string, unknown> = {},
  msg = 'ok',
  code = 0,
): ApiEnvelope<T> {
  return {
    code,
    msg,
    data,
    meta: {
      version: '3.0.0',
      modelVersion: LUMBAR_MODEL_VERSION,
      timestamp: new Date().toISOString(),
      ...metaExtra,
    },
  };
}

export interface StructureRelationGroup {
  relationType: ClinicalRelationType;
  relationLabelZh: string;
  items: Array<{
    relationId: string;
    direction: 'outgoing' | 'incoming';
    targetId: string;
    targetCode: string | null;
    targetName: string;
    targetKind: 'muscle' | 'nerve' | 'landmark' | 'structure';
    structureKey: string;
    clinicalNote: string;
    evidenceLevel: string;
    lateralityHint: 'contralateral' | 'ipsilateral' | 'midline';
  }>;
}

export interface ResolvedStructurePayload {
  code: string;
  structureKey: string;
  showcaseEntity: LumbarShowcaseEntity | null;
  profile: (typeof CLINICAL_PROFILE_BY_KEY)[string] | null;
  meshNames: string[];
  modelVersion: string;
  nerves: NerveDetailRecord[];
  landmarks: JointLandmarkRecord[];
  chains: MyofascialChainRecord[];
  relationGroups: StructureRelationGroup[];
  related3DHighlight: {
    primaryKey: string;
    relatedMuscleKeys: string[];
    boneKeys: string[];
    nerveIds: string[];
    landmarkIds: string[];
  };
}

function inferLateralityHint(
  sourceKey: string,
  targetKey: string,
): 'contralateral' | 'ipsilateral' | 'midline' {
  const sRight = sourceKey.endsWith('_r');
  const sLeft = sourceKey.endsWith('_l');
  const tRight = targetKey.endsWith('_r');
  const tLeft = targetKey.endsWith('_l');
  if ((sLeft && tRight) || (sRight && tLeft)) return 'contralateral';
  if ((sLeft && tLeft) || (sRight && tRight)) return 'ipsilateral';
  return 'midline';
}

function resolveTargetMetadata(targetId: string): {
  targetCode: string | null;
  targetName: string;
  targetKind: 'muscle' | 'nerve' | 'landmark' | 'structure';
  structureKey: string;
} {
  if (targetId.startsWith('NRV-')) {
    const nerve = NERVE_CATALOG.find((n) => n.id === targetId);
    const entity = LUMBAR_SHOWCASE_ENTITIES.find((e) => e.nerveId === targetId);
    return {
      targetCode: entity?.code ?? targetId,
      targetName: nerve?.name ?? targetId,
      targetKind: 'nerve',
      structureKey: entity?.structureKey ?? nerve?.innervatedStructureKeys[0] ?? 'lumbar_spine',
    };
  }
  if (targetId.startsWith('LM-')) {
    const lm = JOINT_LANDMARKS.find((l) => l.id === targetId);
    const entity = LUMBAR_SHOWCASE_ENTITIES.find((e) => e.landmarkId === targetId);
    return {
      targetCode: entity?.code ?? targetId,
      targetName: lm?.name ?? targetId,
      targetKind: 'landmark',
      structureKey: lm?.boneStructureKey ?? entity?.structureKey ?? 'pelvis_l',
    };
  }
  const prof = CLINICAL_PROFILE_BY_KEY[targetId];
  return {
    targetCode: LUMBAR_CODE_BY_STRUCTURE_KEY[targetId] ?? null,
    targetName: prof?.zhName ?? targetId,
    targetKind: prof?.system === 'muscles' ? 'muscle' : 'structure',
    structureKey: targetId,
  };
}

/**
 * API Group 1: GET /api/v1/structures/:code
 * Resolves either a Showcase code (e.g. M_QL, N_SCIATIC, B_PSIS) or a 3D structureKey (e.g. back_muscles_l)
 * into full entity details, bidirectional grouped relations, and mapped 3D mesh names.
 */
export function resolveStructureWithRelations(codeOrKey: string): ResolvedStructurePayload | null {
  const normalized = codeOrKey.trim();
  const showcaseEntity =
    LUMBAR_ENTITY_BY_CODE[normalized] ??
    LUMBAR_ENTITY_BY_CODE[normalized.toUpperCase()] ??
    LUMBAR_SHOWCASE_ENTITIES.find((e) => e.structureKey === normalized) ??
    null;

  const structureKey = showcaseEntity?.structureKey ?? normalized;
  const profile = CLINICAL_PROFILE_BY_KEY[structureKey] ?? null;
  if (!showcaseEntity && !profile) return null;

  const card = buildMuscle4DCard(structureKey);
  const baseKey = stripSideSuffix(structureKey);

  // Collect all bidirectional edges touching this structure, nerveId, or landmarkId
  const matchingEdges = CLINICAL_RELATIONS.filter((rel) => {
    const touchStructure =
      rel.sourceId === structureKey ||
      rel.targetId === structureKey ||
      stripSideSuffix(rel.sourceId) === baseKey ||
      stripSideSuffix(rel.targetId) === baseKey;
    const touchNerve = Boolean(
      showcaseEntity?.nerveId &&
        (rel.sourceId === showcaseEntity.nerveId || rel.targetId === showcaseEntity.nerveId),
    );
    const touchLandmark = Boolean(
      showcaseEntity?.landmarkId &&
        (rel.sourceId === showcaseEntity.landmarkId || rel.targetId === showcaseEntity.landmarkId),
    );
    return touchStructure || touchNerve || touchLandmark;
  });

  const groupMap = new Map<ClinicalRelationType, StructureRelationGroup>();
  const selfIds = new Set<string>(
    [structureKey, showcaseEntity?.nerveId, showcaseEntity?.landmarkId].filter(
      (x): x is string => Boolean(x),
    ),
  );

  for (const rel of matchingEdges) {
    const isOutgoing =
      selfIds.has(rel.sourceId) || stripSideSuffix(rel.sourceId) === baseKey;
    const otherId = isOutgoing ? rel.targetId : rel.sourceId;
    if (otherId === structureKey) continue;

    const meta = resolveTargetMetadata(otherId);
    if (!groupMap.has(rel.relationType)) {
      groupMap.set(rel.relationType, {
        relationType: rel.relationType,
        relationLabelZh: formatRelationTypeZh(rel.relationType),
        items: [],
      });
    }
    const group = groupMap.get(rel.relationType)!;
    if (!group.items.some((item) => item.targetId === otherId && item.relationId === rel.id)) {
      group.items.push({
        relationId: rel.id,
        direction: isOutgoing ? 'outgoing' : 'incoming',
        targetId: otherId,
        targetCode: meta.targetCode,
        targetName: meta.targetName,
        targetKind: meta.targetKind,
        structureKey: meta.structureKey,
        clinicalNote: rel.description,
        evidenceLevel: rel.evidenceLevel,
        lateralityHint: inferLateralityHint(structureKey, meta.structureKey),
      });
    }
  }

  const order: ClinicalRelationType[] = [
    'compensation_for',
    'synergist_with',
    'antagonist_with',
    'innervated_by',
    'compresses',
    'origin_at',
    'inserts_at',
    'adjacent_to',
    'part_of_chain',
    'associated_with',
  ];
  const relationGroups = order
    .map((t) => groupMap.get(t))
    .filter((g): g is StructureRelationGroup => Boolean(g && g.items.length > 0));

  const relatedMuscleKeys = Array.from(
    new Set(card?.muscleRelations.map((mr) => mr.relatedProfile.key) ?? []),
  );
  const boneKeys = card?.adjacentBoneKeys ?? [];
  const nerveIds = Array.from(
    new Set([
      ...(card?.nerves.map((n) => n.id) ?? []),
      ...(showcaseEntity?.nerveId ? [showcaseEntity.nerveId] : []),
    ]),
  );
  const landmarkIds = Array.from(
    new Set([
      ...(card?.landmarks.map((l) => l.id) ?? []),
      ...(showcaseEntity?.landmarkId ? [showcaseEntity.landmarkId] : []),
    ]),
  );

  return {
    code: showcaseEntity?.code ?? LUMBAR_CODE_BY_STRUCTURE_KEY[structureKey] ?? structureKey,
    structureKey,
    showcaseEntity,
    profile,
    meshNames: showcaseEntity?.meshNames ?? [structureKey],
    modelVersion: LUMBAR_MODEL_VERSION,
    nerves: card?.nerves ?? [],
    landmarks: card?.landmarks ?? [],
    chains: card?.chains ?? [],
    relationGroups,
    related3DHighlight: {
      primaryKey: structureKey,
      relatedMuscleKeys,
      boneKeys,
      nerveIds,
      landmarkIds,
    },
  };
}

export interface MyofascialTraceHop {
  degree: 1 | 2;
  fromStructureKey: string;
  fromName: string;
  toStructureKey: string;
  toCode: string | null;
  toName: string;
  relationId: string;
  relationType: ClinicalRelationType;
  relationLabelZh: string;
  lateralityHint: 'contralateral' | 'ipsilateral' | 'midline';
  clinicalNote: string;
  evidenceLevel: string;
}

export interface MyofascialTraceResult {
  originCode: string;
  originStructureKey: string;
  originName: string;
  maxDepth: number;
  hops: MyofascialTraceHop[];
  chains: MyofascialChainRecord[];
  involvedStructureKeys: string[];
}

const TRACEABLE_MUSCLE_RELATIONS = new Set<ClinicalRelationType>([
  'compensation_for',
  'synergist_with',
  'antagonist_with',
  'adjacent_to',
]);

/**
 * API Group 2: GET /api/v1/myofascial-chains/trace/:code?depth=2
 * Recursively traces 1-2 degree biomechanical compensation & synergy chains starting from any muscle code or key.
 */
export function traceMyofascialCompensationPath(
  codeOrKey: string,
  maxDepth = 2,
): MyofascialTraceResult | null {
  const clampedDepth = Math.max(1, Math.min(2, Math.floor(maxDepth) || 2));
  const showcaseEntity =
    LUMBAR_ENTITY_BY_CODE[codeOrKey.trim()] ??
    LUMBAR_ENTITY_BY_CODE[codeOrKey.trim().toUpperCase()] ??
    LUMBAR_SHOWCASE_ENTITIES.find((e) => e.structureKey === codeOrKey.trim()) ??
    null;

  const originKey = showcaseEntity?.structureKey ?? codeOrKey.trim();
  const originProfile = CLINICAL_PROFILE_BY_KEY[originKey];
  if (!originProfile) return null;

  const visitedKeys = new Set<string>([originKey]);
  const visitedEdgeIds = new Set<string>();
  const hops: MyofascialTraceHop[] = [];
  let frontier: string[] = [originKey];

  for (let degree = 1; degree <= clampedDepth; degree++) {
    const nextFrontier: string[] = [];
    for (const currentKey of frontier) {
      const currentBase = stripSideSuffix(currentKey);
      const currentProf = CLINICAL_PROFILE_BY_KEY[currentKey];

      const edges = CLINICAL_RELATIONS.filter((rel) => {
        if (!TRACEABLE_MUSCLE_RELATIONS.has(rel.relationType)) return false;
        if (visitedEdgeIds.has(rel.id)) return false;
        return (
          rel.sourceId === currentKey ||
          rel.targetId === currentKey ||
          (degree === 1 &&
            (stripSideSuffix(rel.sourceId) === currentBase ||
              stripSideSuffix(rel.targetId) === currentBase))
        );
      });

      for (const rel of edges) {
        const isFromSource =
          rel.sourceId === currentKey || stripSideSuffix(rel.sourceId) === currentBase;
        const neighborKey = isFromSource ? rel.targetId : rel.sourceId;
        const neighborProf = CLINICAL_PROFILE_BY_KEY[neighborKey];
        if (!neighborProf || neighborProf.system !== 'muscles') continue;
        if (neighborKey === currentKey || visitedKeys.has(neighborKey)) continue;

        visitedEdgeIds.add(rel.id);
        visitedKeys.add(neighborKey);
        nextFrontier.push(neighborKey);

        hops.push({
          degree: degree as 1 | 2,
          fromStructureKey: currentKey,
          fromName: currentProf?.zhName ?? currentKey,
          toStructureKey: neighborKey,
          toCode: LUMBAR_CODE_BY_STRUCTURE_KEY[neighborKey] ?? null,
          toName: neighborProf.zhName,
          relationId: rel.id,
          relationType: rel.relationType,
          relationLabelZh: formatRelationTypeZh(rel.relationType),
          lateralityHint: inferLateralityHint(currentKey, neighborKey),
          clinicalNote: rel.description,
          evidenceLevel: rel.evidenceLevel,
        });
      }
    }
    frontier = nextFrontier;
  }

  // Sort degree 1 before degree 2, with compensation_for first
  const priorityRank: Record<string, number> = {
    compensation_for: 0,
    synergist_with: 1,
    antagonist_with: 2,
    adjacent_to: 3,
  };
  hops.sort((a, b) => {
    if (a.degree !== b.degree) return a.degree - b.degree;
    return (priorityRank[a.relationType] ?? 9) - (priorityRank[b.relationType] ?? 9);
  });

  const involvedBaseKeys = new Set(Array.from(visitedKeys).map(stripSideSuffix));
  const chains = MYOFASCIAL_CHAINS.filter((ch) =>
    ch.orderedMuscleKeys.some((k) => involvedBaseKeys.has(stripSideSuffix(k))),
  );

  return {
    originCode: showcaseEntity?.code ?? LUMBAR_CODE_BY_STRUCTURE_KEY[originKey] ?? originKey,
    originStructureKey: originKey,
    originName: showcaseEntity?.zhName ?? originProfile.zhName,
    maxDepth: clampedDepth,
    hops,
    chains,
    involvedStructureKeys: Array.from(visitedKeys),
  };
}

export interface TcmWesternOverlayItem {
  point: ClinicalPointRecord;
  safetyProfile: NeedleSafetyProfile;
  underlyingMuscleKey: string;
  underlyingMuscleName: string;
  nearbyNerveIds: string[];
  nearbyNerveNames: string[];
  isShowcaseFeatured: boolean;
}

export interface TcmWesternOverlayResult {
  region: string;
  disclaimer: string;
  acupoints: TcmWesternOverlayItem[];
  triggerPoints: TcmWesternOverlayItem[];
  dongPoints: TcmWesternOverlayItem[];
  deepXrayRecommendedKeys: {
    muscleKeys: string[];
    nerveIds: string[];
    boneKeys: string[];
  };
}

const LUMBAR_REGION_STRUCTURE_BASES = new Set([
  'back_muscles',
  'iliopsoas',
  'gluteal',
  'pelvis',
  'lumbar_spine',
  'sacrum',
  'hamstrings',
  'quadriceps',
]);

/**
 * API Group 3: GET /api/v1/tcm-overlay?region=lumbar_gluteal (or ?code=M_QL)
 * Returns same-zone Trigger Points, 14-Meridian Acupoints, and Dong's Extraordinary Points
 * together with superficial-to-deep anatomical layers and needle safety red lines.
 */
export function getTcmWesternOverlay(params: {
  region?: string;
  code?: string;
}): TcmWesternOverlayResult {
  const region = params.region?.trim() || 'lumbar_gluteal';
  const featuredSet = new Set<string>(LUMBAR_TCM_ACUPOINT_IDS);

  let targetStructureBase: string | null = null;
  if (params.code) {
    const entity =
      LUMBAR_ENTITY_BY_CODE[params.code.trim()] ??
      LUMBAR_ENTITY_BY_CODE[params.code.trim().toUpperCase()] ??
      null;
    const key = entity?.structureKey ?? params.code.trim();
    targetStructureBase = stripSideSuffix(key);
  }

  const filteredPoints = BUILTIN_CLINICAL_POINTS.filter((pt) => {
    if (pt.type !== 'acupoint' && pt.type !== 'trigger_point' && pt.type !== 'dong_point') {
      return false;
    }
    if (targetStructureBase) {
      return stripSideSuffix(pt.structure) === targetStructureBase;
    }
    if (region === 'lumbar_gluteal') {
      return (
        featuredSet.has(pt.id) ||
        pt.region === 'abdomen-lumbar' ||
        LUMBAR_REGION_STRUCTURE_BASES.has(stripSideSuffix(pt.structure)) ||
        (pt.type === 'dong_point' &&
          (pt.painAreas?.some((a) => a.includes('腰') || a.includes('坐骨') || a.includes('臀')) ??
            false))
      );
    }
    return true;
  });

  const enrichPoint = (pt: ClinicalPointRecord): TcmWesternOverlayItem => {
    const safetyProfile = getNeedleSafetyProfile(pt);
    const prof = CLINICAL_PROFILE_BY_KEY[pt.structure];
    const card = buildMuscle4DCard(pt.structure);
    const nerveIds =
      pt.id === 'ACU-GB30' || pt.id === 'ACU-BL54'
        ? ['NRV-SCI']
        : pt.id === 'ACU-BL23' || pt.id === 'ACU-BL25'
          ? ['NRV-SUBC', 'NRV-ILIOHYPO']
          : (card?.nerves.map((n) => n.id) ?? ['NRV-SCI']);
    const nerveNames = nerveIds
      .map((nid) => NERVE_CATALOG.find((n) => n.id === nid)?.name)
      .filter((x): x is string => Boolean(x));

    return {
      point: pt,
      safetyProfile,
      underlyingMuscleKey: pt.structure,
      underlyingMuscleName: prof?.zhName ?? pt.structure,
      nearbyNerveIds: nerveIds,
      nearbyNerveNames: nerveNames,
      isShowcaseFeatured: featuredSet.has(pt.id),
    };
  };

  const acupoints = filteredPoints
    .filter((p) => p.type === 'acupoint')
    .map(enrichPoint)
    .sort((a, b) => Number(b.isShowcaseFeatured) - Number(a.isShowcaseFeatured));

  const triggerPoints = filteredPoints
    .filter((p) => p.type === 'trigger_point')
    .map(enrichPoint);

  const dongPoints = filteredPoints
    .filter((p) => p.type === 'dong_point')
    .map(enrichPoint);

  return {
    region,
    disclaimer:
      '中西医同区解剖叠层仅用于空间对照、局部层次识别与针刺安全警戒；传统经络/董氏奇穴理论与现代解剖神经肌肉体系各自独立，不直接画等号。',
    acupoints,
    triggerPoints,
    dongPoints,
    deepXrayRecommendedKeys: {
      muscleKeys: ['back_muscles_l', 'gluteal_l', 'gluteal_r', 'iliopsoas_l'],
      nerveIds: ['NRV-SCI', 'NRV-SUBC', 'NRV-ILIOHYPO'],
      boneKeys: ['lumbar_spine', 'pelvis_l', 'sacrum', 'femur_l', 'ribs_l'],
    },
  };
}

export interface PainLookupRequest {
  zones: PainZoneId[];
  qualities?: string[];
}

export interface PainLookupResponseData {
  zones: PainZoneId[];
  qualities: string[];
  candidateMuscles: Array<{
    structureKey: string;
    code: string | null;
    zhName: string;
    score: number;
    matchedZoneLabels: string[];
    reasons: string[];
    pointIds: string[];
    nerveEntrapments: string[];
  }>;
  candidateNerveRoots: Array<{
    code: string;
    zhName: string;
    nerveId: string;
    rationale: string;
  }>;
  candidateJoints: Array<{
    code: string;
    zhName: string;
    landmarkId: string;
    rationale: string;
  }>;
  recommendedExams: Array<{
    id: string;
    name: string;
    purpose: string;
    positiveSign: string;
  }>;
}

/**
 * API Group 4: POST /api/v1/pain-lookup
 * Reverse-maps painted/selected pain zones (+ optional pain qualities) to ranked candidate muscles,
 * nerve roots, joints, and recommended physical examinations.
 */
const PAIN_ZONE_ALIASES: Record<string, PainZoneId> = {
  lower_back: 'lumbar_paraspinal',
  lumbar: 'lumbar_paraspinal',
  buttock_deep: 'gluteal_deep',
  buttock: 'gluteal_deep',
  lateral_thigh: 'thigh_lateral',
};

export function evaluatePainReverseLookup(req: PainLookupRequest): PainLookupResponseData {
  const rawZones = Array.isArray(req.zones) ? req.zones : [];
  const validZones = Array.from(
    new Set(rawZones.map((z) => PAIN_ZONE_ALIASES[z] ?? (z as PainZoneId))),
  );
  const qualities = Array.isArray(req.qualities) ? req.qualities : [];
  const ranked = rankResponsibleMusclesByPainZones(validZones);

  const hasNeuroQuality = qualities.some((q) =>
    /(放射|麻木|电击|串痛|针刺|烧灼|radiating|numb|electric)/i.test(q),
  );
  const hasLowerBack = validZones.includes('lumbar_paraspinal');
  const hasButtock = validZones.includes('gluteal_deep');
  const hasLateralThigh = validZones.includes('thigh_lateral');

  const candidateMuscles = ranked.map((r) => ({
    structureKey: r.structureKey,
    code: LUMBAR_CODE_BY_STRUCTURE_KEY[r.structureKey] ?? null,
    zhName: CLINICAL_PROFILE_BY_KEY[r.structureKey]?.zhName ?? r.structureKey,
    score: r.score,
    matchedZoneLabels: r.matchedZoneLabels,
    reasons: r.reasons,
    pointIds: r.pointIds,
    nerveEntrapments: r.nerveEntrapments,
  }));

  const candidateNerveRoots: PainLookupResponseData['candidateNerveRoots'] = [];
  if (hasButtock || hasLateralThigh || hasLowerBack) {
    candidateNerveRoots.push({
      code: 'N_SCIATIC',
      zhName: '坐骨神经（梨状肌下孔卡压排查）',
      nerveId: 'NRV-SCI',
      rationale: hasNeuroQuality
        ? '存在放射/麻木性质主诉，需优先鉴别梨状肌出口卡压与 L5/S1 神经根刺激。'
        : '深臀/下肢牵涉区域常与假性坐骨神经痛重叠，需排查梨状肌及坐骨神经张力。',
    });
  }
  if (hasLowerBack || hasLateralThigh) {
    candidateNerveRoots.push({
      code: 'N_L5',
      zhName: 'L5 神经根',
      nerveId: 'NRV-SCI',
      rationale: '覆盖臀外侧、大腿及小腿外侧皮节，伴足𧿹背伸肌力检查指征。',
    });
  }
  if (hasLowerBack) {
    candidateNerveRoots.push({
      code: 'N_ILIOHYPO',
      zhName: '肋下神经 / 髂腹下神经',
      nerveId: 'NRV-ILIOHYPO',
      rationale: '跨行腰方肌前面，可产生髂嵴外缘与腹股沟区皮神经放射痛。',
    });
  }
  if (hasButtock) {
    candidateNerveRoots.push({
      code: 'N_S1',
      zhName: 'S1 神经根',
      nerveId: 'NRV-SCI',
      rationale: '支配臀大肌及小腿后侧-足底外侧，需核对跟腱反射与提踵力量。',
    });
  }

  const candidateJoints: PainLookupResponseData['candidateJoints'] = [];
  if (hasLowerBack) {
    candidateJoints.push({
      code: 'J_L4L5_FACET',
      zhName: 'L4–L5 腰椎小关节',
      landmarkId: 'LM-L34-TP',
      rationale: '腰椎后伸及同侧旋转诱发痛加重提示小关节负荷异常。',
    });
  }
  if (hasLowerBack || hasButtock) {
    candidateJoints.push({
      code: 'J_SIJ',
      zhName: '骶髂关节（SIJ）',
      landmarkId: 'LM-PSIS',
      rationale: 'PSIS 下内侧单指压痛（Fortin 征）提示需排查骶髂关节源性疼痛。',
    });
  }

  const structureBaseSet = new Set(candidateMuscles.map((m) => stripSideSuffix(m.structureKey)));
  const recommendedExams = PHYSICAL_EXAMS_V3.filter((ex) =>
    ex.targetStructureKeys.some((k) => structureBaseSet.has(stripSideSuffix(k))),
  )
    .slice(0, 5)
    .map((ex) => ({
      id: ex.id,
      name: ex.name,
      purpose: ex.purpose,
      positiveSign: ex.positiveCriteria,
    }));

  return {
    zones: validZones,
    qualities,
    candidateMuscles,
    candidateNerveRoots,
    candidateJoints,
    recommendedExams,
  };
}

export function getLumbarShowcaseManifest() {
  return {
    region: 'lumbar_gluteal',
    title: '腰臀部样板间（20 个编码结构 · 骨性标志 · 肌筋膜代偿链 · 中西医叠层）',
    modelVersion: LUMBAR_MODEL_VERSION,
    coreCount: LUMBAR_SHOWCASE_ENTITIES.filter((e) => e.isCore15).length,
    totalEntities: LUMBAR_SHOWCASE_ENTITIES.length,
    entities: LUMBAR_SHOWCASE_ENTITIES,
    calibrationTargets: LUMBAR_CALIBRATION_TARGETS,
    featuredAcupointIds: [...LUMBAR_TCM_ACUPOINT_IDS],
  };
}
