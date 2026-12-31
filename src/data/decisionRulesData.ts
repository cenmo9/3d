import type {
  CaseStatus,
  ClinicalCaseRecord,
  ClinicalPathwayStep,
  DecisionRule,
  OutcomeClassification,
  PainQuality,
  TreatmentMethodDefinition,
} from '../types/decisionEngine';

// =============================================================================
// 1. DECOUPLED CLINICAL PATHWAY (Separated from Rule Engine)
// =============================================================================
export const CLINICAL_PATHWAY_STEPS: ClinicalPathwayStep[] = [
  {
    id: 'overview',
    stepOrder: 1,
    title: '病例总览与状态管理',
    shortLabel: '总览',
    goal: '查看患者去标识化基础档案、疼痛分布、14 态流转状态与历次诊疗时间轴。',
    requiredBeforeNext: ['确认主诉与危险征象初筛状态'],
  },
  {
    id: 'three_step',
    stepOrder: 2,
    title: '三步定位诊断（问诊→查体→影像）',
    shortLabel: '三步定位',
    goal: '通过问诊定方向、查体定靶点（一看二摸三按四叩五量）、影像定安全与临床匹配验证。',
    requiredBeforeNext: ['完成危险征象筛查', '完成至少 1 项触诊或诱发试验'],
  },
  {
    id: 'diagnosis',
    stepOrder: 3,
    title: '临床综合判断与决策快照',
    shortLabel: '综合判断',
    goal: '建立五层诊断模型与支持/反对/缺失证据三栏，由医生确认/保留不确定性并保存不可变快照。',
    requiredBeforeNext: ['记录主要工作诊断或明确不确定性声明'],
  },
  {
    id: 'four_methods',
    stepOrder: 4,
    title: '筋伤四法治疗决策（辨松正固）',
    shortLabel: '辨松正固',
    goal: '依据病性、组织层次与阶段制定辨/松/正/固个体化方案，不适用环节须注明原因。',
    requiredBeforeNext: ['完成治疗前安全复核'],
  },
  {
    id: 'safety_rules',
    stepOrder: 5,
    title: '安全风险控制与规则审计',
    shortLabel: '安全规则',
    goal: '服务端复核 P0 危险征象、P1 操作禁忌与 P2 信息缺失，查看规则来源版本与执行日志。',
    requiredBeforeNext: ['医生签署安全复核且无 P0/P1 阻断项'],
  },
  {
    id: 'followup_retro',
    stepOrder: 6,
    title: '疗效随访、无效预警与错误复盘',
    shortLabel: '疗效复盘',
    goal: '对比基线与历次治疗 NRS/ROM 变化，触发连续两次无效预警并沉淀诊断错误复盘。',
    requiredBeforeNext: [],
  },
  {
    id: 'architecture_specs',
    stepOrder: 7,
    title: '第一阶段架构交付基线（SQL / ER / Schema / API）',
    shortLabel: '架构基线',
    goal: '查阅并一键导出 MySQL 8 完整建表 SQL、ER 实体图、规则 JSON Schema 与 REST API 规范。',
    requiredBeforeNext: [],
  },
];

export const CASE_STATUS_ZH: Record<CaseStatus, string> = {
  created: '已建立病例',
  screening: '危险征象筛查',
  history_collecting: '问诊采集中',
  examination_pending: '等待查体',
  imaging_pending: '等待影像评估',
  diagnostic_review: '综合诊断判断',
  diagnosis_uncertain: '诊断尚不明确',
  treatment_planning: '治疗方案制定',
  safety_review: '治疗前安全审核',
  treating: '治疗执行中',
  follow_up: '疗效随访',
  reassessment: '重新定位评估',
  completed: '本阶段结束',
  referred: '已转诊/专科评估',
};

export const OUTCOME_CLASSIFICATION_ZH: Record<OutcomeClassification, string> = {
  marked_improvement: '明显改善',
  partial_improvement: '部分改善',
  no_change: '无明显变化',
  worsening: '症状恶化',
  adverse_event: '出现不良事件',
  not_evaluable: '目前无法评价',
};

export const PAIN_QUALITIES_LIST: PainQuality[] = [
  '酸痛',
  '胀痛',
  '刺痛',
  '灼痛',
  '电击样痛',
  '放射痛',
  '麻木',
  '感觉减退',
  '紧绷感',
  '无力感',
  '活动受限',
];

export const RED_FLAG_OPTIONS: Array<{ id: string; label: string; detail: string }> = [
  {
    id: 'RF_CAUDA_EQUINA',
    label: '新发排尿/排便功能障碍或会阴鞍区麻木',
    detail: '高度警惕马尾综合征（紧急神经外科/骨科急诊评估指征）',
  },
  {
    id: 'RF_PROGRESSIVE_MOTOR',
    label: '进行性或严重下肢肌力下降（如足下垂）',
    detail: '提示神经根或脊髓严重受压进展，需立即暂停常规手法与针刺',
  },
  {
    id: 'RF_MYELOPATHY',
    label: '脊髓受压表现（踩棉感、步态不稳、双侧病理征）',
    detail: '需结合颈/胸椎影像与神经系统查体综合排查，严禁盲目旋转复位',
  },
  {
    id: 'RF_FEVER_INFECTION',
    label: '发热、寒战、感染风险或局部红肿化脓',
    detail: '警惕化脓性脊柱炎、硬膜外脓肿或深部软组织感染',
  },
  {
    id: 'RF_MAJOR_TRAUMA',
    label: '重大外伤或高能量跌落史（疑似骨折/脱位）',
    detail: '须先行影像排除骨折及脊柱不稳',
  },
  {
    id: 'RF_MALIGNANCY',
    label: '肿瘤病史、夜间持续静息痛或不明原因消瘦',
    detail: '优先排查骨转移或腹膜后/盆腔脏器病变',
  },
  {
    id: 'RF_FRACTURE_RISK',
    label: '重度骨质疏松或长期糖皮质激素使用史',
    detail: '高危压缩骨折风险，禁忌暴力正骨/高冲击手法',
  },
];

