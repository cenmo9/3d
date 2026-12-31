import type { QuizChapter, QuizQuestion } from '../types/quiz';

/**
 * Mirrors MySQL `quiz_chapters` table.
 * Includes `is_free` field for future chapter-unlock monetization/access gating.
 */
export const QUIZ_CHAPTERS: QuizChapter[] = [
  {
    id: 1,
    chapter_no: 1,
    region: '头颈与五官',
    title: '颈源性头痛与枕颞牵涉痛',
    subtitle: '斜方肌上束、胸锁乳突肌与枕下肌群鉴别',
    is_free: true,
    sort_order: 1,
  },
  {
    id: 2,
    chapter_no: 4,
    region: '头颈与五官',
    title: '落枕、转头受限与胸廓出口卡压',
    subtitle: '肩胛提肌、斜角肌与颈神经根鉴别',
    is_free: true,
    sort_order: 2,
  },
  {
    id: 3,
    chapter_no: 10,
    region: '胸背与肩部',
    title: '胸部疼痛与前胸壁牵涉鉴别',
    subtitle: '胸大肌、胸小肌、肋间肌与心源性胸痛排查',
    is_free: true,
    sort_order: 3,
  },
  {
    id: 4,
    chapter_no: 14,
    region: '胸背与肩部',
    title: '肩周炎、肩袖劳损与“后病前痛”',
    subtitle: '冈下肌、三角肌与肩关节活动受限鉴别',
    is_free: false,
    sort_order: 4,
  },
  {
    id: 5,
    chapter_no: 22,
    region: '腰腹与骨盆',
    title: '慢性下腰痛与腰盆肌筋膜失衡',
    subtitle: '腰方肌、竖脊肌、髂腰肌与椎间盘突出鉴别',
    is_free: true,
    sort_order: 5,
  },
  {
    id: 6,
    chapter_no: 28,
    region: '腰腹与骨盆',
    title: '臀深部痛与假性坐骨神经痛',
    subtitle: '臀中肌、梨状肌卡压与L5/S1根性痛区分',
    is_free: false,
    sort_order: 6,
  },
  {
    id: 7,
    chapter_no: 36,
    region: '上肢与肘腕',
    title: '网球肘、肘外侧痛与前臂过劳',
    subtitle: '桡侧腕伸肌、肱桡肌与桡管综合征鉴别',
    is_free: true,
    sort_order: 7,
  },
  {
    id: 8,
    chapter_no: 45,
    region: '下肢与足部',
    title: '膝前痛、上下楼酸软与髌股失衡',
    subtitle: '股四头肌张力失衡与半月板损伤鉴别',
    is_free: true,
    sort_order: 8,
  },
  {
    id: 9,
    chapter_no: 52,
    region: '下肢与足部',
    title: '小腿抽筋、足跟刺痛与肌源性足底痛',
    subtitle: '比目鱼肌、腓肠肌与真性足底筋膜炎鉴别',
    is_free: false,
    sort_order: 9,
  },
];

/**
 * Hand-crafted Clinical Differential Diagnosis (`clinical_diff`)
 * and 2D Referred-Pain Atlas (`muscle_id_2d`) questions.
 */
