import assert from 'node:assert/strict';
import test from 'node:test';
import { CLINICAL_PROFILE_BY_KEY } from '../data/anatomyCatalog';
import {
  FU_AFFECTED_MUSCLES,
  FU_QUIZ_QUESTIONS,
  FU_RAP_PROTOCOLS,
  FU_TECHNIQUE_STANDARDS,
  INITIAL_FU_CASES,
} from '../data/fuzhenData';
import { JOINT_LANDMARKS, NERVE_CATALOG } from '../data/knowledgeGraph';
import {
  DERMATOME_MYOTOMES,
  IMAGING_CASES_V3,
  JOINT_MOTIONS_V3,
  LUMBAR_ETIOLOGIES,
  PHYSICAL_EXAMS_V3,
  TCM_MERIDIAN_QUIZ_QUESTIONS,
} from '../data/v3ClinicalData';
import {
  buildUnifiedStructureV3Links,
  computeFuOutcomeDelta,
  evaluateLumbarDiagnosis,
  formatKnowledgeTypeZh,
  rankFuAffectedMuscles,
} from './v3Engines';

const nerveIds = new Set(NERVE_CATALOG.map((n) => n.id));
const landmarkIds = new Set(JOINT_LANDMARKS.map((l) => l.id));

test('v3ClinicalData foreign keys resolve to valid 3D catalog, nerves, and landmarks', () => {
  for (const motion of JOINT_MOTIONS_V3) {
    for (const k of [...motion.agonistKeys, ...motion.antagonistKeys, ...motion.synergistKeys]) {
      assert.ok(CLINICAL_PROFILE_BY_KEY[k], `Missing structureKey ${k} in ${motion.id}`);
    }
  }
  for (const dm of DERMATOME_MYOTOMES) {
    assert.ok(CLINICAL_PROFILE_BY_KEY[dm.structureKey], `Missing structureKey ${dm.structureKey} in ${dm.root}`);
  }
  for (const ex of PHYSICAL_EXAMS_V3) {
    for (const k of ex.targetStructureKeys) {
      assert.ok(CLINICAL_PROFILE_BY_KEY[k], `Missing structureKey ${k} in ${ex.id}`);
    }
    for (const nid of ex.targetNerveIds) {
      assert.ok(nerveIds.has(nid), `Missing nerveId ${nid} in ${ex.id}`);
    }
  }
  for (const et of LUMBAR_ETIOLOGIES) {
    for (const k of et.linkedStructureKeys) {
      assert.ok(CLINICAL_PROFILE_BY_KEY[k], `Missing structureKey ${k} in ${et.id}`);
    }
    for (const nid of et.linkedNerveIds) {
      assert.ok(nerveIds.has(nid), `Missing nerveId ${nid} in ${et.id}`);
    }
    for (const lid of et.linkedLandmarkIds) {
      assert.ok(landmarkIds.has(lid), `Missing landmarkId ${lid} in ${et.id}`);
    }
  }
  for (const img of IMAGING_CASES_V3) {
    for (const k of img.linkedStructureKeys) {
      assert.ok(CLINICAL_PROFILE_BY_KEY[k], `Missing structureKey ${k} in ${img.id}`);
    }
    for (const ann of img.annotations) {
      if (ann.structureKey) assert.ok(CLINICAL_PROFILE_BY_KEY[ann.structureKey], `Missing ann structureKey ${ann.structureKey}`);
      if (ann.nerveId) assert.ok(nerveIds.has(ann.nerveId), `Missing ann nerveId ${ann.nerveId}`);
      if (ann.landmarkId) assert.ok(landmarkIds.has(ann.landmarkId), `Missing ann landmarkId ${ann.landmarkId}`);
    }
  }
  for (const q of [...TCM_MERIDIAN_QUIZ_QUESTIONS, ...FU_QUIZ_QUESTIONS]) {
    assert.ok(CLINICAL_PROFILE_BY_KEY[q.structure_key], `Missing quiz structure_key ${q.structure_key} in ${q.id}`);
  }
});

