import { CLINICAL_PROFILE_BY_KEY } from '../data/anatomyCatalog';
import { FU_AFFECTED_MUSCLES, FU_RAP_PROTOCOLS } from '../data/fuzhenData';
import {
  DERMATOME_MYOTOMES,
  IMAGING_CASES_V3,
  JOINT_MOTIONS_V3,
  LUMBAR_ETIOLOGIES,
  LUMBAR_EXAM_OPTIONS,
  LUMBAR_SYMPTOM_FLAGS,
  PHYSICAL_EXAMS_V3,
} from '../data/v3ClinicalData';
import type { BodyRegion } from '../types/anatomy';
import type {
  FuAffectedMuscleRecord,
  FuOutcomeEntry,
  KnowledgeType,
  LumbarDifferentialScore,
  LumbarEtiologyId,
} from '../types/v3Clinical';

export function formatKnowledgeTypeZh(type: KnowledgeType): string {
  switch (type) {
    case 'anatomical_fact':
      return '解剖事实';
    case 'clinical_evidence':
      return '临床证据';
    case 'academic_view':
      return '学术观点';
    case 'theoretical_hypothesis':
      return '理论假设';
  }
}

export interface LumbarReasoningResult {
  hasRedFlag: boolean;
  redFlagLabels: string[];
  compartmentSummary: string;
  radicularSummary: string;
  differentials: LumbarDifferentialScore[];
  workingDiagnosisText: string;
  uncertaintyNotes: string[];
  highlightedStructures: string[];
}

export type ExamFindingState = 'positive' | 'negative' | 'untested';

/**
 * Pure deterministic 5-step lumbar pain clinical diagnostic reasoning engine.
 * Evaluates symptoms + physical exam findings against all 6 required lumbar etiologies
 * and guarantees red-flag escalation whenever red-flag symptoms are selected.
 */
