-- ============================================================================
-- Anatomy3D v3.0 Lumbar-Gluteal Showcase Seed Data (腰臀部样板间全量种子数据)
-- Deliverable: database/seed_lumbar_v3.sql
-- Scope:
--   1. 15 Core Lumbar-Gluteal Structures + 5 Extra Bony Landmarks (20 coded entities)
--   2. 3 Myofascial Chains (SBL 后表线 / LL 侧线 / DFL 前深线) & Compensation Graph
--   3. 3D Mesh Bindings for model_version = 'open-anatomy-3d-0.1.0'
--   4. TCM-Western Same-Zone Overlay (肾俞/大肠俞/环跳/秩边/居髎 + 董氏奇穴)
-- ============================================================================

SET NAMES utf8mb4;

-- ----------------------------------------------------------------------------
-- 1. 20 Lumbar-Gluteal Entities (15 Core + 5 Extra Bony Landmarks)
-- ----------------------------------------------------------------------------
INSERT INTO anatomy_structures
  (code, name_zh, name_en, entity_type, region_code, anatomical_layer, laterality, summary, evidence_level, source_reference)
VALUES
  -- 5 Core Muscles
  ('M_QL', '腰方肌', 'Quadratus Lumborum', 'muscle', 'lumbar_gluteal', 'deep', 'bilateral',
   '位于腹后壁脊柱两侧深层，连接第12肋、L1–L4横突与髂嵴后部，是单侧下腰痛、翻身痛与对侧臀中肌无力代偿的核心枢纽。',
   'anatomical_fact', 'Gray''s Anatomy 42nd Ed.'),
  ('M_PSOAS', '腰大肌', 'Psoas Major', 'muscle', 'lumbar_gluteal', 'deep', 'bilateral',
   '起自T12–L5椎体与横突，向下与髂肌合为髂腰肌止于股骨小转子，是深前链核心与久坐纵行腰痛及腹股沟牵涉痛的重要责任肌。',
   'anatomical_fact', 'Gray''s Anatomy 42nd Ed.'),
  ('M_ES', '竖脊肌', 'Erector Spinae', 'muscle', 'lumbar_gluteal', 'intermediate', 'bilateral',
   '沿脊柱两侧纵行的核心抗重力伸展肌群（髂肋肌/最长肌/棘肌），属后表链躯干主干，由腰脊神经后支支配。',
   'anatomical_fact', 'Gray''s Anatomy 42nd Ed.'),
  ('M_GMED', '臀中肌', 'Gluteus Medius', 'muscle', 'lumbar_gluteal', 'intermediate', 'bilateral',
   '起自髂骨翼外侧面止于股骨大转子，主导单腿支撑期额状面骨盆稳定；无力时常引发Trendelenburg征及对侧腰方肌代偿提髋。',
   'anatomical_fact', 'Neumann Kinesiology'),
  ('M_PIRI', '梨状肌', 'Piriformis', 'muscle', 'lumbar_gluteal', 'deep', 'bilateral',
   '起自骶骨前面穿坐骨大孔止于股骨大转子尖端，梨状肌下孔紧邻坐骨神经主干，痉挛易致深臀综合征（假性坐骨神经痛）。',
   'anatomical_fact', '深臀综合征临床共识'),

  -- 5 Core Nerves
  ('N_L4', 'L4 神经根', 'L4 Spinal Nerve Root', 'nerve', 'lumbar_gluteal', 'neural', 'bilateral',
   '穿L4–L5椎间孔，主导胫骨前肌背伸（关键肌）、膝腱反射及小腿内侧/内踝皮节感觉。',
   'anatomical_fact', 'NASS 腰椎神经根病指南'),
  ('N_L5', 'L5 神经根', 'L5 Spinal Nerve Root', 'nerve', 'lumbar_gluteal', 'neural', 'bilateral',
   '穿L5–S1椎间孔，常在L4–L5椎间盘外侧突出受压；主导踇长伸肌（关键肌）与小腿前外侧/足背第一二趾间皮节感觉。',
   'anatomical_fact', 'NASS 腰椎神经根病指南'),
  ('N_S1', 'S1 神经根', 'S1 Spinal Nerve Root', 'nerve', 'lumbar_gluteal', 'neural', 'bilateral',
   '常在L5–S1椎间盘突出受压；主导腓肠肌/比目鱼肌跖屈（提踵无力）、跟腱反射减弱及足外侧缘/足底皮节感觉异常。',
   'anatomical_fact', 'NASS 腰椎神经根病指南'),
  ('N_SCIATIC', '坐骨神经', 'Sciatic Nerve', 'nerve', 'lumbar_gluteal', 'neural', 'bilateral',
   '起自L4–S3骶丛，经梨状肌下孔出盆腔行于臀大肌深面（环跳穴深层）向下支配大腿后侧与小腿足部。',
   'anatomical_fact', 'Gray''s Anatomy 42nd Ed.'),
  ('N_ILIOHYPO', '髂腹下神经', 'Iliohypogastric Nerve', 'nerve', 'lumbar_gluteal', 'neural', 'bilateral',
   '起自L1（常含T12）腰丛前支，斜行穿腰大肌外侧缘跨腰方肌前面，支配下腹壁与臀上外侧皮肤，卡压可致腹股沟及髂嵴上方牵拉刺痛。',
   'anatomical_fact', 'Gray''s Anatomy 42nd Ed.'),

  -- 2 Core Joints
  ('J_L4L5_FACET', 'L4–L5 腰椎小关节', 'L4-L5 Zygapophyseal (Facet) Joint', 'joint', 'lumbar_gluteal', 'skeletal', 'bilateral',
   '矢状面排列的滑膜关节，引导腰椎屈伸并限制过度旋转；后伸旋转挤压痛（Kemp征阳性）为典型小关节源性腰痛特征。',
   'anatomical_fact', 'Bogduk 临床腰椎解剖学'),
  ('J_SIJ', '骶髂关节', 'Sacroiliac Joint (SIJ)', 'joint', 'lumbar_gluteal', 'skeletal', 'bilateral',
   '连接骶骨与髂骨耳状面的承重微动关节，位于PSIS内下方（Fortin指点区），通过骨盆挤压/分离与4字试验综合评估。',
   'anatomical_fact', 'ISASS 骶髂关节临床评估规范'),

  -- 3 Core Bony Landmarks
  ('B_RIB12', '第 12 肋', '12th Rib (Floating Rib)', 'bone_landmark', 'lumbar_gluteal', 'skeletal', 'bilateral',
   '腰方肌上端骨性附着标志及肋下神经（T12）体表参考，同时界定腰部针刺规避胸膜下界与肾脏上极的安全参考线。',
   'anatomical_fact', 'Gray''s Anatomy 42nd Ed.'),
  ('B_ILIAC_CREST', '髂嵴', 'Iliac Crest', 'bone_landmark', 'lumbar_gluteal', 'skeletal', 'bilateral',
   '骨盆上缘最高骨嵴，双侧最高点连线（Tuffier线）平对L4棘突，为腰方肌下端起点、臀中肌起点与臀上皮神经跨越卡压点坐标。',
   'anatomical_fact', 'Gray''s Anatomy 42nd Ed.'),
  ('B_PSIS', '髂后上棘（PSIS）', 'Posterior Superior Iliac Spine', 'bone_landmark', 'lumbar_gluteal', 'skeletal', 'bilateral',
   '腰骶凹陷处（腰眼旁）清晰可触及的骨突，平对S2棘突水平，是评估骨盆歪斜与定位骶髂关节（Fortin征）的核心坐标。',
   'anatomical_fact', 'Gray''s Anatomy 42nd Ed.'),

  -- 5 Extra Bony Landmarks
  ('B_LUMBAR_TP_SP', 'L1–L5 棘突与横突', 'Lumbar Spinous & Transverse Processes (L1-L5)', 'bone_landmark', 'lumbar_gluteal', 'skeletal', 'midline',
   '中线棘突用于节段计数（L4平髂嵴最高点），旁开3.5–4.5cm深部为横突尖端（L3横突最长），为腰方肌/腰大肌附着与后支骨纤维管定位基准。',
   'anatomical_fact', 'Bogduk 临床腰椎解剖学'),
  ('B_SACRUM', '骶骨与骶管裂孔', 'Sacrum & Sacral Hiatus', 'bone_landmark', 'lumbar_gluteal', 'skeletal', 'midline',
   '三角形融合脊柱底板，前附梨状肌、后附多裂肌与骶结节韧带；骶管裂孔与股骨大转子连线外1/3为环跳穴国标取穴基准。',
   'anatomical_fact', 'GB/T 12346-2021 / Gray''s Anatomy'),
  ('B_ISCHIAL_TUB', '坐骨结节', 'Ischial Tuberosity', 'bone_landmark', 'lumbar_gluteal', 'skeletal', 'bilateral',
   '坐位负重骨性支点与腘绳肌近端总腱起点，紧邻坐骨神经下行通道（大转子与坐骨结节连线中点深面）。',
   'anatomical_fact', 'Gray''s Anatomy 42nd Ed.'),
  ('B_GT_FEMUR', '股骨大转子', 'Greater Trochanter of Femur', 'bone_landmark', 'lumbar_gluteal', 'skeletal', 'bilateral',
   '髋外侧最突出皮下骨突，为臀中肌、臀小肌与梨状肌共同止点，以及环跳穴/居髎穴体表精准取穴基准点。',
   'anatomical_fact', 'Gray''s Anatomy 42nd Ed.'),
  ('B_ASIS', '髂前上棘（ASIS）', 'Anterior Superior Iliac Spine', 'bone_landmark', 'lumbar_gluteal', 'skeletal', 'bilateral',
   '髂嵴前端明显骨突，与大转子最高点连线中点即为居髎穴（GB29），同时是评估骨盆前倾/后倾与股外侧皮神经穿出点的关键坐标。',
   'anatomical_fact', 'GB/T 12346-2021 / Gray''s Anatomy')
