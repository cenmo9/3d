import { CLINICAL_PROFILE_BY_KEY } from '../data/anatomyCatalog';
import {
  CASE_STATUS_ZH,
  OUTCOME_CLASSIFICATION_ZH,
  TREATMENT_METHODS_LIBRARY,
} from '../data/decisionRulesData';
import type {
  ClinicalCaseRecord,
  DecisionRule,
  DecisionSnapshot,
  ImagingMatchResult,
  OutcomeTrendEvaluation,
  RuleConditionGroup,
  RuleConditionLeaf,
  RuleExecutionLog,
  RulePriority,
  SafetyEvaluationResult,
} from '../types/decisionEngine';

// =============================================================================
// M11 PURE BUSINESS ENGINE (Shared identically by React Frontend & Express API)
// =============================================================================

const PRIORITY_ORDER: Record<RulePriority, number> = {
  P0: 0,
  P1: 1,
  P2: 2,
  P3: 3,
  P4: 4,
  P5: 5,
};

export interface ClinicalEvaluationFacts {
  red_flags: string[];
  pain_zone_ids: string[];
  pain_qualities: string[];
  nrs_pain: number;
  suspected_roots: string[];
  suspected_nerves: string[];
  sensory_abnormal_area: string;
  positive_tests: string[];
  palpation_count: number;
  palpation_reproduces_symptom: boolean;
  joint_stability_assessed: boolean;
  imaging_count: number;
  has_multilevel_imaging: boolean;
  selected_methods: string[];
  zheng_informed_consent_missing: boolean;
  consecutive_no_change_count: number;
  has_worsening_or_adverse: boolean;
}

export function extractCaseFacts(record: ClinicalCaseRecord): ClinicalEvaluationFacts {
  const positiveTests = record.examination.provocationTests
    .filter((t) => t.status === 'positive')
    .map((t) => `${t.id}:${t.name}`);

  const selectedMethods = [
    ...(record.treatmentPlan.song.applicable ? record.treatmentPlan.song.selectedMethodCodes : []),
    ...(record.treatmentPlan.zheng.applicable ? record.treatmentPlan.zheng.selectedMethodCodes : []),
    ...(record.treatmentPlan.gu.applicable ? ['MTH_CORE_GLUTE_REHAB'] : []),
  ];

  const outcomeEval = evaluateOutcomeAndRevisionAlert(record);

  return {
    red_flags: record.history.redFlags,
    pain_zone_ids: record.history.painZoneIds,
    pain_qualities: record.history.painQualities,
    nrs_pain: record.history.nrsPain,
    suspected_roots: record.examination.neuroAssessment.suspectedRoots,
    suspected_nerves: record.examination.neuroAssessment.suspectedPeripheralNerves,
    sensory_abnormal_area: record.history.sensoryAbnormalArea,
    positive_tests: positiveTests,
    palpation_count: record.examination.palpationRecords.length,
    palpation_reproduces_symptom: record.examination.palpationRecords.some(
      (p) => p.reproducesFamiliarSymptom,
    ),
    joint_stability_assessed: record.examination.jointAssessment.stabilityAssessed,
    imaging_count: record.imaging.length,
    has_multilevel_imaging: record.imaging.some((img) => img.multilevelAbnormality),
    selected_methods: selectedMethods,
    zheng_informed_consent_missing:
      record.treatmentPlan.zheng.applicable &&
      !record.treatmentPlan.zheng.preCheckConfirmed.informedConsent,
    consecutive_no_change_count: outcomeEval.consecutiveNoChangeCount,
    has_worsening_or_adverse: outcomeEval.triggerWorseningSafetyAlert,
  };
}

