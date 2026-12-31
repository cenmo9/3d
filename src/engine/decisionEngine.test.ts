import test from 'node:test';
import assert from 'node:assert/strict';
import { CLINICAL_PROFILE_BY_KEY } from '../data/anatomyCatalog';
import { JOINT_LANDMARKS, NERVE_CATALOG } from '../data/knowledgeGraph';
import {
  DEFAULT_DECISION_RULES,
  M11_MYSQL_DDL_SQL,
  M11_RULE_JSON_SCHEMA,
  SEED_CLINICAL_CASES,
} from '../data/decisionRulesData';
import {
  collectCase3DLinks,
  createDecisionSnapshot,
  evaluateDecisionRules,
  evaluateImagingClinicalMatch,
  evaluateOutcomeAndRevisionAlert,
  evaluateSafetyGate,
  exportCaseReportMarkdown,
} from './decisionEngine';
import type { ClinicalCaseRecord } from '../types/decisionEngine';

function cloneSeedCase(): ClinicalCaseRecord {
  return JSON.parse(JSON.stringify(SEED_CLINICAL_CASES[0])) as ClinicalCaseRecord;
}

test('M11 seeded cases and rules reference valid 3D structures, nerves, and landmarks', () => {
  const nerveIds = new Set(NERVE_CATALOG.map((n) => n.id));
  const landmarkIds = new Set(JOINT_LANDMARKS.map((l) => l.id));

  for (const c of SEED_CLINICAL_CASES) {
    const links = collectCase3DLinks(c);
    assert.ok(links.structureKeys.length >= 2);
    links.structureKeys.forEach((k) => {
      assert.ok(CLINICAL_PROFILE_BY_KEY[k], `Invalid structureKey in case: ${k}`);
    });
    links.nerveIds.forEach((nid) => {
      assert.ok(nerveIds.has(nid), `Invalid nerveId in case: ${nid}`);
    });
    links.landmarkIds.forEach((lid) => {
      assert.ok(landmarkIds.has(lid), `Invalid landmarkId in case: ${lid}`);
    });
  }

  for (const r of DEFAULT_DECISION_RULES) {
    assert.ok(r.source.length > 0, `Rule ${r.rule_code} must have traceable source`);
    assert.ok(r.limitations.length > 0, `Rule ${r.rule_code} must document limitations`);
  }

  // Verify Phase-1 SQL & JSON Schema deliverables are valid and non-empty
  assert.ok(M11_MYSQL_DDL_SQL.includes('CREATE TABLE clinical_decision_snapshots'));
  assert.ok(M11_MYSQL_DDL_SQL.includes('CREATE TABLE clinical_diagnostic_retrospectives'));
  const parsedSchema = JSON.parse(M11_RULE_JSON_SCHEMA);
  assert.equal(parsedSchema.type, 'object');
});

test('Rule engine enforces P0 urgent red flag over routine procedures and detects conflicts', () => {
  const c = cloneSeedCase();
  // Baseline seeded case has no red flags and passes routine safety check
  const safeBaseline = evaluateSafetyGate(c, DEFAULT_DECISION_RULES);
  assert.equal(safeBaseline.requiresUrgentReferral, false);
  assert.equal(safeBaseline.canProceedRoutineTreatment, true);

  // Add Cauda Equina red flag -> P0 must block routine treatment & flag conflict
  c.history.redFlags.push('RF_CAUDA_EQUINA');
  const blocked = evaluateSafetyGate(c, DEFAULT_DECISION_RULES);
  assert.equal(blocked.requiresUrgentReferral, true);
  assert.equal(blocked.canProceedRoutineTreatment, false);
  assert.ok(blocked.p0UrgentAlerts.length >= 1);
  assert.ok(blocked.ruleConflicts.length >= 1);
});

test('P1 contraindication blocks specific high-risk procedure without over-blocking low-risk rehab', () => {
  const c = cloneSeedCase();
  c.history.redFlags = ['RF_FRACTURE_RISK']; // Not P0 Cauda, but P1 contraindication for HVLA
  c.treatmentPlan.zheng.selectedMethodCodes = ['MTH_HVLA_MANIPULATION'];

  const res = evaluateSafetyGate(c, DEFAULT_DECISION_RULES);
  assert.equal(res.requiresUrgentReferral, false);
  assert.equal(res.canProceedRoutineTreatment, false);
  assert.ok(res.blockedProcedures.some((b) => b.procedureCode === 'MTH_HVLA_MANIPULATION'));

  // Switch from HVLA to safe motor control -> unblocked!
  c.treatmentPlan.zheng.selectedMethodCodes = ['MTH_MOTOR_CONTROL'];
  const resSafe = evaluateSafetyGate(c, DEFAULT_DECISION_RULES);
  assert.equal(resSafe.canProceedRoutineTreatment, true);
});

