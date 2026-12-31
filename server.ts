import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import {
  buildApiEnvelope,
  evaluatePainReverseLookup,
  getLumbarShowcaseManifest,
  getTcmWesternOverlay,
  resolveStructureWithRelations,
  traceMyofascialCompensationPath,
} from './src/engine/lumbarShowcaseEngine.ts';
import type { PainZoneId } from './src/types/clinicalExtensions.ts';
import {
  DEFAULT_DECISION_RULES,
  M11_ER_MERMAID,
  M11_MYSQL_DDL_SQL,
  M11_OPENAPI_SPEC,
  M11_RULE_JSON_SCHEMA,
} from './src/data/decisionRulesData.ts';
import {
  evaluateDecisionRules,
  evaluateImagingClinicalMatch,
  evaluateOutcomeAndRevisionAlert,
  evaluateSafetyGate,
} from './src/engine/decisionEngine.ts';
import {
  LEARNING_REGIONS,
  LUMBAR_GLUTEAL_STRUCTURES,
  PROGRESSIVE_LEARNING_MYSQL_DDL,
  PROGRESSIVE_QUESTIONS,
} from './src/data/progressiveLearningData.ts';
import {
  buildProgressiveDeck,
  computeRegionStageMap,
  evaluateProgressiveStageCompletion,
  gradeSingleProgressiveAnswer,
} from './src/engine/progressiveLearningEngine.ts';
import type { ClinicalCaseRecord, DecisionRule } from './src/types/decisionEngine.ts';
import type {
  AnswerKey,
  LearningRegionId,
  MasteryRating,
  ProgressiveDrawMode,
  StageLevel,
} from './src/types/progressiveLearning.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Compliance guard: strictly forbid AI from computing Fu's needling depth/angle/direction/sweeping parameters
const FORBIDDEN_NEEDLING_PARAM_REGEX =
  /(进针深度|进针角度|进针方向|扫散范围|扫散幅度|推算针刺|自动计算进针|needle\s*depth|needling\s*angle|sweeping\s*range)/i;

const QUIZ_DRAFT_SCHEMA = {
  type: 'object',
  properties: {
    stem: { type: 'string', description: '临床情景或解剖鉴别题干（中文，50–120字）' },
    options: {
      type: 'array',
      minItems: 4,
      maxItems: 4,
      items: {
        type: 'object',
        properties: {
          key: { type: 'string', enum: ['A', 'B', 'C', 'D'] },
          text: { type: 'string' },
        },
        required: ['key', 'text'],
      },
    },
    correct_key: { type: 'string', enum: ['A', 'B', 'C', 'D'] },
    explanation: {
      type: 'string',
      description: '严谨的鉴别诊断与解剖机制解析，注明证据边界',
    },
    topicTag: { type: 'string', description: '2–8字中文标签' },
  },
  required: ['stem', 'options', 'correct_key', 'explanation', 'topicTag'],
};

// Section 15.2 Structured Clinical AI Assist JSON Schema
const CLINICAL_AI_ASSIST_SCHEMA = {
  type: 'object',
  properties: {
    case_summary: { type: 'string', description: '结构化病历摘要（100–200字）' },
    localization_hypotheses: { type: 'array', items: { type: 'string' } },
    candidate_structures: { type: 'array', items: { type: 'string' } },
    supporting_evidence: { type: 'array', items: { type: 'string' } },
    contradicting_evidence: { type: 'array', items: { type: 'string' } },
    missing_information: { type: 'array', items: { type: 'string' } },
    suggested_examinations: { type: 'array', items: { type: 'string' } },
    safety_concerns: { type: 'array', items: { type: 'string' } },
    treatment_considerations: { type: 'array', items: { type: 'string' } },
    uncertainties: { type: 'array', items: { type: 'string' } },
    source_references: { type: 'array', items: { type: 'string' } },
    requires_clinician_review: { type: 'boolean' },
  },
  required: [
    'case_summary',
    'localization_hypotheses',
    'candidate_structures',
    'supporting_evidence',
    'contradicting_evidence',
    'missing_information',
    'suggested_examinations',
    'safety_concerns',
    'treatment_considerations',
    'uncertainties',
    'source_references',
    'requires_clinician_review',
  ],
};

