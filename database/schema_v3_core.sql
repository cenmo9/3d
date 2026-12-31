-- ============================================================================
-- Anatomy3D v3.0 Core Database Schema (MySQL 8.0, UTF8MB4)
-- Deliverable: database/schema_v3_core.sql
-- Scope: Unified Anatomy Entities, Muscle/Nerve/Bone Details, Bidirectional
--        Knowledge Graph with Evidence Grading, 3D Model Mesh Mapping, and
--        TCM-Western Same-Zone Acupoint Overlay with Needle Safety Layers.
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 1. 统一解剖结构实体表（肌肉 / 神经 / 关节 / 骨性标志统一编码索引）
CREATE TABLE IF NOT EXISTS anatomy_structures (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code              VARCHAR(48) NOT NULL COMMENT '全局唯一业务编码，如 M_QL / N_SCIATIC / B_PSIS',
  name_zh           VARCHAR(120) NOT NULL COMMENT '中文规范名称',
  name_en           VARCHAR(160) NOT NULL COMMENT '英文/拉丁标准解剖名',
  entity_type       ENUM('muscle', 'nerve', 'joint', 'bone_landmark', 'organ', 'vessel') NOT NULL,
  region_code       VARCHAR(48) NOT NULL COMMENT '身体大区编码，如 lumbar_gluteal',
  anatomical_layer  ENUM('superficial', 'intermediate', 'deep', 'skeletal', 'neural') NOT NULL DEFAULT 'deep',
  laterality        ENUM('bilateral', 'midline', 'left', 'right') NOT NULL DEFAULT 'bilateral',
  summary           TEXT NOT NULL COMMENT '核心临床与解剖摘要',
  evidence_level    ENUM('anatomical_fact', 'clinical_consensus', 'teaching_theory', 'hypothesis') NOT NULL DEFAULT 'anatomical_fact',
  review_status     ENUM('draft', 'pending_review', 'verified') NOT NULL DEFAULT 'verified',
  source_reference  VARCHAR(255) NOT NULL DEFAULT '',
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_anatomy_structures_code (code),
  KEY idx_anatomy_structures_region_type (region_code, entity_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='统一解剖结构实体主表';

-- 2. 肌肉详情表（起止点、功能、神经支配、体表触诊与牵涉痛）
CREATE TABLE IF NOT EXISTS muscle_details (
  structure_id        BIGINT UNSIGNED NOT NULL,
  origin_text         TEXT NOT NULL COMMENT '起点',
  insertion_text      TEXT NOT NULL COMMENT '止点',
  action_text         TEXT NOT NULL COMMENT '主要功能与双侧/单侧动作',
  innervation_text    VARCHAR(255) NOT NULL COMMENT '支配神经与脊髓节段',
  palpation_guide     TEXT NOT NULL COMMENT '体表触诊手法与定位要点',
  referred_pain_tags  JSON NOT NULL COMMENT '牵涉痛区域标签数组，用于疼痛反查',
  trigger_point_notes TEXT NULL COMMENT '激痛点分布与临床提示',
  PRIMARY KEY (structure_id),
  CONSTRAINT fk_muscle_details_structure
    FOREIGN KEY (structure_id) REFERENCES anatomy_structures(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='肌肉解剖与临床详情表';

-- 3. 神经详情表（神经走行、卡压通道、皮节/肌节与腱反射）
CREATE TABLE IF NOT EXISTS nerve_details (
  structure_id         BIGINT UNSIGNED NOT NULL,
  plexus_name          VARCHAR(64) NOT NULL COMMENT '所属神经丛（腰丛/骶丛/脊神经根等）',
  spinal_roots         VARCHAR(64) NOT NULL COMMENT '脊髓节段，如 L4-S3',
  pathway_summary      TEXT NOT NULL COMMENT '解剖走行路径',
  entrapment_sites     JSON NOT NULL COMMENT '易卡压位置及三维坐标 JSON 数组',
  sensory_distribution TEXT NOT NULL COMMENT '皮节与浅感觉异常分布区',
  motor_signs          TEXT NOT NULL COMMENT '关键肌无力与运动表现',
  reflex_changes       VARCHAR(255) NOT NULL COMMENT '对应腱反射变化',
  differential_tips    TEXT NOT NULL COMMENT '根性/干性/肌源性鉴别要点',
  PRIMARY KEY (structure_id),
  CONSTRAINT fk_nerve_details_structure
    FOREIGN KEY (structure_id) REFERENCES anatomy_structures(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='周围神经与神经根诊断详情表';

-- 4. 骨性标志与触诊坐标表（关节、骨突、触诊定位与 3D 表面坐标）
CREATE TABLE IF NOT EXISTS bone_landmarks (
  structure_id          BIGINT UNSIGNED NOT NULL,
  landmark_category     ENUM('bony_landmark', 'facet_joint', 'sacroiliac_joint', 'spinous_transverse') NOT NULL,
  palpation_guide       TEXT NOT NULL COMMENT '体表触诊定位步骤',
  joint_mechanics       TEXT NOT NULL COMMENT '生物力学与附着关系',
  clinical_significance TEXT NOT NULL COMMENT '临床定位与安全参考意义',
  pos_x                 DECIMAL(8,4) NOT NULL COMMENT '标准素体 3D X 坐标 (m)',
  pos_y                 DECIMAL(8,4) NOT NULL COMMENT '标准素体 3D Y 坐标 (m)',
  pos_z                 DECIMAL(8,4) NOT NULL COMMENT '标准素体 3D Z 坐标 (m)',
  normal_x              DECIMAL(7,4) NOT NULL DEFAULT 0.0000,
  normal_y              DECIMAL(7,4) NOT NULL DEFAULT 0.0000,
  normal_z              DECIMAL(7,4) NOT NULL DEFAULT -1.0000,
  recommended_view      ENUM('anterior', 'posterior', 'left', 'right', 'superior', 'inferior') NOT NULL DEFAULT 'posterior',
  model_version         VARCHAR(64) NOT NULL DEFAULT 'open-anatomy-3d-0.1.0',
  PRIMARY KEY (structure_id),
  KEY idx_bone_landmarks_model (model_version, landmark_category),
  CONSTRAINT fk_bone_landmarks_structure
    FOREIGN KEY (structure_id) REFERENCES anatomy_structures(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='骨性标志与关节触诊坐标表';

-- 5. 双向结构关系图谱表（肌肉-神经-骨骼-肌筋膜链-代偿/协同关系，含证据分级）
CREATE TABLE IF NOT EXISTS structure_relations (
  id                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  source_code        VARCHAR(48) NOT NULL,
  target_code        VARCHAR(48) NOT NULL,
  relation_type      ENUM(
    'origin_at',
    'inserts_at',
    'innervated_by',
    'compresses',
    'adjacent_to',
    'synergist_with',
    'antagonist_with',
    'compensation_for',
    'part_of_chain',
    'associated_with'
  ) NOT NULL,
  chain_code         VARCHAR(32) NULL COMMENT '所属肌筋膜链编码，如 SBL / LL / DFL',
  laterality_hint    ENUM('ipsilateral', 'contralateral', 'bilateral') NOT NULL DEFAULT 'ipsilateral',
  weight             TINYINT UNSIGNED NOT NULL DEFAULT 80 COMMENT '临床关联权重 0-100',
  description        TEXT NOT NULL COMMENT '机制与临床解读',
  evidence_level     ENUM('anatomical_fact', 'clinical_consensus', 'teaching_theory', 'hypothesis') NOT NULL DEFAULT 'anatomical_fact',
  source_reference   VARCHAR(255) NOT NULL DEFAULT '',
  created_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_relations_source (source_code, relation_type),
  KEY idx_relations_target (target_code, relation_type),
  KEY idx_relations_chain (chain_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='双向解剖与肌筋膜链关系图谱表';

-- 6. 3D 模型网格与坐标映射表（模型与知识库解耦核心桥梁）
CREATE TABLE IF NOT EXISTS model_structure_maps (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  model_version  VARCHAR(64) NOT NULL COMMENT '如 open-anatomy-3d-0.1.0',
  sex            ENUM('male', 'female') NOT NULL DEFAULT 'male',
  structure_code VARCHAR(48) NOT NULL COMMENT '关联 anatomy_structures.code',
  mesh_name      VARCHAR(128) NOT NULL COMMENT 'GLB 内真实 mesh.name',
  side           ENUM('left', 'right', 'midline') NOT NULL DEFAULT 'left',
  anchor_x       DECIMAL(8,4) NULL,
  anchor_y       DECIMAL(8,4) NULL,
  anchor_z       DECIMAL(8,4) NULL,
  notes          VARCHAR(255) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_model_mesh_bind (model_version, sex, structure_code, mesh_name),
  KEY idx_model_mesh_lookup (model_version, mesh_name),
  KEY idx_model_structure_lookup (structure_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='3D 模型网格名与数据库实体解耦映射表';

-- 7. 中西医同区叠层穴位与进针安全层次表（十四经穴 + 董氏奇穴 + 安全红线）
CREATE TABLE IF NOT EXISTS tcm_acupoints (
  id                       BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  point_code               VARCHAR(32) NOT NULL COMMENT '如 BL23 / BL25 / GB30 / BL54 / GB29 / DONG_2205',
  name_zh                  VARCHAR(80) NOT NULL,
  name_en                  VARCHAR(120) NOT NULL,
  category                 ENUM('meridian_acupoint', 'dong_extraordinary', 'trigger_point') NOT NULL,
  meridian_or_zone         VARCHAR(80) NOT NULL COMMENT '所属经脉或董氏部位',
  region_code              VARCHAR(48) NOT NULL COMMENT '如 lumbar_gluteal',
  linked_structure_code    VARCHAR(48) NOT NULL COMMENT '同区深层主要肌肉/结构 code',
  linked_nerve_code        VARCHAR(48) NULL COMMENT '深层邻近重点神经 code',
  traditional_location     TEXT NOT NULL COMMENT '传统国标/董氏体表定位',
  indications              JSON NOT NULL COMMENT '传统主治与临床应用数组',
  anatomy_layers_json      JSON NOT NULL COMMENT '由浅入深解剖层次数组（皮肤->筋膜->肌肉->危险层）',
  safe_depth_mm            VARCHAR(80) NOT NULL COMMENT '建议安全深度参考',
  insertion_angle          VARCHAR(255) NOT NULL COMMENT '规范进针方向',
  danger_level             ENUM('low', 'moderate', 'high') NOT NULL DEFAULT 'moderate',
  danger_redline_notes     TEXT NOT NULL COMMENT '进针安全红线与禁忌提示',
  pos_x                    DECIMAL(8,4) NOT NULL,
  pos_y                    DECIMAL(8,4) NOT NULL,
  pos_z                    DECIMAL(8,4) NOT NULL,
  normal_x                 DECIMAL(7,4) NOT NULL DEFAULT 0.0000,
  normal_y                 DECIMAL(7,4) NOT NULL DEFAULT 0.0000,
  normal_z                 DECIMAL(7,4) NOT NULL DEFAULT -1.0000,
  model_version            VARCHAR(64) NOT NULL DEFAULT 'open-anatomy-3d-0.1.0',
  source_reference         VARCHAR(255) NOT NULL DEFAULT 'GB/T 12346-2021',
  PRIMARY KEY (id),
  UNIQUE KEY uq_tcm_acupoints_code (point_code),
  KEY idx_tcm_region_struct (region_code, linked_structure_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='中西医同区叠层腧穴、董氏奇穴与安全层次表';

SET FOREIGN_KEY_CHECKS = 1;