test('Clinical-imaging concordance engine distinguishes A/B/C/D match patterns accurately', () => {
  const c = cloneSeedCase();
  // Default seed has multilevelAbnormality=true -> Case D
  assert.equal(evaluateImagingClinicalMatch(c).category, 'D_multilevel');

  // Case A: single level, matching side & segment
  c.imaging[0].multilevelAbnormality = false;
  c.imaging[0].sideConsistentWithSymptoms = true;
  c.imaging[0].segmentConsistentWithSigns = true;
  assert.equal(evaluateImagingClinicalMatch(c).category, 'A_match');

  // Case B: incidental finding (side mismatch with findings present)
  c.imaging[0].sideConsistentWithSymptoms = false;
  assert.equal(evaluateImagingClinicalMatch(c).category, 'B_incidental');

  // Case C: imaging negative despite symptoms
  c.imaging[0].keyFindings = [];
  assert.equal(evaluateImagingClinicalMatch(c).category, 'C_imaging_negative');
});

test('Outcome engine fires 2-consecutive-no-change alert and escalates worsening to safety lock', () => {
  const c = cloneSeedCase();
  c.sessions.push(
    {
      id: 'SES-002',
      sessionNo: 2,
      date: '2026-12-30',
      appliedMethods: ['MTH_MANUAL_SOFT'],
      targetStructureKeys: ['back_muscles_l'],
      preNrs: 5,
      postNrs: 5,
      preRomDeg: 55,
      postRomDeg: 55,
      functionalChangeNote: '无明显变化',
      classification: 'no_change',
      adverseEvent: '无',
      newRedFlagDetected: false,
      patientFeedback: '症状基本同前',
    },
    {
      id: 'SES-003',
      sessionNo: 3,
      date: '2027-01-02',
      appliedMethods: ['MTH_MANUAL_SOFT'],
      targetStructureKeys: ['back_muscles_l'],
      preNrs: 5,
      postNrs: 5,
      preRomDeg: 55,
      postRomDeg: 56,
      functionalChangeNote: '再次无改善',
      classification: 'no_change',
      adverseEvent: '无',
      newRedFlagDetected: false,
      patientFeedback: '弯腰仍受限',
    },
  );

  const trend = evaluateOutcomeAndRevisionAlert(c);
  assert.equal(trend.consecutiveNoChangeCount, 2);
  assert.equal(trend.triggerTwoNoChangeAlert, true);

  // Rule OUTCOME_TWO_NO_CHANGE_005 should also trigger in the rule engine
  const { triggeredLogs } = evaluateDecisionRules(c, DEFAULT_DECISION_RULES);
  assert.ok(triggeredLogs.some((l) => l.rule_code === 'OUTCOME_TWO_NO_CHANGE_005'));

  // Worsening escalates safety gate
  c.sessions.push({
    id: 'SES-004',
    sessionNo: 4,
    date: '2027-01-04',
    appliedMethods: ['MTH_MANUAL_SOFT'],
    targetStructureKeys: ['back_muscles_l'],
    preNrs: 5,
    postNrs: 8,
    preRomDeg: 55,
    postRomDeg: 30,
    functionalChangeNote: '放射痛明显加重',
    classification: 'worsening',
    adverseEvent: '下肢麻木范围扩大',
    newRedFlagDetected: true,
    patientFeedback: '痛麻明显加重',
  });
  const safety = evaluateSafetyGate(c, DEFAULT_DECISION_RULES);
  assert.equal(safety.requiresUrgentReferral, true);
  assert.equal(safety.canProceedRoutineTreatment, false);
});

test('Decision snapshot & Markdown case report export capture complete auditable state', () => {
  const c = cloneSeedCase();
  const snap = createDecisionSnapshot(
    c,
    DEFAULT_DECISION_RULES,
    'diagnosis_confirmed',
    '综合触诊与 MRI 多节段匹配结果后保留混合定位假设',
  );
  assert.ok(snap.ruleVersionsUsed.length >= 1);
  assert.ok(snap.confirmedDiagnoses.length >= 1);

  const md = exportCaseReportMarkdown(c, DEFAULT_DECISION_RULES);
  assert.ok(md.includes('Anatomy3D v3.0 · 临床诊疗决策报告'));
  assert.ok(md.includes(c.caseCode));
  assert.ok(md.includes('五、筋伤四法治疗方案'));
  assert.ok(md.includes('六、安全风控与命中规则溯源'));
});
