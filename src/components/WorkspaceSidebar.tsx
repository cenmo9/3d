import React, { useMemo, useState } from 'react';
import {
  Activity,
  Brain,
  ChevronLeft,
  ClipboardCheck,
  Crosshair,
  Download,
  Eye,
  EyeOff,
  Lock,
  Play,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Shuffle,
  Sparkles,
  Target,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import type { AnatomySystem } from 'open-anatomy-3d';
import {
  REGION_ZH_LABELS,
  SYSTEM_ZH_LABELS,
} from '../data/anatomyCatalog';
import {
  CLINICAL_DISEASES,
  MERIDIANS,
  PAIN_AREA_FILTERS,
} from '../data/clinicalPoints';
import {
  FU_AFFECTED_MUSCLES,
  FU_QUIZ_QUESTIONS,
  FU_RAP_PROTOCOLS,
} from '../data/fuzhenData';
import {
  CLINICAL_CASES_V2,
  FOUR_D_MULTI_QUESTIONS,
  JOINT_LANDMARKS,
  MYOFASCIAL_CHAINS,
  NERVE_CATALOG,
} from '../data/knowledgeGraph';
import {
  DERMATOME_MYOTOMES,
  IMAGING_CASES_V3,
  JOINT_MOTIONS_V3,
  PHYSICAL_EXAMS_V3,
  TCM_MERIDIAN_QUIZ_QUESTIONS,
} from '../data/v3ClinicalData';
import type {
  ActiveSelection,
  BodyRegion,
  ClinicalPointRecord,
  StructureClinicalProfile,
  SystemVisibility,
} from '../types/anatomy';
import type {
  PainZoneId,
  ReviewQueueItem,
} from '../types/clinicalExtensions';
import type { QuizProgressStats, QuizQuestionType } from '../types/quiz';
import type {
  AiDraftItem,
  FuClinicalCase,
  PersonalClinicalCaseNote,
  V3Workbench,
} from '../types/v3Clinical';
import { getDueReviewQuestionIds } from '../utils/clinicalEngines';
import { filterStructures } from '../utils/clinicalSearch';
import {
  ALL_QUIZ_QUESTIONS,
  AUTO_3D_MUSCLE_QUESTIONS,
  getChaptersWithCounts,
  groupChaptersByRegion,
} from '../utils/quizEngine';
import {
  CASE_STATUS_ZH,
  CLINICAL_PATHWAY_STEPS,
} from '../data/decisionRulesData';
import type {
  ClinicalCaseRecord,
  ClinicianRole,
  M11WorkbenchView,
} from '../types/decisionEngine';
import {
  LEARNING_REGIONS,
  LUMBAR_GLUTEAL_STRUCTURES,
} from '../data/progressiveLearningData';
import { computeRegionStageMap } from '../engine/progressiveLearningEngine';
import type {
  LearningRegionId,
  ProgressiveSrsItem,
  StageProgressRecord,
} from '../types/progressiveLearning';
import {
  LUMBAR_SHOWCASE_ENTITIES,
  LUMBAR_TCM_ACUPOINT_IDS,
  type LumbarEntityCategory,
} from '../data/lumbarShowcaseData';
import { PainMapLookup } from './clinical/PainMapLookup';
import type { FuSubView } from './v3/FuZhenWorkspace';

export type AnatomySubTab = 'structures' | 'nerves-bones' | 'motions' | 'imaging';
export type PainExamSubTab = 'pain-map' | 'dermatomes' | 'exams';
export type DiagnosisSubTab = 'm11-engine' | 'lumbar-5step' | 'classic-cases';
export type LearningSubTab = 'progressive' | 'quiz-hub' | 'ai-studio';
export type TcmPointCategory = 'acupoint' | 'dong_point' | 'massage_zone' | 'custom';

interface WorkspaceSidebarProps {
  activeWorkbench: V3Workbench;
  anatomySubTab: AnatomySubTab;
  onChangeAnatomySubTab: (tab: AnatomySubTab) => void;
  painExamSubTab: PainExamSubTab;
  onChangePainExamSubTab: (tab: PainExamSubTab) => void;
  diagSubTab: DiagnosisSubTab;
  onChangeDiagSubTab: (tab: DiagnosisSubTab) => void;
  fuSubView: FuSubView;
  onChangeFuSubView: (tab: FuSubView) => void;
  learningSubTab: LearningSubTab;
  onChangeLearningSubTab: (tab: LearningSubTab) => void;
  tcmCategory: TcmPointCategory;
  onChangeTcmCategory: (cat: TcmPointCategory) => void;
  structures: StructureClinicalProfile[];
  allPoints: ClinicalPointRecord[];
  customPoints: ClinicalPointRecord[];
  visibility: SystemVisibility;
  onToggleSystem: (sys: AnatomySystem) => void;
  hiddenKeys: string[];
  onToggleHideStructure: (key: string) => void;
  selected: ActiveSelection;
  activeMeridianId: string | null;
  showReferredPain: boolean;
  onToggleReferredPain: () => void;
  tcmDeepXrayActive: boolean;
  onToggleTcmDeepXray: () => void;
  onInspectLumbarQLRelated: () => void;
  // Pain Map
  paintedPainZones: PainZoneId[];
  onTogglePainZone: (zoneId: PainZoneId) => void;
  onClearPainZones: () => void;
  // Diagnosis Cases & M11 Clinical Decision Engine
  activeCaseId: string;
  onSelectCase: (caseId: string) => void;
  personalDiagCases: PersonalClinicalCaseNote[];
  onDeletePersonalDiagCase: (id: string) => void;
  m11Cases: ClinicalCaseRecord[];
  activeM11CaseId: string;
  onSelectM11Case: (id: string) => void;
  onCreateM11Case: (title: string, primaryLocation: string) => void;
  m11View: M11WorkbenchView;
  onChangeM11View: (view: M11WorkbenchView) => void;
  clinicianRole: ClinicianRole;
  // Fu's Subcutaneous Needling
  selectedFuMuscleId: string;
  onSelectFuMuscle: (id: string) => void;
  selectedFuCaseId: string;
  onSelectFuCase: (id: string) => void;
  fuCases: FuClinicalCase[];
  // Progressive Learning (5-Stage Map)
  progressiveRegion: LearningRegionId;
  onSelectProgressiveRegion: (region: LearningRegionId) => void;
  progressiveProgress: Record<string, StageProgressRecord>;
  progressiveSrsQueue: Record<string, ProgressiveSrsItem>;
  progressiveFreeMode: boolean;
  onToggleProgressiveFreeMode: () => void;
  onStartProgressiveDueReview: (region: LearningRegionId) => void;
  onStartProgressiveStructureDrill: (region: LearningRegionId, structureAssetId: string) => void;
  // Quiz & AI Review
  quizStats: QuizProgressStats;
  reviewQueue: Record<string, ReviewQueueItem>;
  unlockedAllPreview: boolean;
  onToggleUnlockPreview: () => void;
  aiDrafts: AiDraftItem[];
  onStartChapter: (chapterId: number, title: string) => void;
  onStartRandomExam: (limit: number, typeFilter: QuizQuestionType | 'all') => void;
  onStartMuscleTest: (variant: 'muscle_3d' | 'muscle_2d', limit: number) => void;
  onStartDueReview: () => void;
  onStartMistakesReview: () => void;
  onStartBlind3D: () => void;
  onStartFourDQuiz: () => void;
  onStartTcmQuiz: () => void;
  onStartFuQuiz: () => void;
  onStartApprovedAiQuiz: () => void;
  // Entity Selection
  onSelectStructure: (key: string) => void;
  onSelectPoint: (id: string) => void;
  onSelectMeridian: (id: string) => void;
  onSelectDisease: (id: string) => void;
  onSelectNerve: (id: string) => void;
  onSelectLandmark: (id: string) => void;
  onSelectChain: (id: string) => void;
  onSelectMotion: (id: string) => void;
  onSelectExam: (id: string) => void;
  onSelectImaging: (id: string) => void;
  onDeleteCustomPoint: (id: string) => void;
  onExportCustomPoints: () => void;
  onCloseMobile?: () => void;
  onCollapseDesktop?: () => void;
}

const SYSTEM_TOGGLES: Array<{ key: AnatomySystem; label: string }> = [
  { key: 'muscles', label: '肌肉' },
  { key: 'skeleton', label: '骨骼' },
  { key: 'joints', label: '关节' },
  { key: 'nerves', label: '神经' },
  { key: 'vessels', label: '血管' },
  { key: 'organs', label: '脏器' },
  { key: 'skin', label: '皮肤' },
];

const WORKBENCH_TITLES: Record<V3Workbench, string> = {
  'anatomy-imaging': 'M01/02/07 解剖、动态功能与影像',
  'pain-exam': 'M03/04 疼痛定位与体格检查',
  diagnosis: 'M05/M11 临床诊断与治疗决策引擎',
  'tcm-meridians': 'M06 中医经络腧穴中心（独立）',
  fuzhen: 'M09 浮针医学与临床应用（独立）',
  'learning-ai': 'M08 学习考核与 AI 审校中心',
};

export const WorkspaceSidebar: React.FC<WorkspaceSidebarProps> = ({
  activeWorkbench,
  anatomySubTab,
  onChangeAnatomySubTab,
  painExamSubTab,
  onChangePainExamSubTab,
  diagSubTab,
  onChangeDiagSubTab,
  fuSubView,
  onChangeFuSubView,
  learningSubTab,
  onChangeLearningSubTab,
  tcmCategory,
  onChangeTcmCategory,
  structures,
  allPoints,
  customPoints,
  visibility,
  onToggleSystem,
  hiddenKeys,
  onToggleHideStructure,
  selected,
  activeMeridianId,
  showReferredPain,
  onToggleReferredPain,
  tcmDeepXrayActive,
  onToggleTcmDeepXray,
  onInspectLumbarQLRelated,
  paintedPainZones,
  onTogglePainZone,
  onClearPainZones,
  activeCaseId,
  onSelectCase,
  personalDiagCases,
  onDeletePersonalDiagCase,
  m11Cases,
  activeM11CaseId,
  onSelectM11Case,
  onCreateM11Case,
  m11View,
  onChangeM11View,
  clinicianRole,
  selectedFuMuscleId,
  onSelectFuMuscle,
  selectedFuCaseId,
  onSelectFuCase,
  fuCases,
  progressiveRegion,
  onSelectProgressiveRegion,
  progressiveProgress,
  progressiveSrsQueue,
  progressiveFreeMode,
  onToggleProgressiveFreeMode,
  onStartProgressiveDueReview,
  onStartProgressiveStructureDrill,
  quizStats,
  reviewQueue,
  unlockedAllPreview,
  onToggleUnlockPreview,
  aiDrafts,
  onStartChapter,
  onStartRandomExam,
  onStartMuscleTest,
  onStartDueReview,
  onStartMistakesReview,
  onStartBlind3D,
  onStartFourDQuiz,
  onStartTcmQuiz,
  onStartFuQuiz,
  onStartApprovedAiQuiz,
  onSelectStructure,
  onSelectPoint,
  onSelectMeridian,
  onSelectDisease,
  onSelectNerve,
  onSelectLandmark,
  onSelectChain,
  onSelectMotion,
  onSelectExam,
  onSelectImaging,
  onDeleteCustomPoint,
  onExportCustomPoints,
  onCloseMobile,
  onCollapseDesktop,
}) => {
  const [query, setQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<BodyRegion | 'all'>('all');
  const [systemFilter, setSystemFilter] = useState<AnatomySystem | 'all'>('muscles');
  const [nerveBoneMode, setNerveBoneMode] = useState<'nerves' | 'landmarks' | 'chains'>('nerves');
  const [painAreaFilter, setPainAreaFilter] = useState<string>('全部疼痛区');
  const [showNewM11Form, setShowNewM11Form] = useState<boolean>(false);
  const [newM11Title, setNewM11Title] = useState<string>('');
  const [newM11Location, setNewM11Location] = useState<string>('');
  const [lumbarShowcaseOpen, setLumbarShowcaseOpen] = useState<boolean>(true);
  const [lumbarCategory, setLumbarCategory] = useState<LumbarEntityCategory | 'all'>('all');

  const filteredLumbarEntities = useMemo(
    () =>
      lumbarCategory === 'all'
        ? LUMBAR_SHOWCASE_ENTITIES
        : LUMBAR_SHOWCASE_ENTITIES.filter((e) => e.category === lumbarCategory),
    [lumbarCategory],
  );

  const lumbarFeaturedAcupoints = useMemo(() => {
    const idSet = new Set<string>(LUMBAR_TCM_ACUPOINT_IDS);
    return allPoints.filter((p) => idSet.has(p.id));
  }, [allPoints]);

  const filteredStructures = useMemo(
    () => filterStructures(structures, query, systemFilter, regionFilter),
    [structures, query, regionFilter, systemFilter],
  );

  const triggerPoints = useMemo(() => {
    return allPoints.filter((pt) => {
      if (pt.type !== 'trigger_point') return false;
      if (painAreaFilter !== '全部疼痛区' && !pt.painAreas?.includes(painAreaFilter)) {
        return false;
      }
      return true;
    });
  }, [allPoints, painAreaFilter]);

  const tcmPoints = useMemo(() => {
    return allPoints.filter((pt) => {
      if (pt.type !== tcmCategory) return false;
      if (tcmCategory === 'acupoint' && activeMeridianId && pt.meridianId !== activeMeridianId) {
        return false;
      }
      return true;
    });
  }, [allPoints, tcmCategory, activeMeridianId]);

  const groupedChapters = useMemo(
    () => groupChaptersByRegion(getChaptersWithCounts()),
    [],
  );

  const dueReviewIds = useMemo(
    () => getDueReviewQuestionIds(reviewQueue),
    [reviewQueue],
  );

  const approvedAiCount = useMemo(
    () => aiDrafts.filter((d) => d.status === 'approved').length,
    [aiDrafts],
  );

  const pendingAiCount = useMemo(
    () => aiDrafts.filter((d) => d.status === 'pending_review').length,
    [aiDrafts],
  );

  const accuracy =
    quizStats.totalAnswered > 0
      ? Math.round((quizStats.totalCorrect / quizStats.totalAnswered) * 100)
      : 0;

  const total2DCount = useMemo(
    () => ALL_QUIZ_QUESTIONS.filter((q) => q.question_type === 'muscle_id_2d').length,
    [],
  );

  const progressiveSummary = useMemo(
    () =>
      computeRegionStageMap({
        region: progressiveRegion,
        progressMap: progressiveProgress,
        srsQueue: progressiveSrsQueue,
        freePracticeMode: progressiveFreeMode,
      }),
    [progressiveRegion, progressiveProgress, progressiveSrsQueue, progressiveFreeMode],
  );

  const runAndClose = (fn: () => void) => {
    fn();
    onCloseMobile?.();
  };

  return (
    <aside
      aria-label="左侧临床目录与导航栏"
      className="flex flex-col h-full w-full md:w-[312px] shrink-0 bg-[#101723] border-r border-slate-800/90 overflow-hidden"
    >
      {/* Header */}
      <div className="p-3.5 border-b border-slate-800/80 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-slate-200 tracking-wide truncate">
            {WORKBENCH_TITLES[activeWorkbench]}
          </h2>
          <div className="flex items-center gap-1">
            {onCollapseDesktop && (
              <button
                type="button"
                onClick={onCollapseDesktop}
                aria-label="收起左侧栏"
                className="hidden md:inline-flex items-center justify-center w-7 h-7 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
            {onCloseMobile && (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="关闭目录"
                className="md:hidden inline-flex items-center justify-center w-8 h-8 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* W1: Anatomy, Dynamic Function & Imaging Subtabs */}
        {activeWorkbench === 'anatomy-imaging' && (
          <div className="space-y-2">
            <div
              role="tablist"
              aria-label="解剖与影像子模块"
              className="grid grid-cols-4 gap-1 p-1 rounded-md bg-[#0B1018] border border-slate-800/90"
            >
              {[
                { id: 'structures' as const, label: '解剖图谱' },
                { id: 'nerves-bones' as const, label: '神经骨链' },
                { id: 'motions' as const, label: '动态功能' },
                { id: 'imaging' as const, label: '影像操作' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={anatomySubTab === t.id}
                  onClick={() => onChangeAnatomySubTab(t.id)}
                  className={`py-1.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                    anatomySubTab === t.id
                      ? 'bg-slate-800 text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {anatomySubTab === 'structures' && (
              <div className="space-y-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="检索肌肉、骨骼、神经、起止点..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md bg-[#0B1018] border border-slate-800 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/70"
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    aria-label="按系统筛选"
                    value={systemFilter}
                    onChange={(e) => setSystemFilter(e.target.value as AnatomySystem | 'all')}
                    className="px-2 py-1.5 text-[11px] rounded bg-[#0B1018] border border-slate-800 text-slate-200"
                  >
                    <option value="muscles">肌肉系统</option>
                    <option value="all">全部系统</option>
                    <option value="skeleton">骨骼系统</option>
                    <option value="joints">关节标志</option>
                    <option value="nerves">神经系统</option>
                    <option value="vessels">血管系统</option>
                    <option value="organs">内脏器官</option>
                  </select>
                  <select
                    aria-label="按身体大区筛选"
                    value={regionFilter}
                    onChange={(e) => setRegionFilter(e.target.value as BodyRegion | 'all')}
                    className="px-2 py-1.5 text-[11px] rounded bg-[#0B1018] border border-slate-800 text-slate-200"
                  >
                    <option value="all">全部身体大区</option>
                    {(Object.keys(REGION_ZH_LABELS) as BodyRegion[]).map((reg) => (
                      <option key={reg} value={reg}>
                        {REGION_ZH_LABELS[reg]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-wrap gap-1">
                  {SYSTEM_TOGGLES.map((sys) => {
                    const on = visibility[sys.key];
                    return (
                      <button
                        key={sys.key}
                        type="button"
                        onClick={() => onToggleSystem(sys.key)}
                        aria-pressed={on}
                        className={`px-2 py-0.5 rounded text-[11px] border transition-colors ${
                          on
                            ? 'bg-slate-800 border-cyan-500/40 text-cyan-200'
                            : 'bg-[#0B1018] border-slate-800/80 text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        {sys.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {anatomySubTab === 'nerves-bones' && (
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'nerves', label: '周围神经' },
                    { id: 'landmarks', label: '骨性标志' },
                    { id: 'chains', label: '肌筋膜链' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setNerveBoneMode(item.id)}
                    className={`py-1 rounded text-[11px] border transition-colors ${
                      nerveBoneMode === item.id
                        ? 'bg-amber-500/20 border-amber-500/50 text-amber-200 font-medium'
                        : 'bg-[#0B1018] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* W2: Pain Localization & Physical Exam Subtabs */}
        {activeWorkbench === 'pain-exam' && (
          <div
            role="tablist"
            aria-label="疼痛定位与体格检查子模块"
            className="grid grid-cols-3 gap-1 p-1 rounded-md bg-[#0B1018] border border-slate-800/90"
          >
            {[
              { id: 'pain-map' as const, label: '痛区反查' },
              { id: 'dermatomes' as const, label: '皮节激痛点' },
              { id: 'exams' as const, label: '体格检查' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={painExamSubTab === t.id}
                onClick={() => onChangePainExamSubTab(t.id)}
                className={`py-1.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                  painExamSubTab === t.id
                    ? 'bg-slate-800 text-cyan-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {/* W3: Clinical Diagnosis & M11 Decision Engine Subtabs */}
        {activeWorkbench === 'diagnosis' && (
          <div
            role="tablist"
            aria-label="临床诊断子模块"
            className="grid grid-cols-3 gap-1 p-1 rounded-md bg-[#0B1018] border border-slate-800/90"
          >
            {[
              { id: 'm11-engine' as const, label: '诊疗引擎' },
              { id: 'lumbar-5step' as const, label: '腰痛快筛' },
              { id: 'classic-cases' as const, label: '经典病例' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={diagSubTab === t.id}
                onClick={() => onChangeDiagSubTab(t.id)}
                className={`py-1.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                  diagSubTab === t.id
                    ? 'bg-slate-800 text-cyan-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {/* W4: TCM Meridians Category Switcher */}
        {activeWorkbench === 'tcm-meridians' && (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1">
              {[
                { id: 'acupoint' as const, label: '经络腧穴' },
                { id: 'dong_point' as const, label: '董氏奇穴' },
                { id: 'massage_zone' as const, label: '推拿经筋' },
                { id: 'custom' as const, label: `自建(${customPoints.length})` },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onChangeTcmCategory(cat.id)}
                  className={`px-2 py-1 rounded text-[11px] border transition-colors ${
                    tcmCategory === cat.id
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200 font-medium'
                      : 'bg-[#0B1018] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* M09: Fu's Subcutaneous Needling Independent Subtabs */}
        {activeWorkbench === 'fuzhen' && (
          <div
            role="tablist"
            aria-label="浮针医学子模块"
            className="grid grid-cols-4 gap-1 p-1 rounded-md bg-[#0B1018] border border-slate-800/90"
          >
            {[
              { id: 'locator' as const, label: '患肌解剖' },
              { id: 'theory' as const, label: '理论规范' },
              { id: 'rap-outcome' as const, label: 'RAP疗效' },
              { id: 'cases' as const, label: '浮针病例' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={fuSubView === t.id}
                onClick={() => onChangeFuSubView(t.id)}
                className={`py-1.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                  fuSubView === t.id
                    ? 'bg-slate-800 text-teal-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {/* W5: Learning & AI Review Subtabs */}
        {activeWorkbench === 'learning-ai' && (
          <div
            role="tablist"
            aria-label="学习考核与 AI 审校子模块"
            className="grid grid-cols-3 gap-1 p-1 rounded-md bg-[#0B1018] border border-slate-800/90"
          >
            {[
              { id: 'progressive' as const, label: '渐进闯关' },
              { id: 'quiz-hub' as const, label: '题库速刷' },
              { id: 'ai-studio' as const, label: `AI审核(${pendingAiCount})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={learningSubTab === t.id}
                onClick={() => onChangeLearningSubTab(t.id)}
                className={`py-1.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                  learningSubTab === t.id
                    ? 'bg-slate-800 text-cyan-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5">
        {/* === W1: ANATOMY, DYNAMIC FUNCTION & IMAGING === */}
        {activeWorkbench === 'anatomy-imaging' && anatomySubTab === 'structures' && (
          <>
            {/* Lumbar-Gluteal Showcase Quick Panel (20 Coded Entities) */}
            <div
              data-testid="lumbar-showcase-panel"
              className="rounded-md bg-[#0C1320] border border-cyan-500/35 overflow-hidden"
            >
              <div className="px-2.5 py-2 flex items-center justify-between gap-2 bg-[#111A2B]">
                <button
                  type="button"
                  onClick={() => setLumbarShowcaseOpen((v) => !v)}
                  className="text-left min-w-0 flex-1"
                >
                  <div className="text-[11px] font-semibold text-cyan-300 truncate">
                    腰臀部样板间 · 20 核心结构
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">
                    5肌 · 5神经 · 2关节 · 8骨标（点击联动3D）
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => runAndClose(onInspectLumbarQLRelated)}
                  data-testid="ql-related-quick-btn"
                  className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-[10px] font-medium text-amber-200 whitespace-nowrap shrink-0"
                >
                  腰方肌关联透视
                </button>
              </div>
              {lumbarShowcaseOpen && (
                <div className="p-2 space-y-2 border-t border-slate-800/80">
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        { id: 'all', label: '全部20' },
                        { id: 'muscle', label: '肌肉5' },
                        { id: 'nerve', label: '神经5' },
                        { id: 'joint', label: '关节2' },
                        { id: 'bone_landmark', label: '骨标8' },
                      ] as const
                    ).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setLumbarCategory(c.id)}
                        className={`px-1.5 py-0.5 rounded text-[10px] border transition-colors ${
                          lumbarCategory === c.id
                            ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                            : 'bg-[#0B1018] border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                  <div className="max-h-44 overflow-y-auto space-y-1 pr-0.5">
                    {filteredLumbarEntities.map((ent) => {
                      const isSelected =
                        (ent.category === 'muscle' &&
                          selected?.kind === 'structure' &&
                          selected.key === ent.structureKey) ||
                        (ent.nerveId && selected?.kind === 'nerve' && selected.id === ent.nerveId) ||
                        (ent.landmarkId &&
                          selected?.kind === 'landmark' &&
                          selected.id === ent.landmarkId);
                      return (
                        <button
                          key={ent.code}
                          type="button"
                          onClick={() =>
                            runAndClose(() => {
                              if (ent.category === 'nerve' && ent.nerveId) {
                                onSelectNerve(ent.nerveId);
                              } else if (
                                (ent.category === 'joint' || ent.category === 'bone_landmark') &&
                                ent.landmarkId
                              ) {
                                onSelectLandmark(ent.landmarkId);
                              } else {
                                onSelectStructure(ent.structureKey);
                              }
                            })
                          }
                          className={`w-full text-left px-2 py-1.5 rounded border text-[11px] flex items-center justify-between gap-2 transition-colors ${
                            isSelected
                              ? 'bg-cyan-500/15 border-cyan-400/60 text-white'
                              : 'bg-[#0B1018] border-slate-800/80 text-slate-200 hover:border-slate-600'
                          }`}
                        >
                          <span className="truncate font-medium">{ent.zhName}</span>
                          <span className="text-[10px] font-mono text-cyan-300/80 shrink-0">
                            {ent.code}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>全库 {filteredStructures.length} 项结构</span>
              <span>点击打开综合结构卡</span>
            </div>
            <ul className="space-y-1">
              {filteredStructures.map((item) => {
                const isSelected = selected?.kind === 'structure' && selected.key === item.key;
                const isHidden = hiddenKeys.includes(item.key);
                return (
                  <li
                    key={item.key}
                    className={`flex items-center gap-1 rounded-md border transition-colors ${
                      isSelected
                        ? 'bg-cyan-500/15 border-cyan-500/50'
                        : 'bg-[#0C121D] border-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => runAndClose(() => onSelectStructure(item.key))}
                      className="flex-1 min-w-0 text-left px-2.5 py-2"
                    >
                      <div className="text-xs font-medium text-slate-100 truncate">
                        {item.zhName}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate mt-0.5">
                        {SYSTEM_ZH_LABELS[item.system]} · {REGION_ZH_LABELS[item.region]}
                        {item.layer !== '非肌性' ? ` · ${item.layer}` : ''}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleHideStructure(item.key)}
                      aria-label={isHidden ? `显示${item.zhName}` : `隐藏${item.zhName}`}
                      className="p-2 text-slate-500 hover:text-slate-200 shrink-0"
                    >
                      {isHidden ? (
                        <EyeOff className="w-3.5 h-3.5 text-slate-600" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {activeWorkbench === 'anatomy-imaging' && anatomySubTab === 'nerves-bones' && (
          <ul className="space-y-2">
            {nerveBoneMode === 'nerves' &&
              NERVE_CATALOG.map((nerve) => {
                const active = selected?.kind === 'nerve' && selected.id === nerve.id;
                return (
                  <li key={nerve.id}>
                    <button
                      type="button"
                      onClick={() => runAndClose(() => onSelectNerve(nerve.id))}
                      className={`w-full text-left p-2.5 rounded-md border transition-colors space-y-1 ${
                        active
                          ? 'bg-amber-500/15 border-amber-500/55 text-slate-50'
                          : 'bg-[#0C121D] border-slate-800/90 text-slate-200 hover:border-amber-500/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold">{nerve.name}</span>
                        <span className="text-[10px] font-mono-tabular text-amber-300 shrink-0">
                          {nerve.spinalRoots}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 line-clamp-2">
                        {nerve.pathwaySummary}
                      </div>
                    </button>
                  </li>
                );
              })}
            {nerveBoneMode === 'landmarks' &&
              JOINT_LANDMARKS.map((lm) => {
                const active = selected?.kind === 'landmark' && selected.id === lm.id;
                return (
                  <li key={lm.id}>
                    <button
                      type="button"
                      onClick={() => runAndClose(() => onSelectLandmark(lm.id))}
                      className={`w-full text-left p-2.5 rounded-md border transition-colors space-y-1 ${
                        active
                          ? 'bg-sky-500/15 border-sky-500/55 text-slate-50'
                          : 'bg-[#0C121D] border-slate-800/90 text-slate-200 hover:border-sky-500/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold">{lm.name}</span>
                        <span className="text-[10px] text-sky-300 shrink-0">{lm.category}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 line-clamp-2">
                        {lm.palpationGuide}
                      </div>
                    </button>
                  </li>
                );
              })}
            {nerveBoneMode === 'chains' &&
              MYOFASCIAL_CHAINS.map((ch) => {
                const active = selected?.kind === 'chain' && selected.id === ch.id;
                return (
                  <li key={ch.id}>
                    <button
                      type="button"
                      onClick={() => runAndClose(() => onSelectChain(ch.id))}
                      className={`w-full text-left p-2.5 rounded-md border transition-colors space-y-1 ${
                        active
                          ? 'bg-emerald-500/15 border-emerald-500/55 text-slate-50'
                          : 'bg-[#0C121D] border-slate-800/90 text-slate-200 hover:border-emerald-500/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold">{ch.name}</span>
                        <span className="text-[10px] font-mono-tabular text-emerald-300">
                          {ch.code}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 line-clamp-2">{ch.summary}</div>
                    </button>
                  </li>
                );
              })}
          </ul>
        )}

        {activeWorkbench === 'anatomy-imaging' && anatomySubTab === 'motions' && (
          <div className="space-y-2">
            <p className="text-[11px] text-slate-400 leading-relaxed">
              M02 动态功能解剖：展示核心关节正常活动度 (ROM)、主动/拮抗/协同肌群与临床常见代偿模式。
            </p>
            <ul className="space-y-2">
              {JOINT_MOTIONS_V3.map((jm) => {
                const active = selected?.kind === 'motion' && selected.id === jm.id;
                return (
                  <li key={jm.id}>
                    <button
                      type="button"
                      onClick={() => runAndClose(() => onSelectMotion(jm.id))}
                      className={`w-full text-left p-3 rounded-md border transition-colors space-y-1 ${
                        active
                          ? 'bg-cyan-500/15 border-cyan-500/55 text-slate-50'
                          : 'bg-[#0C121D] border-slate-800/90 text-slate-200 hover:border-cyan-500/40'
                      }`}
                    >
                      <div className="text-xs font-semibold">{jm.jointName}</div>
                      <div className="text-[11px] text-cyan-300">{jm.movementName}</div>
                      <div className="text-[10px] text-slate-400 font-mono-tabular">
                        ROM：{jm.normalRom}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {activeWorkbench === 'anatomy-imaging' && anatomySubTab === 'imaging' && (
          <div className="space-y-2">
            <p className="text-[11px] text-slate-400 leading-relaxed">
              M07 医学影像与操作解剖：点击 X 线 / CT / MRI / 肌骨超声切面，右侧交互标注联动三维人体与危险结构提示。
            </p>
            <ul className="space-y-2">
              {IMAGING_CASES_V3.map((img) => {
                const active = selected?.kind === 'imaging' && selected.id === img.id;
                return (
                  <li key={img.id}>
                    <button
                      type="button"
                      onClick={() => runAndClose(() => onSelectImaging(img.id))}
                      className={`w-full text-left p-3 rounded-md border transition-colors space-y-1 ${
                        active
                          ? 'bg-cyan-500/15 border-cyan-500/55 text-slate-50'
                          : 'bg-[#0C121D] border-slate-800/90 text-slate-200 hover:border-cyan-500/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-semibold leading-snug">{img.title}</span>
                        <span className="text-[10px] font-mono-tabular text-cyan-300 shrink-0 pt-0.5">
                          {img.modality}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400">{img.plane}</div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* === W2: PAIN LOCALIZATION & PHYSICAL EXAM === */}
        {activeWorkbench === 'pain-exam' && painExamSubTab === 'pain-map' && (
          <div className="space-y-2.5">
            <div className="p-2 rounded bg-[#0C121D] border border-amber-500/35 text-[11px] text-amber-200/90">
              临床定位提示：疼痛分布仅作为责任结构与神经定位线索，不构成独立疾病诊断。
            </div>
            <PainMapLookup
              selectedZones={paintedPainZones}
              allPoints={allPoints}
              onToggleZone={onTogglePainZone}
              onClearZones={onClearPainZones}
              onSelectStructure={(k) => runAndClose(() => onSelectStructure(k))}
              onSelectPoint={(pid) => runAndClose(() => onSelectPoint(pid))}
              onSelectNerve={(nid) => runAndClose(() => onSelectNerve(nid))}
            />
          </div>
        )}

        {activeWorkbench === 'pain-exam' && painExamSubTab === 'dermatomes' && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-amber-300">
                皮节 / 肌节 / 腱反射神经根对照
              </div>
              {DERMATOME_MYOTOMES.map((dm) => (
                <button
                  key={dm.root}
                  type="button"
                  onClick={() => runAndClose(() => onSelectStructure(dm.structureKey))}
                  className="w-full text-left p-2.5 rounded bg-[#0C121D] border border-slate-800 hover:border-amber-500/45 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-200">{dm.root} 神经根</span>
                    <span className="text-[10px] text-slate-400">{dm.reflex}</span>
                  </div>
                  <div className="text-[11px] text-slate-200">皮节：{dm.dermatomeArea}</div>
                  <div className="text-[11px] text-cyan-300">关键肌：{dm.keyMuscleName}</div>
                </button>
              ))}
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-800/80">
              <div className="flex items-center justify-between gap-2">
                <select
                  aria-label="按疼痛区域筛选激痛点"
                  value={painAreaFilter}
                  onChange={(e) => setPainAreaFilter(e.target.value)}
                  className="flex-1 px-2 py-1 text-[11px] rounded bg-[#0B1018] border border-slate-800 text-slate-200"
                >
                  {PAIN_AREA_FILTERS.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={onToggleReferredPain}
                  className={`px-2 py-1 rounded text-[11px] border whitespace-nowrap ${
                    showReferredPain
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                      : 'bg-[#0B1018] border-slate-800 text-slate-400'
                  }`}
                >
                  {showReferredPain ? '牵涉痛：开' : '牵涉痛：关'}
                </button>
              </div>

              <ul className="space-y-1.5">
                {triggerPoints.map((pt) => {
                  const active = selected?.kind === 'point' && selected.id === pt.id;
                  return (
                    <li key={pt.id}>
                      <button
                        type="button"
                        onClick={() => runAndClose(() => onSelectPoint(pt.id))}
                        className={`w-full text-left px-2.5 py-2 rounded border transition-colors ${
                          active
                            ? 'bg-rose-500/15 border-rose-500/50 text-slate-50'
                            : 'bg-[#0C121D] border-slate-800/80 text-slate-200 hover:border-slate-700'
                        }`}
                      >
                        <div className="text-xs font-medium truncate">{pt.name}</div>
                        <div className="text-[10px] text-slate-400 truncate mt-0.5">
                          {pt.referredPainDescription}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}

        {activeWorkbench === 'pain-exam' && painExamSubTab === 'exams' && (
          <div className="space-y-2">
            <p className="text-[11px] text-slate-400 leading-relaxed">
              M04 体格检查与触诊标准化库：含检查目的、操作步骤、阳性标准、诊断价值与局限性。
            </p>
            <ul className="space-y-2">
              {PHYSICAL_EXAMS_V3.map((ex) => {
                const active = selected?.kind === 'exam' && selected.id === ex.id;
                return (
                  <li key={ex.id}>
                    <button
                      type="button"
                      onClick={() => runAndClose(() => onSelectExam(ex.id))}
                      className={`w-full text-left p-2.5 rounded-md border transition-colors space-y-1 ${
                        active
                          ? 'bg-cyan-500/15 border-cyan-500/55 text-slate-50'
                          : 'bg-[#0C121D] border-slate-800/90 text-slate-200 hover:border-cyan-500/40'
                      }`}
                    >
                      <div className="text-xs font-semibold">{ex.name}</div>
                      <div className="text-[11px] text-slate-400 line-clamp-2">{ex.purpose}</div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* === W3: CLINICAL DIAGNOSIS & M11 DECISION ENGINE === */}
        {activeWorkbench === 'diagnosis' && diagSubTab === 'm11-engine' && (
          <div className="space-y-3">
            <div className="p-2.5 rounded-md bg-[#0C121D] border border-cyan-500/40 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-cyan-200">
                  M11 临床诊断与治疗决策引擎
                </span>
                <span className="font-mono-tabular text-[10px] text-slate-400 shrink-0">
                  {clinicianRole}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                三步定位诊断 → 综合五层判断 → 辨松正固治疗 → 服务端安全复核 → 疗效复盘闭环。
              </p>
            </div>

            {/* Active M11 Cases Switcher + New Case Inline Creator */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-300">
                  病例队列（{m11Cases.length} 例）
                </span>
                <button
                  type="button"
                  onClick={() => setShowNewM11Form((v) => !v)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0C121D] border border-cyan-500/45 text-[10px] text-cyan-300 hover:bg-cyan-500/15 whitespace-nowrap"
                >
                  <Plus className="w-3 h-3" />
                  <span>{showNewM11Form ? '取消' : '新建病例'}</span>
                </button>
              </div>

              {showNewM11Form && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newM11Title.trim()) return;
                    onCreateM11Case(
                      newM11Title.trim(),
                      newM11Location.trim() || '待问诊细化主诉部位',
                    );
                    setNewM11Title('');
                    setNewM11Location('');
                    setShowNewM11Form(false);
                    onCloseMobile?.();
                  }}
                  className="p-2.5 rounded bg-[#0C121D] border border-cyan-500/40 space-y-1.5"
                >
                  <input
                    type="text"
                    value={newM11Title}
                    onChange={(e) => setNewM11Title(e.target.value)}
                    placeholder="病例标题（如：右侧颈肩放射痛伴手麻）"
                    className="w-full px-2 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-100"
                  />
                  <input
                    type="text"
                    value={newM11Location}
                    onChange={(e) => setNewM11Location(e.target.value)}
                    placeholder="主要疼痛部位（如：右颈旁及肩胛内缘）"
                    className="w-full px-2 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-100"
                  />
                  <button
                    type="submit"
                    className="w-full py-1.5 rounded bg-cyan-500 text-slate-950 font-semibold text-[11px] hover:bg-cyan-400"
                  >
                    建档并进入三步定位
                  </button>
                </form>
              )}

              <ul className="space-y-1.5">
                {m11Cases.map((c) => {
                  const active = c.id === activeM11CaseId;
                  const hasRedFlag = c.history.redFlags.length > 0;
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => runAndClose(() => onSelectM11Case(c.id))}
                        className={`w-full text-left p-2.5 rounded-md border transition-colors space-y-1 ${
                          active
                            ? 'bg-cyan-500/15 border-cyan-500/50 text-slate-50'
                            : 'bg-[#0C121D] border-slate-800/90 text-slate-200 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-tabular text-[10px] text-cyan-300">
                            {c.caseCode}
                          </span>
                          <span
                            className={`text-[10px] shrink-0 ${
                              hasRedFlag ? 'text-rose-300 font-semibold' : 'text-slate-400'
                            }`}
                          >
                            {hasRedFlag ? 'P0 红旗警示' : CASE_STATUS_ZH[c.caseStatus]}
                          </span>
                        </div>
                        <div className="text-xs font-semibold truncate">{c.caseTitle}</div>
                        <div className="text-[10px] text-slate-400 truncate">
                          NRS {c.history.nrsPain}/10 · 快照 {c.snapshots.length} · 随访 {c.sessions.length}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Decoupled Pathway Quick Navigator */}
            <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
              <div className="text-[11px] font-semibold text-slate-300">解耦临床流程导航</div>
              <ul className="space-y-1">
                {CLINICAL_PATHWAY_STEPS.map((st) => {
                  const active = m11View === st.id;
                  return (
                    <li key={st.id}>
                      <button
                        type="button"
                        onClick={() => runAndClose(() => onChangeM11View(st.id))}
                        className={`w-full text-left px-2.5 py-1.5 rounded text-[11px] border flex items-center justify-between gap-2 transition-colors ${
                          active
                            ? 'bg-slate-800 border-cyan-500/45 text-cyan-200 font-medium'
                            : 'bg-[#0C121D] border-slate-800/80 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <span className="truncate">
                          {st.stepOrder}. {st.shortLabel}
                        </span>
                        <span className="text-[10px] text-slate-500 shrink-0">→</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}

        {activeWorkbench === 'diagnosis' && diagSubTab === 'lumbar-5step' && (
          <div className="space-y-3">
            <div className="p-3 rounded-md bg-[#0C121D] border border-cyan-500/40 space-y-1.5">
              <div className="text-xs font-semibold text-cyan-200">
                首个完整专题 · 腰痛五步诊断推理
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                在右侧工作台按「症状采集 → 解剖定位 → 体格检查 → 六大病因对比 → 综合判断」逐步推演，支持红旗征自动熔断警示与个人病例保存。
              </p>
            </div>

            <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
              <div className="text-[11px] font-semibold text-slate-300">
                个人诊断病例库（{personalDiagCases.length} 条）
              </div>
              {personalDiagCases.length === 0 ? (
                <div className="p-3 rounded bg-[#0C121D] border border-slate-800 text-[11px] text-slate-500">
                  暂无保存记录。在右侧完成五步推理后点击「保存推演至个人病例库」即可归档。
                </div>
              ) : (
                <ul className="space-y-1.5">
                  {personalDiagCases.map((note) => (
                    <li
                      key={note.id}
                      className="p-2.5 rounded bg-[#0C121D] border border-slate-800 space-y-1"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-100">{note.title}</span>
                        <button
                          type="button"
                          onClick={() => onDeletePersonalDiagCase(note.id)}
                          aria-label={`删除病例 ${note.title}`}
                          className="text-slate-500 hover:text-rose-400 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="text-[10px] font-mono-tabular text-slate-500">
                        {note.createdAt}
                      </div>
                      <div className="text-[11px] text-cyan-300">{note.workingDiagnosis}</div>
                      <div className="text-[10px] text-slate-400 line-clamp-2">
                        {note.localization}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {activeWorkbench === 'diagnosis' && diagSubTab === 'classic-cases' && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-cyan-400">
                神经—肌肉—关节三步鉴别病例
              </div>
              <ul className="space-y-1.5">
                {CLINICAL_CASES_V2.map((c) => {
                  const active = activeCaseId === c.id;
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => runAndClose(() => onSelectCase(c.id))}
                        className={`w-full text-left p-2.5 rounded-md border transition-colors ${
                          active
                            ? 'bg-cyan-500/15 border-cyan-500/50 text-slate-50'
                            : 'bg-[#0C121D] border-slate-800/90 text-slate-200 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold truncate">{c.title}</span>
                          <span className="text-[10px] font-mono-tabular text-cyan-300 shrink-0">
                            {c.code}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                          {c.chiefComplaint}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
              <div className="text-[11px] font-semibold text-slate-400">常见痛症诊疗档案</div>
              <ul className="space-y-1.5">
                {CLINICAL_DISEASES.map((dis) => {
                  const active = selected?.kind === 'disease' && selected.id === dis.id;
                  return (
                    <li key={dis.id}>
                      <button
                        type="button"
                        onClick={() => runAndClose(() => onSelectDisease(dis.id))}
                        className={`w-full text-left p-2.5 rounded-md border transition-colors ${
                          active
                            ? 'bg-cyan-500/15 border-cyan-500/50 text-slate-50'
                            : 'bg-[#0C121D] border-slate-800/90 text-slate-200 hover:border-slate-700'
                        }`}
                      >
                        <div className="text-xs font-semibold">{dis.name}</div>
                        <div className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">
                          {dis.overview}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}

        {/* === W4: TCM MERIDIANS & ACUPOINTS (M06 INDEPENDENT) === */}
        {activeWorkbench === 'tcm-meridians' && (
          <div className="space-y-3">
            <div className="p-2.5 rounded bg-[#0C121D] border border-emerald-500/35 text-[11px] text-emerald-200/90 space-y-2">
              <div className="font-semibold">中医理论独立模块 · 中西医同区解剖透视</div>
              <p className="text-slate-300">
                建立经络腧穴与现代深层肌骨/神经的空间对照与安全红线提示，保持各自理论独立，不直接画等号。
              </p>
              <button
                type="button"
                onClick={onToggleTcmDeepXray}
                aria-pressed={tcmDeepXrayActive}
                data-testid="tcm-deep-xray-btn"
                className={`w-full py-1.5 px-2.5 rounded text-[11px] font-semibold border transition-colors ${
                  tcmDeepXrayActive
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                    : 'bg-[#111927] border-cyan-500/50 text-cyan-200 hover:bg-cyan-500/15'
                }`}
              >
                {tcmDeepXrayActive
                  ? '已开启：半透明素体 + 透视深层肌肉/坐骨神经'
                  : '一键透视深层肌肉 / 坐骨神经'}
              </button>
            </div>

            {/* Lumbar-Gluteal 5 Core Acupoints Quick Strip */}
            <div
              data-testid="lumbar-tcm-quick-strip"
              className="p-2.5 rounded bg-[#0C1320] border border-slate-800 space-y-1.5"
            >
              <div className="text-[11px] font-semibold text-amber-300">
                腰臀部样板间 · 5 大核心腧穴快选
              </div>
              <div className="flex flex-wrap gap-1.5">
                {lumbarFeaturedAcupoints.map((pt) => {
                  const active = selected?.kind === 'point' && selected.id === pt.id;
                  return (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => runAndClose(() => onSelectPoint(pt.id))}
                      className={`px-2 py-1 rounded text-[11px] border transition-colors ${
                        active
                          ? 'bg-emerald-500/25 border-emerald-400 text-white font-semibold'
                          : 'bg-[#0B1018] border-slate-700/80 text-slate-200 hover:border-emerald-500/50'
                      }`}
                    >
                      {pt.name.split(' ')[0]} <span className="font-mono text-[10px] text-emerald-300">{pt.code}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {tcmCategory === 'acupoint' && (
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => onSelectMeridian('')}
                  className={`px-2 py-1 rounded text-[11px] border ${
                    !activeMeridianId
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200'
                      : 'bg-[#0B1018] border-slate-800 text-slate-400'
                  }`}
                >
                  全部经脉
                </button>
                {MERIDIANS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => runAndClose(() => onSelectMeridian(m.id))}
                    className={`px-2 py-1 rounded text-[11px] border ${
                      activeMeridianId === m.id
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200'
                        : 'bg-[#0B1018] border-slate-800 text-slate-400'
                    }`}
                  >
                    {m.code} {m.name.replace(/足|手/, '').slice(0, 4)}
                  </button>
                ))}
              </div>
            )}

            {tcmCategory === 'custom' && customPoints.length > 0 && (
              <button
                type="button"
                onClick={onExportCustomPoints}
                className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded bg-slate-800 text-cyan-300 text-xs hover:bg-slate-700"
              >
                <Download className="w-3.5 h-3.5" />
                <span>导出自建标点 JSON</span>
              </button>
            )}

            <ul className="space-y-1.5">
              {tcmPoints.map((pt) => {
                const active = selected?.kind === 'point' && selected.id === pt.id;
                return (
                  <li
                    key={pt.id}
                    className={`flex items-center gap-1 rounded-md border transition-colors ${
                      active
                        ? 'bg-emerald-500/15 border-emerald-500/50'
                        : 'bg-[#0C121D] border-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => runAndClose(() => onSelectPoint(pt.id))}
                      className="flex-1 min-w-0 text-left px-2.5 py-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-100 truncate inline-flex items-center gap-1">
                          <Crosshair className="w-3 h-3 text-emerald-400 shrink-0" />
                          <span>{pt.name}</span>
                        </span>
                        <span className="text-[10px] font-mono-tabular text-slate-400 shrink-0">
                          {pt.code ?? pt.id}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                        {pt.locationGuide ?? pt.massageTechnique ?? pt.notes ?? '查看局部解剖与安全深度'}
                      </div>
                    </button>
                    {pt.type === 'custom' && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomPoint(pt.id)}
                        aria-label={`删除${pt.name}`}
                        className="p-2 text-slate-500 hover:text-rose-400 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>

            <button
              type="button"
              onClick={() => runAndClose(onStartTcmQuiz)}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded bg-emerald-500/20 border border-emerald-500/45 text-emerald-200 text-xs font-medium hover:bg-emerald-500/30"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>中医经络与局部安全考核 ({TCM_MERIDIAN_QUIZ_QUESTIONS.length}题)</span>
            </button>
          </div>
        )}

        {/* === M09: FU'S SUBCUTANEOUS NEEDLING (INDEPENDENT FIRST-LEVEL MODULE) === */}
        {activeWorkbench === 'fuzhen' && (
          <div className="space-y-3">
            <div className="p-2.5 rounded bg-amber-950/30 border border-amber-500/40 text-[11px] text-amber-200/90 flex items-start gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-300" />
              <span>独立模块 · 严禁 AI 根据 3D 模型推算进针深度/角度/扫散参数</span>
            </div>

            {(fuSubView === 'locator' || fuSubView === 'theory') && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-teal-300">
                  09.2/09.3 经典患肌与皮下分层目录（点击联动 3D）
                </div>
                <ul className="space-y-1.5">
                  {FU_AFFECTED_MUSCLES.map((fm) => {
                    const active = selectedFuMuscleId === fm.id;
                    return (
                      <li key={fm.id}>
                        <button
                          type="button"
                          onClick={() =>
                            runAndClose(() => {
                              onChangeFuSubView('locator');
                              onSelectFuMuscle(fm.id);
                            })
                          }
                          className={`w-full text-left p-2.5 rounded-md border transition-colors space-y-1 ${
                            active
                              ? 'bg-teal-500/15 border-teal-500/55 text-slate-50'
                              : 'bg-[#0C121D] border-slate-800/90 text-slate-200 hover:border-teal-500/40'
                          }`}
                        >
                          <div className="text-xs font-semibold">{fm.name}</div>
                          <div className="text-[10px] text-slate-400 truncate">
                            症状：{fm.symptomTags.join(' · ')}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {fuSubView === 'rap-outcome' && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-emerald-300">
                  09.5 RAP 再灌注活动方案选择
                </div>
                <ul className="space-y-1.5">
                  {FU_RAP_PROTOCOLS.map((rap) => {
                    const active = selectedFuMuscleId === rap.targetAffectedMuscleId;
                    return (
                      <li key={rap.id}>
                        <button
                          type="button"
                          onClick={() =>
                            runAndClose(() => onSelectFuMuscle(rap.targetAffectedMuscleId))
                          }
                          className={`w-full text-left p-2.5 rounded-md border transition-colors space-y-0.5 ${
                            active
                              ? 'bg-emerald-500/15 border-emerald-500/55 text-slate-50'
                              : 'bg-[#0C121D] border-slate-800/90 text-slate-200 hover:border-emerald-500/40'
                          }`}
                        >
                          <div className="text-xs font-semibold inline-flex items-center gap-1.5">
                            <Activity className="w-3 h-3 text-emerald-400 shrink-0" />
                            <span className="truncate">{rap.title}</span>
                          </div>
                          <div className="text-[10px] text-slate-400">{rap.relatedJoint}</div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {fuSubView === 'cases' && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-cyan-300">
                  09.7 六大痛区浮针病例库（{fuCases.length} 例）
                </div>
                <ul className="space-y-1.5">
                  {fuCases.map((c) => {
                    const active = selectedFuCaseId === c.id;
                    return (
                      <li key={c.id}>
                        <button
                          type="button"
                          onClick={() => runAndClose(() => onSelectFuCase(c.id))}
                          className={`w-full text-left p-2.5 rounded-md border transition-colors space-y-1 ${
                            active
                              ? 'bg-teal-500/15 border-teal-500/55 text-slate-50'
                              : 'bg-[#0C121D] border-slate-800/90 text-slate-200 hover:border-teal-500/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold truncate">{c.title}</span>
                            <span className="text-[10px] text-teal-300 shrink-0">
                              {c.regionGroup}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 line-clamp-2">
                            {c.chiefComplaint}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <button
              type="button"
              onClick={() => runAndClose(onStartFuQuiz)}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded bg-teal-500/20 border border-teal-500/45 text-teal-200 text-xs font-medium hover:bg-teal-500/30"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>09.8 启动浮针医学专项考核 ({FU_QUIZ_QUESTIONS.length}题)</span>
            </button>
          </div>
        )}

        {/* === W5: LEARNING, QUIZZES & AI REVIEW STUDIO (M08) === */}
        {activeWorkbench === 'learning-ai' && learningSubTab === 'progressive' && (
          <div className="space-y-3">
            <div className="p-3 rounded-md bg-[#0C121D] border border-cyan-500/40 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-cyan-200">
                  五阶渐进学习与考核
                </span>
                <span className="font-mono-tabular text-[10px] text-emerald-300">
                  {progressiveSummary.passedStagesCount}/5 阶通关
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                小白空间感 → 解剖功能 → 疼痛反查 → 神经主线 → 三步定位实战。右侧面板可直接进入 Lv.1–Lv.5 闯关。
              </p>
              <div className="flex items-center gap-1.5 pt-0.5">
                <button
                  type="button"
                  disabled={progressiveSummary.totalDueCount === 0}
                  onClick={() =>
                    runAndClose(() => onStartProgressiveDueReview(progressiveRegion))
                  }
                  className="flex-1 py-1.5 rounded bg-rose-500 text-slate-950 text-[11px] font-semibold hover:bg-rose-400 disabled:bg-slate-800 disabled:text-slate-500"
                >
                  今日待复习 ({progressiveSummary.totalDueCount})
                </button>
                <button
                  type="button"
                  onClick={onToggleProgressiveFreeMode}
                  className={`px-2.5 py-1.5 rounded text-[11px] border whitespace-nowrap ${
                    progressiveFreeMode
                      ? 'bg-amber-500/15 border-amber-500/50 text-amber-200'
                      : 'bg-[#0B1018] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {progressiveFreeMode ? '自由练习:开' : '自由练习:关'}
                </button>
              </div>
            </div>

            {/* 6 Regions Quick List */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-300">六大身体大区矩阵</div>
              <div className="grid grid-cols-2 gap-1.5">
                {LEARNING_REGIONS.map((reg) => {
                  const active = reg.id === progressiveRegion;
                  return (
                    <button
                      key={reg.id}
                      type="button"
                      onClick={() => runAndClose(() => onSelectProgressiveRegion(reg.id))}
                      className={`px-2.5 py-2 rounded border text-left transition-colors ${
                        active
                          ? 'bg-cyan-500/15 border-cyan-500/55 text-cyan-100'
                          : 'bg-[#0C121D] border-slate-800/80 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-medium truncate">{reg.name}</span>
                        <span
                          className={`text-[9px] shrink-0 ${
                            reg.status === 'pilot_ready' ? 'text-emerald-400' : 'text-slate-500'
                          }`}
                        >
                          {reg.status === 'pilot_ready' ? '全五阶' : '规划'}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5 font-mono-tabular">
                        {reg.coreStructureCount} 核心结构
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Lumbar-Gluteal 15 Core Structures Targeted Drill List */}
            {progressiveRegion === 'lumbar_gluteal' && (
              <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-300">
                    腰臀部 15 核心结构（单结构定向）
                  </span>
                  <span className="text-[10px] text-slate-500">点击抽题</span>
                </div>
                <ul className="space-y-1">
                  {LUMBAR_GLUTEAL_STRUCTURES.map((asset) => (
                    <li key={asset.id}>
                      <button
                        type="button"
                        onClick={() =>
                          runAndClose(() =>
                            onStartProgressiveStructureDrill('lumbar_gluteal', asset.id),
                          )
                        }
                        className="w-full text-left px-2.5 py-2 rounded bg-[#0C121D] border border-slate-800/80 hover:border-cyan-500/45 transition-colors flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-slate-100 truncate">
                            {asset.name}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate mt-0.5">
                            {asset.layerGroup} · {asset.enName}
                          </div>
                        </div>
                        <span className="text-[10px] text-cyan-400 shrink-0">定向 →</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {activeWorkbench === 'learning-ai' && learningSubTab === 'quiz-hub' && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono-tabular">
              <span>
                累计 {quizStats.totalAnswered} 题 · 正确率 {accuracy}%
              </span>
              <span>错题 {quizStats.wrongQuestionIds.length}</span>
            </div>

            {/* Anki SM-2 */}
            <div className="p-3 rounded-md bg-[#0C121D] border border-cyan-500/40 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-100 inline-flex items-center gap-1.5">
                  <Brain className="w-3.5 h-3.5 text-cyan-400" />
                  <span>间隔重复复习队列 (SM-2)</span>
                </span>
                <span className="text-[11px] font-mono-tabular text-cyan-300">
                  待复习 {dueReviewIds.length} 题
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={dueReviewIds.length === 0}
                  onClick={() => runAndClose(onStartDueReview)}
                  className="flex-1 py-1.5 rounded bg-cyan-500 text-slate-950 text-xs font-semibold hover:bg-cyan-400 disabled:opacity-40"
                >
                  开始今日复习
                </button>
                {quizStats.wrongQuestionIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => runAndClose(onStartMistakesReview)}
                    className="px-2.5 py-1.5 rounded bg-slate-800 text-rose-300 text-xs hover:bg-slate-700 inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>错题({quizStats.wrongQuestionIds.length})</span>
                  </button>
                )}
              </div>
            </div>

            {/* v3.0 Specialized Exams */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => runAndClose(onStartTcmQuiz)}
                className="p-2.5 rounded-md bg-[#0C121D] border border-emerald-500/40 hover:border-emerald-400 text-left"
              >
                <div className="text-xs font-semibold text-emerald-200">中医经络考核</div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {TCM_MERIDIAN_QUIZ_QUESTIONS.length} 题 · 安全解剖
                </div>
              </button>
              <button
                type="button"
                onClick={() => runAndClose(onStartFuQuiz)}
                className="p-2.5 rounded-md bg-[#0C121D] border border-teal-500/40 hover:border-teal-400 text-left"
              >
                <div className="text-xs font-semibold text-teal-200">浮针医学考核</div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {FU_QUIZ_QUESTIONS.length} 题 · 患肌/RAP
                </div>
              </button>
            </div>

            {approvedAiCount > 0 && (
              <button
                type="button"
                onClick={() => runAndClose(onStartApprovedAiQuiz)}
                className="w-full p-2.5 rounded-md bg-[#0C121D] border border-cyan-500/45 hover:border-cyan-400 text-left flex items-center justify-between"
              >
                <span className="text-xs font-semibold text-cyan-200 inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>已审核 AI 自建题库练习</span>
                </span>
                <span className="text-[10px] font-mono-tabular text-cyan-300">
                  {approvedAiCount} 题
                </span>
              </button>
            )}

            {/* Core Interactive Trainers */}
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => runAndClose(onStartBlind3D)}
                className="w-full text-left p-2.5 rounded-md bg-[#0C121D] border border-emerald-500/40 hover:border-emerald-400"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-100 inline-flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-emerald-400" />
                    <span>3D 起止点与穴位空间盲测</span>
                  </span>
                  <span className="text-[10px] font-mono-tabular text-emerald-300">cm 误差</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => runAndClose(onStartFourDQuiz)}
                className="w-full text-left p-2.5 rounded-md bg-[#0C121D] border border-amber-500/40 hover:border-amber-400"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-100">
                    四维联合考题（一肌四考）
                  </span>
                  <span className="text-[10px] font-mono-tabular text-amber-300">
                    {FOUR_D_MULTI_QUESTIONS.length} 题
                  </span>
                </div>
              </button>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => runAndClose(() => onStartMuscleTest('muscle_3d', 10))}
                  className="p-2.5 rounded-md bg-[#0C121D] border border-rose-500/40 hover:border-rose-400 text-left"
                >
                  <div className="text-xs font-semibold text-rose-200 inline-flex items-center gap-1">
                    <Play className="w-3 h-3" />
                    <span>3D 实时识肌</span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {AUTO_3D_MUSCLE_QUESTIONS.length} 肌自动题库
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => runAndClose(() => onStartMuscleTest('muscle_2d', total2DCount))}
                  className="p-2.5 rounded-md bg-[#0C121D] border border-slate-800 hover:border-sky-500/50 text-left"
                >
                  <div className="text-xs font-semibold text-sky-200 inline-flex items-center gap-1">
                    <Play className="w-3 h-3" />
                    <span>2D 牵涉痛识肌</span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {total2DCount} 经典图谱
                  </div>
                </button>
              </div>

              <button
                type="button"
                onClick={() => runAndClose(() => onStartRandomExam(20, 'all'))}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-md bg-slate-800 text-slate-100 text-xs font-medium hover:bg-slate-700"
              >
                <Shuffle className="w-3.5 h-3.5 text-cyan-400" />
                <span>跨章节随机临床考察（20 题）</span>
              </button>
            </div>

            {/* Chapter Directory */}
            <div className="pt-2 border-t border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>按病症专题分章刷题</span>
                <button
                  type="button"
                  onClick={onToggleUnlockPreview}
                  className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300"
                >
                  {unlockedAllPreview ? (
                    <>
                      <Unlock className="w-3 h-3" />
                      <span>全章已解锁</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3 h-3" />
                      <span>解锁全章</span>
                    </>
                  )}
                </button>
              </div>

              {groupedChapters.map((group) => (
                <div key={group.region} className="space-y-1">
                  <div className="text-[10px] font-semibold text-slate-500">{group.region}</div>
                  {group.chapters.map((ch) => {
                    const locked = !ch.is_free && !unlockedAllPreview;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => {
                          if (locked) {
                            onToggleUnlockPreview();
                            return;
                          }
                          runAndClose(() =>
                            onStartChapter(ch.id, `第 ${ch.chapter_no} 章 ${ch.title}`),
                          );
                        }}
                        className="w-full text-left px-2.5 py-2 rounded bg-[#0C121D] border border-slate-800/80 hover:border-cyan-500/40 flex items-center justify-between gap-2"
                      >
                        <span className="text-xs text-slate-200 truncate">
                          第 {ch.chapter_no} 章 {ch.title}
                        </span>
                        <span className="text-[10px] font-mono-tabular text-slate-400 shrink-0">
                          {locked ? '点击解锁' : `${ch.question_count} 题`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeWorkbench === 'learning-ai' && learningSubTab === 'ai-studio' && (
          <div className="space-y-3">
            <div className="p-3 rounded-md bg-[#0C121D] border border-cyan-500/40 space-y-1.5">
              <div className="text-xs font-semibold text-cyan-200 inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI 辅助出题 · 审核入库制</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                在右侧工坊输入医学知识点，系统调用服务端模型起草待审单选题；经您核验后点击「审核通过入库」即可进入考核题库。
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1 font-mono-tabular text-[11px]">
                <div className="p-2 rounded bg-[#0B1018] border border-slate-800">
                  <div className="text-slate-500">待审核</div>
                  <div className="text-amber-300 font-semibold text-sm">{pendingAiCount}</div>
                </div>
                <div className="p-2 rounded bg-[#0B1018] border border-slate-800">
                  <div className="text-slate-500">已入库</div>
                  <div className="text-emerald-300 font-semibold text-sm">{approvedAiCount}</div>
                </div>
              </div>
            </div>

            <div className="p-2.5 rounded bg-amber-950/30 border border-amber-500/40 text-[11px] text-amber-200/90">
              安全底线：服务端自动拦截任何试图让 AI 根据 3D 模型推算浮针进针深度、角度或扫散参数的请求。
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