// =============================================================================
// 2. UNIFIED TREATMENT METHODS LIBRARY (辨松正固)
// =============================================================================
export const TREATMENT_METHODS_LIBRARY: TreatmentMethodDefinition[] = [
  {
    code: 'MTH_FUZHEN',
    name: '浮针疗法（联动 M09 患肌与 RAP）',
    stage: 'song',
    targetTissue: '皮下疏松结缔组织（对应患肌相关区）',
    indications: '静息放松位触及紧僵硬患肌且排除红旗征与局部感染/凝血禁忌',
    contraindications: '红旗征未排除、局部皮肤感染/破溃、严重凝血障碍、疑似 DVT',
    riskLevel: 'moderate',
    qualificationRequired: '具备执业资质并完成经审核浮针规范培训',
    standardSource: '《浮针医学纲要》经审核操作规范（严禁 AI 推算进针深度/角度/扫散范围）',
    requiresFuStandardNote: true,
  },
  {
    code: 'MTH_MANUAL_SOFT',
    name: '软组织手法松解 / 肌筋膜释放',
    stage: 'song',
    targetTissue: '肌腹、浅深筋膜及肌间结缔组织',
    indications: '肌筋膜高张力、激痛点牵涉痛、代偿性肌肉紧缩',
    contraindications: '急性骨折、局部感染、血管血栓/DVT、急性严重神经根水肿期重手法',
    riskLevel: 'low',
    qualificationRequired: '临床医师 / 康复治疗师',
    standardSource: '骨伤与物理治疗肌筋膜手法临床指南',
  },
  {
    code: 'MTH_ACUPUNCTURE',
    name: '常规针刺（解剖安全分层控制）',
    stage: 'song',
    targetTissue: '经穴局部筋膜与肌肉浅中层',
    indications: '经筋痹痛、慢性肌筋膜疼痛辅助镇痛',
    contraindications: '严重凝血功能障碍、局部感染、胸背肺尖区深刺',
    riskLevel: 'moderate',
    qualificationRequired: '具备中医/针灸执业医师资格',
    standardSource: '《针灸学》及局部解剖安全操作规范',
  },
  {
    code: 'MTH_INVASIVE_NEEDLE_KNIFE',
    name: '小针刀 / 刃针（高风险侵入性专项管控）',
    stage: 'song',
    targetTissue: '顽固性瘢痕粘连或增厚腱鞘/筋膜',
    indications: '经规范保守治疗无效且影像与解剖定位极为明确的局限性粘连',
    contraindications: '红旗征、凝血障碍、感染、影像未明确深层结构、脊柱不稳定或神经干紧邻区盲操作',
    riskLevel: 'high_invasive',
    qualificationRequired: '具备相应侵入性操作资质与不良事件应急预案',
    standardSource: '国家及行业侵入性微创操作安全规范（须单独知情同意）',
  },
  {
    code: 'MTH_JOINT_MOBILIZATION',
    name: '温和关节松动术（Maitland I–III 级）',
    stage: 'zheng',
    targetTissue: '关节囊与小关节滑动面',
    indications: '关节活动受限、无不稳及骨折禁忌的机械性僵硬',
    contraindications: '脊柱骨折、重度骨质疏松、马尾综合征、未评估关节稳定性',
    riskLevel: 'moderate',
    qualificationRequired: '临床医师 / 物理治疗师',
    standardSource: 'IFOMPT 关节松动安全框架',
  },
  {
    code: 'MTH_HVLA_MANIPULATION',
    name: '高速低幅整脊/正骨复位（HVLA）',
    stage: 'zheng',
    targetTissue: '脊柱小关节 / 骶髂关节',
    indications: '明确机械性关节交锁且严格排除骨折、骨质疏松、椎动脉及脊髓/神经根严重压迫',
    contraindications: '红旗征、重度骨质疏松/激素史、脊髓受压、未完成关节稳定性评估、急性严重神经根缺失',
    riskLevel: 'high_invasive',
    qualificationRequired: '具备脊柱手法专业资质并完成术前安全核查与知情同意',
    standardSource: 'WHO 手法医学基础安全规范',
  },
  {
    code: 'MTH_MOTOR_CONTROL',
    name: '主动关节控制与定向拉伸',
    stage: 'zheng',
    targetTissue: '关节周围动态稳定肌与运动链',
    indications: '动作模式代偿、屈伸控制失衡、神经滑动受限',
    contraindications: '动作诱发进行性神经缺损加重时须即刻终止',
    riskLevel: 'low',
    qualificationRequired: '临床医师 / 康复治疗师指导',
    standardSource: 'JOSPT 临床运动控制指南',
  },
  {
    code: 'MTH_CORE_GLUTE_REHAB',
    name: '核心抗旋 + 臀中肌稳定运动处方',
    stage: 'gu',
    targetTissue: '腹横肌、多裂肌、臀中肌与后表链',
    indications: '亚急性/慢性期腰痛及反复发作期功能重建',
    contraindications: '急性红旗征未排除前暂停负重训练',
    riskLevel: 'low',
    qualificationRequired: '医生/治疗师处方，患者按停训红线居家执行',
    standardSource: 'NASS / ACP 腰痛康复循证指南',
  },
];