function isValidClinicalCasePayload(raw: unknown): raw is ClinicalCaseRecord {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    typeof obj.history === 'object' &&
    obj.history !== null &&
    typeof obj.examination === 'object' &&
    obj.examination !== null &&
    typeof obj.treatmentPlan === 'object' &&
    obj.treatmentPlan !== null &&
    Array.isArray(obj.imaging) &&
    Array.isArray(obj.sessions)
  );
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json(
      buildApiEnvelope({
        ok: true,
        version: '3.0.0',
        decisionEngine: 'M11-v1.0',
        progressiveLearning: 'v1.0',
        lumbarShowcase: 'v1.0',
      }),
    );
  });

  // =========================================================================
  // LUMBAR-GLUTEAL SHOWCASE — 4 STANDARDIZED CLINICAL REST API GROUPS (/api/v1/*)
  // Unified envelope: { code, msg, data, meta }
  // =========================================================================

  // 0. Lumbar-Gluteal Showcase Manifest + Standalone SQL Schema & Seed Scripts
  app.get('/api/v1/lumbar-showcase', (_req, res) => {
    const manifest = getLumbarShowcaseManifest();
    const schemaPath = path.resolve(__dirname, 'database/schema_v3_core.sql');
    const seedPath = path.resolve(__dirname, 'database/seed_lumbar_v3.sql');
    const schemaSql = fs.existsSync(schemaPath) ? fs.readFileSync(schemaPath, 'utf8') : '';
    const seedSql = fs.existsSync(seedPath) ? fs.readFileSync(seedPath, 'utf8') : '';

    res.json(
      buildApiEnvelope(
        {
          ...manifest,
          sqlDeliverables: {
            schemaPath: 'database/schema_v3_core.sql',
            seedPath: 'database/seed_lumbar_v3.sql',
            schemaSql,
            seedSql,
          },
        },
        { totalEntities: manifest.totalEntities, coreCount: manifest.coreCount },
      ),
    );
  });

  // 1. Structure Details & Relations API: GET /api/v1/structures/:code
  app.get('/api/v1/structures/:code', (req, res) => {
    const code = String(req.params.code || '').trim();
    if (!code) {
      res.status(400).json(buildApiEnvelope(null, {}, '缺少有效的结构编码 code。', 400));
      return;
    }
    const resolved = resolveStructureWithRelations(code);
    if (!resolved) {
      res
        .status(404)
        .json(buildApiEnvelope(null, { code }, `未找到编码或结构键为 ${code} 的解剖实体。`, 404));
      return;
    }
    res.json(
      buildApiEnvelope(resolved, {
        code: resolved.code,
        structureKey: resolved.structureKey,
        relationGroupCount: resolved.relationGroups.length,
      }),
    );
  });

  // 2. Myofascial Chain & Compensation Tracer API: GET /api/v1/myofascial-chains/trace/:code?depth=2
  app.get('/api/v1/myofascial-chains/trace/:code', (req, res) => {
    const code = String(req.params.code || '').trim();
    const depth = Math.max(1, Math.min(2, Number(req.query.depth) || 2));
    const trace = traceMyofascialCompensationPath(code, depth);
    if (!trace) {
      res
        .status(404)
        .json(buildApiEnvelope(null, { code, depth }, `未找到可追踪肌筋膜代偿链的肌肉实体：${code}`, 404));
      return;
    }
    res.json(
      buildApiEnvelope(trace, {
        originCode: trace.originCode,
        depth: trace.maxDepth,
        hopCount: trace.hops.length,
      }),
    );
  });

  // 3. East-West Same-Zone Overlay API: GET /api/v1/tcm-overlay?region=lumbar_gluteal
  app.get('/api/v1/tcm-overlay', (req, res) => {
    const region = typeof req.query.region === 'string' ? req.query.region : 'lumbar_gluteal';
    const code = typeof req.query.code === 'string' ? req.query.code : undefined;
    const overlay = getTcmWesternOverlay({ region, code });
    res.json(
      buildApiEnvelope(overlay, {
        region: overlay.region,
        acupointCount: overlay.acupoints.length,
        triggerPointCount: overlay.triggerPoints.length,
        dongPointCount: overlay.dongPoints.length,
      }),
    );
  });

  // 4. Pain Reverse-Lookup API: POST /api/v1/pain-lookup
  app.post('/api/v1/pain-lookup', (req, res) => {
    const rawZones = Array.isArray(req.body?.zones) ? req.body.zones : [];
    const zones = rawZones.filter((z: unknown): z is PainZoneId => typeof z === 'string');
    if (zones.length === 0) {
      res
        .status(400)
        .json(buildApiEnvelope(null, {}, '请至少传入 1 个疼痛区域 zones（例如 ["lower_back", "buttock_deep"]）。', 400));
      return;
    }
    const qualities = Array.isArray(req.body?.qualities)
      ? req.body.qualities.filter((q: unknown): q is string => typeof q === 'string')
      : [];
    const result = evaluatePainReverseLookup({ zones, qualities });
    res.json(
      buildApiEnvelope(result, {
        zoneCount: zones.length,
        muscleCandidates: result.candidateMuscles.length,
      }),
    );
  });

  // =========================================================================
  // 5. M08 PROGRESSIVE LEARNING & ASSESSMENT API (/api/v1/learning/*)
  // =========================================================================

  // 5a. Learning Map & Stage Metadata (Region x Lv.1-Lv.5 + 4-table DDL)
  app.get('/api/v1/learning/map', (req, res) => {
    const rawRegion = typeof req.query.region === 'string' ? req.query.region : 'lumbar_gluteal';
    const validRegionIds = new Set(LEARNING_REGIONS.map((r) => r.id));
    const region: LearningRegionId = validRegionIds.has(rawRegion as LearningRegionId)
      ? (rawRegion as LearningRegionId)
      : 'lumbar_gluteal';
    const freePracticeMode = req.query.free === '1' || req.query.free === 'true';

    const mapData = computeRegionStageMap({
      region,
      progressMap: {},
      srsQueue: {},
      freePracticeMode,
    });

    const payload = {
      region,
      regions: LEARNING_REGIONS,
      map: mapData,
      pilotStructures: region === 'lumbar_gluteal' ? LUMBAR_GLUTEAL_STRUCTURES : [],
      totalBankQuestions: PROGRESSIVE_QUESTIONS.filter((q) => q.region === region).length,
      mysqlDdl: PROGRESSIVE_LEARNING_MYSQL_DDL,
    };

    res.json({
      ...buildApiEnvelope(payload, { region, totalBankQuestions: payload.totalBankQuestions }),
      ...payload,
    });
  });

  // 2. Smart Deck Draw (stage / free / due_review / structure)
  app.post('/api/v1/learning/draw', (req, res) => {
    const modeRaw = req.body?.mode;
    const validModes: ProgressiveDrawMode[] = ['stage', 'free', 'due_review', 'structure'];
    const mode: ProgressiveDrawMode = validModes.includes(modeRaw) ? modeRaw : 'stage';

    const regionRaw = req.body?.region;
    const validRegionIds = new Set(LEARNING_REGIONS.map((r) => r.id));
    const region: LearningRegionId = validRegionIds.has(regionRaw)
      ? regionRaw
      : 'lumbar_gluteal';

    const levelNum = Number(req.body?.level);
    const stageLevel: StageLevel | undefined =
      levelNum >= 1 && levelNum <= 5 ? (levelNum as StageLevel) : undefined;
    const limit = Math.max(1, Math.min(Number(req.body?.limit) || 10, 30));
    const structureAssetId =
      typeof req.body?.structureAssetId === 'string' ? req.body.structureAssetId : undefined;
    const dueQuestionIds = Array.isArray(req.body?.dueQuestionIds)
      ? req.body.dueQuestionIds.filter((x: unknown): x is string => typeof x === 'string')
      : undefined;
    const seed = typeof req.body?.seed === 'number' ? req.body.seed : undefined;

    const questions = buildProgressiveDeck({
      mode,
      region,
      stageLevel: mode === 'stage' ? (stageLevel ?? 1) : stageLevel,
      limit,
      structureAssetId,
      dueQuestionIds,
      seed,
    });

    const drawPayload = {
      mode,
      region,
      stageLevel: stageLevel ?? null,
      count: questions.length,
      questions,
    };

    res.json({
      ...buildApiEnvelope(drawPayload, { mode, region, count: questions.length }),
      ...drawPayload,
    });
  });

  // 5c. Single Answer Grading + SRS Schedule + Optional Stage Unlock Check
  app.post('/api/v1/learning/grade', (req, res) => {
    const questionId = typeof req.body?.questionId === 'string' ? req.body.questionId : '';
    const pickedKey = req.body?.pickedKey as AnswerKey;
    const correctKey = req.body?.correctKey as AnswerKey | undefined;
    const masteryRating = req.body?.masteryRating as MasteryRating | undefined;

    if (!questionId || !['A', 'B', 'C', 'D'].includes(pickedKey)) {
      res
        .status(400)
        .json({
          ...buildApiEnvelope(null, {}, '缺少有效的 questionId 或 pickedKey (A/B/C/D)。', 400),
          error: '缺少有效的 questionId 或 pickedKey (A/B/C/D)。',
        });
      return;
    }

    const graded = gradeSingleProgressiveAnswer({
      questionId,
      pickedKey,
      correctKey: correctKey && ['A', 'B', 'C', 'D'].includes(correctKey) ? correctKey : undefined,
      masteryRating:
        masteryRating && ['forgot', 'fuzzy', 'mastered'].includes(masteryRating)
          ? masteryRating
          : undefined,
      existingSrs: req.body?.existingSrs,
    });

    if (!graded.ok) {
      res.status(404).json({
        ...buildApiEnvelope(null, { questionId }, graded.error, 404),
        error: graded.error,
      });
      return;
    }

    let stageSummary = null;
    if (
      req.body?.sessionSummary &&
      typeof req.body.sessionSummary.totalQuestions === 'number' &&
      typeof req.body.sessionSummary.correctCount === 'number'
    ) {
      const sLevel = Number(req.body.sessionSummary.stageLevel);
      if (sLevel >= 1 && sLevel <= 5) {
        stageSummary = evaluateProgressiveStageCompletion({
          region: graded.question.region,
          stageLevel: sLevel as StageLevel,
          totalQuestions: req.body.sessionSummary.totalQuestions,
          correctCount: req.body.sessionSummary.correctCount,
          existingProgress: req.body.sessionSummary.existingProgress,
        });
      }
    }

    const gradePayload = {
      questionId: graded.question.id,
      isCorrect: graded.isCorrect,
      correctKey: correctKey ?? graded.question.correctKey,
      explanation: graded.question.explanation,
      mnemonic: graded.question.mnemonic,
      knowledgeTag: graded.question.knowledgeTag,
      structureKey: graded.question.structureKey,
      nerveId: graded.question.nerveId ?? null,
      landmarkId: graded.question.landmarkId ?? null,
      clinicalReview: graded.question.clinicalReview ?? null,
      srsItem: graded.srsItem,
      stageSummary,
    };

    res.json({
      ...buildApiEnvelope(gradePayload, { questionId: graded.question.id, isCorrect: graded.isCorrect }),
      ...gradePayload,
    });
  });

  // =========================================================================
  // M11 CLINICAL DECISION ENGINE API (/api/v1/clinical/*)
  // =========================================================================

  // Phase-1 Architecture Deliverables (MySQL 8 DDL, ER, JSON Schema, API Spec)
  app.get('/api/v1/clinical/deliverables', (_req, res) => {
    res.json({
      version: '1.0.0',
      sql: M11_MYSQL_DDL_SQL,
      erMermaid: M11_ER_MERMAID,
      ruleJsonSchema: M11_RULE_JSON_SCHEMA,
      openApiSpec: M11_OPENAPI_SPEC,
    });
  });

  // Full server-side evaluation (Rules P0-P5, Safety Gate, Imaging Match, Outcome Alert)
  app.post('/api/v1/clinical/evaluate', (req, res) => {
    const caseData = req.body?.caseRecord;
    if (!isValidClinicalCasePayload(caseData)) {
      res.status(400).json({ error: '无效的病例数据结构，无法执行 M11 引擎评估。' });
      return;
    }
    const rules: DecisionRule[] = Array.isArray(req.body?.rules) && req.body.rules.length > 0
      ? req.body.rules
      : DEFAULT_DECISION_RULES;

    const ruleResult = evaluateDecisionRules(caseData, rules);
    const safety = evaluateSafetyGate(caseData, rules);
    const imagingMatch = evaluateImagingClinicalMatch(caseData);
    const outcomeTrend = evaluateOutcomeAndRevisionAlert(caseData);

    res.json({
      evaluatedServerSide: true,
      safety,
      imagingMatch,
      outcomeTrend,
      ruleLogs: ruleResult.logs,
      triggeredCount: ruleResult.triggeredLogs.length,
      conflicts: ruleResult.conflicts,
    });
  });

  // Mandatory Server-Side Safety Re-Check before executing treatment (Section 13)
  app.post('/api/v1/clinical/treatment-safety-check', (req, res) => {
    const caseData = req.body?.caseRecord;
    if (!isValidClinicalCasePayload(caseData)) {
      res.status(400).json({ error: '缺少合法病例数据，服务端安全复核拒绝放行。' });
      return;
    }
    // Always include approved baseline P0/P1 safety rules on the server so clients cannot strip them
    const clientRules: DecisionRule[] = Array.isArray(req.body?.rules) ? req.body.rules : [];
    const mergedMap = new Map<string, DecisionRule>();
    DEFAULT_DECISION_RULES.forEach((r) => mergedMap.set(r.rule_code, r));
    clientRules.forEach((r) => {
      if (r && typeof r.rule_code === 'string' && r.priority !== 'P0' && r.priority !== 'P1') {
        mergedMap.set(r.rule_code, r);
      }
    });

    const safety = evaluateSafetyGate(caseData, Array.from(mergedMap.values()));

    if (!safety.canProceedRoutineTreatment) {
      res.status(422).json({
        checkedServerSide: true,
        allowed: false,
        error: safety.requiresUrgentReferral
          ? '【服务端 P0 安全拦截】检测到紧急危险征象或病情恶化，已阻止进入常规治疗执行并建议立即转诊评估。'
          : '【服务端安全拦截】存在操作禁忌或缺失必要安全复核信息，已阻止高风险操作放行。',
        safety,
      });
      return;
    }

    res.json({
      checkedServerSide: true,
      allowed: true,
      message: '服务端 M11 安全风控复核通过：未命中 P0/P1 阻断项，可由执业医生最终审核并记录执行。',
      safety,
    });
  });

  // Section 15: AI Auxiliary Clinical Analysis (Strictly bounded; never diagnoses or bypasses safety)
  app.post('/api/v1/clinical/ai-assist', async (req, res) => {
    const caseData = req.body?.caseRecord;
    const focusQuestion =
      typeof req.body?.focusQuestion === 'string' ? req.body.focusQuestion.trim().slice(0, 240) : '';

    if (!isValidClinicalCasePayload(caseData)) {
      res.status(400).json({ error: '缺少合法病例数据，无法调用 AI 辅助分析。' });
      return;
    }

    if (focusQuestion && FORBIDDEN_NEEDLING_PARAM_REGEX.test(focusQuestion)) {
      res.status(400).json({
        error:
          '【合规拦截】AI 辅助层严禁推算或生成任何浮针/侵入性操作的进针深度、角度、方向及扫散参数。',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: '服务端尚未配置有效的 GEMINI_API_KEY，无法调用 AI 临床辅助整理接口。',
      });
      return;
    }

    const safety = evaluateSafetyGate(caseData, DEFAULT_DECISION_RULES);
    const imagingMatch = evaluateImagingClinicalMatch(caseData);

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const systemInstruction = [
        '你是 Anatomy3D v3.0 M11 临床决策引擎的「AI 辅助分析层」（非诊断医生、非规则替代品）。',
        '严格遵守以下权限边界：',
        '1. 仅可做病史摘要、解剖定位假设归纳、支持/反对/缺失证据梳理、建议补充检查与病例复盘，严禁下达确诊结论。',
        '2. 严禁自行解除安全拦截，若存在红旗征或禁忌必须置于 safety_concerns 首位。',
        '3. 严禁推算或给出任何浮针、针刀、注射等侵入性操作的进针深度、角度、方向或扫散范围参数。',
        '4. 必须保留不确定性（uncertainties），禁止将未经审核的学术观点表述为通用医学事实。',
        '5. 严格返回符合 JSON Schema 的简体中文 JSON，且 requires_clinician_review 恒为 true。',
      ].join('\n');

      const sanitizedDigest = {
        caseTitle: caseData.caseTitle,
        status: caseData.caseStatus,
        history: {
          primaryLocation: caseData.history.primaryLocation,
          duration: caseData.history.durationText,
          nrsPain: caseData.history.nrsPain,
          painQualities: caseData.history.painQualities,
          propagation: caseData.history.propagation,
          sensoryAbnormalArea: caseData.history.sensoryAbnormalArea,
          motorWeaknessNotes: caseData.history.motorWeaknessNotes,
          redFlags: caseData.history.redFlags,
        },
        exam: {
          palpation: caseData.examination.palpationRecords.map((p) => ({
            structure: p.structureLabel,
            reproducesSymptom: p.reproducesFamiliarSymptom,
            level: p.verificationLevel,
          })),
          positiveTests: caseData.examination.provocationTests
            .filter((t) => t.status === 'positive')
            .map((t) => t.name),
          neuroHypothesis: caseData.examination.neuroAssessment.hypothesisType,
          suspectedRoots: caseData.examination.neuroAssessment.suspectedRoots,
        },
        imagingMatch: imagingMatch.label,
        serverSafetySummary: {
          requiresUrgentReferral: safety.requiresUrgentReferral,
          blockedCount: safety.blockedProcedures.length,
        },
        sessionsCount: caseData.sessions.length,
        focusQuestion: focusQuestion || '请梳理当前病例的三步定位证据三栏、缺失信息与下一步复核重点。',
      };

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: systemInstruction,
        input: `以下是去标识化结构病例摘要（JSON）：\n${JSON.stringify(sanitizedDigest, null, 2)}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: CLINICAL_AI_ASSIST_SCHEMA,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'AI 辅助分析返回为空，请稍后重试。' });
        return;
      }

      const parsed = JSON.parse(rawText);
      // Force clinician review flag true on server regardless of model output
      parsed.requires_clinician_review = true;

      res.json({ assist: parsed });
    } catch (err) {
      const message = err instanceof Error ? err.message : '未知上游异常';
      console.error('[api/v1/clinical/ai-assist] Error:', message);
      res.status(502).json({ error: `AI 辅助分析调用失败：${message}` });
    }
  });

  app.post('/api/ai/draft', async (req, res) => {
    const rawTopic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : '';
    const structureKey =
      typeof req.body?.structureKey === 'string' ? req.body.structureKey.trim() : 'back_muscles_l';
    const structureName =
      typeof req.body?.structureName === 'string' ? req.body.structureName.trim() : structureKey;
    const focusType =
      typeof req.body?.focusType === 'string' ? req.body.focusType.trim() : 'clinical_reasoning';

    if (!rawTopic || rawTopic.length < 2 || rawTopic.length > 240) {
      res.status(400).json({ error: '请输入 2–240 字的主题或知识点描述。' });
      return;
    }

    if (FORBIDDEN_NEEDLING_PARAM_REGEX.test(rawTopic)) {
      res.status(400).json({
        error:
          '【合规拦截】浮针与针刺操作的进针深度、角度、方向及扫散范围仅可采用经审核的专业规范，系统严禁使用 AI 根据三维模型推算操作参数。',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: '服务端尚未配置有效的 GEMINI_API_KEY，无法调用 AI 草稿生成接口。',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const systemInstruction = [
        '你是 Anatomy3D v3.0 医学教育出题辅助编辑。',
        '所有生成内容均为「待人工审核草稿」，必须遵循循证医学与解剖事实，严禁编造临床数据或给出危险侵入性操作建议。',
        '严禁推算或给出任何浮针/针刺的进针深度毫米数、进针角度或扫散范围参数。',
        '若涉及中医经络与现代解剖或浮针理论，必须明确保持概念边界，不得直接画等号。',
        '严格返回符合给定 JSON Schema 的简体中文单选题。',
      ].join('\n');

      const focusLabelMap: Record<string, string> = {
        clinical_reasoning: '临床鉴别诊断与红旗征排查',
        anatomy_function: '功能解剖、肌筋膜协同与神经支配',
        tcm_contrast: '中医经络腧穴局部解剖安全（不与西医直接画等号）',
        fuzhen_theory: '浮针患肌理论、RAP原则与危险解剖排查（严禁涉及进针深度/角度/扫散参数）',
      };

      const userPrompt = [
        `考核方向：${focusLabelMap[focusType] ?? focusLabelMap.clinical_reasoning}`,
        `关联三维结构：${structureName} (${structureKey})`,
        `用户命题主题：${rawTopic}`,
        '请生成 1 道高质量单选题（A/B/C/D 四个选项，唯一最佳答案，含详细临床鉴别解析）。',
      ].join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: systemInstruction,
        input: userPrompt,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: QUIZ_DRAFT_SCHEMA,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: '模型返回为空，请稍后重试。' });
        return;
      }

      const parsed = JSON.parse(rawText);
      if (
        !parsed ||
        typeof parsed.stem !== 'string' ||
        !Array.isArray(parsed.options) ||
        parsed.options.length !== 4 ||
        !['A', 'B', 'C', 'D'].includes(parsed.correct_key) ||
        typeof parsed.explanation !== 'string'
      ) {
        res.status(502).json({ error: '模型输出格式不符合题库规范，请重新生成。' });
        return;
      }

      res.json({
        draft: {
          stem: parsed.stem,
          options: parsed.options,
          correct_key: parsed.correct_key,
          explanation: parsed.explanation,
          structure_key: structureKey,
          topicTag: typeof parsed.topicTag === 'string' ? parsed.topicTag : '临床审核草稿',
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : '未知上游异常';
      console.error('[api/ai/draft] Error:', message);
      res.status(502).json({
        error: `AI 草稿生成失败：${message}`,
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Anatomy3D v3.0 server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp();
