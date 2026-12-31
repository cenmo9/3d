import assert from 'node:assert/strict';
import test from 'node:test';
import { ANATOMY_CLINICAL_CATALOG } from '../data/anatomyCatalog';
import {
  BUILTIN_CLINICAL_POINTS,
  CLINICAL_DISEASES,
  MODEL_VERSION,
  TRIGGER_POINTS,
} from '../data/clinicalPoints';
import {
  filterPointsByQueryAndPain,
  filterStructures,
  getRelatedClinicalDataForStructure,
  getVisibilityForPreset,
  inferAnatomicalSide,
  serializePointsForExport,
  validateAndBuildCustomPoint,
} from './clinicalSearch';

test('catalog contains all Open Anatomy 3D structures with Chinese names', () => {
  assert.ok(ANATOMY_CLINICAL_CATALOG.length >= 140);
  const pecLeft = ANATOMY_CLINICAL_CATALOG.find((s) => s.key === 'chest_muscles_l');
  assert.ok(pecLeft);
  assert.match(pecLeft.zhName, /胸大肌/);
  assert.ok(pecLeft.origin && pecLeft.insertion && pecLeft.innervation);
});

test('bilingual structure search matches Chinese, English, and anatomical keys', () => {
  const byZh = filterStructures(ANATOMY_CLINICAL_CATALOG, '胸大肌', 'all', 'all');
  assert.ok(byZh.length >= 2);
  assert.equal(byZh[0].key.startsWith('chest_muscles_'), true);
  assert.equal(byZh[1].key.startsWith('chest_muscles_'), true);

  const byEn = filterStructures(ANATOMY_CLINICAL_CATALOG, 'Trapezius', 'muscles', 'all');
  assert.equal(byEn.length, 2);

  const byRegion = filterStructures(ANATOMY_CLINICAL_CATALOG, '', 'skeleton', 'head-neck');
  assert.ok(byRegion.some((s) => s.key === 'skull'));
  assert.ok(byRegion.every((s) => s.system === 'skeleton' && s.region === 'head-neck'));
});

test('reverse pain lookup finds responsible muscles and trigger points', () => {
  const headacheTPs = filterPointsByQueryAndPain(TRIGGER_POINTS, '', '偏头痛/枕后痛');
  assert.ok(headacheTPs.length >= 2);
  assert.ok(headacheTPs.some((p) => p.structure === 'trapezius_l'));
  assert.ok(headacheTPs.some((p) => p.structure === 'neck_muscles_l'));

  const heelTPs = filterPointsByQueryAndPain(TRIGGER_POINTS, '', '小腿/足跟痛');
  assert.ok(heelTPs.some((p) => p.structure === 'calf_l'));
});

test('cross-linking returns trigger points, acupoints, massage zones, and diseases for a muscle', () => {
  const trapLinks = getRelatedClinicalDataForStructure(
    'trapezius_l',
    BUILTIN_CLINICAL_POINTS,
    CLINICAL_DISEASES,
  );
  assert.ok(trapLinks.triggerPoints.length >= 1);
  assert.ok(trapLinks.acupoints.some((p) => p.code === 'GB21'));
  assert.ok(trapLinks.massageZones.length >= 1);
  assert.ok(trapLinks.diseases.some((d) => d.id === 'DIS-001'));
});

test('layer presets toggle muscles and skeleton cleanly', () => {
  const musclesOnly = getVisibilityForPreset('muscles-only');
  assert.equal(musclesOnly.visibility.muscles, true);
  assert.equal(musclesOnly.visibility.skeleton, false);
  assert.equal(musclesOnly.visibility.skin, false);

  const organs = getVisibilityForPreset('internal-organs');
  assert.equal(organs.visibility.organs, true);
  assert.equal(organs.visibility.skin, true);
  assert.ok(organs.skinOpacity > 0 && organs.skinOpacity < 0.5);
});

test('custom 3D point authoring validates inputs, binds model version, and exports valid JSON', () => {
  const invalid = validateAndBuildCustomPoint(
    {
      name: '   ',
      type: 'trigger_point',
      structure: 'trapezius_l',
      position: { x: 0.08, y: 1.44, z: -0.05 },
    },
    0,
  );
  assert.equal(invalid.ok, false);

  const valid = validateAndBuildCustomPoint(
    {
      name: '测试腰方肌激痛点',
      type: 'trigger_point',
      structure: 'back_muscles_l',
      position: { x: 0.068123, y: 1.055456, z: -0.092789 },
      source: '临床笔记',
    },
    2,
  );
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.record.side, 'left');
    assert.equal(valid.record.model_version, MODEL_VERSION);
    assert.equal(valid.record.review_status, 'draft');
    assert.deepEqual(valid.record.position, { x: 0.0681, y: 1.0555, z: -0.0928 });

    const jsonStr = serializePointsForExport([valid.record]);
    const parsed = JSON.parse(jsonStr);
    assert.equal(parsed.count, 1);
    assert.equal(parsed.records[0].structure, 'back_muscles_l');
  }

  assert.equal(inferAnatomicalSide('sternum', 0.002), 'midline');
  assert.equal(inferAnatomicalSide('skin', -0.12), 'right');
});