export function evaluateLumbarDiagnosis(
  selectedSymptomIds: string[],
  examFindings: Record<string, ExamFindingState>
): LumbarReasoningResult {
  const symSet = new Set(selectedSymptomIds);

  const redFlagLabels = LUMBAR_SYMPTOM_FLAGS.filter(
    (flag) => flag.category === 'red_flag' && symSet.has(flag.id)
  ).map((flag) => flag.label);
  const hasRedFlag = redFlagLabels.length > 0;

  const isPos = (id: string) => examFindings[id] === 'positive';
  const isNeg = (id: string) => examFindings[id] === 'negative';

  const scoreMap: Record<
    LumbarEtiologyId,
    { score: number; supporting: string[]; opposing: string[] }
  > = {
    myofascial_lbp: { score: 10, supporting: [], opposing: [] },
    radiculopathy: { score: 10, supporting: [], opposing: [] },
    facet_joint: { score: 10, supporting: [], opposing: [] },
    sacroiliac_joint: { score: 10, supporting: [], opposing: [] },
    hip_gluteal_referred: { score: 10, supporting: [], opposing: [] },
    non_msk_red_flag: { score: 0, supporting: [], opposing: [] },
  };

  // Symptom scoring
  if (symSet.has('sym_paraspinal_ache')) {
    scoreMap.myofascial_lbp.score += 32;
    scoreMap.myofascial_lbp.supporting.push('腰旁酸胀僵硬与可触及条索主诉');
    scoreMap.facet_joint.score += 12;
    scoreMap.facet_joint.supporting.push('存在局限腰旁负荷不适');
  }

  if (symSet.has('sym_below_knee_radicular')) {
    scoreMap.radiculopathy.score += 38;
    scoreMap.radiculopathy.supporting.push('放射痛越过膝关节至小腿/足部');
    scoreMap.myofascial_lbp.score -= 10;
    scoreMap.myofascial_lbp.opposing.push('典型过膝神经放射痛不支持单纯浅表肌筋膜痛');
    scoreMap.facet_joint.opposing.push('小关节痛多不过膝，须优先排查神经根');
  }

  if (symSet.has('sym_numbness_weakness')) {
    scoreMap.radiculopathy.score += 34;
    scoreMap.radiculopathy.supporting.push('合并皮节麻木或关键肌无力症状');
    scoreMap.myofascial_lbp.score -= 12;
    scoreMap.myofascial_lbp.opposing.push('肌筋膜触发点不引起真性神经运动/感觉缺失');
    scoreMap.sacroiliac_joint.opposing.push('存在神经缺损症状，不能仅以骶髂关节解释');
  }

  if (symSet.has('sym_extension_rotation_pain')) {
    scoreMap.facet_joint.score += 36;
    scoreMap.facet_joint.supporting.push('久站与腰椎后伸旋转显著诱发局限痛');
    scoreMap.myofascial_lbp.score += 8;
  }

  if (symSet.has('sym_psis_buttock_pain')) {
    scoreMap.sacroiliac_joint.score += 36;
    scoreMap.sacroiliac_joint.supporting.push('痛点集中于髂后上棘 (PSIS) 及单腿承重区');
    scoreMap.hip_gluteal_referred.score += 10;
  }

  if (symSet.has('sym_gluteal_hip_pain')) {
    scoreMap.hip_gluteal_referred.score += 36;
    scoreMap.hip_gluteal_referred.supporting.push('臀深部/大转子或腹股沟牵涉痛突出');
    scoreMap.sacroiliac_joint.score += 8;
  }

  if (symSet.has('sym_red_flag_cauda')) {
    scoreMap.non_msk_red_flag.score += 100;
    scoreMap.non_msk_red_flag.supporting.push('【急症红旗】鞍区麻木或大小便功能障碍（疑似马尾综合征）');
  }

  if (symSet.has('sym_red_flag_systemic')) {
    scoreMap.non_msk_red_flag.score += 90;
    scoreMap.non_msk_red_flag.supporting.push('【系统红旗】夜间持续静息痛/发热/消瘦/肿瘤史');
  }

  // Physical exam scoring
  if (isPos('exam_ql_tender')) {
    scoreMap.myofascial_lbp.score += 34;
    scoreMap.myofascial_lbp.supporting.push('腰方肌/竖脊肌触诊条索压痛阳性');
  } else if (isNeg('exam_ql_tender')) {
    scoreMap.myofascial_lbp.score -= 16;
    scoreMap.myofascial_lbp.opposing.push('腰旁肌腹触诊未及明显条索压痛');
  }

  if (isPos('exam_slr_pos')) {
    scoreMap.radiculopathy.score += 34;
    scoreMap.radiculopathy.supporting.push('直腿抬高 30°–60° 及加强试验阳性');
    scoreMap.myofascial_lbp.score -= 8;
    scoreMap.myofascial_lbp.opposing.push('SLR 加强试验阳性提示椎管内神经根机械刺激');
  } else if (isNeg('exam_slr_pos')) {
    scoreMap.radiculopathy.score -= 14;
    scoreMap.radiculopathy.opposing.push('直腿抬高试验阴性降低典型下腰椎神经根受压可能');
  }

  if (isPos('exam_mmt_reflex_pos')) {
    scoreMap.radiculopathy.score += 38;
    scoreMap.radiculopathy.supporting.push('客观皮节感觉/肌力或跟腱反射缺损阳性');
    scoreMap.hip_gluteal_referred.opposing.push('存在神经根客观传导缺损，须优先考虑脊神经根病');
  } else if (isNeg('exam_mmt_reflex_pos')) {
    scoreMap.radiculopathy.score -= 10;
    scoreMap.radiculopathy.opposing.push('神经系统肌力与腱反射查体未见明确缺损');
  }

  if (isPos('exam_kemp_pos')) {
    scoreMap.facet_joint.score += 38;
    scoreMap.facet_joint.supporting.push('Kemp 后伸旋转挤压试验再现局限腰旁痛');
  } else if (isNeg('exam_kemp_pos')) {
    scoreMap.facet_joint.score -= 15;
    scoreMap.facet_joint.opposing.push('Kemp 试验阴性不支持小关节为主要痛源');
  }

  if (isPos('exam_sij_cluster_pos')) {
    scoreMap.sacroiliac_joint.score += 42;
    scoreMap.sacroiliac_joint.supporting.push('Laslett 骶髂组合试验 ≥ 3 项阳性 + Fortin 征');
  } else if (isNeg('exam_sij_cluster_pos')) {
    scoreMap.sacroiliac_joint.score -= 16;
    scoreMap.sacroiliac_joint.opposing.push('骶髂激惹组合阴性，原发骶髂痛概率显著降低');
  }

  if (isPos('exam_fair_hip_pos')) {
    scoreMap.hip_gluteal_referred.score += 40;
    scoreMap.hip_gluteal_referred.supporting.push('FAIR 试验阳性或髋关节内旋受限伴臀深压痛');
  } else if (isNeg('exam_fair_hip_pos')) {
    scoreMap.hip_gluteal_referred.score -= 14;
    scoreMap.hip_gluteal_referred.opposing.push('FAIR 与髋关节查体阴性降低髋臀源性概率');
  }

  const differentials: LumbarDifferentialScore[] = LUMBAR_ETIOLOGIES.map((profile) => {
    const entry = scoreMap[profile.id];
    const clampedScore = Math.max(0, Math.min(100, entry.score));
    let likelihood: LumbarDifferentialScore['likelihood'] = 'low';

    if (profile.isRedFlag && clampedScore > 0) {
      likelihood = 'urgent_rule_out';
    } else if (clampedScore >= 60) {
      likelihood = 'high';
    } else if (clampedScore >= 32) {
      likelihood = 'moderate';
    }

    return {
      profile,
      score: clampedScore,
      supportingMatches: entry.supporting,
      opposingMatches: entry.opposing,
      likelihood,
    };
  }).sort((a, b) => {
    if (a.likelihood === 'urgent_rule_out' && b.likelihood !== 'urgent_rule_out') return -1;
    if (b.likelihood === 'urgent_rule_out' && a.likelihood !== 'urgent_rule_out') return 1;
    return b.score - a.score;
  });

  const top = differentials[0];
  const radicularStrong = scoreMap.radiculopathy.score >= 55;
  const compartmentSummary = hasRedFlag
    ? '优先排查非肌肉骨骼系统/急症椎管内病变（红旗警示）'
    : radicularStrong
    ? '倾向椎管内结构受累（间盘/侧隐窝/神经根通道）'
    : top.profile.compartment === '关节/骨盆结构'
    ? '倾向后柱关节突关节或骨盆骶髂关节结构源性'
    : '倾向椎管外软组织（肌筋膜/深臀/髋周）机械源性';

  const radicularSummary = hasRedFlag
    ? '存在神经急症或全身红旗线索，须立即专科排查后再行局部定位'
    : radicularStrong
    ? '根性疼痛证据显著（过膝放射痛/神经张力或皮节肌节异常）'
    : '非根性机械性牵涉痛为主（暂未见典型神经根传导缺损）';

  const testedCount = LUMBAR_EXAM_OPTIONS.filter(
    (opt) => examFindings[opt.id] && examFindings[opt.id] !== 'untested'
  ).length;

  const uncertaintyNotes: string[] = [];
  if (selectedSymptomIds.length === 0) {
    uncertaintyNotes.push('尚未勾选主诉症状特征，请在第 1 步补充疼痛性质与诱发动作。');
  }
  if (testedCount < 2) {
    uncertaintyNotes.push('体格检查记录偏少（建议至少完成 SLR、肌力/反射及 1 项局部激惹试验交叉验证）。');
  }
  if (!hasRedFlag && differentials[0].score > 20 && differentials[1].score >= differentials[0].score - 12) {
    uncertaintyNotes.push(
      `「${differentials[0].profile.name}」与「${differentials[1].profile.name}」得分接近，临床中可并存，需结合影像或动态复测进一步鉴别。`
    );
  }
  if (hasRedFlag) {
    uncertaintyNotes.push('已触发红旗征安全锁：禁止直接进入保守手法、针刺或浮针操作，须优先完成急诊/专科排查。');
  }

  const workingDiagnosisText = hasRedFlag
    ? `首要警示：排查「${top.profile.name}」（已触发 ${redFlagLabels.length} 项红旗线索）`
    : top.score <= 15
    ? '信息尚不充分：请先完成症状采集与至少 2 项体格检查后再生成工作诊断。'
    : `倾向工作诊断：${top.profile.name}（综合匹配 ${top.score} 分；次选鉴别：${differentials[1].profile.name}）`;

  const highlightedStructures = Array.from(
    new Set(
      differentials
        .slice(0, 2)
        .flatMap((d) => d.profile.linkedStructureKeys)
        .filter((k) => Boolean(CLINICAL_PROFILE_BY_KEY[k]))
    )
  );

  return {
    hasRedFlag,
    redFlagLabels,
    compartmentSummary,
    radicularSummary,
    differentials,
    workingDiagnosisText,
    uncertaintyNotes,
    highlightedStructures,
  };
}