ON DUPLICATE KEY UPDATE
  summary = VALUES(summary),
  updated_at = CURRENT_TIMESTAMP;

-- ----------------------------------------------------------------------------
-- 2. Bone Landmarks 3D Palpation Coordinates (calibrated to open-anatomy-3d-0.1.0)
-- ----------------------------------------------------------------------------
INSERT INTO bone_landmarks
  (structure_id, landmark_category, palpation_guide, joint_mechanics, clinical_significance, pos_x, pos_y, pos_z, normal_x, normal_y, normal_z, recommended_view, model_version)
SELECT id, 'bony_landmark',
  '自胸廓下缘向后内侧沿最低浮肋追踪至脊柱旁3–4横指处，深吸气时轮廓清晰。',
  '腰方肌上端止点与呼吸固定锚点。',
  '腰方肌上段压痛定位及腰部针刺规避胸膜/肾脏安全上限参考。',
  0.0820, 1.1150, -0.0720, 0.3500, 0.1200, -0.9290, 'posterior', 'open-anatomy-3d-0.1.0'
FROM anatomy_structures WHERE code = 'B_RIB12'
ON DUPLICATE KEY UPDATE pos_x = VALUES(pos_x), pos_y = VALUES(pos_y), pos_z = VALUES(pos_z);