// =============================================================================
// 3. VERSIONED M11 DECISION RULE LIBRARY (P0 -> P5, Source-Traceable)
// =============================================================================
export const DEFAULT_DECISION_RULES: DecisionRule[] = [
  {
    rule_code: 'SAFETY_P0_REDFLAG_001',
    rule_name: '马尾综合征与进行性神经缺损紧急拦截规则',
    rule_category: 'safety_rules',
    priority: 'P0',
    version: '1.0.0',
    status: 'approved',
    enabled: true,
    effective_date: '2026-01-15',
    scope: { body_region: 'lumbar_spine', clinical_context: 'initial_and_pretreatment_screening' },
    conditions: {
      any: [
        { field: 'red_flags', operator: 'contains', value: 'RF_CAUDA_EQUINA' },
        { field: 'red_flags', operator: 'contains', value: 'RF_PROGRESSIVE_MOTOR' },
        { field: 'red_flags', operator: 'contains', value: 'RF_FEVER_INFECTION' },
        { field: 'red_flags', operator: 'contains', value: 'RF_MAJOR_TRAUMA' },
        { field: 'red_flags', operator: 'contains', value: 'RF_MALIGNANCY' },
      ],
    },
    affected_procedures: [
      'MTH_FUZHEN',
      'MTH_MANUAL_SOFT',
      'MTH_ACUPUNCTURE',
      'MTH_INVASIVE_NEEDLE_KNIFE',
      'MTH_JOINT_MOBILIZATION',
      'MTH_HVLA_MANIPULATION',
    ],
    result: {
      type: 'urgent_red_flag',
      target: 'URGENT_REFERRAL',
      message: '命中一级紧急危险征象，必须立即暂停所有常规手法、正骨与侵入性针刺流程。',
      action: '转入急诊或骨科/神经外科专科进一步行 MRI、实验室及系统排查。',
      certainty: 'requires_verification',
    },
    limitations: ['规则命中代表必须优先排查危险病因，最终诊断需由专科检查确认。'],
    source: [
      { title: 'NICE NG59 Low Back Pain and Sciatica Red Flag Guideline', evidence_level: 'Grade A' },
      { title: '中华医学会骨科学分会腰痛红旗征筛查共识', evidence_level: '专家共识' },
    ],
    review: { reviewer: '临床安全审核委员会', review_date: '2026-01-15' },
  },
  {
    rule_code: 'SAFETY_P1_HVLA_CONTRA_002',
    rule_name: '重度骨质疏松/脊髓受压风险禁止高速复位 (HVLA) 规则',
    rule_category: 'safety_rules',
    priority: 'P1',
    version: '1.0.0',
    status: 'approved',
    enabled: true,
    effective_date: '2026-01-15',
    scope: { body_region: 'spine', clinical_context: 'zheng_joint_manipulation_gate' },
    conditions: {
      all: [{ field: 'selected_methods', operator: 'contains', value: 'MTH_HVLA_MANIPULATION' }],
      any: [
        { field: 'red_flags', operator: 'contains', value: 'RF_FRACTURE_RISK' },
        { field: 'red_flags', operator: 'contains', value: 'RF_MYELOPATHY' },
        { field: 'joint_stability_assessed', operator: 'equals', value: false },
      ],
    },
    affected_procedures: ['MTH_HVLA_MANIPULATION'],
    result: {
      type: 'procedure_contraindication',
      target: 'MTH_HVLA_MANIPULATION',
      message: '存在骨折/脊髓风险或尚未完成关节稳定性评估，严格阻止高速低幅正骨复位 (HVLA)；该禁忌不自动扩大至低风险主动运动康复。',
      action: '移除 HVLA 复位方案，改用经评估的温和主动控制训练或完善稳定性评估与影像复核。',
      certainty: 'requires_verification',
    },
    limitations: [
      '禁忌仅针对高速高冲击复位手法，不应一概禁止温和呼吸与安全姿态康复训练。',
    ],
    source: [
      { title: 'WHO Guidelines on Basic Training and Safety in Chiropractic', evidence_level: 'Grade A' },
    ],
    review: { reviewer: '骨伤与手法安全组', review_date: '2026-01-15' },
  },
  {
    rule_code: 'SAFETY_P1_INVASIVE_IMAGING_003',
    rule_name: '高风险侵入性操作（针刀/刃针）缺乏影像与安全核对拦截规则',
    rule_category: 'safety_rules',
    priority: 'P1',
    version: '1.0.0',
    status: 'approved',
    enabled: true,
    effective_date: '2026-01-15',
    scope: { body_region: 'all', clinical_context: 'invasive_procedure_safety_gate' },
    conditions: {
      all: [
        { field: 'selected_methods', operator: 'contains', value: 'MTH_INVASIVE_NEEDLE_KNIFE' },
        { field: 'imaging_count', operator: 'lte', value: 0 },
      ],
    },
    affected_procedures: ['MTH_INVASIVE_NEEDLE_KNIFE'],
    result: {
      type: 'procedure_contraindication',
      target: 'MTH_INVASIVE_NEEDLE_KNIFE',
      message: '拟行高风险侵入性操作前缺乏对应部位影像学评估，禁止盲目进入执行状态。',
      action: '先补充超声/MRI 明确深层血管神经与靶点关系，并签署专项知情同意。',
      certainty: 'requires_verification',
    },
    limitations: ['即使具备影像，仍需符合操作者资质与无菌规范。'],
    source: [{ title: '疼痛科微创介入安全核查规范', evidence_level: '行业规范' }],
    review: { reviewer: '微创操作审核组', review_date: '2026-01-15' },
  },
  {
    rule_code: 'SAFETY_P2_MISSING_CONSENT_004',
    rule_name: '关节操作前知情同意与基础查体缺失提醒规则',
    rule_category: 'safety_rules',
    priority: 'P2',
    version: '1.0.0',
    status: 'approved',
    enabled: true,
    effective_date: '2026-01-15',
    scope: { body_region: 'all', clinical_context: 'pretreatment_completeness' },
    conditions: {
      any: [
        { field: 'palpation_count', operator: 'lte', value: 0 },
        { field: 'zheng_informed_consent_missing', operator: 'equals', value: true },
      ],
    },
    affected_procedures: ['MTH_JOINT_MOBILIZATION', 'MTH_HVLA_MANIPULATION'],
    result: {
      type: 'missing_info_block',
      target: 'PRETREATMENT_CHECKLIST',
      message: '存在必要体格检查（触诊靶点绑定）或关节治疗知情同意缺失，暂不自动放行操作。',
      action: '补齐结构化触诊记录与知情同意勾选后再次执行安全复核。',
      certainty: 'requires_verification',
    },
    limitations: ['用于防范漏项，不替代床旁实时再评估。'],
    source: [{ title: '临床诊疗安全核对清单规范', evidence_level: '质控标准' }],
    review: { reviewer: '临床质控审核人', review_date: '2026-01-15' },
  },
  {
    rule_code: 'LOCALIZATION_L5_001',
    rule_name: 'L5 神经根定位辅助线索规则',
    rule_category: 'localization_rules',
    priority: 'P3',
    version: '1.0.0',
    status: 'approved',
    enabled: true,
    effective_date: '2026-01-15',
    scope: { body_region: 'lower_limb', clinical_context: 'lumbar_radicular_assessment' },
    conditions: {
      all: [{ field: 'suspected_roots', operator: 'contains', value: 'L5' }],
      any: [
        { field: 'sensory_abnormal_area', operator: 'contains', value: '足背' },
        { field: 'sensory_abnormal_area', operator: 'contains', value: '小腿外侧' },
        { field: 'positive_tests', operator: 'contains', value: 'SLR' },
      ],
    },
    result: {
      type: 'supporting_evidence',
      target: 'L5 神经根受压定位假设',
      target_structure_keys: ['spine_lumbar', 'shin_muscles_l'],
      target_nerve_ids: ['NRV-SCI'],
      message: '存在 L5 神经根分布区感觉线索或直腿抬高阳性，提示需重点核对足背伸/踇背伸肌力与 L4–L5 椎间盘影像匹配度。',
      action: '进一步验证肌节肌力（MMT）及对侧直腿抬高试验，并与周围腓总神经卡压鉴别。',
      certainty: 'hypothesis',
    },
    limitations: [
      '单一体征不能确诊神经根病变，须排除腓总神经卡压及臀中肌/梨状肌牵涉痛。',
    ],
    source: [{ title: 'NASS Lumbar Disc Herniation with Radiculopathy Guideline', evidence_level: 'Grade B' }],
    review: { reviewer: '神经肌骨审核人', review_date: '2026-01-15' },
  },
  {
    rule_code: 'EXAM_MYOFASCIAL_QL_002',
    rule_name: '腰方肌/竖脊肌与臀中肌肌筋膜责任结构线索规则',
    rule_category: 'examination_rules',
    priority: 'P3',
    version: '1.0.0',
    status: 'approved',
    enabled: true,
    effective_date: '2026-01-15',
    scope: { body_region: 'abdomen-lumbar', clinical_context: 'palpation_3step_verification' },
    conditions: {
      all: [
        { field: 'palpation_reproduces_symptom', operator: 'equals', value: true },
        { field: 'pain_zone_ids', operator: 'contains', value: 'lumbar_paraspinal' },
      ],
      not: [{ field: 'red_flags', operator: 'contains', value: 'RF_CAUDA_EQUINA' }],
    },
    result: {
      type: 'supporting_evidence',
      target: '腰背肌筋膜/患肌来源线索',
      target_structure_keys: ['back_muscles_l', 'gluteal_l'],
      message: '触诊复现患者熟悉疼痛且无马尾红旗征，支持将腰方肌/竖脊肌与臀中肌列为高优先候选软组织靶点。',
      action: '结合主动/抗阻侧屈交叉验证，在「辨松正固」阶段评估软组织松解或联动 M09 浮针规范模块。',
      certainty: 'hypothesis',
    },
    limitations: [
      '肌筋膜压痛可与椎间盘或小关节源性疼痛并存（继发保护性痉挛），不可仅凭压痛排除椎管内病变。',
    ],
    source: [
      { title: 'Travell & Simons Myofascial Pain and Dysfunction', evidence_level: '经典专著' },
      { title: '《浮针医学纲要》患肌定位原则', evidence_level: '学术观点' },
    ],
    review: { reviewer: '临床解剖审核人', review_date: '2026-01-15' },
  },
  {
    rule_code: 'IMAGING_MULTILEVEL_CAUTION_003',
    rule_name: '多节段影像异常防过度诊断提示规则',
    rule_category: 'imaging_rules',
    priority: 'P3',
    version: '1.0.0',
    status: 'approved',
    enabled: true,
    effective_date: '2026-01-15',
    scope: { body_region: 'lumbar_spine', clinical_context: 'clinical_imaging_concordance' },
    conditions: {
      all: [{ field: 'has_multilevel_imaging', operator: 'equals', value: true }],
    },
    result: {
      type: 'relative_risk',
      target: '多节段影像相关性核查',
      target_structure_keys: ['spine_lumbar'],
      message: '影像存在多节段退变/突出，禁止直接将影像表现最重节段自动认定为责任病灶。',
      action: '逐节段比对症状侧别、皮节/肌节体征与诱发试验，保留未明确责任节段的标记。',
      certainty: 'requires_verification',
    },
    limitations: ['无症状人群中腰椎间盘膨出/突出检出率随年龄显著升高。'],
    source: [{ title: 'Brinjikji et al., AJNR Systematic Review of Asymptomatic Spine MRI', evidence_level: 'Level I' }],
    review: { reviewer: '影像解剖审核人', review_date: '2026-01-15' },
  },
  {
    rule_code: 'TREATMENT_FUZHEN_BOUNDARY_004',
    rule_name: '浮针方案调用 M09 审核规范边界提示规则',
    rule_category: 'treatment_rules',
    priority: 'P4',
    version: '1.0.0',
    status: 'approved',
    enabled: true,
    effective_date: '2026-01-15',
    scope: { body_region: 'all', clinical_context: 'song_soft_tissue_planning' },
    conditions: {
      all: [{ field: 'selected_methods', operator: 'contains', value: 'MTH_FUZHEN' }],
    },
    result: {
      type: 'treatment_consideration',
      target: 'M09 浮针患肌与皮下安全规范联动',
      message: '方案已纳入浮针疗法：请跳转 M09 核对目标患肌皮下层次与邻近危险结构；进针深度、角度、方向与扫散范围须严格遵循经审核专业规范，严禁由 AI 根据 3D 模型推算。',
      action: '完成 RAP 再灌注活动设计并记录治疗前后即刻 NRS / ROM 变化。',
      certainty: 'requires_verification',
    },
    limitations: ['即时疼痛缓解不单独证明该肌肉是唯一原发病因。'],
    source: [{ title: 'Anatomy3D v3.0 浮针安全合规规范', evidence_level: '系统安全基线' }],
    review: { reviewer: '临床安全审核委员会', review_date: '2026-01-15' },
  },
  {
    rule_code: 'OUTCOME_TWO_NO_CHANGE_005',
    rule_name: '连续两次治疗无明显改善触发诊断复核预警规则',
    rule_category: 'diagnostic_rules',
    priority: 'P3',
    version: '1.0.0',
    status: 'approved',
    enabled: true,
    effective_date: '2026-01-15',
    scope: { body_region: 'all', clinical_context: 'outcome_feedback_loop' },
    conditions: {
      all: [{ field: 'consecutive_no_change_count', operator: 'gte', value: 2 }],
    },
    result: {
      type: 'reassessment_trigger',
      target: '启动重新定位诊断与错误复盘',
      message: '连续 ≥ 2 次治疗未达到预设改善目标：系统触发诊断复核提醒，建议重新采集症状、复查神经与关节体征并排查遗漏靶点。',
      action: '进入「疗效复盘」创建诊断修正记录与错误复盘条目，核查是否过度依赖影像或漏查邻近结构。',
      certainty: 'requires_verification',
    },
    limitations: ['两次无效属于业务复核提醒，并非适用于所有慢性疾病的绝对临床定律。'],
    source: [{ title: 'Anatomy3D v3.0 临床疗效闭环管理规范', evidence_level: '临床路径标准' }],
    review: { reviewer: '临床质控审核人', review_date: '2026-01-15' },
  },
];