export function evaluateConditionLeaf(
  facts: Record<string, unknown>,
  leaf: RuleConditionLeaf,
): boolean {
  const actual = facts[leaf.field];
  const expected = leaf.value;

  switch (leaf.operator) {
    case 'exists':
      if (Array.isArray(actual)) return actual.length > 0;
      if (typeof actual === 'string') return actual.trim().length > 0;
      return actual !== undefined && actual !== null;
    case 'not_exists':
      if (Array.isArray(actual)) return actual.length === 0;
      if (typeof actual === 'string') return actual.trim().length === 0;
      return actual === undefined || actual === null;
    case 'equals':
      return actual === expected;
    case 'not_equals':
      return actual !== expected;
    case 'contains':
      if (Array.isArray(actual)) {
        return actual.some((item) =>
          typeof item === 'string' && typeof expected === 'string'
            ? item.includes(expected)
            : item === expected,
        );
      }
      if (typeof actual === 'string' && typeof expected === 'string') {
        return actual.includes(expected);
      }
      return false;
    case 'not_contains':
      if (Array.isArray(actual)) {
        return !actual.some((item) =>
          typeof item === 'string' && typeof expected === 'string'
            ? item.includes(expected)
            : item === expected,
        );
      }
      if (typeof actual === 'string' && typeof expected === 'string') {
        return !actual.includes(expected);
      }
      return true;
    case 'gte':
      return typeof actual === 'number' && typeof expected === 'number' && actual >= expected;
    case 'lte':
      return typeof actual === 'number' && typeof expected === 'number' && actual <= expected;
    default:
      return false;
  }
}

export function evaluateConditionGroup(
  facts: Record<string, unknown>,
  group: RuleConditionGroup,
): boolean {
  const allOk =
    !group.all ||
    group.all.length === 0 ||
    group.all.every((leaf) => evaluateConditionLeaf(facts, leaf));
  const anyOk =
    !group.any ||
    group.any.length === 0 ||
    group.any.some((leaf) => evaluateConditionLeaf(facts, leaf));
  const notOk =
    !group.not ||
    group.not.length === 0 ||
    group.not.every((leaf) => !evaluateConditionLeaf(facts, leaf));

  return allOk && anyOk && notOk;
}

/**
 * Evaluates all enabled & non-deprecated rules in strict P0 -> P5 order.
 * Detects rule conflicts (e.g., same procedure simultaneously recommended & blocked).
 */
export function evaluateDecisionRules(
  record: ClinicalCaseRecord,
  rules: DecisionRule[],
): {
  logs: RuleExecutionLog[];
  triggeredLogs: RuleExecutionLog[];
  conflicts: string[];
} {
  const facts = extractCaseFacts(record) as unknown as Record<string, unknown>;
  const sortedRules = [...rules]
    .filter((r) => r.enabled && r.status !== 'deprecated')
    .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);

  const logs: RuleExecutionLog[] = sortedRules.map((rule) => {
    const triggered = evaluateConditionGroup(facts, rule.conditions);
    return {
      rule_code: rule.rule_code,
      rule_name: rule.rule_name,
      rule_category: rule.rule_category,
      priority: rule.priority,
      version: rule.version,
      triggered,
      result_type: rule.result.type,
      message: rule.result.message,
      action: rule.result.action,
      affected_procedures: rule.affected_procedures ?? [],
      limitations: rule.limitations,
      sources: rule.source,
    };
  });

  const triggeredLogs = logs.filter((l) => l.triggered);

  // Detect conflicts between P0/P1 safety blocks and P4 treatment considerations
  const blockedProcSet = new Set(
    triggeredLogs
      .filter((l) => l.priority === 'P0' || l.priority === 'P1')
      .flatMap((l) => l.affected_procedures),
  );
  const conflicts: string[] = [];
  const selectedMethods = extractCaseFacts(record).selected_methods;
  selectedMethods.forEach((code) => {
    if (blockedProcSet.has(code)) {
      const m = TREATMENT_METHODS_LIBRARY.find((item) => item.code === code);
      conflicts.push(
        `规则冲突：已选治疗项「${m?.name ?? code}」被高优先级安全规则阻断（P0/P1 优先于常规治疗计划）。`,
      );
    }
  });

  return { logs, triggeredLogs, conflicts };
}