INSERT INTO bone_landmarks
  (structure_id, landmark_category, palpation_guide, joint_mechanics, clinical_significance, pos_x, pos_y, pos_z, normal_x, normal_y, normal_z, recommended_view, model_version)
SELECT id, 'bony_landmark',
  '双手叉腰触及骨盆上缘最高弧线，双侧最高点连线平对L4棘突。',
  '腰方肌下端、腹斜肌与臀中肌上缘共同骨性附着缘。',
  'Tuffier线腰椎定位基准及臀上皮神经跨越髂嵴卡压点参考。',
  0.0980, 0.9920, -0.0640, 0.6200, 0.3100, -0.7200, 'posterior', 'open-anatomy-3d-0.1.0'
FROM anatomy_structures WHERE code = 'B_ILIAC_CREST'
ON DUPLICATE KEY UPDATE pos_x = VALUES(pos_x), pos_y = VALUES(pos_y), pos_z = VALUES(pos_z);

INSERT INTO bone_landmarks
  (structure_id, landmark_category, palpation_guide, joint_mechanics, clinical_significance, pos_x, pos_y, pos_z, normal_x, normal_y, normal_z, recommended_view, model_version)
SELECT id, 'bony_landmark',
  '沿髂嵴向后下追踪至腰骶两侧皮肤浅凹（腰眼）外下方即触及圆形骨突，平对S2。',
  '骨盆旋转不对称评估基准与骶髂后韧带附着处。',
  'Fortin一指测试定位骶髂关节源性腰痛的核心坐标。',
  0.0560, 0.9420, -0.0920, 0.2400, 0.0800, -0.9670, 'posterior', 'open-anatomy-3d-0.1.0'