/**
 * M09.2: Fu's Subcutaneous Needling Affected Muscle Locator
 * Ranks candidate affected muscles by symptom query & optional body region.
 */
export function rankFuAffectedMuscles(
  query: string,
  region: BodyRegion | 'all' = 'all'
): Array<{ record: FuAffectedMuscleRecord; score: number; matchedKeywords: string[] }> {
  const q = query.trim().toLowerCase();
  const tokens = q.split(/[\s,，、/]+/).filter(Boolean);

  return FU_AFFECTED_MUSCLES.filter((rec) => region === 'all' || rec.region === region)
    .map((record) => {
      if (tokens.length === 0) {
        return { record, score: 50, matchedKeywords: record.symptomTags.slice(0, 2) };
      }

      let score = 0;
      const matchedKeywords: string[] = [];

      const searchHaystack = [
        record.name,
        ...record.symptomTags,
        ...record.provokingActions,
        record.palpationFeature,
        record.functionalCheck,
      ]
        .join(' ')
        .toLowerCase();

      for (const token of tokens) {
        for (const tag of record.symptomTags) {
          if (tag.toLowerCase().includes(token) || token.includes(tag.toLowerCase())) {
            score += 30;
            if (!matchedKeywords.includes(tag)) matchedKeywords.push(tag);
          }
        }
        for (const act of record.provokingActions) {
          if (act.toLowerCase().includes(token) || token.includes(act.toLowerCase())) {
            score += 24;
            if (!matchedKeywords.includes(act)) matchedKeywords.push(act);
          }
        }
        if (record.name.toLowerCase().includes(token)) {
          score += 28;
        } else if (searchHaystack.includes(token)) {
          score += 12;
        }
      }

      return { record, score, matchedKeywords };
    })
    .filter((item) => tokens.length === 0 || item.score > 0)
    .sort((a, b) => b.score - a.score);
}