/**
 * Independent Safety Risk Control Engine (Runs identically on client AND server).
 */
export function evaluateSafetyGate(
  record: ClinicalCaseRecord,
  rules: DecisionRule[],
): SafetyEvaluationResult {
  const { triggeredLogs, conflicts } = evaluateDecisionRules(record, rules);

  const p0UrgentAlerts = triggeredLogs.filter((l) => l.priority === 'P0');
  const p1Contraindications = triggeredLogs.filter((l) => l.priority === 'P1');
  const p2MissingInfoBlocks = triggeredLogs.filter((l) => l.priority === 'P2');
  const p3RelativeWarnings = triggeredLogs.filter(
    (l) => l.result_type === 'relative_risk' || l.result_type === 'reassessment_trigger',
  );

  // Also escalate if any latest session reported worsening or new red flag
  const latestSession = record.sessions[record.sessions.length - 1];
  const sessionEscalated = Boolean(
    latestSession &&
      (latestSession.newRedFlagDetected ||
        latestSession.classification === 'worsening' ||
        latestSession.classification === 'adverse_event'),
  );

  const blockedProcedures: SafetyEvaluationResult['blockedProcedures'] = [];
  const selectedMethods = new Set(extractCaseFacts(record).selected_methods);

  [...p0UrgentAlerts, ...p1Contraindications].forEach((log) => {
    log.affected_procedures.forEach((procCode) => {
      if (selectedMethods.has(procCode) || log.priority === 'P0') {
        if (!blockedProcedures.some((b) => b.procedureCode === procCode && b.ruleCode === log.rule_code)) {
          blockedProcedures.push({
            procedureCode: procCode,
            ruleCode: log.rule_code,
            reason: log.message,
            evidenceSource: log.sources.map((s) => s.title).join('；') || '经审核临床安全规则',
          });
        }
      }
    });
  });

  const requiresUrgentReferral = p0UrgentAlerts.length > 0 || sessionEscalated;
  const hasSelectedBlockedProcedure = blockedProcedures.some((b) =>
    selectedMethods.has(b.procedureCode),
  );
  const canProceedRoutineTreatment =
    !requiresUrgentReferral && !hasSelectedBlockedProcedure && p2MissingInfoBlocks.length === 0;

  return {
    canProceedRoutineTreatment,
    requiresUrgentReferral,
    blockedProcedures,
    p0UrgentAlerts,
    p1Contraindications,
    p2MissingInfoBlocks,
    p3RelativeWarnings,
    ruleConflicts: conflicts,
    evaluatedAt: new Date().toISOString().slice(0, 19).replace('T', ' '),
  };
}

/**
 * Step 3 Clinical-Imaging Concordance Engine (Cases A / B / C / D).
 */