export const HANDCRAFTED_QUIZ_QUESTIONS: QuizQuestion[] = [
  // === Chapter 1: 颈源性头痛与枕颞牵涉痛 ===
  {
    id: 'Q-CD-001',
    chapter_id: 1,
    question_type: 'clinical_diff',
    stem: '患者长期伏案，主诉单侧枕后沿颈侧向上放射至太阳穴及眼眶外上方的“问号样”牵涉痛，触诊肩井穴附近可及明显条索压痛。最可能的原发责任肌是？',
    structure_key: 'trapezius_l',
    point_id: 'TP001',
    options: [
      { key: 'A', text: '斜方肌上束激痛点（TrP1）' },
      { key: 'B', text: '胸大肌锁骨部紧张' },
      { key: 'C', text: '背阔肌下束劳损' },
      { key: 'D', text: '三角肌中束肌筋膜炎' },
    ],
    correct_key: 'A',
    explanation:
      '上斜方肌 TrP1 是颈肩肌筋膜痛最常见激痛点，其经典牵涉痛呈“问号样”沿颈后外侧上行至乳突后、颞部及眼眶外上方，常对应体表足少阳胆经肩井穴附近。',
    difficulty: 1,
  },
  {
    id: 'Q-CD-002',
    chapter_id: 1,
    question_type: 'clinical_diff',
    stem: '患者主诉前额与眼眶深部胀痛，伴体位性头晕、轻微耳鸣及流泪，头颅影像学未见异常，仰卧看手机后加重。触诊最应重点评估哪块肌肉？',
    structure_key: 'neck_muscles_l',
    point_id: 'TP002',
    options: [
      { key: 'A', text: '菱形肌内侧缘' },
      { key: 'B', text: '胸锁乳突肌（胸骨头与锁骨头）' },
      { key: 'C', text: '冈下肌外侧部' },
      { key: 'D', text: '前锯肌中下束' },
    ],
    correct_key: 'B',
    explanation:
      '胸锁乳突肌激痛点以“自主神经伴随症状”著称：胸骨头常牵涉至眼眶、前额与头顶，锁骨头常引起额痛与体位性头晕、耳鸣；触诊须避开颈动脉搏动区。',
    difficulty: 2,
  },
  {
    id: 'Q-2D-001',
    chapter_id: 1,
    question_type: 'muscle_id_2d',
    stem: '请观察下方牵涉痛图谱（蓝点为激痛点位置，橙红渐变区为牵涉痛范围），图中重点展示的是哪块肌肉？',
    diagram_preset: 'upper-trapezius',
    structure_key: 'trapezius_l',
    point_id: 'TP001',
    options: [
      { key: 'A', text: '斜方肌（上束）' },
      { key: 'B', text: '肩胛提肌' },
      { key: 'C', text: '三角肌后束' },
      { key: 'D', text: '冈上肌' },
    ],
    correct_key: 'A',
    explanation:
      '激痛点位于颈肩交界上方肌腹（肩井穴附近），牵涉痛沿颈外侧向上绕耳后投射至太阳穴及眶外侧，为斜方肌上束典型表现。',
    difficulty: 1,
  },

  // === Chapter 4: 落枕、转头受限与胸廓出口卡压 ===
  {
    id: 'Q-CD-003',
    chapter_id: 2,
    question_type: 'clinical_diff',
    stem: '患者晨起突发“落枕”，颈肩交界角剧痛，向患侧转头明显受限（几乎无法回头看身后），压痛最集中于肩胛骨上角。最可能的责任肌是？',
    structure_key: 'shoulder_muscles_r',
    point_id: 'TP006',
    options: [
      { key: 'A', text: '胸大肌胸骨部' },
      { key: 'B', text: '肩胛提肌（肩带肌群）' },
      { key: 'C', text: '肱二头肌短头' },
      { key: 'D', text: '竖脊肌下胸段' },
    ],
    correct_key: 'B',
    explanation:
      '肩胛提肌起于C1–C4横突、止于肩胛骨上角，急性挛缩导致典型“僵颈/落枕”，患者常需转动整个躯干才能回望；临床可配合董氏奇穴正筋/正宗行气动针。',
    difficulty: 1,
  },
  {
    id: 'Q-CD-004',
    chapter_id: 2,
    question_type: 'clinical_diff',
    stem: '在针刺颈后区风池穴（GB20）缓解颈源性头痛时，为确保解剖安全，最关键的进针方向与禁忌是？',
    structure_key: 'neck_muscles_l',
    point_id: 'ACU-GB20',
    options: [
      { key: 'A', text: '向内上方深刺 2 寸直达枕骨大孔' },
      { key: 'B', text: '针尖微下向鼻尖方向斜刺 0.8–1.2 寸，严禁向内上方深刺伤及延髓' },
      { key: 'C', text: '垂直向对侧乳突深刺透刺' },
      { key: 'D', text: '向后正中线平刺 2.5 寸' },
    ],
    correct_key: 'B',
    explanation:
      '风池穴位于胸锁乳突肌与斜方肌上端之间，深部邻近椎动脉与枕骨大孔内的延髓（脑干生命中枢），临床必须向鼻尖方向微下斜刺并严格控制深度。',
    difficulty: 2,
  },

  // === Chapter 10: 胸部疼痛与前胸壁牵涉鉴别 ===
  {
    id: 'Q-CD-005',
    chapter_id: 3,
    question_type: 'clinical_diff',
    stem: '患者主诉左侧前胸壁酸痛、胸闷并伴肩前牵涉不适，心电图与心肌酶排查阴性，长期含胸伏案，触诊锁骨下方及腋前襞有明显痛性结节且可复现胸闷感。最常见原因组合是？',
    structure_key: 'chest_muscles_l',
    point_id: 'TP003',
    options: [
      { key: 'A', text: '胸大肌锁骨部/胸骨部 + 胸小肌紧张短缩' },
      { key: 'B', text: '腓肠肌与比目鱼肌代偿挛缩' },
      { key: 'C', text: '腰方肌深层粘连' },
      { key: 'D', text: '股直肌近端激痛点' },
    ],
    correct_key: 'A',
    explanation:
      '排除心肺急症后，胸大肌与胸小肌激痛点是假性心绞痛与非心源性前胸痛最常见肌源性病因，常伴圆肩含胸；松解前胸筋膜并做门框扩胸牵伸可显著改善。',
    difficulty: 1,
  },
  {
    id: 'Q-CD-006',
    chapter_id: 3,
    question_type: 'clinical_diff',
    stem: '临床面对左侧前胸痛向左上臂内侧放射的患者，在进行任何胸壁推拿或激痛点松解前，首要遵循的临床鉴别原则是？',
    structure_key: 'heart',
    point_id: 'ACU-CV17',
    options: [
      { key: 'A', text: '直接大力按压胸骨与左胸大肌观察是否缓解' },
      { key: 'B', text: '先通过病史、生命体征及心电图排除急性冠脉综合征/主动脉夹层等危重症' },
      { key: 'C', text: '立即行胸椎暴力整复扳法' },
      { key: 'D', text: '仅凭压痛即可确诊肋软骨炎' },
    ],
    correct_key: 'B',
    explanation:
      '左侧胸大肌胸骨部激痛点虽可模拟心绞痛放射至左臂尺侧，但临床红旗征排查永远第一：任何伴冷汗、压榨感、呼吸困难或高危心血管病史的胸痛须先排除心源性与血管性急症。',
    difficulty: 1,
  },
  {
    id: 'Q-2D-002',
    chapter_id: 3,
    question_type: 'muscle_id_2d',
    stem: '观察下方前胸与肩前牵涉痛示意图（蓝点为激痛点，橙红区为牵涉痛范围），图中对应的责任肌肉是？',
    diagram_preset: 'pectoralis-major',
    structure_key: 'chest_muscles_l',
    point_id: 'TP003',
    options: [
      { key: 'A', text: '胸大肌' },
      { key: 'B', text: '腹直肌' },
      { key: 'C', text: '三角肌中束' },
      { key: 'D', text: '肱二头肌' },
    ],
    correct_key: 'A',
    explanation:
      '激痛点位于锁骨下方与胸壁外上区，牵涉痛覆盖前胸壁及三角肌前缘，为胸大肌典型激痛点投射模式。',
    difficulty: 1,
  },

  // === Chapter 14: 肩周炎与肩袖损伤 ===
  {
    id: 'Q-CD-007',
    chapter_id: 4,
    question_type: 'clinical_diff',
    stem: '患者主诉肩关节前侧深部剧痛、夜间压患侧即醒、无法反手摸背扣内衣，但按压肩前压痛不明显，反而在肩胛骨后方冈下窝中心深按时瞬间复现熟悉的肩前深痛。该“后病前痛”最经典源于？',
    structure_key: 'rotator_cuff_l',
    point_id: 'TP004',
    options: [
      { key: 'A', text: '肱二头肌长头肌腱完全断裂' },
      { key: 'B', text: '冈下肌（肩袖肌群）激痛点' },
      { key: 'C', text: '腹外斜肌牵拉' },
      { key: 'D', text: '桡侧腕长伸肌劳损' },
    ],
    correct_key: 'B',
    explanation:
      '冈下肌激痛点是肩前痛最容易被漏诊的“幕后真凶”，其位于肩胛背侧却精准投射至肩关节前深部与上臂前外侧，常被误诊为肩关节炎或肱二头肌腱炎。',
    difficulty: 2,
  },
  {
    id: 'Q-2D-003',
    chapter_id: 4,
    question_type: 'muscle_id_2d',
    stem: '图中蓝点位于肩胛冈下方肩胛背面，却引起肩前深部与上臂外侧橙红色牵涉痛，对应的肌肉是？',
    diagram_preset: 'infraspinatus',
    structure_key: 'rotator_cuff_l',
    point_id: 'TP004',
    options: [
      { key: 'A', text: '背阔肌' },
      { key: 'B', text: '冈下肌（肩袖肌群）' },
      { key: 'C', text: '斜方肌下束' },
      { key: 'D', text: '胸大肌' },
    ],
    correct_key: 'B',
    explanation:
      '冈下肌位于肩胛骨冈下窝，是经典“后点前痛”的肩袖代表肌，松解冈下窝中心压痛点常能立即改善肩关节内旋摸背受限。',
    difficulty: 2,
  },
  {
    id: 'Q-CD-008',
    chapter_id: 4,
    question_type: 'clinical_diff',
    stem: '在董氏奇穴临床应用中，针对“五十肩（肩周炎）手臂上举困难”，常远端取小腿内侧胫骨后缘的哪个特效穴位并配合患肩动气？',
    structure_key: 'lower_leg_l',
    point_id: 'DONG-7718',
    options: [
      { key: 'A', text: '肾关（77.18，天皇副穴）' },
      { key: 'B', text: '百会（GV20）' },
      { key: 'C', text: '关元（CV4）' },
      { key: 'D', text: '膻中（CV17）' },
    ],
    correct_key: 'A',
    explanation:
      '董氏奇穴肾关位于阴陵泉（天皇）直下1.5寸紧贴胫骨内后缘，既为补肾要穴，更是临床治疗肩周炎手臂不能上举的经典远端动气特效穴。',
    difficulty: 2,
  },

  // === Chapter 22: 慢性下腰痛与腰盆失衡 ===
  {
    id: 'Q-CD-009',
    chapter_id: 5,
    question_type: 'clinical_diff',
    stem: '久坐办公族主诉站立起身时直腰困难、同侧腰椎旁呈纵行条带状深部酸痛，偶向腹股沟放射，仰卧行托马斯试验（Thomas Test）提示患侧大腿明显抬离床面。首要责任肌是？',
    structure_key: 'iliopsoas_l',
    point_id: 'TP008',
    options: [
      { key: 'A', text: '髂腰肌（腰大肌与髂肌）' },
      { key: 'B', text: '腓骨长肌' },
      { key: 'C', text: '股二头肌长头' },
      { key: 'D', text: '胸锁乳突肌' },
    ],
    correct_key: 'A',
    explanation:
      '髂腰肌连接T12–L5椎体与股骨小转子，久坐极易短缩，托马斯试验阳性是其典型体征，常表现为脊柱旁纵行下腰痛而非横行腰痛。',
    difficulty: 1,
  },
  {
    id: 'Q-CD-010',
    chapter_id: 5,
    question_type: 'clinical_diff',
    stem: '患者弯腰提重物后出现单侧深部下腰痛，向同侧骶髂关节及股骨大转子外侧放射，咳嗽与夜间翻身痛剧，侧卧拉开第12肋与髂嵴间隙深触诱发剧痛。最可能的责任肌是？',
    structure_key: 'back_muscles_l',
    point_id: 'TP007',
    options: [
      { key: 'A', text: '腹直肌上段' },
      { key: 'B', text: '腰方肌（腰背深层肌群）' },
      { key: 'C', text: '股内侧肌' },
      { key: 'D', text: '缝匠肌' },
    ],
    correct_key: 'B',
    explanation:
      '腰方肌深居第12肋、腰椎横突与髂嵴之间，被称为“下腰痛的小丑”，其激痛点向骶髂关节、臀上及大转子放射，常令患者咳嗽翻身困难。',
    difficulty: 2,
  },
  {
    id: 'Q-2D-004',
    chapter_id: 5,
    question_type: 'muscle_id_2d',
    stem: '观察下方腰骶与髂嵴牵涉痛图谱（蓝点位于第12肋下与髂嵴间腰旁深部），该图谱对应哪块肌肉？',
    diagram_preset: 'quadratus-lumborum',
    structure_key: 'back_muscles_l',
    point_id: 'TP007',
    options: [
      { key: 'A', text: '腰方肌 / 腰段竖脊肌' },
      { key: 'B', text: '臀大肌' },
      { key: 'C', text: '股四头肌' },
      { key: 'D', text: '斜方肌下束' },
    ],
    correct_key: 'A',
    explanation:
      '蓝点位于腰椎旁第12肋与髂嵴之间，牵涉痛向下外侧覆盖骶髂关节及大转子区，为腰方肌/腰段竖脊肌的典型分布。',
    difficulty: 1,
  },

  // === Chapter 28: 臀深部痛与假性坐骨神经痛 ===
  {
    id: 'Q-CD-011',
    chapter_id: 6,
    question_type: 'clinical_diff',
    stem: '患者主诉单侧臀部深处酸痛并沿大腿后外侧放射，习惯跷二郎腿，腰椎MRI未见明显间盘压迫，FAIR试验（屈髋内收内旋）阳性，环跳穴深层触及硬结条索。首选诊断思路是？',
    structure_key: 'gluteal_l',
    point_id: 'TP009',
    options: [
      { key: 'A', text: '梨状肌综合征与臀中/小肌肌筋膜痛（假性坐骨神经痛）' },
      { key: 'B', text: '急性踝关节外侧韧带撕裂' },
      { key: 'C', text: '胸廓出口综合征' },
      { key: 'D', text: '肱骨外上髁炎' },
    ],
    correct_key: 'A',
    explanation:
      '梨状肌与臀中/小肌激痛点可卡压或模拟坐骨神经放射痛；FAIR试验阳性且腰椎影像阴性支持肌源性/梨状肌卡压，远端可配董氏灵骨、大白倒马针。',
    difficulty: 2,
  },
  {
    id: 'Q-2D-005',
    chapter_id: 6,
    question_type: 'muscle_id_2d',
    stem: '图中激痛点位于髂嵴下方及臀后外侧，牵涉痛沿臀部向大腿后外侧延伸，对应的责任肌群是？',
    diagram_preset: 'gluteus-medius',
    structure_key: 'gluteal_l',
    point_id: 'TP009',
    options: [
      { key: 'A', text: '臀中肌 / 梨状肌区' },
      { key: 'B', text: '髂腰肌' },
      { key: 'C', text: '胫骨前肌' },
      { key: 'D', text: '内收长肌' },
    ],
    correct_key: 'A',
    explanation:
      '臀中肌与深层梨状肌区激痛点既引起臀后骶髂区深痛，也可向大腿后外侧放射形成假性坐骨神经痛。',
    difficulty: 1,
  },

  // === Chapter 36: 网球肘与前臂过劳 ===
  {
    id: 'Q-CD-012',
    chapter_id: 7,
    question_type: 'clinical_diff',
    stem: '患者主诉拧毛巾、提水壶时肘关节外侧刺痛，Mill试验与Cozen抗阻伸腕试验阳性。推拿与激痛点处理时最科学的操作部位是？',
    structure_key: 'forearm_muscles_l',
    point_id: 'TP010',
    options: [
      { key: 'A', text: '用力反复垂直猛压发炎肿胀的肱骨外上髁骨膜' },
      { key: 'B', text: '松解外上髁远端 2–4cm 的前臂伸腕肌腹（如手三里/曲池附近）并配合离心训练' },
      { key: 'C', text: '仅热敷小指掌侧' },
      { key: 'D', text: '强力过度背伸肘关节' },
    ],
    correct_key: 'B',
    explanation:
      '网球肘（肱骨外上髁炎）本质是伸腕肌总腱牵拉微损伤；“远肌腹近痛点”原则强调松解前臂背侧伸肌腹激痛点以降低肌腱张力，避免直接暴压发炎骨膜。',
    difficulty: 1,
  },

  // === Chapter 45: 膝前痛与股四头肌失衡 ===
  {
    id: 'Q-CD-013',
    chapter_id: 8,
    question_type: 'clinical_diff',
    stem: '跑步爱好者主诉上下楼梯与久坐起立时髌骨前方深部酸软痛，关节无交锁弹响，麦氏征（McMurray）阴性，大腿前外侧肌腹按压紧绷酸痛。最核心的肌筋膜与生物力学机制是？',
    structure_key: 'quadriceps_l',
    point_id: 'TP011',
    options: [
      { key: 'A', text: '股直肌/股外侧肌紧张叠加股内侧斜肌（VMO）弱化致髌股负荷增高' },
      { key: 'B', text: '跟腱完全断裂' },
      { key: 'C', text: '尺神经肘管卡压' },
      { key: 'D', text: '肩袖冈上肌撕裂' },
    ],
    correct_key: 'A',
    explanation:
      '髌股关节疼痛综合征常见于股外侧肌与髂胫束过紧、股内侧斜肌激活不足导致髌骨外移；松解股四头肌激痛点并强化髋外展与末端伸膝肌力为核心方案。',
    difficulty: 1,
  },

  // === Chapter 52: 小腿抽筋与足跟痛链 ===
  {
    id: 'Q-CD-014',
    chapter_id: 9,
    question_type: 'clinical_diff',
    stem: '患者主诉足跟底与跟腱止点顽固疼痛，按压足底压痛不著，但屈膝位踝背伸明显受限，且在小腿后侧深层承山穴下方深按时立即复现足跟底酸痛。最易被忽视的责任肌是？',
    structure_key: 'calf_l',
    point_id: 'TP012',
    options: [
      { key: 'A', text: '股直肌' },
      { key: 'B', text: '比目鱼肌（小腿后群深层）' },
      { key: 'C', text: '胫骨前肌' },
      { key: 'D', text: '臀大肌' },
    ],
    correct_key: 'B',
    explanation:
      '比目鱼肌激痛点是“假性足底筋膜炎”与足跟痛的经典来源；因比目鱼肌为单关节肌（不跨膝），屈膝位拉伸小腿方能真正牵伸到比目鱼肌。',
    difficulty: 2,
  },
  {
    id: 'Q-2D-006',
    chapter_id: 9,
    question_type: 'muscle_id_2d',
    stem: '观察下方小腿后侧与足跟牵涉痛示意图（蓝点位于小腿中下段后侧，橙红区集中于足跟与跟腱止点），对应的肌肉是？',
    diagram_preset: 'soleus-calf',
    structure_key: 'calf_l',
    point_id: 'TP012',
    options: [
      { key: 'A', text: '小腿后群肌（比目鱼肌/腓肠肌）' },
      { key: 'B', text: '胫骨前肌' },
      { key: 'C', text: '腘绳肌' },
      { key: 'D', text: '大腿内收肌' },
    ],
    correct_key: 'A',
    explanation:
      '比目鱼肌下段激痛点（近承山穴深层）精准向足跟底与跟腱远端投射疼痛，临床处理足跟痛时切忌只看足底而遗漏小腿后群。',
    difficulty: 1,
  },
];