test('fuzhenData foreign keys and safety compliance notices are intact', () => {
  const fmIds = new Set(FU_AFFECTED_MUSCLES.map((m) => m.id));
  const rapIds = new Set(FU_RAP_PROTOCOLS.map((r) => r.id));

  for (const fm of FU_AFFECTED_MUSCLES) {
    assert.ok(CLINICAL_PROFILE_BY_KEY[fm.structureKey], `Missing Fu structureKey ${fm.structureKey}`);
    assert.ok(fm.subcutaneousLayers.length >= 3);
  }
  for (const rap of FU_RAP_PROTOCOLS) {
    assert.ok(fmIds.has(rap.targetAffectedMuscleId), `Missing Fu muscle ${rap.targetAffectedMuscleId}`);
    assert.ok(CLINICAL_PROFILE_BY_KEY[rap.structureKey], `Missing RAP structureKey ${rap.structureKey}`);
  }
  for (const c of INITIAL_FU_CASES) {
    assert.ok(rapIds.has(c.rapProtocolId), `Missing RAP ${c.rapProtocolId}`);
    for (const fmId of c.affectedMuscleIds) {
      assert.ok(fmIds.has(fmId), `Missing case muscle ${fmId}`);
    }
    for (const k of c.structureKeys) {
      assert.ok(CLINICAL_PROFILE_BY_KEY[k], `Missing case structure ${k}`);
    }
  }
  assert.ok(
    FU_TECHNIQUE_STANDARDS.every((s) => s.complianceNotice.includes('严禁') || s.complianceNotice.includes('不提供 AI')),
    'Fu technique standards must explicitly prohibit AI needling parameter computation'
  );
});

test('evaluateLumbarDiagnosis scores radiculopathy vs myofascial and escalates red flags', () => {
  const radicular = evaluateLumbarDiagnosis(
    ['sym_below_knee_radicular', 'sym_numbness_weakness'],
    { exam_slr_pos: 'positive', exam_mmt_reflex_pos: 'positive', exam_ql_tender: 'negative' }
  );
  assert.equal(radicular.hasRedFlag, false);
  assert.equal(radicular.differentials[0].profile.id, 'radiculopathy');
  assert.equal(radicular.differentials[0].likelihood, 'high');
  assert.equal(radicular.differentials.length, 6);

  const redFlag = evaluateLumbarDiagnosis(
    ['sym_paraspinal_ache', 'sym_red_flag_cauda'],
    { exam_ql_tender: 'positive' }
  );
  assert.equal(redFlag.hasRedFlag, true);
  assert.equal(redFlag.differentials[0].profile.id, 'non_msk_red_flag');
  assert.equal(redFlag.differentials[0].likelihood, 'urgent_rule_out');
});

test('rankFuAffectedMuscles ranks lumbar & heel pain accurately', () => {
  const lbpHits = rankFuAffectedMuscles('翻身起立痛 下腰痛');
  assert.ok(lbpHits.length >= 1);
  assert.equal(lbpHits[0].record.id, 'FU-AM-QL');

  const heelHits = rankFuAffectedMuscles('足跟痛 晨起');
  assert.ok(heelHits.length >= 1);
  assert.equal(heelHits[0].record.id, 'FU-AM-CALF');
});

test('computeFuOutcomeDelta and buildUnifiedStructureV3Links return expected structured metrics', () => {
  const delta = computeFuOutcomeDelta({
    nrsBefore: 7,
    nrsAfter: 2,
    romBeforeDeg: 35,
    romAfterDeg: 58,
  });
  assert.equal(delta.nrsDelta, 5);
  assert.equal(delta.nrsReductionPct, 71);
  assert.equal(delta.romGainDeg, 23);
  assert.equal(delta.clinicallyMeaningfulPainDrop, true);

  const links = buildUnifiedStructureV3Links('back_muscles_l');
  assert.ok(links.motions.length >= 1);
  assert.ok(links.exams.length >= 1);
  assert.ok(links.imaging.length >= 1);
  assert.ok(links.fuMuscles.length >= 1);
  assert.equal(formatKnowledgeTypeZh('theoretical_hypothesis'), '理论假设');
});