export function evaluateImagingClinicalMatch(record: ClinicalCaseRecord): ImagingMatchResult {
  if (record.imaging.length === 0) {
    return {
      category: 'not_performed',
      label: '尚未录入影像资料',
      summary: '当前病例暂无影像学检查记录，建议依据红旗征、神经缺损程度与拟行操作风险决定是否补做 X 线 / CT / MRI / 肌骨超声。',
      warnings: ['高风险侵入性操作或疑诊结构不稳前必须补充影像验证。'],
      nextSteps: ['在「影像定安全」中录入影像报告与对应解剖结构'],
    };
  }

  const latest = record.imaging[0];
  const hasStrongClinicalSigns =
    record.history.nrsPain >= 5 ||
    record.examination.provocationTests.some((t) => t.status === 'positive');

  if (latest.multilevelAbnormality) {
    return {
      category: 'D_multilevel',
      label: '情况 D · 多节段影像异常（需逐节段临床验证）',
      summary: `影像涉及多节段（${latest.involvedSegments.join('、') || '多节段'}），禁止直接将影像最重节段自动认定为责任病灶。`,
      warnings: [
        '无症状退变节段常与真正责任结构并存，须逐一核对症状侧别、皮节/肌节与触诊复现。',
        latest.safetyAlertNotes || '操作前请核对邻近脊髓/硬膜囊/血管安全边界。',
      ],
      nextSteps: [
        '分别记录各节段与体征的匹配度，标记责任节段尚不明确之处',
        '结合短期安全干预后的复测反应动态验证责任结构',
      ],
    };
  }

  if (latest.sideConsistentWithSymptoms && latest.segmentConsistentWithSigns) {
    return {
      category: 'A_match',
      label: '情况 A · 临床与影像匹配',
      summary: '影像所示病变侧别、解剖节段与当前症状分布及查体体征具有较高一致性，具备临床相关性（仍须由医生综合判断）。',
      warnings: latest.safetyAlertNotes ? [latest.safetyAlertNotes] : [],
      nextSteps: ['结合临床综合判断明确主要与次要责任结构', '遵循影像所示危险解剖边界制定安全治疗方案'],
    };
  }

  if (!latest.sideConsistentWithSymptoms || !latest.segmentConsistentWithSigns) {
    if (latest.keyFindings.length > 0) {
      return {
        category: 'B_incidental',
        label: '情况 B · 影像异常但临床不匹配（警惕偶然发现）',
        summary: '影像检出结构异常，但与当前症状侧别或神经/查体节段不一致，高度警惕假阳性偶然影像发现。',
        warnings: [
          '不应仅凭影像报告确定责任病灶或决定侵入性治疗。',
          '请重新核对症状左右侧、神经根节段及关节外肌筋膜/周围神经卡压来源。',
        ],
        nextSteps: ['复查体格检查与触诊三步验证', '排查关节外软组织或周围神经通道来源'],
      };
    }
  }

  return {
    category: 'C_imaging_negative',
    label: '情况 C · 临床表现明显但影像不典型',
    summary: hasStrongClinicalSigns
      ? '临床疼痛与功能受限明确但当前影像未见典型责任病灶，提示需重点排查软组织/肌筋膜源性、周围神经通道或早期功能性病变。'
      : '影像未见明显器质性异常，建议结合动态查体持续随访。',
    warnings: ['核对影像拍摄范围、检查时间及体位局限性（静态平卧 MRI 易漏检动态负荷诱发问题）。'],
    nextSteps: ['强化触诊三步验证与周围神经通道排查', '如出现进行性神经体征须进一步专科复核'],
  };
}

/**
 * Outcome Feedback & Two-Consecutive-No-Change Alert Engine (Section 10).
 */
export function evaluateOutcomeAndRevisionAlert(
  record: ClinicalCaseRecord,
): OutcomeTrendEvaluation {
  if (record.sessions.length === 0) {
    return {
      latestClassification: null,
      nrsDeltaFromBaseline: null,
      romDeltaFromBaseline: null,
      consecutiveNoChangeCount: 0,
      triggerTwoNoChangeAlert: false,
      triggerWorseningSafetyAlert: false,
      alertMessage: null,
    };
  }

  const latest = record.sessions[record.sessions.length - 1];
  const nrsDeltaFromBaseline = latest.postNrs - record.baseline.nrsPain;
  const romDeltaFromBaseline = latest.postRomDeg - record.baseline.romDeg;

  // Count trailing consecutive no_change / worsening sessions
  let consecutiveNoChangeCount = 0;
  for (let i = record.sessions.length - 1; i >= 0; i -= 1) {
    const cls = record.sessions[i].classification;
    if (cls === 'no_change' || cls === 'worsening') {
      consecutiveNoChangeCount += 1;
    } else {
      break;
    }
  }

  const triggerWorseningSafetyAlert =
    latest.classification === 'worsening' ||
    latest.classification === 'adverse_event' ||
    latest.newRedFlagDetected;

  const triggerTwoNoChangeAlert = consecutiveNoChangeCount >= 2;

  let alertMessage: string | null = null;
  if (triggerWorseningSafetyAlert) {
    alertMessage =
      '【安全升级】最新一次治疗后出现症状恶化、不良事件或新发危险征象，请立即暂停原方案并转入安全复核/重新评估。';
  } else if (triggerTwoNoChangeAlert) {
    alertMessage = `【两次无效复核提醒】已连续 ${consecutiveNoChangeCount} 次治疗未达预设改善目标，建议启动重新定位诊断与诊断错误复盘（核查是否遗漏查体或过度依赖影像）。`;
  } else if (latest.classification === 'partial_improvement') {
    alertMessage =
      '当前为部分改善：建议排查残留软组织靶点、协同/拮抗代偿链或未覆盖的混合病因。';
  }

  return {
    latestClassification: latest.classification,
    nrsDeltaFromBaseline,
    romDeltaFromBaseline,
    consecutiveNoChangeCount,
    triggerTwoNoChangeAlert,
    triggerWorseningSafetyAlert,
    alertMessage,
  };
}