FROM anatomy_structures WHERE code = 'B_PSIS'
ON DUPLICATE KEY UPDATE pos_x = VALUES(pos_x), pos_y = VALUES(pos_y), pos_z = VALUES(pos_z);

INSERT INTO bone_landmarks
  (structure_id, landmark_category, palpation_guide, joint_mechanics, clinical_significance, pos_x, pos_y, pos_z, normal_x, normal_y, normal_z, recommended_view, model_version)
SELECT id, 'bony_landmark',
  '俯卧或屈髋90°于臀横纹中点内侧深压可触及坚硬坐骨支点。',
  '腘绳肌总腱与骶结节韧带近端锚点。',
  '大转子与坐骨结节连线中点深面即坐骨神经下行主干投影。',
  0.0680, 0.7850, -0.0780, 0.1500, -0.4200, -0.8950, 'posterior', 'open-anatomy-3d-0.1.0'
FROM anatomy_structures WHERE code = 'B_ISCHIAL_TUB'
ON DUPLICATE KEY UPDATE pos_x = VALUES(pos_x), pos_y = VALUES(pos_y), pos_z = VALUES(pos_z);

INSERT INTO bone_landmarks
  (structure_id, landmark_category, palpation_guide, joint_mechanics, clinical_significance, pos_x, pos_y, pos_z, normal_x, normal_y, normal_z, recommended_view, model_version)
SELECT id, 'bony_landmark',
  '站立位于髋外侧最宽处按压，轻度内外旋下肢可感知骨突随之转动。',
  '臀中肌、臀小肌与梨状肌外展外旋共同力臂止点。',
  '大转子疼痛综合征定位及环跳（GB30）/居髎（GB29）取穴基准。',
  0.1620, 0.8580, -0.0150, 0.9600, 0.0400, -0.2770, 'left', 'open-anatomy-3d-0.1.0'
FROM anatomy_structures WHERE code = 'B_GT_FEMUR'
ON DUPLICATE KEY UPDATE pos_x = VALUES(pos_x), pos_y = VALUES(pos_y), pos_z = VALUES(pos_z);

-- ----------------------------------------------------------------------------
-- 3. Bidirectional Knowledge Graph & 3 Myofascial Chains (SBL / LL / DFL)
-- ----------------------------------------------------------------------------
INSERT INTO structure_relations
  (source_code, target_code, relation_type, chain_code, laterality_hint, weight, description, evidence_level, source_reference)