/**
 * M09.6: Compute Fu's outcome improvement metrics (NRS drop & ROM gain).
 */
export function computeFuOutcomeDelta(entry: Pick<FuOutcomeEntry, 'nrsBefore' | 'nrsAfter' | 'romBeforeDeg' | 'romAfterDeg'>) {
  const nrsDelta = entry.nrsBefore - entry.nrsAfter;
  const nrsReductionPct =
    entry.nrsBefore > 0 ? Math.round((nrsDelta / entry.nrsBefore) * 100) : 0;
  const romGainDeg = entry.romAfterDeg - entry.romBeforeDeg;
  return {
    nrsDelta,
    nrsReductionPct,
    romGainDeg,
    clinicallyMeaningfulPainDrop: nrsDelta >= 2 || nrsReductionPct >= 30,
  };
}

/**
 * Unified Structure Graph v3.0 cross-links:
 * Given any 3D structureKey, collects all linked M02 motions, M03 dermatomes,
 * M04 physical exams, M07 imaging cases, and M09 Fu's affected muscles & RAPs.
 */
export function buildUnifiedStructureV3Links(structureKey: string) {
  const motions = JOINT_MOTIONS_V3.filter(
    (m) =>
      m.agonistKeys.includes(structureKey) ||
      m.antagonistKeys.includes(structureKey) ||
      m.synergistKeys.includes(structureKey)
  );
  const dermatomes = DERMATOME_MYOTOMES.filter((d) => d.structureKey === structureKey);
  const exams = PHYSICAL_EXAMS_V3.filter((e) => e.targetStructureKeys.includes(structureKey));
  const imaging = IMAGING_CASES_V3.filter(
    (img) =>
      img.linkedStructureKeys.includes(structureKey) ||
      img.annotations.some((a) => a.structureKey === structureKey)
  );
  const fuMuscles = FU_AFFECTED_MUSCLES.filter((fm) => fm.structureKey === structureKey);
  const fuRaps = FU_RAP_PROTOCOLS.filter((rap) => rap.structureKey === structureKey);

  return {
    motions,
    dermatomes,
    exams,
    imaging,
    fuMuscles,
    fuRaps,
  };
}