/**
 * Collects all 3D anatomical structure keys, nerve IDs, and landmark IDs relevant to an M11 case
 * so the central 3D viewer highlights the live case workspace accurately.
 */
export function collectCase3DLinks(record: ClinicalCaseRecord): {
  structureKeys: string[];
  nerveIds: string[];
  landmarkIds: string[];
} {
  const structures = new Set<string>();
  const nerves = new Set<string>();
  const landmarks = new Set<string>();

  record.diagnosis.structureLayer.forEach((k) => structures.add(k));
  record.diagnosis.candidates.forEach((c) => {
    if (c.status !== 'excluded') {
      c.structureKeys.forEach((k) => structures.add(k));
      c.nerveIds.forEach((n) => nerves.add(n));
    }
  });
  record.examination.palpationRecords.forEach((p) => structures.add(p.structureKey));
  record.examination.neuroAssessment.suspectedPeripheralNerves.forEach((n) => nerves.add(n));
  record.imaging.forEach((img) => {
    img.linkedStructureKeys.forEach((k) => structures.add(k));
    img.linkedNerveIds.forEach((n) => nerves.add(n));
    img.linkedLandmarkIds.forEach((l) => landmarks.add(l));
  });
  if (record.treatmentPlan.song.applicable) {
    record.treatmentPlan.song.targetStructureKeys.forEach((k) => structures.add(k));
  }

  return {
    structureKeys: Array.from(structures).filter((k) => Boolean(CLINICAL_PROFILE_BY_KEY[k])),
    nerveIds: Array.from(nerves),
    landmarkIds: Array.from(landmarks),
  };
}

/**
 * Builds an immutable Decision Snapshot whenever a clinician confirms a diagnosis or treatment plan.
 */