// =============================================================================
// 4. SEEDED END-TO-END LUMBAR PAIN CASE (Satisfies Section 18 MVP Scenario)
// =============================================================================
export const SEED_CLINICAL_CASES: ClinicalCaseRecord[] = [
  {
    id: 'CASE-LBP-2026-001',
    caseCode: 'LBP-2026-001',
    patientCode: 'PT-ANON-042M',
    caseTitle: '左侧下腰痛伴臀外侧及小腿外侧放射痛（L5 根性与肌筋膜混合线索）',
    caseDate: '2026-12-28',
    caseStatus: 'diagnostic_review',
    encounters: [
      {
        id: 'ENC-001',
        date: '2026-12-28 09:30',
        type: '初诊',
        summary: '完成主诉采集、红旗征排查、一看二摸三按四叩五量查体及腰椎 MRI 临床匹配分析。',
      },
    ],
    history: {
      primaryLocation: '左侧腰旁（L4–L5 水平）及左侧臀外上象限',
      worstPoint: '左第 12 肋下方至髂嵴上缘外侧深压痛点',
      onsetDate: '2026-12-10',
      durationText: '亚急性 18 天（久坐搬物后诱发加重）',
      laterality: 'left',
      nrsPain: 6,
      mainFunctionalLimitation: '久坐 25 分钟后起立困难，弯腰穿袜受限，偶有左小腿外侧牵扯感',
      painZoneIds: ['lumbar_paraspinal', 'gluteal_deep', 'thigh_lateral'],
      painQualities: ['酸痛', '胀痛', '放射痛', '紧绷感', '活动受限'],
      propagation: {
        origin: '左腰旁 L4–L5',
        direction: '经左臀外上向大腿后外侧及小腿上外侧延伸',
        endpoint: '左小腿外侧中段（未达足底）',
        crossesJoint: true,
        patternHint: 'myofascial',
      },
      motionMatrix: [
        { dimension: '腰椎动作', movement: '前屈', effect: 'aggravates' },
        { dimension: '腰椎动作', movement: '右侧屈（牵拉左侧）', effect: 'aggravates' },
        { dimension: '腰椎动作', movement: '轻度后伸', effect: 'neutral' },
        { dimension: '姿势影响', movement: '久坐软椅', effect: 'aggravates' },
        { dimension: '姿势影响', movement: '平卧屈膝', effect: 'relieves' },
        { dimension: '时间影响', movement: '晨起初动', effect: 'aggravates' },
      ],
      sensoryAbnormalArea: '左小腿外侧轻度牵扯发紧，足背轻触觉左右基本对称',
      motorWeaknessNotes: '左踇背伸肌力 5-/5，双侧踮脚步行正常',
      coordinationChange: false,
      reflexHistoryNote: '既往无病理反射记录',
      isProgressiveWorsening: false,
      redFlags: [],
    },
    examination: {
      inspectionNotes: '站立位骨盆轻度左偏，腰椎生理前凸略变直，步态基本平稳，无明显下肢肌肉萎缩或皮肤红肿。',
      palpationRecords: [
        {
          id: 'PALP-001',
          structureKey: 'back_muscles_l',
          structureLabel: '左侧腰方肌与竖脊肌外侧束',
          tissueType: '肌肉',
          tendernessGrade: 3,
          tissueTension: '板状僵硬',
          reproducesFamiliarSymptom: true,
          crossValidatedByMovement: true,
          bilateralAsymmetry: true,
          verificationLevel: 'highly_related',
          notes: '侧卧放松位下第 12 肋与髂嵴间触及明显硬韧条索，按压完全复现腰侧及髂嵴痛。',
        },
        {
          id: 'PALP-002',
          structureKey: 'gluteal_l',
          structureLabel: '左侧臀中肌与梨状肌投影区',
          tissueType: '肌肉',
          tendernessGrade: 2,
          tissueTension: '条索硬结',
          reproducesFamiliarSymptom: true,
          crossValidatedByMovement: true,
          bilateralAsymmetry: true,
          verificationLevel: 'possibly_related',
          notes: '按压臀外上象限向大腿外侧轻度放散，未诱发足背电击感。',
        },
      ],
      provocationTests: [
        {
          id: 'TEST-SLR',
          name: 'SLR 直腿抬高及加强试验',
          purpose: '评估 L4–S1 神经根机械张力敏感性',
          positiveCriteria: '30°–60° 诱发沿下肢后外侧放射痛且踝背屈加强',
          limitations: '腘绳肌紧张可致假阳性，需观察是否超出膝下并伴神经牵拉感',
          safetyNote: '出现剧烈放电痛立即停止抬高',
          status: 'positive',
          targetStructureKeys: ['spine_lumbar', 'hamstrings_l'],
          targetNerveIds: ['NRV-SCI'],
        },
        {
          id: 'TEST-KEMP',
          name: 'Kemp 腰椎后伸旋转挤压试验',
          purpose: '评估腰椎小关节突负荷与椎间孔狭窄诱发痛',
          positiveCriteria: '向患侧后伸旋转诱发局限腰旁痛或同侧下肢放射',
          limitations: '特异性中等，常与多裂肌/腰方肌挤压重叠',
          safetyNote: '老年人严禁暴力过伸',
          status: 'negative',
          targetStructureKeys: ['spine_lumbar'],
          targetNerveIds: [],
        },
        {
          id: 'TEST-SIJ',
          name: '骶髂激惹组合试验（Laslett 簇）',
          purpose: '鉴别骶髂关节源性下腰痛',
          positiveCriteria: '5 项试验中 ≥ 3 项阳性且 Fortin 指压指向 PSIS',
          limitations: '单项阳性假阳性率高',
          safetyNote: '骨盆骨折疑诊禁用挤压试验',
          status: 'negative',
          targetStructureKeys: ['pelvis_sacrum'],
          targetNerveIds: [],
        },
        {
          id: 'TEST-FAIR',
          name: 'FAIR 屈髋内收内旋试验',
          purpose: '筛查深臀综合征 / 梨状肌与坐骨神经通路激惹',
          positiveCriteria: '复现臀深部压痛并向大腿后侧放射',
          limitations: '需与髋关节盂唇撞击 (FADIR) 鉴别',
          safetyNote: '人工髋关节置换术后慎用大幅内收内旋',
          status: 'positive',
          targetStructureKeys: ['gluteal_l'],
          targetNerveIds: ['NRV-SCI'],
        },
      ],
      percussionNotes: '腰椎棘突及双肾区轻叩击均无剧痛，左梨状肌体表投影轻叩有酸胀感。',
      percussionReproducesSymptom: false,
      measurements: [
        {
          id: 'MEAS-001',
          kind: 'ROM',
          name: '腰椎主动前屈角度',
          side: '中线',
          value: 45,
          unit: '°',
          normalRef: '70–90°',
          posture: '站立位双膝伸直',
          measuredAt: '2026-12-28',
        },
        {
          id: 'MEAS-002',
          kind: 'MMT',
          name: '左踇长伸肌肌力 (L5)',
          side: '左',
          value: 4.5,
          unit: '级(/5)',
          normalRef: '5/5 级',
          posture: '仰卧位抗阻背伸',
          measuredAt: '2026-12-28',
        },
      ],
      neuroAssessment: {
        suspectedRoots: ['L5'],
        suspectedPeripheralNerves: ['NRV-SCI'],
        dermatomeSensoryMatch: 'negative',
        myotomeWeaknessMatch: 'positive',
        deepTendonReflexChange: 'normal',
        peripheralTinelOrChannelPos: 'positive',
        hypothesisType: 'mixed',
      },
      jointAssessment: {
        targetJoint: '腰椎节段与左侧髋/骶髂关节',
        intraArticularFindings: [],
        extraArticularFindings: ['腰方肌/竖脊肌板状僵硬', '臀中肌与深臀压痛复现'],
        stabilityAssessed: true,
        stabilityStatus: 'stable',
        summaryHint: 'extra_likely',
      },
    },
    imaging: [
      {
        id: 'IMG-CASE-001',
        modality: 'MRI',
        examDate: '2026-12-24',
        bodyRegion: '腰椎 L1–S1 矢状位 + 轴位',
        reportOriginal: 'L4–L5 椎间盘向左后旁中央轻中度突出（约 4.5 mm），轻压硬膜囊左侧缘及左侧 L5 神经根起始部；L5–S1 椎间盘轻度膨出；椎管无明显骨性狭窄。',
        clinicianInterpretation: 'L4–L5 左侧突出与左侧症状及 SLR 55° 阳性具有部分节段一致性，但 L5–S1 膨出无对应 S1 反射/感觉体征，需结合肌筋膜靶点综合处理，避免唯影像论。',
        keyFindings: ['L4–L5 左后旁中央突出 4.5 mm', 'L5–S1 轻度膨出（无明确临床对应）', '双侧多裂肌轻度脂肪浸润'],
        involvedSegments: ['L4–L5', 'L5–S1'],
        linkedStructureKeys: ['spine_lumbar', 'back_muscles_l'],
        linkedNerveIds: ['NRV-SCI'],
        linkedLandmarkIds: ['LM-L34-TP', 'LM-ILIAC-CREST'],
        sideConsistentWithSymptoms: true,
        segmentConsistentWithSigns: true,
        multilevelAbnormality: true,
        safetyAlertNotes: '硬膜囊左侧缘受压，严禁向椎管方向深刺及暴力腰椎旋转复位。',
      },
    ],
    diagnosis: {
      symptomLayer: '左腰旁至臀外侧及小腿外侧酸胀放射痛（NRS 6/10），久坐及前屈加重',
      functionLayer: '腰椎前屈受限（45°）、久坐起立耐受下降、左侧髋腰核心稳定代偿',
      structureLayer: ['back_muscles_l', 'gluteal_l', 'spine_lumbar'],
      pathologyLayer: '腰背/臀中肌肌筋膜高张力（患肌）并存 L4–L5 节段轻中度椎间盘源性神经根激惹',
      diseaseLayer: '工作诊断：腰肌筋膜源性腰痛合并轻度 L5 神经根激惹（混合来源，待疗效随访动态修正）',
      uncertaintyStatement: '小腿外侧牵扯感在 L5 根性轻度激惹与臀中肌/梨状肌牵涉痛之间存在重叠，尚不能单一归因，需在 2 次保守干预后复测 SLR 与肌力动态验证。',
      candidates: [
        {
          id: 'CAND-MYO-01',
          name: '腰方肌/竖脊肌及臀中肌肌筋膜源性腰痛（含患肌紧张）',
          compartment: '椎管外软组织层',
          structureKeys: ['back_muscles_l', 'gluteal_l'],
          nerveIds: [],
          status: 'probable',
          evidence: {
            supporting: [
              '腰方肌/臀中肌放松位触诊呈板状僵硬，按压完全复现患者熟悉腰臀痛',
              '右侧屈牵拉及久坐起立诱发痛明显，FAIR 试验阳性',
            ],
            contradicting: ['SLR 55° 阳性与轻度踇背伸肌力 4.5/5 提示可能合并根性激惹'],
            missing: ['尚缺首次软组织松解/浮针干预后的即刻 SLR 复测对比'],
          },
          isPrimary: true,
          clinicianNote: '作为首阶段安全保守干预核心靶点，优先松解并复测。',
        },
        {
          id: 'CAND-RAD-02',
          name: 'L4–L5 椎间盘突出伴轻度左侧 L5 神经根激惹',
          compartment: '椎管内神经根层',
          structureKeys: ['spine_lumbar', 'shin_muscles_l'],
          nerveIds: ['NRV-SCI'],
          status: 'possible',
          evidence: {
            supporting: [
              'MRI 示 L4–L5 左后突出接触左侧 L5 神经根，侧别与症状一致',
              'SLR 阳性 + 左踇背伸肌力轻度减弱 (4.5/5)',
            ],
            contradicting: ['足背感觉基本正常，无典型足下垂或强烈夜间电击痛'],
            missing: ['尚缺对侧直腿抬高复核及连续肌力追踪记录'],
          },
          isPrimary: false,
          clinicianNote: '密切监测肌力与放射痛范围，禁止暴力整脊，若进展立即转诊专科。',
        },
      ],
      revisions: [
        {
          id: 'REV-001',
          timestamp: '2026-12-28 09:50',
          actor: '主诊医生',
          previousDiagnosis: '初筛疑似单纯腰椎间盘突出症',
          newDiagnosis: '腰肌筋膜源性腰痛合并轻度 L5 神经根激惹（混合来源）',
          reason: '触诊三步验证高度复现腰方肌与臀中肌痛，且 L5–S1 影像膨出无对应 S1 体征，避免单一归因于 MRI 突出。',
          evidenceChanged: '补充腰方肌/臀中肌放松位触诊 + FAIR 试验阳性',
        },
      ],
    },
    treatmentPlan: {
      bian: {
        acuity: '亚急性期',
        traumaRelated: false,
        natureTags: ['肌肉功能障碍', '神经轻度激惹', '运动控制异常'],
        tissueLayers: ['皮下疏松结缔组织', '肌肉', '深筋膜', '神经通道周边'],
        riskGrade: 'moderate',
        treatmentGoals: '1–2 周内将 NRS 由 6 分降至 ≤ 3 分，腰椎前屈 ROM 提升至 ≥ 70°，恢复久坐与日常穿袜功能。',
        deferredApproaches: '暂不采用高速旋转正骨复位 (HVLA) 及高风险小针刀，避免刺激 L4–L5 突出节段。',
      },
      song: {
        applicable: true,
        notApplicableReason: '',
        targetStructureKeys: ['back_muscles_l', 'gluteal_l'],
        selectedMethodCodes: ['MTH_FUZHEN', 'MTH_MANUAL_SOFT'],
        doubleCrushHypothesis: 'double_crush_to_verify',
        linkedFuMuscleId: 'FU-AM-QL',
        planNotes: '优先处理腰方肌/竖脊肌与臀中肌患肌，调用 M09 审核规范配合温和侧屈/髋外展 RAP，严禁 AI 推算操作深度与扫散参数。',
      },
      zheng: {
        applicable: true,
        notApplicableReason: '',
        jointIssueSummary: '腰椎屈伸节律代偿、胸腰段僵硬，关节稳定性评估正常；暂仅采用主动运动控制。',
        selectedMethodCodes: ['MTH_MOTOR_CONTROL'],
        preCheckConfirmed: {
          diagnosisSufficient: true,
          noRedFlags: true,
          noContraindications: true,
          stabilityEvaluated: true,
          informedConsent: true,
        },
        expectedMetric: '治疗后腰椎主动前屈增加 ≥ 15°，侧屈无代偿性骨盆平移。',
      },
      gu: {
        applicable: true,
        notApplicableReason: '',
        prescriptions: [
          {
            id: 'RX-001',
            name: '死虫式呼吸核心稳定训练（无痛区间）',
            targetMuscles: '腹横肌、多裂肌、膈肌',
            dosage: '每组 8 次 × 3 组，保持腰椎中立位',
            frequency: '每日 1 次',
            progressionCriteria: '动作全程无腰腿放射痛持续 5 天后进阶至交替伸腿',
            stopCriteria: '若诱发小腿放射痛、麻木加重或 NRS 增加 ≥ 2 分立即停止',
          },
          {
            id: 'RX-002',
            name: '侧卧蚌式开合（臀中肌激活）',
            targetMuscles: '左侧臀中肌与深层外旋肌群',
            dosage: '每组 12 次 × 3 组，顶端停顿 2 秒',
            frequency: '隔日 1 次',
            progressionCriteria: '可稳定完成无代偿骨盆后倾时加轻阻力弹力带',
            stopCriteria: '出现臀深部锐痛或坐骨神经放散感即停',
          },
        ],
        lifestyleAndBreathing: '腹式呼吸配合每坐 30 分钟起身微活动 2 分钟；调整座椅腰靠高度，避免久坐软沙发弯腰。',
        followUpSchedule: '3 天后复诊复测 NRS、前屈 ROM、SLR 与踇背伸肌力。',
      },
    },
    baseline: {
      nrsPain: 6,
      romLabel: '腰椎主动前屈',
      romDeg: 45,
      keyFunctionalAction: '站立弯腰穿袜 & 久坐 25 分钟起立',
      standardizedScale: 'ODI 34%（中度功能障碍）',
    },
    sessions: [
      {
        id: 'SES-001',
        sessionNo: 1,
        date: '2026-12-28',
        appliedMethods: ['MTH_FUZHEN', 'MTH_MANUAL_SOFT', 'MTH_MOTOR_CONTROL'],
        targetStructureKeys: ['back_muscles_l', 'gluteal_l'],
        preNrs: 6,
        postNrs: 3,
        preRomDeg: 45,
        postRomDeg: 65,
        functionalChangeNote: '即刻弯腰指地距改善约 10 cm，久坐起立僵硬感明显减轻；SLR 提高至 65°。',
        classification: 'partial_improvement',
        adverseEvent: '无',
        newRedFlagDetected: false,
        patientFeedback: '腰侧发紧感缓解约一半，小腿外侧偶有轻微发酸。',
      },
    ],
    safetyClinicianSignOff: {
      signed: true,
      signedAt: '2026-12-28 10:05',
      note: '已核对红旗征阴性、MRI 风险边界及知情同意；仅放行皮下浮针规范与低风险手法/运动控制。',
    },
    snapshots: [
      {
        id: 'SNAP-001',
        createdAt: '2026-12-28 10:00',
        trigger: 'diagnosis_confirmed',
        caseStatus: 'diagnostic_review',
        ruleVersionsUsed: [
          'SAFETY_P0_REDFLAG_001@1.0.0',
          'LOCALIZATION_L5_001@1.0.0',
          'EXAM_MYOFASCIAL_QL_002@1.0.0',
          'IMAGING_MULTILEVEL_CAUTION_003@1.0.0',
        ],
        historySummary: '左腰旁至臀外侧及小腿外侧酸胀痛 18 天，NRS 6/10，红旗征阴性。',
        examSummary: '腰方肌/臀中肌放松位硬结复现症状；SLR 55°(+)；FAIR(+)；Kemp(-)；踇背伸 4.5/5。',
        imagingMatchSummary: '多节段异常（L4–L5 突出与症状部分一致，L5–S1 膨出无临床对应）。',
        confirmedDiagnoses: ['腰方肌/竖脊肌及臀中肌肌筋膜源性腰痛（高度怀疑）', '轻度 L5 神经根激惹（可能并存）'],
        treatmentSummary: '辨：亚急性混合型；松：浮针(M09规范)+手法；正：主动运动控制（禁HVLA）；固：核心呼吸+臀中肌稳定。',
        clinicianRationale: '避免仅凭 MRI 膨出标签定性，先以低风险肌筋膜松解验证症状可逆性并严密追踪肌力。',
      },
    ],
    retrospectives: [],
    auditLogs: [
      {
        id: 'AUD-001',
        timestamp: '2026-12-28 09:30',
        role: 'clinician',
        action: '创建结构化临床病例',
        detail: '初始化 LBP-2026-001 并完成红旗征初筛与三步定位建档。',
        ruleVersionRef: 'SAFETY_P0_REDFLAG_001@1.0.0',
      },
      {
        id: 'AUD-002',
        timestamp: '2026-12-28 10:00',
        role: 'clinician',
        action: '保存不可变决策快照 SNAP-001',
        detail: '确认混合定位工作诊断并冻结当前规则版本与证据三栏。',
      },
    ],
  },
];