VALUES
  ('M_QL', 'M_GMED', 'compensation_for', 'LL', 'contralateral', 96,
   '单腿支撑期对侧臀中肌无力致骨盆下坠（Trendelenburg趋势）时，腰方肌被迫过度提髋代偿，引发顽固单侧下腰痛。',
   'clinical_consensus', 'Neumann 肌肉骨骼运动学 / Myers 解剖列车'),
  ('M_QL', 'M_PSOAS', 'synergist_with', 'DFL', 'ipsilateral', 92,
   '腰方肌与同侧腰大肌紧邻前后协同稳定腰椎节段；慢性久坐腰痛常表现为二者同步短缩高张。',
   'clinical_consensus', 'Bogduk 临床腰椎解剖学'),
  ('M_QL', 'M_ES', 'synergist_with', 'SBL', 'ipsilateral', 88,
   '腰方肌与竖脊肌协同完成双侧腰椎后伸及单侧躯干侧屈抗负荷。',
   'anatomical_fact', 'Gray''s Anatomy 42nd Ed.'),
  ('M_QL', 'B_RIB12', 'inserts_at', 'LL', 'ipsilateral', 95,
   '腰方肌垂直纤维向上止于第12肋下缘内侧半，深吸气时协助固定浮肋。',
   'anatomical_fact', 'Gray''s Anatomy 42nd Ed.'),
  ('M_QL', 'B_LUMBAR_TP_SP', 'inserts_at', 'DFL', 'ipsilateral', 94,
   '腰方肌斜行纤维附着于L1–L4腰椎横突，单侧痉挛易致L3横突旁锐痛。',
   'anatomical_fact', 'Gray''s Anatomy 42nd Ed.'),
  ('M_QL', 'B_ILIAC_CREST', 'origin_at', 'LL', 'ipsilateral', 95,
   '腰方肌起自髂嵴后部与髂腰韧带，牵涉痛常沿髂嵴放射至骶髂关节。',
   'anatomical_fact', 'Travell & Simons 下册'),
  ('M_QL', 'N_ILIOHYPO', 'adjacent_to', NULL, 'ipsilateral', 85,
   '髂腹下神经（L1）跨行于腰方肌前面，深层筋膜张力增高可刺激引起髂嵴外上方与腹股沟牵扯痛。',
   'anatomical_fact', 'Gray''s Anatomy 42nd Ed.'),
  ('M_PIRI', 'N_SCIATIC', 'compresses', NULL, 'ipsilateral', 98,
   '坐骨神经经梨状肌下孔出盆腔（约15%变异穿行肌腹），梨状肌痉挛是深臀综合征假性坐骨痛核心机制。',
   'clinical_consensus', '深臀综合征专家共识'),
  ('M_GMED', 'B_GT_FEMUR', 'inserts_at', 'LL', 'ipsilateral', 96,
   '臀中肌止于股骨大转子外侧面，是体侧链衔接骨盆与下肢的核心枢纽。',
   'anatomical_fact', 'Gray''s Anatomy 42nd Ed.'),
  ('M_PIRI', 'B_SACRUM', 'origin_at', 'SBL', 'ipsilateral', 94,
   '梨状肌起自S2–S4骶骨前面，跨坐骨大孔外止于股骨大转子尖端。',
   'anatomical_fact', 'Gray''s Anatomy 42nd Ed.'),
  ('M_ES', 'B_PSIS', 'origin_at', 'SBL', 'ipsilateral', 90,
   '竖脊肌共同腱膜起自骶骨背面、髂嵴后部与PSIS邻近区域，沿后表链向上连续传递张力。',
   'anatomical_fact', 'Myers 解剖列车'),
  ('M_PSOAS', 'M_GMED', 'antagonist_with', 'DFL', 'ipsilateral', 84,
   '腰大肌前倾骨盆与屈髋，与后外侧伸髋/稳定臀肌形成下交叉力学拮抗。',
   'teaching_theory', 'Janda 下交叉综合征评估体系');

-- ----------------------------------------------------------------------------
-- 4. 3D Model Mesh Bindings (open-anatomy-3d-0.1.0)
-- ----------------------------------------------------------------------------
INSERT INTO model_structure_maps
  (model_version, sex, structure_code, mesh_name, side, anchor_x, anchor_y, anchor_z, notes)
