import { ANATOMY_STRUCTURES, type AnatomySex, type AnatomySystem } from 'open-anatomy-3d';
import type {
  AnatomicalSide,
  BodyRegion,
  MuscleLayer,
  StructureClinicalProfile,
} from '../types/anatomy';

export const SYSTEM_ZH_LABELS: Record<AnatomySystem, string> = {
  muscles: '肌肉系统',
  skeleton: '骨骼系统',
  joints: '主要关节',
  organs: '内脏器官',
  vessels: '血管循环',
  nerves: '神经系统',
  skin: '体表皮肤',
};

export const REGION_ZH_LABELS: Record<BodyRegion, string> = {
  'head-neck': '头颈部',
  'thorax-back': '胸背部',
  'abdomen-lumbar': '腰腹部',
  'upper-limb': '上肢部',
  'lower-limb': '下肢部',
  'viscera-systemic': '脏腑与脉管',
};

interface StructureDetailSeed {
  zhName: string;
  region: BodyRegion;
  layer?: MuscleLayer;
  origin?: string;
  insertion?: string;
  action?: string;
  innervation?: string;
  bloodSupply?: string;
  clinicalSummary: string;
  palpationTips?: string;
}

/**
 * Curated Chinese clinical anatomy database keyed by base anatomical structure
 * (automatically expands for left/right bilateral pairs with _l / _r suffixes).
 */