// =============================================================================
// 5. PHASE-1 ARCHITECTURE DELIVERABLES (MySQL 8 SQL / ER / JSON Schema / API)
// =============================================================================
export const M11_ER_MERMAID = `erDiagram
  clinical_cases ||--o{ clinical_encounters : "1:N 多次就诊"
  clinical_cases ||--o{ clinical_history_records : "1:N 问诊"
  clinical_history_records ||--o{ clinical_pain_regions : "1:N 疼痛区域(3D)"
  clinical_history_records ||--o{ clinical_red_flag_assessments : "1:N 红旗筛查"
  clinical_cases ||--o{ clinical_examination_records : "1:N 查体"
  clinical_examination_records ||--o{ clinical_palpation_records : "1:N 触诊绑定解剖"
  clinical_examination_records ||--o{ clinical_neurological_findings : "1:N 神经定位"
  clinical_cases ||--o{ clinical_imaging_records : "1:N 影像"
  clinical_imaging_records ||--o{ clinical_imaging_structure_links : "1:N 影像-3D联动"
  clinical_cases ||--o{ clinical_diagnostic_candidates : "1:N 候选诊断"
  clinical_diagnostic_candidates ||--o{ clinical_diagnostic_evidence : "1:N 证据三栏"
  clinical_cases ||--o{ clinical_diagnoses : "1:N 医生确认诊断"
  clinical_cases ||--o{ clinical_diagnostic_revisions : "1:N 诊断修正史"
  clinical_cases ||--o{ clinical_decision_snapshots : "1:N 诊疗决策快照"
  clinical_cases ||--o{ clinical_diagnostic_retrospectives : "1:N 错误复盘"
  clinical_cases ||--o{ clinical_treatment_plans : "1:N 辨松正固计划"
  clinical_treatment_plans ||--o{ clinical_treatment_steps : "1:N 四法步骤"
  clinical_treatment_plans ||--o{ clinical_treatment_safety_checks : "1:N 安全复核"
  clinical_cases ||--o{ clinical_outcome_assessments : "1:N 疗效闭环"
  decision_rules ||--o{ decision_rule_versions : "1:N 规则版本"
  decision_rules ||--o{ decision_execution_logs : "1:N 执行日志"`;

