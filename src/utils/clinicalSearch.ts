import type { AnatomySystem } from 'open-anatomy-3d';
import { MODEL_VERSION } from '../data/clinicalPoints';
import type {
  AnatomicalSide,
  BodyRegion,
  ClinicalDiseaseRecord,
  ClinicalPointRecord,
  ClinicalPointType,
  LayerPresetId,
  StructureClinicalProfile,
  SystemVisibility,
  Vec3Obj,
} from '../types/anatomy';

export const DEFAULT_SYSTEM_VISIBILITY: SystemVisibility = {
  skin: false,
  muscles: true,
  skeleton: true,
  joints: false,
  organs: false,
  vessels: false,
  nerves: false,
};

export function getVisibilityForPreset(preset: LayerPresetId): {
  visibility: SystemVisibility;
  skinOpacity: number;
} {
  switch (preset) {
    case 'muscles-only':
      return {
        visibility: {
          skin: false,
          muscles: true,
          skeleton: false,
          joints: false,
          organs: false,
          vessels: false,
          nerves: false,
        },
        skinOpacity: 0,
      };
    case 'skeleton-only':
      return {
        visibility: {
          skin: false,
          muscles: false,
          skeleton: true,
          joints: true,
          organs: false,
          vessels: false,
          nerves: false,
        },
        skinOpacity: 0,
      };
    case 'internal-organs':
      return {
        visibility: {
          skin: true,
          muscles: false,
          skeleton: true,
          joints: false,
          organs: true,
          vessels: true,
          nerves: false,
        },
        skinOpacity: 0.16,
      };
    case 'neurovascular':
      return {
        visibility: {
          skin: true,
          muscles: false,
          skeleton: true,
          joints: false,
          organs: false,
          vessels: true,
          nerves: true,
        },
        skinOpacity: 0.14,
      };
    case 'full-xray':
      return {
        visibility: {
          skin: true,
          muscles: true,
          skeleton: true,
          joints: false,
          organs: true,
          vessels: true,
          nerves: true,
        },
        skinOpacity: 0.22,
      };
    case 'musculoskeletal':
    default:
      return {
        visibility: { ...DEFAULT_SYSTEM_VISIBILITY },
        skinOpacity: 0,
      };
  }
}