export function createDecisionSnapshot(
  record: ClinicalCaseRecord,
  rules: DecisionRule[],
  trigger: DecisionSnapshot['trigger'],
  clinicianRationale: string,
): DecisionSnapshot {
  const { triggeredLogs } = evaluateDecisionRules(record, rules);
  const imagingMatch = evaluateImagingClinicalMatch(record);

  const methodNames = [
    ...(record.treatmentPlan.song.applicable ? record.treatmentPlan.song.selectedMethodCodes : []),
    ...(record.treatmentPlan.zheng.applicable ? record.treatmentPlan.zheng.selectedMethodCodes : []),
  ]
    .map((code) => TREATMENT_METHODS_LIBRARY.find((m) => m.code === code)?.name ?? code)
    .join('、');

  return {
    id: `SNAP-${Date.now()}`,
    createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    trigger,
    caseStatus: record.caseStatus,
    ruleVersionsUsed: triggeredLogs.map((l) => `${l.rule_code}@${l.version}`),
    historySummary: `${record.history.primaryLocation}（NRS ${record.history.nrsPain}/10，${record.history.durationText}），红旗征 ${record.history.redFlags.length} 项。`,
    examSummary: `触诊 ${record.examination.palpationRecords.length} 项，阳性诱发试验 ${record.examination.provocationTests.filter((t) => t.status === 'positive').length} 项，神经定位假设：${record.examination.neuroAssessment.hypothesisType}。`,
    imagingMatchSummary: `${imagingMatch.label} — ${imagingMatch.summary}`,
    confirmedDiagnoses: record.diagnosis.candidates
      .filter((c) => c.status !== 'excluded')
      .map((c) => `${c.name}（${c.status}）`),
    treatmentSummary: `辨：${record.treatmentPlan.bian.acuity}；松/正：${methodNames || '暂未选定'}；固：${record.treatmentPlan.gu.prescriptions.length} 项运动处方。`,
    clinicianRationale: clinicianRationale.trim() || '医生已综合三步定位证据与安全复核后确认当前决策。',
  };
}

/**
 * Generates a complete, auditable Markdown clinical case report (MVP Requirement #20).
 */