export const M11_MYSQL_DDL_SQL = `-- Anatomy3D v3.0 · M11 临床诊断与治疗决策引擎 MySQL 8.0 建表基线 v1.0
-- 架构原则：病例与就诊分离、临床路径与规则引擎分离、去标识化患者编码、支持快照与审计追溯

CREATE TABLE clinical_cases (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  case_code VARCHAR(64) NOT NULL UNIQUE,
  patient_code VARCHAR(64) NOT NULL COMMENT '去标识化患者编号（与实名PII表隔离）',
  case_title VARCHAR(255) NOT NULL,
  case_date DATE NOT NULL,
  chief_complaint TEXT NOT NULL,
  case_status ENUM(
    'created','screening','history_collecting','examination_pending','imaging_pending',
    'diagnostic_review','diagnosis_uncertain','treatment_planning','safety_review',
    'treating','follow_up','reassessment','completed','referred'
  ) NOT NULL DEFAULT 'created',
  created_by VARCHAR(64) NOT NULL,
  updated_by VARCHAR(64) NOT NULL,
  version INT UNSIGNED NOT NULL DEFAULT 1,
  review_status ENUM('draft','pending_review','verified') NOT NULL DEFAULT 'draft',
  deleted_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_case_status (case_status),
  INDEX idx_patient_code (patient_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE clinical_encounters (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  case_id BIGINT UNSIGNED NOT NULL,
  encounter_date DATETIME NOT NULL,
  encounter_type ENUM('initial','followup','reassessment','referral') NOT NULL,
  doctor_id VARCHAR(64) NOT NULL,
  encounter_notes TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_enc_case FOREIGN KEY (case_id) REFERENCES clinical_cases(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE clinical_history_records (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  case_id BIGINT UNSIGNED NOT NULL,
  encounter_id BIGINT UNSIGNED NULL,
  primary_location VARCHAR(255) NOT NULL,
  worst_point VARCHAR(255),
  laterality ENUM('left','right','bilateral','central') NOT NULL,
  nrs_pain TINYINT UNSIGNED NOT NULL,
  pain_qualities_json JSON NOT NULL,
  propagation_json JSON NOT NULL,
  motion_matrix_json JSON NOT NULL,
  neuro_symptoms_json JSON NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_hist_case FOREIGN KEY (case_id) REFERENCES clinical_cases(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE clinical_pain_regions (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  history_id BIGINT UNSIGNED NOT NULL,
  region_id VARCHAR(64) NOT NULL COMMENT '统一解剖区域ID',
  side ENUM('left','right','midline') NOT NULL,
  coord_x DECIMAL(8,4) NULL,
  coord_y DECIMAL(8,4) NULL,
  coord_z DECIMAL(8,4) NULL,
  CONSTRAINT fk_pain_hist FOREIGN KEY (history_id) REFERENCES clinical_history_records(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE clinical_red_flag_assessments (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  case_id BIGINT UNSIGNED NOT NULL,
  flag_code VARCHAR(64) NOT NULL,
  is_present TINYINT(1) NOT NULL DEFAULT 0,
  clinician_note VARCHAR(500),
  assessed_by VARCHAR(64) NOT NULL,
  assessed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_rf_case FOREIGN KEY (case_id) REFERENCES clinical_cases(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE clinical_examination_records (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  case_id BIGINT UNSIGNED NOT NULL,
  encounter_id BIGINT UNSIGNED NULL,
  inspection_notes TEXT,
  percussion_notes TEXT,
  joint_assessment_json JSON,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_exam_case FOREIGN KEY (case_id) REFERENCES clinical_cases(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE clinical_palpation_records (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  exam_id BIGINT UNSIGNED NOT NULL,
  structure_key VARCHAR(128) NOT NULL COMMENT '绑定统一3D解剖结构索引',
  tissue_type VARCHAR(64) NOT NULL,
  tenderness_grade TINYINT UNSIGNED NOT NULL,
  tissue_tension VARCHAR(64) NOT NULL,
  reproduces_familiar_symptom TINYINT(1) NOT NULL DEFAULT 0,
  cross_validated TINYINT(1) NOT NULL DEFAULT 0,
  verification_level ENUM('highly_related','possibly_related','insufficient','not_supported') NOT NULL,
  notes TEXT,
  CONSTRAINT fk_palp_exam FOREIGN KEY (exam_id) REFERENCES clinical_examination_records(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE clinical_neurological_findings (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  exam_id BIGINT UNSIGNED NOT NULL,
  suspected_roots_json JSON,
  suspected_nerves_json JSON,
  dermatome_status VARCHAR(32),
  myotome_status VARCHAR(32),
  reflex_status VARCHAR(32),
  hypothesis_type ENUM('radicular','peripheral','mixed','uncertain') NOT NULL,
  CONSTRAINT fk_neuro_exam FOREIGN KEY (exam_id) REFERENCES clinical_examination_records(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE clinical_imaging_records (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  case_id BIGINT UNSIGNED NOT NULL,
  modality ENUM('X-ray','CT','MRI','Ultrasound','Other') NOT NULL,
  exam_date DATE NOT NULL,
  body_region VARCHAR(128) NOT NULL,
  report_original TEXT,
  clinician_interpretation TEXT,
  match_category ENUM('A_match','B_incidental','C_imaging_negative','D_multilevel','not_performed') NOT NULL,
  safety_alert_notes TEXT,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_img_case FOREIGN KEY (case_id) REFERENCES clinical_cases(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE clinical_imaging_structure_links (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  imaging_id BIGINT UNSIGNED NOT NULL,
  structure_key VARCHAR(128) NOT NULL,
  nerve_id VARCHAR(64) NULL,
  landmark_id VARCHAR(64) NULL,
  CONSTRAINT fk_img_link FOREIGN KEY (imaging_id) REFERENCES clinical_imaging_records(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE clinical_diagnostic_candidates (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  case_id BIGINT UNSIGNED NOT NULL,
  candidate_name VARCHAR(255) NOT NULL,
  compartment VARCHAR(128) NOT NULL,
  structure_keys_json JSON NOT NULL,
  conclusion_status ENUM('confirmed_by_clinician','probable','possible','uncertain','excluded','pending_review') NOT NULL,
  is_primary TINYINT(1) NOT NULL DEFAULT 0,
  clinician_note TEXT,
  CONSTRAINT fk_cand_case FOREIGN KEY (case_id) REFERENCES clinical_cases(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE clinical_diagnostic_evidence (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  candidate_id BIGINT UNSIGNED NOT NULL,
  evidence_polarity ENUM('supporting','contradicting','missing') NOT NULL,
  evidence_text VARCHAR(500) NOT NULL,
  source_step ENUM('history','exam','imaging','outcome') NOT NULL,
  CONSTRAINT fk_ev_cand FOREIGN KEY (candidate_id) REFERENCES clinical_diagnostic_candidates(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE clinical_diagnoses (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  case_id BIGINT UNSIGNED NOT NULL,
  five_layer_json JSON NOT NULL COMMENT '症状/功能/结构/病理/疾病五层模型',
  uncertainty_statement TEXT,
  confirmed_by VARCHAR(64) NOT NULL,
  confirmed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_diag_case FOREIGN KEY (case_id) REFERENCES clinical_cases(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE clinical_diagnostic_revisions (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  case_id BIGINT UNSIGNED NOT NULL,
  previous_diagnosis TEXT NOT NULL,
  new_diagnosis TEXT NOT NULL,
  evidence_changed TEXT NOT NULL,
  reason TEXT NOT NULL,
  revised_by VARCHAR(64) NOT NULL,
  revised_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_rev_case FOREIGN KEY (case_id) REFERENCES clinical_cases(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE clinical_decision_snapshots (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  case_id BIGINT UNSIGNED NOT NULL,
  trigger_event VARCHAR(64) NOT NULL,
  case_status VARCHAR(64) NOT NULL,
  rule_versions_json JSON NOT NULL,
  snapshot_payload_json JSON NOT NULL COMMENT '冻结当时问诊/查体/影像/诊断/方案及医生理由',
  clinician_rationale TEXT NOT NULL,
  created_by VARCHAR(64) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_snap_case FOREIGN KEY (case_id) REFERENCES clinical_cases(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE clinical_diagnostic_retrospectives (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  case_id BIGINT UNSIGNED NOT NULL,
  initial_localization VARCHAR(255) NOT NULL,
  initial_diagnosis VARCHAR(255) NOT NULL,
  revised_diagnosis VARCHAR(255) NOT NULL,
  evidence_changed TEXT,
  missed_examination TEXT,
  over_relied_on_imaging TINYINT(1) NOT NULL DEFAULT 0,
  missed_anatomy_structures TEXT,
  treatment_failure_cause TEXT,
  reusable_lesson TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_retro_case FOREIGN KEY (case_id) REFERENCES clinical_cases(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE clinical_treatment_plans (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  case_id BIGINT UNSIGNED NOT NULL,
  bian_json JSON NOT NULL,
  song_json JSON NOT NULL,
  zheng_json JSON NOT NULL,
  gu_json JSON NOT NULL,
  created_by VARCHAR(64) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_plan_case FOREIGN KEY (case_id) REFERENCES clinical_cases(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE clinical_treatment_safety_checks (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  case_id BIGINT UNSIGNED NOT NULL,
  plan_id BIGINT UNSIGNED NULL,
  can_proceed TINYINT(1) NOT NULL,
  requires_urgent_referral TINYINT(1) NOT NULL,
  blocked_procedures_json JSON NOT NULL,
  triggered_rules_json JSON NOT NULL,
  checked_server_side TINYINT(1) NOT NULL DEFAULT 1,
  checked_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_safe_case FOREIGN KEY (case_id) REFERENCES clinical_cases(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE clinical_outcome_assessments (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  case_id BIGINT UNSIGNED NOT NULL,
  session_no INT UNSIGNED NOT NULL,
  pre_nrs TINYINT UNSIGNED NOT NULL,
  post_nrs TINYINT UNSIGNED NOT NULL,
  pre_rom_deg SMALLINT UNSIGNED NULL,
  post_rom_deg SMALLINT UNSIGNED NULL,
  classification ENUM('marked_improvement','partial_improvement','no_change','worsening','adverse_event','not_evaluable') NOT NULL,
  adverse_event TEXT,
  functional_change_note TEXT,
  recorded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_out_case FOREIGN KEY (case_id) REFERENCES clinical_cases(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE decision_rules (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  rule_code VARCHAR(80) NOT NULL UNIQUE,
  rule_name VARCHAR(255) NOT NULL,
  rule_category ENUM('history_rules','localization_rules','examination_rules','imaging_rules','diagnostic_rules','treatment_rules','safety_rules') NOT NULL,
  priority ENUM('P0','P1','P2','P3','P4','P5') NOT NULL,
  current_version VARCHAR(32) NOT NULL,
  status ENUM('draft','pending_review','approved','deprecated') NOT NULL DEFAULT 'pending_review',
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  rule_json JSON NOT NULL,
  reviewer VARCHAR(64) NULL,
  review_date DATE NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE decision_execution_logs (
  id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  case_id BIGINT UNSIGNED NOT NULL,
  rule_code VARCHAR(80) NOT NULL,
  rule_version VARCHAR(32) NOT NULL,
  triggered TINYINT(1) NOT NULL,
  result_summary VARCHAR(500),
  executed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_exec_case (case_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`;