export function filterStructures(
  structures: StructureClinicalProfile[],
  query: string,
  systemFilter: AnatomySystem | 'all',
  regionFilter: BodyRegion | 'all',
): StructureClinicalProfile[] {
  const q = query.trim().toLowerCase();
  const filtered = structures.filter((item) => {
    if (systemFilter !== 'all' && item.system !== systemFilter) return false;
    if (regionFilter !== 'all' && item.region !== regionFilter) return false;
    if (!q) return true;
    const haystack = [
      item.zhName,
      item.enName,
      item.key,
      item.origin ?? '',
      item.insertion ?? '',
      item.innervation ?? '',
      item.clinicalSummary,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });

  if (!q) return filtered;

  return filtered.sort((a, b) => {
    const aName = (a.zhName + ' ' + a.enName + ' ' + a.key).toLowerCase().includes(q) ? 0 : 1;
    const bName = (b.zhName + ' ' + b.enName + ' ' + b.key).toLowerCase().includes(q) ? 0 : 1;
    return aName - bName;
  });
}

export function filterPointsByQueryAndPain(
  points: ClinicalPointRecord[],
  query: string,
  painArea: string,
): ClinicalPointRecord[] {
  const q = query.trim().toLowerCase();
  return points.filter((pt) => {
    if (painArea && painArea !== '全部疼痛区') {
      if (!pt.painAreas || !pt.painAreas.includes(painArea)) {
        return false;
      }
    }
    if (!q) return true;
    const haystack = [
      pt.name,
      pt.enName ?? '',
      pt.code ?? '',
      pt.id,
      pt.structure,
      pt.meridianName ?? '',
      pt.dongZone ?? '',
      pt.referredPainDescription ?? '',
      pt.locationGuide ?? '',
      (pt.indications ?? []).join(' '),
      (pt.painAreas ?? []).join(' '),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function getRelatedClinicalDataForStructure(
  structureKey: string,
  allPoints: ClinicalPointRecord[],
  allDiseases: ClinicalDiseaseRecord[],
): {
  triggerPoints: ClinicalPointRecord[];
  acupoints: ClinicalPointRecord[];
  dongPoints: ClinicalPointRecord[];
  massageZones: ClinicalPointRecord[];
  customPoints: ClinicalPointRecord[];
  diseases: ClinicalDiseaseRecord[];
} {
  // Match exact structure key OR contralateral pair (e.g. chest_muscles_r matches chest_muscles_l base info if desired, while prioritizing exact)
  const baseKey = structureKey.replace(/_(l|r)$/, '');
  const matchesStructure = (targetKey: string) =>
    targetKey === structureKey || targetKey.replace(/_(l|r)$/, '') === baseKey;

  const matchedPoints = allPoints.filter((p) => matchesStructure(p.structure));
  const matchedDiseases = allDiseases.filter((d) =>
    d.relatedStructures.some((s) => matchesStructure(s)),
  );

  return {
    triggerPoints: matchedPoints.filter((p) => p.type === 'trigger_point'),
    acupoints: matchedPoints.filter((p) => p.type === 'acupoint'),
    dongPoints: matchedPoints.filter((p) => p.type === 'dong_point'),
    massageZones: matchedPoints.filter((p) => p.type === 'massage_zone'),
    customPoints: matchedPoints.filter((p) => p.type === 'custom'),
    diseases: matchedDiseases,
  };
}

export function inferAnatomicalSide(structureKey: string, xCoord: number): AnatomicalSide {
  if (structureKey.endsWith('_l')) return 'left';
  if (structureKey.endsWith('_r')) return 'right';
  if (Math.abs(xCoord) < 0.015) return 'midline';
  return xCoord > 0 ? 'left' : 'right';
}

export function roundVec3(v: Vec3Obj, decimals = 4): Vec3Obj {
  const factor = Math.pow(10, decimals);
  return {
    x: Math.round(v.x * factor) / factor,
    y: Math.round(v.y * factor) / factor,
    z: Math.round(v.z * factor) / factor,
  };
}

export interface CreateCustomPointInput {
  name: string;
  type: ClinicalPointType;
  structure: string;
  position: Vec3Obj;
  source?: string;
  notes?: string;
  painAreas?: string[];
  region?: BodyRegion;
}

export function validateAndBuildCustomPoint(
  input: CreateCustomPointInput,
  existingCount: number,
): { ok: true; record: ClinicalPointRecord } | { ok: false; error: string } {
  const trimmedName = input.name.trim();
  if (!trimmedName) {
    return { ok: false, error: '请输入点位名称（如：肩胛内侧激痛点）' };
  }
  if (!input.structure.trim()) {
    return { ok: false, error: '请先在三维模型上点击以绑定解剖结构' };
  }
  if (
    !Number.isFinite(input.position.x) ||
    !Number.isFinite(input.position.y) ||
    !Number.isFinite(input.position.z)
  ) {
    return { ok: false, error: '三维坐标无效，请重新在模型表面采点' };
  }

  const seq = String(existingCount + 1).padStart(3, '0');
  const prefixMap: Record<ClinicalPointType, string> = {
    trigger_point: 'TP-USR',
    acupoint: 'ACU-USR',
    dong_point: 'DONG-USR',
    massage_zone: 'MSG-USR',
    custom: 'PIN-USR',
  };

  const record: ClinicalPointRecord = {
    id: `${prefixMap[input.type]}-${seq}-${Date.now().toString(36).slice(-4)}`,
    code: `USR-${seq}`,
    name: trimmedName,
    type: input.type,
    structure: input.structure,
    side: inferAnatomicalSide(input.structure, input.position.x),
    position: roundVec3(input.position, 4),
    model_version: MODEL_VERSION,
    source: input.source?.trim() || '临床三维标点自建记录',
    review_status: 'draft',
    region: input.region ?? 'thorax-back',
    painAreas: input.painAreas && input.painAreas.length > 0 ? input.painAreas : undefined,
    notes: input.notes?.trim() || undefined,
  };

  return { ok: true, record };
}

export function serializePointsForExport(points: ClinicalPointRecord[]): string {
  const payload = {
    schema: 'anatomy3d.clinical_points.v1',
    model_version: MODEL_VERSION,
    exported_at: new Date().toISOString(),
    count: points.length,
    records: points.map((p) => ({
      id: p.id,
      code: p.code ?? null,
      name: p.name,
      type: p.type,
      structure: p.structure,
      side: p.side,
      position: p.position,
      model_version: p.model_version,
      source: p.source,
      review_status: p.review_status,
      notes: p.notes ?? null,
    })),
  };
  return JSON.stringify(payload, null, 2);
}

export function formatSideZh(side: AnatomicalSide): string {
  switch (side) {
    case 'left':
      return '左侧';
    case 'right':
      return '右侧';
    case 'midline':
      return '正中';
    case 'bilateral':
      return '双侧';
  }
}

export function formatPointTypeZh(type: ClinicalPointType): string {
  switch (type) {
    case 'trigger_point':
      return '激痛点';
    case 'acupoint':
      return '经络穴位';
    case 'dong_point':
      return '董氏奇穴';
    case 'massage_zone':
      return '推拿定位';
    case 'custom':
      return '自定义标点';
  }
}