export function exportCaseReportMarkdown(
  record: ClinicalCaseRecord,
  rules: DecisionRule[],
): string {
  const safety = evaluateSafetyGate(record, rules);
  const imagingMatch = evaluateImagingClinicalMatch(record);
  const outcomeEval = evaluateOutcomeAndRevisionAlert(record);
  const { triggeredLogs } = evaluateDecisionRules(record, rules);

  const lines: string[] = [
    `# Anatomy3D v3.0 · 临床诊疗决策报告`,
    ``,
    `- **病例编号**：${record.caseCode}（去标识化编码：${record.patientCode}）`,
    `- **病例标题**：${record.caseTitle}`,
    `- **建档日期**：${record.caseDate}`,
    `- **当前病例状态**：${CASE_STATUS_ZH[record.caseStatus]} (\`${record.caseStatus}\`)`,
    ``,
    `## 一、第一步：问诊定方向`,
    `- **主要痛区**：${record.history.primaryLocation}（最痛点：${record.history.worstPoint}）`,
    `- **病程与疼痛评分**：${record.history.durationText} · NRS ${record.history.nrsPain}/10`,
    `- **疼痛性质**：${record.history.painQualities.join('、') || '未勾选'}`,
    `- **传播路径**：${record.history.propagation.origin} → ${record.history.propagation.direction} → ${record.history.propagation.endpoint}`,
    `- **红旗征初筛**：${record.history.redFlags.length > 0 ? record.history.redFlags.join('、') : '未见红旗征'}`,
    ``,
    `## 二、第二步：查体定靶点（一看二摸三按四叩五量）`,
    `- **一看（观察）**：${record.examination.inspectionNotes}`,
    `- **二摸（结构化触诊三步验证）**：`,
    ...record.examination.palpationRecords.map(
      (p) =>
        `  - ${p.structureLabel} (\`${p.structureKey}\`) · 压痛 ${p.tendernessGrade}/3 · 张力：${p.tissueTension} · 复现症状：${p.reproducesFamiliarSymptom ? '是' : '否'} · 结论：${p.verificationLevel}`,
    ),
    `- **三按（诱发试验）**：`,
    ...record.examination.provocationTests.map(
      (t) => `  - ${t.name}：${t.status === 'positive' ? '阳性 (+)' : t.status === 'negative' ? '阴性 (-)' : '未查'}`,
    ),
    `- **四叩（叩诊）**：${record.examination.percussionNotes}`,
    `- **五量（客观测量）**：`,
    ...record.examination.measurements.map(
      (m) => `  - ${m.name} (${m.side})：${m.value}${m.unit}（参考：${m.normalRef}）`,
    ),
    ``,
    `## 三、第三步：影像定安全与临床匹配`,
    `- **匹配评估**：${imagingMatch.label}`,
    `- **评估结论**：${imagingMatch.summary}`,
    ...record.imaging.map(
      (img) => `  - [${img.modality} · ${img.examDate}] ${img.bodyRegion}：${img.clinicianInterpretation}`,
    ),
    ``,
    `## 四、临床综合判断（五层诊断 + 证据三栏）`,
    `- **症状层**：${record.diagnosis.symptomLayer}`,
    `- **功能层**：${record.diagnosis.functionLayer}`,
    `- **结构层**：${record.diagnosis.structureLayer.map((k) => CLINICAL_PROFILE_BY_KEY[k]?.zhName ?? k).join('、')}`,
    `- **病理层**：${record.diagnosis.pathologyLayer}`,
    `- **工作诊断**：${record.diagnosis.diseaseLayer}`,
    `- **不确定性说明**：${record.diagnosis.uncertaintyStatement}`,
    ``,
    `## 五、筋伤四法治疗方案（辨 · 松 · 正 · 固）`,
    `- **辨**：${record.treatmentPlan.bian.acuity} · 组织层次：${record.treatmentPlan.bian.tissueLayers.join('、')} · 目标：${record.treatmentPlan.bian.treatmentGoals}`,
    `- **松**：${record.treatmentPlan.song.applicable ? record.treatmentPlan.song.selectedMethodCodes.join('、') : `不适用（${record.treatmentPlan.song.notApplicableReason}）`} · ${record.treatmentPlan.song.planNotes}`,
    `- **正**：${record.treatmentPlan.zheng.applicable ? record.treatmentPlan.zheng.selectedMethodCodes.join('、') : `不适用（${record.treatmentPlan.zheng.notApplicableReason}）`} · ${record.treatmentPlan.zheng.jointIssueSummary}`,
    `- **固**：${record.treatmentPlan.gu.applicable ? record.treatmentPlan.gu.prescriptions.map((r) => `${r.name}(${r.dosage})`).join('；') : `不适用（${record.treatmentPlan.gu.notApplicableReason}）`}`,
    ``,
    `## 六、安全风控与命中规则溯源`,
    `- **安全门控结论**：${safety.requiresUrgentReferral ? '【P0 紧急阻断 · 需转诊】' : safety.canProceedRoutineTreatment ? '通过（可进入医生审核执行）' : '存在阻断或缺失项（暂停放行）'}`,
    ...triggeredLogs.map(
      (l) =>
        `- [${l.priority}] \`${l.rule_code}@${l.version}\` ${l.rule_name}：${l.message}（来源：${l.sources.map((s) => s.title).join('；')}）`,
    ),
    ``,
    `## 七、疗效随访与诊断修正历史`,
    `- **基线**：NRS ${record.baseline.nrsPain}/10 · ${record.baseline.romLabel} ${record.baseline.romDeg}° · ${record.baseline.standardizedScale}`,
    ...record.sessions.map(
      (s) =>
        `- 第 ${s.sessionNo} 次 (${s.date})：NRS ${s.preNrs}→${s.postNrs} · ROM ${s.preRomDeg}°→${s.postRomDeg}° · 评价：${OUTCOME_CLASSIFICATION_ZH[s.classification]} · 不良事件：${s.adverseEvent}`,
    ),
    outcomeEval.alertMessage ? `- **闭环预警**：${outcomeEval.alertMessage}` : '',
    `- **已保存不可变决策快照**：${record.snapshots.length} 份`,
    `- **诊断修改历史**：${record.diagnosis.revisions.length} 条`,
    `- **诊断错误复盘记录**：${record.retrospectives.length} 条`,
    ``,
    `> 免责声明：本报告仅供医学学习、临床思路沉淀与病例随访管理；任何侵入性操作与浮针参数均须遵循经审核的专业规范，严禁由 AI 自动推算或替代执业医师决策。`,
  ];

  return lines.filter(Boolean).join('\n');
}