export const M11_RULE_JSON_SCHEMA = JSON.stringify(
  {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: 'https://anatomy3d.local/schemas/m11-decision-rule.v1.json',
    title: 'Anatomy3D M11 Clinical Decision Rule Schema',
    type: 'object',
    required: [
      'rule_code',
      'rule_name',
      'rule_category',
      'priority',
      'version',
      'status',
      'scope',
      'conditions',
      'result',
      'limitations',
      'source',
      'review',
    ],
    properties: {
      rule_code: { type: 'string', pattern: '^[A-Z0-9_]{4,80}$' },
      rule_name: { type: 'string', minLength: 3 },
      rule_category: {
        type: 'string',
        enum: [
          'history_rules',
          'localization_rules',
          'examination_rules',
          'imaging_rules',
          'diagnostic_rules',
          'treatment_rules',
          'safety_rules',
        ],
      },
      priority: { type: 'string', enum: ['P0', 'P1', 'P2', 'P3', 'P4', 'P5'] },
      version: { type: 'string', pattern: '^\\d+\\.\\d+\\.\\d+$' },
      status: { type: 'string', enum: ['draft', 'pending_review', 'approved', 'deprecated'] },
      scope: {
        type: 'object',
        required: ['body_region', 'clinical_context'],
        properties: {
          body_region: { type: 'string' },
          clinical_context: { type: 'string' },
        },
      },
      conditions: {
        type: 'object',
        properties: {
          all: { type: 'array', items: { $ref: '#/$defs/conditionLeaf' } },
          any: { type: 'array', items: { $ref: '#/$defs/conditionLeaf' } },
          not: { type: 'array', items: { $ref: '#/$defs/conditionLeaf' } },
        },
      },
      result: {
        type: 'object',
        required: ['type', 'target', 'message', 'action', 'certainty'],
        properties: {
          type: { type: 'string' },
          target: { type: 'string' },
          message: { type: 'string' },
          action: { type: 'string' },
          certainty: {
            type: 'string',
            enum: ['not_estimated', 'hypothesis', 'requires_verification'],
          },
        },
      },
      limitations: { type: 'array', items: { type: 'string' } },
      source: {
        type: 'array',
        items: {
          type: 'object',
          required: ['title', 'evidence_level'],
          properties: {
            title: { type: 'string' },
            evidence_level: { type: 'string' },
          },
        },
      },
      review: {
        type: 'object',
        required: ['reviewer', 'review_date'],
        properties: {
          reviewer: { type: ['string', 'null'] },
          review_date: { type: ['string', 'null'] },
        },
      },
    },
    $defs: {
      conditionLeaf: {
        type: 'object',
        required: ['field', 'operator'],
        properties: {
          field: { type: 'string' },
          operator: {
            type: 'string',
            enum: ['equals', 'not_equals', 'contains', 'not_contains', 'gte', 'lte', 'exists', 'not_exists'],
          },
          value: { type: ['string', 'number', 'boolean'] },
        },
      },
    },
  },
  null,
  2,
);