VALUES
  ('open-anatomy-3d-0.1.0', 'male', 'M_QL', 'back_muscles_l', 'left', 0.0680, 1.0550, -0.0920, '腰方肌/腰背深层肌群映射网格'),
  ('open-anatomy-3d-0.1.0', 'male', 'M_ES', 'back_muscles_l', 'left', 0.0480, 1.0750, -0.0950, '腰段竖脊肌映射网格'),
  ('open-anatomy-3d-0.1.0', 'male', 'M_PSOAS', 'iliopsoas_l', 'left', 0.0680, 0.9950, 0.0680, '同侧髂腰肌/腰大肌网格'),
  ('open-anatomy-3d-0.1.0', 'male', 'M_GMED', 'gluteal_l', 'left', 0.1320, 0.9180, -0.0620, '同侧臀中肌网格'),
  ('open-anatomy-3d-0.1.0', 'male', 'M_GMED', 'gluteal_r', 'right', -0.1320, 0.9180, -0.0620, '对侧臀中肌代偿联动网格'),
  ('open-anatomy-3d-0.1.0', 'male', 'M_PIRI', 'gluteal_l', 'left', 0.1150, 0.8750, -0.1050, '深臀梨状肌区域映射网格'),
  ('open-anatomy-3d-0.1.0', 'male', 'B_RIB12', 'ribs_l', 'left', 0.0820, 1.1150, -0.0720, '第12肋下缘骨性坐标'),
  ('open-anatomy-3d-0.1.0', 'male', 'B_ILIAC_CREST', 'pelvis', 'left', 0.0980, 0.9920, -0.0640, '髂嵴骨盆缘'),
  ('open-anatomy-3d-0.1.0', 'male', 'B_PSIS', 'pelvis', 'left', 0.0560, 0.9420, -0.0920, '髂后上棘体表坐标'),
  ('open-anatomy-3d-0.1.0', 'male', 'B_LUMBAR_TP_SP', 'spine_lumbar', 'midline', 0.0360, 1.0350, -0.0680, 'L1-L5棘突与横突'),
  ('open-anatomy-3d-0.1.0', 'male', 'B_GT_FEMUR', 'femur_l', 'left', 0.1620, 0.8580, -0.0150, '股骨大转子坐标')
ON DUPLICATE KEY UPDATE
  anchor_x = VALUES(anchor_x),
  anchor_y = VALUES(anchor_y),
  anchor_z = VALUES(anchor_z);

-- ----------------------------------------------------------------------------
-- 5. TCM-Western Same-Zone Overlay (肾俞/大肠俞/环跳/秩边/居髎 + 董氏奇穴)
-- ----------------------------------------------------------------------------
INSERT INTO tcm_acupoints
  (point_code, name_zh, name_en, category, meridian_or_zone, region_code, linked_structure_code, linked_nerve_code, traditional_location, indications, anatomy_layers_json, safe_depth_mm, insertion_angle, danger_level, danger_redline_notes, pos_x, pos_y, pos_z, normal_x, normal_y, normal_z, model_version, source_reference)
