import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildApiEnvelope,
  evaluatePainReverseLookup,
  getLumbarShowcaseManifest,
  getTcmWesternOverlay,
  resolveStructureWithRelations,
  traceMyofascialCompensationPath,
} from './lumbarShowcaseEngine.ts';
import {
  LUMBAR_CALIBRATION_TARGETS,
  LUMBAR_SHOWCASE_ENTITIES,
  LUMBAR_TCM_ACUPOINT_IDS,
} from '../data/lumbarShowcaseData.ts';

test('Step 1 SQL deliverables exist with 7 core tables and 20 lumbar-gluteal coded entities', () => {
  const schemaPath = path.resolve(process.cwd(), 'database/schema_v3_core.sql');
  const seedPath = path.resolve(process.cwd(), 'database/seed_lumbar_v3.sql');
  assert.ok(fs.existsSync(schemaPath), 'database/schema_v3_core.sql must exist');
  assert.ok(fs.existsSync(seedPath), 'database/seed_lumbar_v3.sql must exist');

  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  const requiredTables = [
    'anatomy_structures',
    'muscle_details',
    'nerve_details',
    'bone_landmarks',
    'structure_relations',
    'model_structure_maps',
    'tcm_acupoints',
  ];
  for (const table of requiredTables) {
    assert.match(schemaSql, new RegExp(`CREATE TABLE IF NOT EXISTS \`?${table}\`?`, 'i'));
  }

  const seedSql = fs.readFileSync(seedPath, 'utf8');
  assert.equal(LUMBAR_SHOWCASE_ENTITIES.length, 20);
  assert.equal(LUMBAR_SHOWCASE_ENTITIES.filter((e) => e.isCore15).length, 15);
  for (const entity of LUMBAR_SHOWCASE_ENTITIES) {
    assert.ok(seedSql.includes(`'${entity.code}'`), `seed SQL must include ${entity.code}`);
  }
  for (const acuCode of ['BL23', 'BL25', 'GB30', 'BL54', 'GB29']) {
    assert.ok(seedSql.includes(`'${acuCode}'`), `seed SQL must include acupoint ${acuCode}`);
  }
});

test('API Group 1: resolveStructureWithRelations(M_QL) returns contralateral gluteus medius compensation, ipsilateral iliopsoas synergist, bony landmarks and nerves', () => {
  const res = resolveStructureWithRelations('M_QL');
  assert.ok(res, 'M_QL must resolve');
  assert.equal(res.code, 'M_QL');
  assert.equal(res.structureKey, 'back_muscles_l');
  assert.ok(res.meshNames.includes('back_muscles_l'));

  const compGroup = res.relationGroups.find((g) => g.relationType === 'compensation_for');
  assert.ok(compGroup, 'M_QL must have compensation_for relation group');
  assert.ok(
    compGroup.items.some(
      (i) => i.structureKey === 'gluteal_r' && i.lateralityHint === 'contralateral',
    ),
    'M_QL must link to contralateral gluteal_r (对侧臀中肌)',
  );

  const synGroup = res.relationGroups.find((g) => g.relationType === 'synergist_with');
  assert.ok(synGroup, 'M_QL must have synergist_with relation group');
  assert.ok(
    synGroup.items.some(
      (i) => i.structureKey === 'iliopsoas_l' && i.lateralityHint === 'ipsilateral',
    ),
    'M_QL must link to ipsilateral iliopsoas_l (同侧腰大肌)',
  );

  const landmarkIds = res.landmarks.map((l) => l.id);
  assert.ok(landmarkIds.includes('LM-RIB12'), 'includes 12th rib');
  assert.ok(landmarkIds.includes('LM-ILIAC-CREST'), 'includes iliac crest');
  assert.ok(landmarkIds.includes('LM-PSIS'), 'includes PSIS');
  assert.ok(landmarkIds.includes('LM-L34-TP'), 'includes L3-L5 transverse/facet');

  const nerveIds = res.nerves.map((n) => n.id);
  assert.ok(nerveIds.includes('NRV-SUBC'), 'includes subcostal/lumbar posterior rami');
  assert.ok(nerveIds.includes('NRV-ILIOHYPO'), 'includes iliohypogastric nerve');
});

test('API Group 2: traceMyofascialCompensationPath(M_QL, 2) traces 1-2 degree chain without duplicates', () => {
  const trace = traceMyofascialCompensationPath('M_QL', 2);
  assert.ok(trace, 'trace must succeed for M_QL');
  assert.equal(trace.originCode, 'M_QL');
  assert.equal(trace.originStructureKey, 'back_muscles_l');

  const deg1 = trace.hops.filter((h) => h.degree === 1);
  assert.ok(deg1.length >= 2, 'at least 2 first-degree hops');
  assert.equal(deg1[0].relationType, 'compensation_for');
  assert.equal(deg1[0].toStructureKey, 'gluteal_r');

  const uniqueTargets = new Set(trace.hops.map((h) => h.toStructureKey));
  assert.equal(uniqueTargets.size, trace.hops.length, 'no duplicate nodes in BFS trace');
  assert.ok(trace.chains.length >= 1, 'includes matching myofascial chains');
});

test('API Group 3: getTcmWesternOverlay(lumbar_gluteal) returns all 5 lumbar acupoints with safety red lines and zero banned concepts', () => {
  const overlay = getTcmWesternOverlay({ region: 'lumbar_gluteal' });
  const ids = overlay.acupoints.map((a) => a.point.id);
  for (const expectedId of LUMBAR_TCM_ACUPOINT_IDS) {
    assert.ok(ids.includes(expectedId), `must include ${expectedId}`);
  }
  const huantiao = overlay.acupoints.find((a) => a.point.id === 'ACU-GB30');
  assert.ok(huantiao, 'GB30 must exist');
  assert.ok(['moderate', 'high'].includes(huantiao.safetyProfile.dangerLevel));
  assert.ok(huantiao.nearbyNerveIds.includes('NRV-SCI'));
  assert.ok(huantiao.safetyProfile.layers.length >= 4);

  const shenshu = overlay.acupoints.find((a) => a.point.id === 'ACU-BL23');
  assert.ok(shenshu, 'BL23 must exist');
  assert.equal(shenshu.safetyProfile.dangerLevel, 'high');

  const serialized = JSON.stringify(overlay);
  assert.doesNotMatch(serialized, /人神|五运六气|运气预警/);
});

test('API Group 4: evaluatePainReverseLookup ranks muscles, nerve roots, joints and exams', () => {
  const res = evaluatePainReverseLookup({
    zones: ['lumbar_paraspinal', 'gluteal_deep'],
    qualities: ['酸胀', '沿腿外侧放射痛'],
  });
  assert.ok(res.candidateMuscles.length >= 2);
  assert.ok(res.candidateNerveRoots.some((n) => n.code === 'N_SCIATIC'));
  assert.ok(res.candidateJoints.some((j) => j.code === 'J_SIJ'));
  assert.ok(res.recommendedExams.length >= 1);
});

test('Calibration targets & API envelope format match specification', () => {
  assert.equal(LUMBAR_CALIBRATION_TARGETS.length, 10);
  const manifest = getLumbarShowcaseManifest();
  const env = buildApiEnvelope(manifest, { total: manifest.totalEntities });
  assert.equal(env.code, 0);
  assert.equal(env.msg, 'ok');
  assert.equal(env.data.totalEntities, 20);
  assert.equal(env.meta.modelVersion, 'open-anatomy-3d-0.1.0');
});