export const M11_OPENAPI_SPEC = `# Anatomy3D v3.0 · M11 REST API 接口规范 (/api/v1/clinical/)
# 核心安全原则：所有高风险治疗与安全复核接口均在服务端重跑规则引擎（不信任前端按钮状态）

[已实现实时接口（当前运行态）]
POST /api/v1/clinical/evaluate               -> 服务端执行 M11 规则引擎、影像匹配、疗效预警与安全门控
POST /api/v1/clinical/treatment-safety-check -> 服务端强制重跑 P0/P1/P2 安全检查（命中阻断返回 HTTP 422）
POST /api/v1/clinical/ai-assist              -> 服务端调用 Gemini 生成结构化病历摘要与证据梳理（强制 requires_clinician_review=true，拦截浮针参数推算）
GET  /api/v1/clinical/deliverables           -> 获取第一阶段架构交付包（MySQL 8 SQL / ER / Rule Schema / API 规范）

[PHP 8 + MySQL 8 生产持久化规划端点（与当前类型严格对齐）]
POST /api/v1/clinical/cases                  -> 创建去标识化病例
GET  /api/v1/clinical/cases/{id}             -> 读取完整病例、快照、修正史与复盘
POST /api/v1/clinical/cases/{id}/encounters  -> 新增初诊/复诊/疗效复核记录
POST /api/v1/clinical/cases/{id}/history     -> 保存问诊定方向及红旗筛查
POST /api/v1/clinical/cases/{id}/examinations-> 保存一看二摸三按四叩五量查体
POST /api/v1/clinical/cases/{id}/imaging/match -> 提交影像并执行 A/B/C/D 临床匹配
POST /api/v1/clinical/cases/{id}/diagnoses   -> 医生确认诊断并写入不可变决策快照
POST /api/v1/clinical/cases/{id}/treatment-plans -> 保存辨松正固方案
POST /api/v1/clinical/cases/{id}/outcomes    -> 记录疗效并检测连续两次无效预警
POST /api/v1/clinical/rules/{code}/review    -> 审核人员审批/启停规则版本（带审计日志）`;