VALUES
  ('BL23', '肾俞', 'Shenshu (BL23)', 'meridian_acupoint', '足太阳膀胱经', 'lumbar_gluteal', 'M_QL', 'N_ILIOHYPO',
   '在脊柱区，第2腰椎棘突下，后正中线旁开1.5寸。',
   JSON_ARRAY('慢性腰痛', '腰膝酸软', '补肾强腰', '耳鸣遗精'),
   JSON_ARRAY(
     JSON_OBJECT('depth', '0-8 mm', 'layer', '腰背皮肤与皮下脂肪', 'type', 'skin'),
     JSON_OBJECT('depth', '8-15 mm', 'layer', '胸腰筋膜后层与背阔肌腱膜', 'type', 'fascia'),
     JSON_OBJECT('depth', '15-30 mm', 'layer', '竖脊肌与腰方肌后外侧缘（目标层）', 'type', 'muscle'),
     JSON_OBJECT('depth', '> 42 mm', 'layer', '肾周脂肪囊与肾脏下极（高危禁区）', 'type', 'danger')
   ),
   '15-25 mm（0.5-1寸，不可过深直刺）',
   '直刺或略向脊柱内侧斜刺，严禁向外上方深刺肾区',
   'high',
   '深面正对肾脏与肾被膜（瘦弱体型皮下至肾被膜可<40mm），严禁过深直刺以防肾实质出血或血尿！',
   0.0450, 1.0950, -0.0950, 0.1400, 0.0200, -0.9900, 'open-anatomy-3d-0.1.0', 'GB/T 12346-2021'),

  ('BL25', '大肠俞', 'Dachangshu (BL25)', 'meridian_acupoint', '足太阳膀胱经', 'lumbar_gluteal', 'M_ES', 'N_L4',
   '在脊柱区，第4腰椎棘突下，后正中线旁开1.5寸（平两侧髂嵴最高点连线）。',
   JSON_ARRAY('腰脊痛', '坐骨神经痛', '下肢痿痹', '腹胀便秘'),
   JSON_ARRAY(
     JSON_OBJECT('depth', '0-10 mm', 'layer', '腰骶皮肤与浅筋膜', 'type', 'skin'),
     JSON_OBJECT('depth', '10-18 mm', 'layer', '致密胸腰筋膜', 'type', 'fascia'),
     JSON_OBJECT('depth', '18-38 mm', 'layer', '竖脊肌、多裂肌与L4-L5小关节外侧筋膜（目标层）', 'type', 'muscle'),
     JSON_OBJECT('depth', '> 55 mm', 'layer', '腰神经根、腰大肌及腹膜后大血管（危险层）', 'type', 'danger')
   ),
   '25-38 mm（0.8-1.2寸）',
   '直刺，平对L4棘突下间隙，避免大幅提插触碰神经根',
   'moderate',
   '深面为L4–L5神经根走行区与腹膜后腔，遇沿下肢放电样锐痛须即刻微退调整角度。',
   0.0460, 1.0080, -0.0960, 0.1200, 0.0100, -0.9930, 'open-anatomy-3d-0.1.0', 'GB/T 12346-2021'),

  ('GB30', '环跳', 'Huantiao (GB30)', 'meridian_acupoint', '足少阳胆经', 'lumbar_gluteal', 'M_PIRI', 'N_SCIATIC',
   '在臀区，股骨大转子最凸点与骶管裂孔连线的外1/3与内2/3交点处（侧卧屈股取穴）。',
   JSON_ARRAY('坐骨神经痛', '梨状肌综合征', '腰胯疼痛', '下肢痹痛'),
   JSON_ARRAY(
     JSON_OBJECT('depth', '0-18 mm', 'layer', '臀外后侧皮肤与皮下脂肪', 'type', 'skin'),
     JSON_OBJECT('depth', '18-45 mm', 'layer', '臀大肌深厚肌腹', 'type', 'muscle'),
     JSON_OBJECT('depth', '45-68 mm', 'layer', '梨状肌下缘筋膜层（目标层）', 'type', 'deep_muscle'),
     JSON_OBJECT('depth', '> 72 mm', 'layer', '坐骨神经主干与臀下动静脉（危险层）', 'type', 'danger')
   ),
   '50-70 mm（2-3寸）',
   '侧卧屈股位，针尖微向前内方指向对侧耻骨联合方向直刺',
   'moderate',
   '深面紧贴坐骨神经干与臀下血管；出现沿大腿后外侧直达足底触电感即刻微退5mm，严禁反复捣刺神经干！',
   0.1380, 0.8750, -0.0880, 0.4200, -0.0400, -0.9070, 'open-anatomy-3d-0.1.0', 'GB/T 12346-2021'),

  ('BL54', '秩边', 'Zhibian (BL54)', 'meridian_acupoint', '足太阳膀胱经', 'lumbar_gluteal', 'M_PIRI', 'N_SCIATIC',
   '在臀区，横平第4骶后孔，骶正中嵴旁开3寸（梨状肌体表核心投影区）。',
   JSON_ARRAY('腰骶痛', '深臀坐骨痛', '下肢痿痹', '小便不利'),
   JSON_ARRAY(
     JSON_OBJECT('depth', '0-15 mm', 'layer', '臀后内侧皮肤与脂肪', 'type', 'skin'),
     JSON_OBJECT('depth', '15-42 mm', 'layer', '臀大肌内侧部', 'type', 'muscle'),
     JSON_OBJECT('depth', '42-65 mm', 'layer', '梨状肌肌腹下缘与坐骨大孔出口（目标层）', 'type', 'deep_muscle'),
     JSON_OBJECT('depth', '> 70 mm', 'layer', '坐骨神经干、阴部神经与臀下血管（高危）', 'type', 'danger')
   ),
   '45-68 mm（1.5-2.5寸）',
   '直刺或略向外下方斜刺，严禁向盆腔内侧过深穿刺',
   'high',
   '深面经坐骨大孔直通盆腔脏器、阴部神经及坐骨神经主干，出现会阴或足底电击感必须即刻退针！',
   0.0820, 0.8720, -0.1060, 0.2200, -0.0300, -0.9750, 'open-anatomy-3d-0.1.0', 'GB/T 12346-2021'),

  ('GB29', '居髎', 'Juliao (GB29)', 'meridian_acupoint', '足少阳胆经', 'lumbar_gluteal', 'M_GMED', 'N_SCIATIC',
   '在髋区，髂前上棘与股骨大转子最凸点连线的中点处（臀中肌/阔筋膜张肌交界）。',
   JSON_ARRAY('髋外侧痛（GTPS）', '臀中肌劳损', '大腿外侧放射痛', '腰腿痹痛'),
   JSON_ARRAY(
     JSON_OBJECT('depth', '0-12 mm', 'layer', '髋外侧皮肤与阔筋膜', 'type', 'skin'),
     JSON_OBJECT('depth', '12-35 mm', 'layer', '阔筋膜张肌与臀中肌前部肌腹（目标层）', 'type', 'muscle'),
     JSON_OBJECT('depth', '35-52 mm', 'layer', '臀小肌与髋关节囊外侧', 'type', 'deep_muscle'),
     JSON_OBJECT('depth', '> 55 mm', 'layer', '臀上血管神经支与髋关节腔（注意规避）', 'type', 'danger')
   ),
   '25-45 mm（1-1.5寸）',
   '直刺或向大转子后上方斜刺入臀中肌肌腹，避开髋关节囊',
   'moderate',
   '切忌过深刺入髋关节腔造成关节感染或滑膜损伤；侧卧压痛明显者宜控制深度于臀中/小肌腹层。',
   0.1560, 0.8960, 0.0180, 0.9400, 0.0800, 0.3320, 'open-anatomy-3d-0.1.0', 'GB/T 12346-2021'),

  ('DONG_2205', '灵骨（董氏奇穴参考）', 'Linggu (Dong 22.05)', 'dong_extraordinary', '二二部位（手背远端取穴）', 'lumbar_gluteal', 'M_PIRI', 'N_SCIATIC',
   '手背第1、2掌骨接合处前缘凹陷中，临床常与大白（22.04）倒马远端配伍用于腰臀及坐骨痛（独立传统理论参考，不与局部解剖画等号）。',
   JSON_ARRAY('坐骨神经痛远端配伍', '急性下腰痛', '腰臀气滞血瘀'),
   JSON_ARRAY(
     JSON_OBJECT('depth', '0-3 mm', 'layer', '手背皮肤与浅静脉网', 'type', 'skin'),
     JSON_OBJECT('depth', '3-18 mm', 'layer', '第1骨间背侧肌近端（目标层）', 'type', 'muscle'),
     JSON_OBJECT('depth', '> 28 mm', 'layer', '桡动脉穿掌支与掌深弓（危险层）', 'type', 'danger')
   ),
   '18-30 mm（1-1.5寸）',
   '紧贴第一掌骨底缘直刺，孕妇禁针',
   'low',
   '避开桡动脉手背穿支，出针按压防手背青紫血肿；孕妇禁针。',
   0.2620, 0.8780, 0.0360, 0.4500, 0.1000, 0.8870, 'open-anatomy-3d-0.1.0', '杨维杰《董氏奇穴针灸学》')
ON DUPLICATE KEY UPDATE
  traditional_location = VALUES(traditional_location),
  danger_redline_notes = VALUES(danger_redline_notes);