const BASE_CLINICAL_DATA: Record<string, StructureDetailSeed> = {
  // === MUSCLES ===
  trapezius: {
    zhName: '斜方肌',
    region: 'thorax-back',
    layer: '浅层',
    origin: '枕外隆凸、上项线内侧1/3、项韧带及C7–T12棘突',
    insertion: '锁骨外侧1/3、肩峰及肩胛冈上缘',
    action: '上部纤维上提并上回旋肩胛骨；中部内收肩胛骨；下部下降并协助上回旋肩胛骨',
    innervation: '副神经（XI）运动支及颈丛C3–C4本体感觉支',
    bloodSupply: '颈横动脉浅支',
    clinicalSummary: '颈肩肌筋膜疼痛综合征最高发责任肌，上束激痛点常引起颞侧与枕后牵涉痛，与紧张性头痛和长期伏案圆肩姿势高度相关。',
    palpationTips: '拇指与食指钳捏肩井穴附近肌腹，常可触及条索状紧绷带及局部抽搐反应。',
  },
  chest_muscles: {
    zhName: '胸大肌与胸前肌群',
    region: 'thorax-back',
    layer: '浅层',
    origin: '锁骨内侧半、胸骨前面、第1–6肋软骨及腹直肌鞘前层',
    insertion: '肱骨大结节嵴',
    action: '使肩关节内收、内旋及前屈；固定上肢时协助提肋吸气',
    innervation: '胸外侧神经（C5–C7）及胸内侧神经（C8–T1）',
    bloodSupply: '胸肩峰动脉胸肌支、胸廓内动脉穿支',
    clinicalSummary: '胸大肌锁骨部及胸骨部短缩可诱发圆肩驼背、胸廓出口压迫及前胸/肩前牵涉痛，临床须与心源性胸痛严格鉴别。',
    palpationTips: '沿锁骨下方及腋前襞钳捏触诊，寻找痛性结节与胸小肌深层压痛。',
  },
  deltoid: {
    zhName: '三角肌',
    region: 'upper-limb',
    layer: '浅层',
    origin: '锁骨外侧1/3前缘、肩峰外侧缘及肩胛冈下唇',
    insertion: '肱骨三角肌粗隆',
    action: '前束屈曲内旋肩关节；中束外展肩关节；后束后伸外旋肩关节',
    innervation: '腋神经（C5–C6）',
    bloodSupply: '旋肱后动脉、胸肩峰动脉三角肌支',
    clinicalSummary: '肩峰下撞击综合征与肩周炎常见继发紧张肌，外侧痛须警惕腋神经卡压或冈上肌/冈下肌牵涉痛。',
    palpationTips: '肩关节微外展时沿肩峰下2–3横指分前、中、后三束横向拨动触诊。',
  },
  rotator_cuff: {
    zhName: '肩袖肌群（冈上/冈下/小圆/肩胛下肌）',
    region: 'thorax-back',
    layer: '深层',
    origin: '肩胛骨冈上窝、冈下窝、肩胛下窝及肩胛骨外侧缘',
    insertion: '肱骨大结节（冈上/冈下/小圆肌）及小结节（肩胛下肌）',
    action: '动态稳定盂肱关节，协同完成外展启动、外旋与内旋',
    innervation: '肩胛上神经（C5–C6）、腋神经及肩胛下神经',
    bloodSupply: '肩胛上动脉、旋肩胛动脉',
    clinicalSummary: '肩痛与夜间痛的核心深层肌群，冈下肌激痛点经典投射至肩前深处（易误诊为肱二头肌腱炎），冈上肌肌腱最易发生退变撕裂。',
    palpationTips: '在肩胛冈下方冈下窝中心深按，常诱发典型肩前深部酸胀牵涉感。',
  },
  shoulder_muscles: {
    zhName: '肩带肌群（菱形肌/肩胛提肌/前锯肌）',
    region: 'thorax-back',
    layer: '中层',
    origin: 'C1–C4横突（肩胛提肌）、C7–T5棘突（菱形肌）、第1–8肋外侧面（前锯肌）',
    insertion: '肩胛骨上角及内侧缘全长',
    action: '稳定肩胛胸壁关节，控制肩胛骨上提、内收、前伸与旋转',
    innervation: '肩胛背神经（C4–C5）、胸长神经（C5–C7）',
    bloodSupply: '颈横动脉深支（肩胛背动脉）、胸外侧动脉',
    clinicalSummary: '落枕与膏肓区顽固酸痛的高发区域，肩胛提肌止点（肩胛上角）压痛常导致转头受限。',
    palpationTips: '循肩胛骨内侧缘自上角向下深压，重点探查肩胛上角及肩胛脊内侧缘。',
  },
  neck_muscles: {
    zhName: '颈部肌群（胸锁乳突肌/斜角肌/颈夹肌）',
    region: 'head-neck',
    layer: '中层',
    origin: '胸骨柄与锁骨内侧（胸锁乳突肌）；C2–C7横突（斜角肌）；项韧带及上胸椎棘突（夹肌）',
    insertion: '颞骨乳突、第1–2肋骨及上颈椎横突',
    action: '屈伸、侧屈与旋转颈椎，斜角肌协助上提上位肋骨呼吸',
    innervation: '副神经（XI）及颈神经前支/后支（C2–C8）',
    bloodSupply: '枕动脉、甲状腺上动脉、颈升动脉',
    clinicalSummary: '斜角肌紧张可卡压臂丛与锁骨下动脉引起上肢麻木（胸廓出口综合征）；胸锁乳突肌激痛点可引起眼眶痛、耳鸣与头晕。',
    palpationTips: '避开颈动脉窦与颈外静脉，轻柔钳捏胸锁乳突肌腹并在其后缘触诊前中斜角肌。',
  },
  back_muscles: {
    zhName: '背部肌群（竖脊肌/背阔肌/腰方肌区）',
    region: 'abdomen-lumbar',
    layer: '中层',
    origin: '骶骨背面、髂嵴后部、胸腰筋膜及下位胸腰椎棘突',
    insertion: '肋角、胸颈椎横突及棘突、肱骨小结节嵴（背阔肌）',
    action: '伸展脊柱、维持直立姿势、侧屈躯干及稳定腰盆复合体',
    innervation: '脊神经后支（竖脊肌）、胸背神经（背阔肌）、T12–L4前支（腰方肌）',
    bloodSupply: '肋间后动脉背支、腰动脉',
    clinicalSummary: '非特异性下腰痛、急性腰扭伤及腰肌劳损核心区域；L2–L4椎旁及第12肋下深部腰方肌压痛常引起髂嵴及臀部深处牵涉痛。',
    palpationTips: '俯卧或侧卧位沿棘突旁开1.5–3寸纵行触诊竖脊肌，侧卧抬肋后在第12肋与髂嵴间深触腰方肌。',
  },
  abdominal_muscles: {
    zhName: '腹壁肌群（腹直肌/腹内外斜肌/腹横肌）',
    region: 'abdomen-lumbar',
    layer: '浅层',
    origin: '耻骨联合与耻骨嵴、下8肋外面及髂嵴、胸腰筋膜',
    insertion: '剑突、第5–7肋软骨及腹白线',
    action: '屈曲和旋转躯干、增加腹内压、稳定骨盆前倾并保护腹腔脏器',
    innervation: '第7–12肋间神经、髂腹下神经及髂腹股沟神经',
    bloodSupply: '腹壁上、下动脉及旋髂深动脉',
    clinicalSummary: '核心稳定性下降可诱发代偿性下腰痛；腹直肌激痛点可表现为类内脏痛或水平带状腰背牵涉痛。',
    palpationTips: '仰卧屈膝放松腹壁，在腹直肌腱划、麦氏点对称区及肋缘下轻柔触诊。',
  },
  diaphragm: {
    zhName: '膈肌',
    region: 'thorax-back',
    layer: '深层',
    origin: '胸骨剑突后面、下6对肋软骨内面及L1–L3椎体前面',
    insertion: '中央腱膜',
    action: '主要吸气肌，收缩时膈穹隆下降扩大胸腔容积，并参与核心腹压维持',
    innervation: '膈神经（C3–C5）',
    bloodSupply: '膈上、下动脉及肌膈动脉',
    clinicalSummary: '膈肌功能受限或紧张常导致胸式代偿呼吸、颈部辅助呼吸肌过劳以及肋缘下牵拉痛。',
    palpationTips: '仰卧屈膝呼气末沿肋弓下缘缓慢向内上方轻柔松解肋膈附着区。',
  },
  intercostals: {
    zhName: '肋间肌群',
    region: 'thorax-back',
    layer: '中层',
    origin: '上位肋骨下缘',
    insertion: '下位肋骨上缘',
    action: '肋间外肌提肋助吸气，肋间内肌降肋助呼气并维持胸壁张力',
    innervation: '相应节段肋间神经（T1–T11）',
    bloodSupply: '肋间后动脉与肋间前动脉',
    clinicalSummary: '与肋间神经痛、胸椎小关节紊乱及深呼吸胸壁刺痛相关。',
    palpationTips: '沿肋间隙轻循触诊，注意勿用力按压肋骨下缘血管神经沟。',
  },
  iliopsoas: {
    zhName: '髂腰肌（腰大肌与髂肌）',
    region: 'abdomen-lumbar',
    layer: '深层',
    origin: 'T12–L5椎体侧面与横突（腰大肌）及髂窝（髂肌）',
    insertion: '股骨小转子',
    action: '强力屈曲髋关节，下肢固定时屈曲腰椎并增加腰椎前凸',
    innervation: '腰丛分支（L1–L3）及股神经（L2–L4）',
    bloodSupply: '腰动脉、髂腰动脉',
    clinicalSummary: '久坐人群最常见的“隐形下腰痛”元凶，短缩紧张可引起站立起身困难及同侧腰椎旁纵行深痛。',
    palpationTips: '仰卧屈髋屈膝，于脐旁外下与髂前上棘内侧连线中点随呼气缓慢向脊柱方向深压。',
  },
  pelvic_floor: {
    zhName: '盆底肌群（肛提肌/尾骨肌）',
    region: 'abdomen-lumbar',
    layer: '深层',
    origin: '耻骨体后面、闭孔内肌筋膜腱弓及坐骨棘',
    insertion: '会阴中心腱、尾骨及肛尾韧带',
    action: '承托盆腔脏器、维持控尿排便功能及协同核心腹压',
    innervation: '阴部神经（S2–S4）及骶神经前支',
    bloodSupply: '阴部内动脉',
    clinicalSummary: '盆底肌高张或无力与慢性盆腔痛、产后压力性尿失禁及骶尾痛密切相关。',
  },
  gluteal: {
    zhName: '臀肌群（臀大/臀中/臀小肌与梨状肌区）',
    region: 'lower-limb',
    layer: '浅层',
    origin: '髂骨翼外面、骶骨背面、骶结节韧带及骶骨前面（梨状肌）',
    insertion: '股骨臀肌粗隆、髂胫束及股骨大转子',
    action: '后伸、外展与外旋髋关节，步态支撑期维持骨盆水平稳定',
    innervation: '臀上神经（L4–S1）、臀下神经（L5–S2）及骶丛分支',
    bloodSupply: '臀上动脉、臀下动脉',
    clinicalSummary: '臀中肌、臀小肌与梨状肌激痛点常产生“假性坐骨神经痛”，疼痛沿大腿外后侧放射至小腿，临床须与腰椎间盘突出鉴别。',
    palpationTips: '侧卧位屈髋，重点触诊大转子上方臀中/小肌区及髂后上棘至大转子连线深层梨状肌区。',
  },
  upper_arm_muscles: {
    zhName: '上臂肌群（肱二头肌/肱肌/肱三头肌）',
    region: 'upper-limb',
    layer: '浅层',
    origin: '肩胛骨盂上/盂下结节、喙突及肱骨前后表面',
    insertion: '桡骨粗隆、尺骨粗隆及尺骨鹰嘴',
    action: '屈伸肘关节，肱二头肌强力旋后前臂并协助前屈肩关节',
    innervation: '肌皮神经（C5–C6）及桡神经（C6–C8）',
    bloodSupply: '肱动脉及肱深动脉',
    clinicalSummary: '肱二头肌长头腱炎常引起结节间沟压痛；肱三头肌长头激痛点可牵涉至肩后与肘外侧。',
    palpationTips: '沿结节间沟触诊长头肌腱，并在上臂后侧中段触诊肱三头肌长头与外侧头。',
  },
  forearm_muscles: {
    zhName: '前臂肌群（伸腕伸指/屈腕旋前肌群）',
    region: 'upper-limb',
    layer: '浅层',
    origin: '肱骨外上髁（伸肌总腱）、肱骨内上髁（屈肌总腱）及桡尺骨骨间膜',
    insertion: '掌骨底及各指骨底',
    action: '屈伸腕关节与手指，并完成前臂旋前与旋后',
    innervation: '桡神经（伸肌群）、正中神经与尺神经（屈肌群）',
    bloodSupply: '桡动脉、尺动脉及骨间总动脉',
    clinicalSummary: '肱桡肌与桡侧腕短伸肌过劳是网球肘（肱骨外上髁炎）主因；旋前圆肌紧张可卡压正中神经。',
    palpationTips: '在肱骨外上髁远端2–3cm处横向弹拨桡侧腕伸肌与肱桡肌肌腹（手三里穴附近）。',
  },
  hand_muscles: {
    zhName: '手部内在肌群（鱼际肌/骨间肌/蚓状肌）',
    region: 'upper-limb',
    layer: '深层',
    origin: '腕横韧带、腕骨及掌骨',
    insertion: '近节指骨底及指背腱膜',
    action: '完成拇指对掌、捏持及手指精细内收外展动作',
    innervation: '正中神经返支（大鱼际）及尺神经深支（骨间肌、小鱼际）',
    bloodSupply: '掌浅弓与掌深弓',
    clinicalSummary: '大鱼际萎缩提示腕管综合征（正中神经受压）；第一背侧骨间肌（合谷穴区）压痛常见于长期书写或鼠标过劳。',
    palpationTips: '拇食指相对捏持第一、二掌骨间虎口肌腹（合谷/灵骨区域）。',
  },
  quadriceps: {
    zhName: '股四头肌（股直肌/股外侧/股内侧/股中间肌）',
    region: 'lower-limb',
    layer: '浅层',
    origin: '髂前下棘（股直肌）及股骨粗线内外唇、股骨体前面',
    insertion: '经髌骨与髌韧带止于胫骨粗隆',
    action: '强力伸直膝关节，股直肌同时屈曲髋关节',
    innervation: '股神经（L2–L4）',
    bloodSupply: '股深动脉旋股外侧动脉降支',
    clinicalSummary: '股内侧斜肌（VMO）弱化与股外侧肌紧张失衡是髌股关节疼痛综合征与上下楼膝前痛的核心生物力学因素。',
    palpationTips: '伸膝放松位重点触诊股直肌近端及股外侧肌中下段髂胫束深面。',
  },
  hamstrings: {
    zhName: '腘绳肌（股二头肌/半腱肌/半膜肌）',
    region: 'lower-limb',
    layer: '浅层',
    origin: '坐骨结节（及股骨粗线外唇）',
    insertion: '腓骨头、胫骨内侧髁及鹅足腱',
    action: '屈曲膝关节并后伸髋关节，步态摆动末期离心减速小腿',
    innervation: '坐骨神经（胫神经部及腓总神经部，L5–S2）',
    bloodSupply: '股深动脉穿动脉',
    clinicalSummary: '腘绳肌短缩导致骨盆后倾与腰椎曲度变直，常见于跑步拉伤及坐骨结节附着点滑囊炎。',
    palpationTips: '俯卧微屈膝，在坐骨结节下方及大腿后侧中下段分内外两束触诊。',
  },
  adductors: {
    zhName: '大腿内收肌群（长短大收肌/股薄肌/耻骨肌）',
    region: 'lower-limb',
    layer: '中层',
    origin: '耻骨体、耻骨下支及坐骨结节',
    insertion: '股骨粗线内唇、收肌结节及鹅足腱',
    action: '内收髋关节并协助屈髋与骨盆额状面稳定',
    innervation: '闭孔神经（L2–L4）及坐骨神经分支',
    bloodSupply: '闭孔动脉与股深动脉',
    clinicalSummary: '内收肌过劳易引起腹股沟区牵拉痛及膝内侧鹅足区牵涉痛。',
  },
  calf: {
    zhName: '小腿后群肌（腓肠肌/比目鱼肌/胫骨后肌）',
    region: 'lower-limb',
    layer: '浅层',
    origin: '股骨内外侧髁（腓肠肌）、腓骨头与胫骨比目鱼肌线（比目鱼肌）',
    insertion: '经跟腱止于跟骨结节',
    action: '强力跖屈踝关节，腓肠肌协助屈膝；小腿静脉泵的核心动力肌',
    innervation: '胫神经（S1–S2）',
    bloodSupply: '腓肠动脉、胫后动脉与腓动脉',
    clinicalSummary: '腓肠肌紧张常引起夜间小腿抽筋及腘窝痛；比目鱼肌激痛点是足跟痛与“假性足底筋膜炎”的重要来源。',
    palpationTips: '俯卧位屈膝放松腓肠肌，在跟腱上方承山穴及小腿中上段内外侧头触诊。',
  },
  shin_muscles: {
    zhName: '小腿前外侧肌群（胫骨前肌/腓骨长短肌）',
    region: 'lower-limb',
    layer: '浅层',
    origin: '胫骨外侧髁、骨间膜及腓骨外侧面',
    insertion: '内侧楔骨、第1及第5跖骨底',
    action: '背伸踝关节、内翻（胫骨前肌）或外翻（腓骨肌）足部',
    innervation: '腓深神经与腓浅神经（L4–S1）',
    bloodSupply: '胫前动脉与腓动脉',
    clinicalSummary: '胫骨前肌（足三里下方）紧张可引起踝前与踇趾背侧牵涉痛；腓骨长肌紧张与反复踝关节外侧扭伤相关。',
    palpationTips: '沿胫骨前嵴外侧一横指自膝下足三里向下循行按压。',
  },
  foot_muscles: {
    zhName: '足底及足背肌群',
    region: 'lower-limb',
    layer: '深层',
    origin: '跟骨结节、跗骨及跖骨',
    insertion: '各趾骨底与足底腱膜',
    action: '维持纵横足弓弹性，协助推进步态与抓地平衡',
    innervation: '足底内侧与外侧神经（胫神经终支）',
    bloodSupply: '足底动脉弓与足背动脉',
    clinicalSummary: '足底内在肌薄弱与跖腱膜高张直接关联足底筋膜炎与晨起第一步足跟刺痛。',
  },

  // === SKELETON ===
  skull: {
    zhName: '颅骨',
    region: 'head-neck',
    layer: '非肌性',
    clinicalSummary: '保护脑组织与感觉器官；枕外隆凸、乳突与颞骨岩部为头颈肌群附着及枕大神经穿出关键骨性标志。',
  },
  mandible: {
    zhName: '下颌骨',
    region: 'head-neck',
    layer: '非肌性',
    clinicalSummary: '颅面唯一可动骨，与颞骨组成颞下颌关节（TMJ），咬肌与翼肌失衡常致关节弹响与偏头痛。',
  },
  teeth: {
    zhName: '牙齿与牙槽骨',
    region: 'head-neck',
    layer: '非肌性',
    clinicalSummary: '咬合失衡可通过咀嚼肌链影响颞下颌关节及上颈椎生物力学稳定。',
  },
  spine_cervical: {
    zhName: '颈椎（C1–C7）',
    region: 'head-neck',
    layer: '非肌性',
    clinicalSummary: '7节颈椎构成生理前凸；C5/6与C6/7为颈椎间盘突出最高发节段，C7棘突（大椎穴）为重要体表定位标志。',
  },
  spine_thoracic: {
    zhName: '胸椎（T1–T12）',
    region: 'thorax-back',
    layer: '非肌性',
    clinicalSummary: '12节胸椎与肋骨共同形成胸廓，胸椎后凸加重与活动度下降常继发颈肩代偿及肩峰下撞击。',
  },
  spine_lumbar: {
    zhName: '腰椎（L1–L5）',
    region: 'abdomen-lumbar',
    layer: '非肌性',
    clinicalSummary: '5节粗大腰椎承担上半身主要轴向负荷，L4/5与L5/S1为腰椎间盘突出及坐骨神经受压最高发节段。',
  },
  pelvis: {
    zhName: '骨盆与骶尾骨',
    region: 'abdomen-lumbar',
    layer: '非肌性',
    clinicalSummary: '连接脊柱与下肢的力学枢纽；髂嵴最高点连线平L4棘突，骶髂关节紊乱是单侧下腰臀痛的常见原因。',
  },
  sternum: {
    zhName: '胸骨',
    region: 'thorax-back',
    layer: '非肌性',
    clinicalSummary: '胸骨角平第2肋软骨与T4/5椎间盘，两乳头连线中点胸骨正中为任脉膻中穴。',
  },
  ribs: {
    zhName: '肋骨',
    region: 'thorax-back',
    layer: '非肌性',
    clinicalSummary: '12对肋骨保护心肺并参与呼吸泵运动，肋软骨炎与肋椎关节错位常致局限性胸背牵拉痛。',
  },
  clavicle: {
    zhName: '锁骨',
    region: 'thorax-back',
    layer: '非肌性',
    clinicalSummary: '上肢带与躯干间唯一骨性连接，锁骨下间隙是臂丛神经与锁骨下血管走行通道。',
  },
  scapula: {
    zhName: '肩胛骨',
    region: 'thorax-back',
    layer: '非肌性',
    clinicalSummary: '漂浮于胸廓后外侧的肌性悬浮骨，肩胛冈内侧端平T3棘突，肩胛下角平T7棘突，是背部穴位与手法定位核心骨标。',
  },
  humerus: {
    zhName: '肱骨',
    region: 'upper-limb',
    layer: '非肌性',
    clinicalSummary: '上臂长骨，大结节附着肩袖肌腱，内外上髁分别附着前臂屈肌总腱与伸肌总腱。',
  },
  forearm: {
    zhName: '前臂骨（桡骨与尺骨）',
    region: 'upper-limb',
    layer: '非肌性',
    clinicalSummary: '桡骨绕尺骨旋转实现前臂旋前旋后，茎突与尺骨鹰嘴为上肢经络穴位关键定位骨标。',
  },
  hand: {
    zhName: '手骨（腕骨/掌骨/指骨）',
    region: 'upper-limb',
    layer: '非肌性',
    clinicalSummary: '27块骨构成精密抓握结构，第一二掌骨间虎口及掌骨底交界为合谷与董氏灵骨大白经典定位区。',
  },
  femur: {
    zhName: '股骨',
    region: 'lower-limb',
    layer: '非肌性',
    clinicalSummary: '人体最长最坚固的长骨，股骨大转子为髋外侧环跳穴与臀中肌附着标志，颈干角影响髋膝力线。',
  },
  patella: {
    zhName: '髌骨',
    region: 'lower-limb',
    layer: '非肌性',
    clinicalSummary: '人体最大籽骨，增加股四头肌伸膝力臂；髌骨轨迹异常是膝前痛的主要机制。',
  },
  lower_leg: {
    zhName: '小腿骨（胫骨与腓骨）',
    region: 'lower-limb',
    layer: '非肌性',
    clinicalSummary: '胫骨承担主要下肢承重，腓骨头前下方为阳陵泉穴，胫骨内侧髁下缘为阴陵泉与董氏天皇穴标志。',
  },
  foot: {
    zhName: '足骨（跗骨/跖骨/趾骨）',
    region: 'lower-limb',
    layer: '非肌性',
    clinicalSummary: '26块足骨形成内侧纵弓、外侧纵弓与横弓，缓冲地面反作用力并影响膝髋脊柱整体力线。',
  },

  // === JOINTS ===
  shoulder: {
    zhName: '肩关节（盂肱关节）',
    region: 'upper-limb',
    layer: '非肌性',
    clinicalSummary: '全身活动度最大的球窝关节，依赖肩袖肌群与关节盂唇维持动态稳定，易发生冻结肩与撞击综合征。',
  },
  elbow: {
    zhName: '肘关节',
    region: 'upper-limb',
    layer: '非肌性',
    clinicalSummary: '由肱尺、肱桡及桡尺近侧关节组成复合关节；肘横纹外侧端为曲池穴，外上髁附着伸腕肌总腱。',
  },
  wrist: {
    zhName: '腕关节',
    region: 'upper-limb',
    layer: '非肌性',
    clinicalSummary: '掌侧腕管内走行正中神经与屈指肌腱；腕横纹上2寸掌长肌腱与桡侧腕屈肌腱之间为内关穴。',
  },
  hip: {
    zhName: '髋关节',
    region: 'lower-limb',
    layer: '非肌性',
    clinicalSummary: '深窝型球窝关节，兼具高稳定性与多维活动度，髋关节受限常向上代偿引发腰椎过载。',
  },
  knee: {
    zhName: '膝关节',
    region: 'lower-limb',
    layer: '非肌性',
    clinicalSummary: '人体最大最复杂的负重关节，半月板与交叉韧带维持稳定；膝下外侧3寸为足三里，腘横纹中点为委中穴。',
  },
  ankle: {
    zhName: '踝关节（距小腿关节）',
    region: 'lower-limb',
    layer: '非肌性',
    clinicalSummary: '内踝尖上3寸胫骨内侧缘后方为三阴交，外踝与跟腱间凹陷为昆仑穴；外侧距腓前韧带最易扭伤。',
  },

  // === NERVES ===
  spinal_cord: {
    zhName: '脊髓与神经根通路',
    region: 'viscera-systemic',
    layer: '非肌性',
    clinicalSummary: '中枢神经传导主干，各节段脊神经根自椎间孔穿出支配相应皮节与肌节，压迫可产生放射性根性疼痛与麻木。',
  },
  cranial_nerves: {
    zhName: '脑神经与视神经通路',
    region: 'head-neck',
    layer: '非肌性',
    clinicalSummary: '12对脑神经支配头面部感觉、运动及副交感功能，三叉神经与面神经为头面疼痛与面瘫诊疗核心。',
  },

  // === ORGANS ===
  brain: { zhName: '大脑', region: 'head-neck', layer: '非肌性', clinicalSummary: '高级神经中枢，调控感觉整合、运动规划与疼痛下行抑制通路。' },
  cerebellum: { zhName: '小脑', region: 'head-neck', layer: '非肌性', clinicalSummary: '维持躯体平衡、调节肌张力及协调精细随意运动。' },
  brainstem: { zhName: '脑干', region: 'head-neck', layer: '非肌性', clinicalSummary: '连接大脑与脊髓的生命中枢，调控呼吸、心跳及脑神经核团；枕下风池穴深部须严防过深针刺。' },
  pituitary: { zhName: '垂体', region: 'head-neck', layer: '非肌性', clinicalSummary: '内分泌调控枢纽，位于蝶鞍垂体窝内。' },
  eye: { zhName: '眼球', region: 'head-neck', layer: '非肌性', clinicalSummary: '视觉器官，眶周穴位（睛明、攒竹、四白）与颈源性视疲劳和头痛密切相关。' },
  tongue: { zhName: '舌', region: 'head-neck', layer: '非肌性', clinicalSummary: '参与吞咽与发声，中医望诊舌象（舌质、舌苔）反映脏腑气血寒热虚实。' },
  pharynx: { zhName: '咽', region: 'head-neck', layer: '非肌性', clinicalSummary: '消化与呼吸共同通道。' },
  larynx: { zhName: '喉', region: 'head-neck', layer: '非肌性', clinicalSummary: '发声与气道门户，位于颈前C4–C6水平。' },
  trachea: { zhName: '气管', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '连接喉与主支气管的软骨环管道，位于颈胸正中线。' },
  bronchi: { zhName: '支气管', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '左右主支气管入肺门分支形成支气管树。' },
  lung: { zhName: '肺', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '气体交换器官；肩背与胸壁穴位（肺俞、肩井、云门等）针刺须严格控制角度与深度以防气胸。' },
  heart: { zhName: '心脏', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '血液循环动力泵，位于纵隔中下部偏左；左前胸及左臂内侧牵涉痛须优先排查心源性缺血。' },
  esophagus: { zhName: '食管', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '连接咽与胃贲门的肌性管道，走行于脊柱前方与气管后方。' },
  stomach: { zhName: '胃', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '位于左上腹及剑突下（中脘穴深部），中医称后天之本，足三里与内关为其核心调理要穴。' },
  liver: { zhName: '肝脏', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '位于右上腹季肋深面，代谢与解毒中枢，肝胆病变可向右侧肩胛区产生牵涉痛。' },
  gallbladder: { zhName: '胆囊与胆道', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '位于肝下方胆囊窝，墨菲征阳性提示急性胆囊炎，足少阳胆经阳陵泉为胆腑下合穴。' },
  pancreas: { zhName: '胰腺', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '腹膜后横位腺体，兼具外分泌与胰岛内分泌功能，急性胰腺炎常伴腰背部束带样放射痛。' },
  spleen: { zhName: '脾脏', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '左上腹肋弓深面最大淋巴器官，外伤易破裂。' },
  small_intestine: { zhName: '小肠', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '营养吸收主场所，盘曲于中下腹脐周区域。' },
  colon: { zhName: '大肠（结肠）', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '围绕腹腔外周，天枢穴（脐旁2寸）为其募穴。' },
  appendix: { zhName: '阑尾', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '位于右下腹麦氏点（右髂前上棘与脐连线外1/3交界），压痛反跳痛提示阑尾炎。' },
  kidney: { zhName: '肾脏', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '腹膜后脊柱两侧（T12–L3水平），肾区叩击痛与肾俞穴（L2棘突旁1.5寸）相邻，腰痛诊断须鉴别泌尿系结石。' },
  adrenal: { zhName: '肾上腺', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '位于双肾上极的内分泌腺体，分泌皮质醇与儿茶酚胺参与应激调节。' },
  ureter: { zhName: '输尿管', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '沿腰大肌前面下行入膀胱，输尿管结石可引起剧烈腰腹绞痛并向腹股沟放射。' },
  bladder: { zhName: '膀胱', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '位于耻骨联合后方盆腔前部，中极穴与关元穴深部须防充盈时深刺。' },
  thymus: { zhName: '胸腺', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '位于上纵隔胸骨柄后方，T淋巴细胞发育成熟器官。' },
  salivary_glands: { zhName: '唾液腺（腮腺/下颌下腺）', region: 'head-neck', layer: '非肌性', clinicalSummary: '分泌唾液助消化，腮腺紧邻面神经分支与咬肌后缘。' },
  prostate: { zhName: '前列腺', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '位于膀胱下方包绕尿道起始部，慢性前列腺炎可引起会阴及腰骶部酸胀痛。' },
  reproductive: { zhName: '男性生殖器官', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '包括睾丸、附睾与输精管等结构。' },
  breast: { zhName: '乳腺组织', region: 'thorax-back', layer: '非肌性', clinicalSummary: '位于胸大肌浅面，胸部手法与针刺定位须注意体表解剖层次。' },
  uterus: { zhName: '子宫', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '位于盆腔中央膀胱与直肠之间，三阴交与关元为妇科调理常用穴位。' },
  ovary: { zhName: '卵巢', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '女性性腺，位于盆腔两侧。' },
  fallopian_tubes: { zhName: '输卵管', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '连接子宫角与卵巢的生殖管道。' },
  vagina: { zhName: '阴道', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '肌性管状结构，与盆底肌群紧密相连。' },

  // === VESSELS ===
  aorta: { zhName: '主动脉', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '体循环动脉主干，沿脊柱左侧下行；剧烈撕裂样胸背痛须紧急排查主动脉夹层。' },
  coronary_arteries: { zhName: '冠状动脉', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '供应心肌血运，狭窄闭塞导致心绞痛与心肌梗死。' },
  carotid: { zhName: '颈动脉', region: 'head-neck', layer: '非肌性', clinicalSummary: '供应头脑血运，颈前侧手法松解及针刺时须严格避让颈动脉鞘与颈动脉窦。' },
  pulmonary_vessels: { zhName: '肺动静脉', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '连接右心室、肺毛细血管与左心房的肺循环主干。' },
  vena_cava_superior: { zhName: '上腔静脉', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '收集头颈、上肢与胸壁静脉血回流右心房。' },
  vena_cava_inferior: { zhName: '下腔静脉', region: 'viscera-systemic', layer: '非肌性', clinicalSummary: '收集下肢、盆腔与腹腔静脉血沿脊柱右侧回流右心房。' },
  arteries_head: { zhName: '头颈部动脉', region: 'head-neck', layer: '非肌性', clinicalSummary: '含椎动脉与颈内外动脉分支，椎动脉穿行颈椎横突孔，颈椎旋转扳法前须评估椎基底动脉供血。' },
  arteries_thorax: { zhName: '胸部动脉', region: 'thorax-back', layer: '非肌性', clinicalSummary: '含锁骨下动脉、胸廓内动脉及肋间动脉分支。' },
  arteries_abdomen: { zhName: '腹部动脉', region: 'abdomen-lumbar', layer: '非肌性', clinicalSummary: '含腹腔干、肠系膜上下动脉与肾动脉。' },
  arteries_pelvis: { zhName: '盆腔动脉', region: 'abdomen-lumbar', layer: '非肌性', clinicalSummary: '髂总及髂内外动脉分支，供应盆腔脏器与臀部肌群。' },
  arteries_arm: { zhName: '上肢动脉（腋/肱/桡/尺动脉）', region: 'upper-limb', layer: '非肌性', clinicalSummary: '腋动脉下行移行为肱动脉与桡尺动脉，桡动脉寸口为中医脉诊部位。' },
  arteries_leg: { zhName: '下肢动脉（股/腘/胫前后动脉）', region: 'lower-limb', layer: '非肌性', clinicalSummary: '经腹股沟韧带中点下行至腘窝与足背，腘窝深部委中穴手法切忌暴力弹压。' },
  veins_thorax: { zhName: '胸部静脉', region: 'thorax-back', layer: '非肌性', clinicalSummary: '头臂静脉、奇静脉及锁骨下静脉回流系统。' },
  veins_abdomen: { zhName: '腹部静脉', region: 'abdomen-lumbar', layer: '非肌性', clinicalSummary: '门静脉系统与肾静脉等腹腔回流主干。' },
  veins_pelvis: { zhName: '盆腔静脉', region: 'abdomen-lumbar', layer: '非肌性', clinicalSummary: '髂内外静脉丛。' },
  veins_arm: { zhName: '上肢静脉', region: 'upper-limb', layer: '非肌性', clinicalSummary: '头静脉、贵要静脉与深部伴行静脉。' },
  veins_leg: { zhName: '下肢静脉', region: 'lower-limb', layer: '非肌性', clinicalSummary: '大隐静脉与深静脉系统；小腿肿胀压痛须先排除深静脉血栓（DVT）后再行推拿操作。' },

  // === SKIN ===
  skin: {
    zhName: '体表皮肤与筋膜轮廓',
    region: 'viscera-systemic',
    layer: '浅层',
    clinicalSummary: '提供体表骨性标志参照与经络穴位体表投影边界，可切换半透明模式透视深层肌肉与骨骼。',
  },
};

function parseSideAndBase(key: string): { baseKey: string; side: AnatomicalSide; sideSuffixZh: string } {
  if (key.endsWith('_l')) {
    return { baseKey: key.slice(0, -2), side: 'left', sideSuffixZh: '（左）' };
  }
  if (key.endsWith('_r')) {
    return { baseKey: key.slice(0, -2), side: 'right', sideSuffixZh: '（右）' };
  }
  return { baseKey: key, side: 'midline', sideSuffixZh: '' };
}

export const ANATOMY_CLINICAL_CATALOG: StructureClinicalProfile[] = ANATOMY_STRUCTURES.map((item) => {
  const { baseKey, side, sideSuffixZh } = parseSideAndBase(item.key);
  const seed = BASE_CLINICAL_DATA[baseKey];

  const zhName = seed ? `${seed.zhName}${sideSuffixZh}` : item.label;
  const region: BodyRegion = seed?.region ?? 'viscera-systemic';
  const layer: MuscleLayer = seed?.layer ?? (item.system === 'muscles' ? '中层' : '非肌性');

  return {
    key: item.key,
    zhName,
    enName: item.label,
    system: item.system,
    category: item.category,
    region,
    side,
    color: item.color,
    sex: item.sex,
    anchor: item.anchor,
    anchorFemale: item.anchorFemale,
    layer,
    origin: seed?.origin,
    insertion: seed?.insertion,
    action: seed?.action,
    innervation: seed?.innervation,
    bloodSupply: seed?.bloodSupply,
    clinicalSummary:
      seed?.clinicalSummary ??
      `${zhName}属于${SYSTEM_ZH_LABELS[item.system]}结构，可在三维视图中进行高亮定位与层级显隐观察。`,
    palpationTips: seed?.palpationTips,
  };
});

export const CLINICAL_PROFILE_BY_KEY: Readonly<Record<string, StructureClinicalProfile>> =
  Object.fromEntries(ANATOMY_CLINICAL_CATALOG.map((p) => [p.key, p]));

export function getProfilesForSex(sex: AnatomySex): StructureClinicalProfile[] {
  return ANATOMY_CLINICAL_CATALOG.filter((item) => !item.sex || item.sex === sex);
}
