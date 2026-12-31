import React, { useMemo, useState } from 'react';
import {
  Activity,
  ChevronRight,
  Crosshair,
  Download,
  Eye,
  EyeOff,
  Focus,
  GitBranch,
  Layers,
  MapPin,
  Save,
  X,
  Zap,
} from 'lucide-react';
import {
  CLINICAL_PROFILE_BY_KEY,
  REGION_ZH_LABELS,
  SYSTEM_ZH_LABELS,
} from '../data/anatomyCatalog';
import {
  CLINICAL_DISEASES,
  MERIDIANS,
  MODEL_VERSION,
  PAIN_AREA_FILTERS,
} from '../data/clinicalPoints';
import {
  JOINT_LANDMARKS,
  MYOFASCIAL_CHAINS,
  NERVE_CATALOG,
} from '../data/knowledgeGraph';
import {
  IMAGING_CASES_V3,
  JOINT_MOTIONS_V3,
  PHYSICAL_EXAMS_V3,
} from '../data/v3ClinicalData';
import { QuizRunner } from '../modules/quiz/QuizRunner';
import type {
  ActiveSelection,
  ClinicalPointRecord,
  ClinicalPointType,
  PinDraft,
  Vec3Obj,
} from '../types/anatomy';
import type {
  Blind3DSessionState,
  PainZoneId,
  ReviewQueueItem,
  ReviewRating,
} from '../types/clinicalExtensions';
import type { ViewerInteractionMode } from '../types/knowledgeGraph';
import type { QuizSessionState } from '../types/quiz';
import type {
  AiDraftItem,
  FuClinicalCase,
  FuOutcomeEntry,
  KnowledgeType,
  PersonalClinicalCaseNote,
  V3Workbench,
} from '../types/v3Clinical';
import {
  getNeedleSafetyProfile,
  rankResponsibleMusclesByPainZones,
} from '../utils/clinicalEngines';
import {
  formatPointTypeZh,
  formatSideZh,
  getRelatedClinicalDataForStructure,
  validateAndBuildCustomPoint,
} from '../utils/clinicalSearch';
import {
  buildMuscle4DCard,
  formatEvidenceLevelZh,
  formatRelationTypeZh,
} from '../utils/knowledgeGraph';
import { traceMyofascialCompensationPath } from '../engine/lumbarShowcaseEngine';
import {
  buildUnifiedStructureV3Links,
  formatKnowledgeTypeZh,
  type ExamFindingState,
} from '../utils/v3Engines';
import { Blind3DRunner } from './clinical/Blind3DRunner';
import { ClinicalCaseTrainer } from './clinical/ClinicalCaseTrainer';
import {
  FourDQuizRunner,
  type FourDSessionState,
} from './clinical/FourDQuizRunner';
import { MuscleTestCard } from './clinical/MuscleTestCard';
import { NeedleSafetyCard } from './clinical/NeedleSafetyCard';
import type {
  ClinicalCaseRecord,
  ClinicianRole,
  DecisionRule,
  M11WorkbenchView,
} from '../types/decisionEngine';
import type {
  AnswerKey,
  LearningRegionId,
  MasteryRating,
  ProgressiveSessionState,
  ProgressiveSrsItem,
  StageLevel,
  StageProgressRecord,
} from '../types/progressiveLearning';
import { ProgressiveLearningMap } from './learning/ProgressiveLearningMap';
import { ProgressiveQuizRunner } from './learning/ProgressiveQuizRunner';
import { ClinicalDecisionWorkbench } from './m11/ClinicalDecisionWorkbench';
import { AiDraftReviewStudio } from './v3/AiDraftReviewStudio';
import { type FuSubView, FuZhenWorkspace } from './v3/FuZhenWorkspace';
import { ImagingViewerCard } from './v3/ImagingViewerCard';
import { LumbarDiagnosisTrainer } from './v3/LumbarDiagnosisTrainer';
import type { DiagnosisSubTab, LearningSubTab, PainExamSubTab } from './WorkspaceSidebar';

interface RightPanelProps {
  activeWorkbench: V3Workbench;
  painExamSubTab: PainExamSubTab;
  diagSubTab: DiagnosisSubTab;
  fuSubView: FuSubView;
  learningSubTab: LearningSubTab;
  viewerMode: ViewerInteractionMode;
  onChangeViewerMode: (mode: ViewerInteractionMode) => void;
  selected: ActiveSelection;
  allPoints: ClinicalPointRecord[];
  hiddenKeys: string[];
  eastWestOverlayActive: boolean;
  onToggleEastWestOverlay: () => void;
  tcmDeepXrayActive: boolean;
  onToggleTcmDeepXray: () => void;
  onInspectLumbarQLRelated: () => void;
  paintedPainZones: PainZoneId[];
  isPinMode: boolean;
  pinDraft: PinDraft | null;
  customPointCount: number;
  // M05 Lumbar 5-Step & M11 Clinical Decision Engine State
  lumbarSymptoms: string[];
  onToggleLumbarSymptom: (id: string) => void;
  lumbarExams: Record<string, ExamFindingState>;
  onSetLumbarExam: (id: string, state: ExamFindingState) => void;
  onResetLumbarWorkflow: () => void;
  onSavePersonalDiagCase: (note: PersonalClinicalCaseNote) => void;
  personalDiagCaseCount: number;
  activeM11Case: ClinicalCaseRecord;
  m11Rules: DecisionRule[];
  m11View: M11WorkbenchView;
  onChangeM11View: (view: M11WorkbenchView) => void;
  clinicianRole: ClinicianRole;
  onChangeRole: (role: ClinicianRole) => void;
  onToggleM11Rule: (ruleCode: string) => void;
  onUpdateActiveM11Case: (
    updater: (prev: ClinicalCaseRecord) => ClinicalCaseRecord,
    auditAction?: string,
    auditDetail?: string,
  ) => void;
  onJumpToFuFromM11: (fuMuscleId?: string) => void;
  // M09 Fu's Subcutaneous Needling State
  selectedFuMuscleId: string;
  onSelectFuMuscle: (id: string) => void;
  selectedFuCaseId: string;
  onSelectFuCase: (id: string) => void;
  fuCases: FuClinicalCase[];
  fuOutcomes: FuOutcomeEntry[];
  onAddFuOutcome: (entry: FuOutcomeEntry) => void;
  onAddFuCase: (record: FuClinicalCase) => void;
  onStartFuQuiz: () => void;
  // M08 Progressive Learning State (5-Stage Map & 4-State Runner)
  progressiveRegion: LearningRegionId;
  onSelectProgressiveRegion: (region: LearningRegionId) => void;
  progressiveProgress: Record<string, StageProgressRecord>;
  progressiveSrsQueue: Record<string, ProgressiveSrsItem>;
  progressiveFreeMode: boolean;
  onToggleProgressiveFreeMode: () => void;
  progressiveSession: ProgressiveSessionState | null;
  onStartProgressiveStage: (region: LearningRegionId, level: StageLevel, isFree: boolean) => void;
  onStartProgressiveDueReview: (region: LearningRegionId) => void;
  onStartProgressiveStructureDrill: (region: LearningRegionId, structureAssetId: string) => void;
  onSelectProgressiveAnswer: (questionId: string, pickedKey: AnswerKey) => void;
  onRateProgressiveMastery: (questionId: string, rating: MasteryRating) => void;
  onProgressivePrev: () => void;
  onProgressiveNext: () => void;
  onProgressiveFinish: () => void;
  onProgressiveRestart: () => void;
  onProgressiveExit: () => void;
  onProgressiveInspectIn3D: (payload: {
    structureKey: string;
    nerveId?: string;
    landmarkId?: string;
  }) => void;
  // M08 AI Draft Review State
  aiDrafts: AiDraftItem[];
  onAddAiDraft: (draft: AiDraftItem) => void;
  onUpdateAiDraftStatus: (
    id: string,
    status: AiDraftItem['status'],
    updates?: { knowledgeType?: KnowledgeType; sourceReference?: string },
  ) => void;
  onDeleteAiDraft: (id: string) => void;
  onStartApprovedAiQuiz: () => void;
  // Classic Cases & Active Training Runners
  activeCaseId: string;
  onSelectCase: (caseId: string) => void;
  quizSession: QuizSessionState | null;
  reviewQueue: Record<string, ReviewQueueItem>;
  onRateReview: (questionId: string, rating: ReviewRating) => void;
  onSelectQuizAnswer: (questionId: string, key: 'A' | 'B' | 'C' | 'D') => void;
  onQuizPrev: () => void;
  onQuizNext: () => void;
  onQuizFinish: () => void;
  onQuizRestart: () => void;
  onQuizExit: () => void;
  blindSession: Blind3DSessionState | null;
  onBlindNext: () => void;
  onBlindFinish: () => void;
  onBlindRestart: () => void;
  onBlindExit: () => void;
  fourDSession: FourDSessionState | null;
  onSelectFourDAnswer: (questionId: string, key: 'A' | 'B' | 'C' | 'D') => void;
  onFourDPrev: () => void;
  onFourDNext: () => void;
  onFourDFinish: () => void;
  onFourDRestart: () => void;
  onFourDExit: () => void;
  // Navigation & 3D Actions
  onToggleHideStructure: (key: string) => void;
  onFocusStructure: (key: string) => void;
  onFocusPosition: (pos: Vec3Obj) => void;
  onSelectStructure: (key: string) => void;
  onSelectPoint: (id: string) => void;
  onSelectDisease: (id: string) => void;
  onSelectNerve: (id: string) => void;
  onSelectLandmark: (id: string) => void;
  onSelectChain: (id: string) => void;
  onSelectMotion: (id: string) => void;
  onSelectExam: (id: string) => void;
  onSelectImaging: (id: string) => void;
  onOpenWorkbenchDemo: (wb: V3Workbench) => void;
  onSaveCustomPoint: (record: ClinicalPointRecord) => void;
  onCancelPinDraft: () => void;
  onExportAllPoints: () => void;
  onCloseMobile?: () => void;
  onCollapseDesktop?: () => void;
}

type Muscle4DTab = '1d-muscle' | '2d-nerve' | '3d-chain' | '4d-joint' | 'v3-links';

export const RightPanel: React.FC<RightPanelProps> = ({
  activeWorkbench,
  painExamSubTab,
  diagSubTab,
  fuSubView,
  learningSubTab,
  viewerMode,
  onChangeViewerMode,
  selected,
  allPoints,
  hiddenKeys,
  eastWestOverlayActive,
  onToggleEastWestOverlay,
  tcmDeepXrayActive,
  onToggleTcmDeepXray,
  onInspectLumbarQLRelated,
  paintedPainZones,
  isPinMode,
  pinDraft,
  customPointCount,
  lumbarSymptoms,
  onToggleLumbarSymptom,
  lumbarExams,
  onSetLumbarExam,
  onResetLumbarWorkflow,
  onSavePersonalDiagCase,
  personalDiagCaseCount,
  activeM11Case,
  m11Rules,
  m11View,
  onChangeM11View,
  clinicianRole,
  onChangeRole,
  onToggleM11Rule,
  onUpdateActiveM11Case,
  onJumpToFuFromM11,
  selectedFuMuscleId,
  onSelectFuMuscle,
  selectedFuCaseId,
  onSelectFuCase,
  fuCases,
  fuOutcomes,
  onAddFuOutcome,
  onAddFuCase,
  onStartFuQuiz,
  progressiveRegion,
  onSelectProgressiveRegion,
  progressiveProgress,
  progressiveSrsQueue,
  progressiveFreeMode,
  onToggleProgressiveFreeMode,
  progressiveSession,
  onStartProgressiveStage,
  onStartProgressiveDueReview,
  onStartProgressiveStructureDrill,
  onSelectProgressiveAnswer,
  onRateProgressiveMastery,
  onProgressivePrev,
  onProgressiveNext,
  onProgressiveFinish,
  onProgressiveRestart,
  onProgressiveExit,
  onProgressiveInspectIn3D,
  aiDrafts,
  onAddAiDraft,
  onUpdateAiDraftStatus,
  onDeleteAiDraft,
  onStartApprovedAiQuiz,
  activeCaseId,
  onSelectCase,
  quizSession,
  reviewQueue,
  onRateReview,
  onSelectQuizAnswer,
  onQuizPrev,
  onQuizNext,
  onQuizFinish,
  onQuizRestart,
  onQuizExit,
  blindSession,
  onBlindNext,
  onBlindFinish,
  onBlindRestart,
  onBlindExit,
  fourDSession,
  onSelectFourDAnswer,
  onFourDPrev,
  onFourDNext,
  onFourDFinish,
  onFourDRestart,
  onFourDExit,
  onToggleHideStructure,
  onFocusStructure,
  onFocusPosition,
  onSelectStructure,
  onSelectPoint,
  onSelectDisease,
  onSelectNerve,
  onSelectLandmark,
  onSelectChain,
  onSelectMotion,
  onSelectExam,
  onSelectImaging,
  onOpenWorkbenchDemo,
  onSaveCustomPoint,
  onCancelPinDraft,
  onExportAllPoints,
  onCloseMobile,
  onCollapseDesktop,
}) => {
  const [muscleTab, setMuscleTab] = useState<Muscle4DTab>('1d-muscle');
  const [sqlDrawerOpen, setSqlDrawerOpen] = useState<boolean>(false);
  const [sqlTab, setSqlTab] = useState<'schema' | 'seed'>('schema');
  const [sqlDeliverables, setSqlDeliverables] = useState<{
    schemaSql: string;
    seedSql: string;
  } | null>(null);
  const [sqlLoading, setSqlLoading] = useState<boolean>(false);
  const [sqlCopied, setSqlCopied] = useState<boolean>(false);

  // Custom 3D Pin form state
  const [pinName, setPinName] = useState('');
  const [pinType, setPinType] = useState<ClinicalPointType>('trigger_point');
  const [pinSource, setPinSource] = useState('临床三维标点记录');
  const [pinPainArea, setPinPainArea] = useState('颈肩酸痛');
  const [pinNotes, setPinNotes] = useState('');
  const [pinError, setPinError] = useState('');

  const handleToggleSqlDrawer = async () => {
    const nextOpen = !sqlDrawerOpen;
    setSqlDrawerOpen(nextOpen);
    if (nextOpen && !sqlDeliverables && !sqlLoading) {
      setSqlLoading(true);
      try {
        const resp = await fetch('/api/v1/lumbar-showcase');
        const json = await resp.json();
        const deliv = json?.data?.sqlDeliverables;
        if (deliv) {
          setSqlDeliverables({
            schemaSql: deliv.schemaSql || '',
            seedSql: deliv.seedSql || '',
          });
        }
      } catch {
        // Ignore network errors cleanly
      } finally {
        setSqlLoading(false);
      }
    }
  };

  const muscleCard = useMemo(
    () =>
      selected?.kind === 'structure'
        ? buildMuscle4DCard(selected.key, allPoints)
        : null,
    [selected, allPoints],
  );

  const myofascialTrace = useMemo(
    () =>
      selected?.kind === 'structure'
        ? traceMyofascialCompensationPath(selected.key, 2)
        : null,
    [selected],
  );

  const structureV3Links = useMemo(
    () =>
      selected?.kind === 'structure'
        ? buildUnifiedStructureV3Links(selected.key)
        : null,
    [selected],
  );

  const relatedClinical = useMemo(() => {
    if (!muscleCard) return null;
    return getRelatedClinicalDataForStructure(
      muscleCard.profile.key,
      allPoints,
      CLINICAL_DISEASES,
    );
  }, [muscleCard, allPoints]);

  const selectedPoint = useMemo(
    () =>
      selected?.kind === 'point'
        ? allPoints.find((p) => p.id === selected.id) ?? null
        : null,
    [selected, allPoints],
  );

  const selectedMeridian = useMemo(
    () =>
      selected?.kind === 'meridian'
        ? MERIDIANS.find((m) => m.id === selected.id) ?? null
        : null,
    [selected],
  );

  const selectedDisease = useMemo(
    () =>
      selected?.kind === 'disease'
        ? CLINICAL_DISEASES.find((d) => d.id === selected.id) ?? null
        : null,
    [selected],
  );

  const selectedNerve = useMemo(
    () =>
      selected?.kind === 'nerve'
        ? NERVE_CATALOG.find((n) => n.id === selected.id) ?? null
        : null,
    [selected],
  );

  const selectedLandmark = useMemo(
    () =>
      selected?.kind === 'landmark'
        ? JOINT_LANDMARKS.find((lm) => lm.id === selected.id) ?? null
        : null,
    [selected],
  );

  const selectedChain = useMemo(
    () =>
      selected?.kind === 'chain'
        ? MYOFASCIAL_CHAINS.find((ch) => ch.id === selected.id) ?? null
        : null,
    [selected],
  );

  const selectedMotion = useMemo(
    () =>
      selected?.kind === 'motion'
        ? JOINT_MOTIONS_V3.find((m) => m.id === selected.id) ?? null
        : null,
    [selected],
  );

  const selectedExam = useMemo(
    () =>
      selected?.kind === 'exam'
        ? PHYSICAL_EXAMS_V3.find((e) => e.id === selected.id) ?? null
        : null,
    [selected],
  );

  const selectedImaging = useMemo(
    () =>
      selected?.kind === 'imaging'
        ? IMAGING_CASES_V3.find((img) => img.id === selected.id) ?? null
        : null,
    [selected],
  );

  const noBlockingOverlay =
    !isPinMode && !blindSession && !fourDSession && !quizSession && !progressiveSession;

  const showProgressiveMap =
    noBlockingOverlay &&
    activeWorkbench === 'learning-ai' &&
    learningSubTab === 'progressive' &&
    !selected;

  const showAiStudio =
    noBlockingOverlay &&
    activeWorkbench === 'learning-ai' &&
    learningSubTab === 'ai-studio';

  const showFuWorkspace =
    noBlockingOverlay &&
    activeWorkbench === 'fuzhen' &&
    selected?.kind !== 'structure' &&
    selected?.kind !== 'point' &&
    selected?.kind !== 'nerve' &&
    selected?.kind !== 'landmark';

  const showM11Workbench =
    noBlockingOverlay &&
    activeWorkbench === 'diagnosis' &&
    diagSubTab === 'm11-engine' &&
    !selected;

  const showLumbarTrainer =
    noBlockingOverlay &&
    activeWorkbench === 'diagnosis' &&
    diagSubTab === 'lumbar-5step' &&
    !selected;

  const showClassicCaseTrainer =
    noBlockingOverlay &&
    activeWorkbench === 'diagnosis' &&
    diagSubTab === 'classic-cases' &&
    !selected;

  const painMapSummary = useMemo(
    () =>
      noBlockingOverlay &&
      !selected &&
      activeWorkbench === 'pain-exam' &&
      painExamSubTab === 'pain-map' &&
      paintedPainZones.length > 0
        ? rankResponsibleMusclesByPainZones(paintedPainZones)
        : [],
    [noBlockingOverlay, selected, activeWorkbench, painExamSubTab, paintedPainZones],
  );

  const approvedAiCount = useMemo(
    () => aiDrafts.filter((d) => d.status === 'approved').length,
    [aiDrafts],
  );

  const headerTitle = isPinMode
    ? '三维点位坐标采集器'
    : progressiveSession
      ? progressiveSession.title
      : blindSession
        ? '3D 起止点与穴位盲测'
        : fourDSession
          ? '四维联合临床考题'
          : quizSession
            ? quizSession.title
            : showProgressiveMap
              ? 'M08 渐进式学习与考核地图'
              : showAiStudio
                ? 'M08 AI 辅助出题与审核'
            : showFuWorkspace
              ? 'M09 浮针医学临床工作台'
              : showM11Workbench
                ? 'M11 临床诊断与治疗决策引擎'
                : showLumbarTrainer
                  ? 'M05 腰痛五步诊断推理'
                  : showClassicCaseTrainer
                    ? '神经—肌肉—关节鉴别推理'
                  : selectedImaging
                    ? `M07 影像解剖 · ${selectedImaging.modality}`
                    : selectedMotion
                      ? 'M02 动态功能解剖卡'
                      : selectedExam
                        ? 'M04 标准化体格检查卡'
                        : painMapSummary.length > 0
                          ? 'M03 疼痛区域反查临床分析'
                          : muscleCard
                            ? '统一解剖结构临床卡'
                            : selectedNerve
                              ? '周围神经卡压定位卡'
                              : selectedLandmark
                                ? '骨性标志与关节定位卡'
                                : selectedChain
                                  ? '肌筋膜链与整体协同卡'
                                  : selectedPoint
                                    ? `${formatPointTypeZh(selectedPoint.type)}与进针安全`
                                    : selectedMeridian
                                      ? 'M06 经脉循行档案'
                                      : selectedDisease
                                        ? '临床病症诊疗指南'
                                        : 'Anatomy3D v3.0 临床工作台';

  const handleSubmitPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinDraft) {
      setPinError('请先在左侧三维人体模型表面点击采点。');
      return;
    }
    const profile = CLINICAL_PROFILE_BY_KEY[pinDraft.structure];
    const result = validateAndBuildCustomPoint(
      {
        name: pinName,
        type: pinType,
        structure: pinDraft.structure,
        position: pinDraft.position,
        source: pinSource,
        notes: pinNotes,
        painAreas: pinType === 'trigger_point' ? [pinPainArea] : undefined,
        region: profile?.region ?? 'thorax-back',
      },
      customPointCount,
    );

    if (!result.ok) {
      setPinError(result.error);
      return;
    }
    setPinError('');
    setPinName('');
    setPinNotes('');
    onSaveCustomPoint(result.record);
  };

  return (
    <aside
      aria-label="右侧临床详情与互动推理面板"
      className={`flex flex-col h-full w-full ${
        showM11Workbench
          ? 'md:w-[464px]'
          : progressiveSession || showProgressiveMap
            ? 'md:w-[436px]'
            : 'md:w-[376px]'
      } shrink-0 bg-[#101723] border-l border-slate-800/90 overflow-hidden`}
    >
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-slate-800/80 flex items-center justify-between gap-2 shrink-0">
        <span className="text-xs font-semibold text-slate-200 tracking-wide truncate">
          {headerTitle}
        </span>
        <div className="flex items-center gap-1">
          {onCollapseDesktop && (
            <button
              type="button"
              onClick={onCollapseDesktop}
              aria-label="收起右侧面板"
              className="hidden md:inline-flex items-center justify-center w-7 h-7 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="关闭知识详情"
              className="md:hidden inline-flex items-center justify-center w-8 h-8 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {isPinMode ? (
          /* === 1. 3D PIN COLLECTOR === */
          <div className="space-y-4">
            <div className="p-3 rounded-md bg-[#0C121D] border border-cyan-500/35 space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 font-medium text-cyan-300">
                <Crosshair className="w-4 h-4" />
                <span>模型表面采点状态</span>
              </div>
              {pinDraft ? (
                <div className="space-y-1">
                  <div className="text-slate-200">
                    绑定结构：
                    <span className="font-semibold ml-1">
                      {CLINICAL_PROFILE_BY_KEY[pinDraft.structure]?.zhName ?? pinDraft.structure}
                    </span>
                  </div>
                  <div className="font-mono-tabular text-[11px] text-slate-400">
                    X: {pinDraft.position.x.toFixed(4)} · Y: {pinDraft.position.y.toFixed(4)} · Z:{' '}
                    {pinDraft.position.z.toFixed(4)}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    侧别：{formatSideZh(pinDraft.side)} · 模型版本：{MODEL_VERSION}
                  </div>
                </div>
              ) : (
                <p className="text-slate-400 leading-relaxed">
                  请直接点击三维人体模型表面任意肌肉、骨骼或体表位置，系统将捕获三维空间坐标与结构键名。
                </p>
              )}
            </div>

            <form onSubmit={handleSubmitPin} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label htmlFor="pin-name" className="block text-slate-300">
                  点位名称
                </label>
                <input
                  id="pin-name"
                  type="text"
                  value={pinName}
                  onChange={(e) => setPinName(e.target.value)}
                  placeholder="例如：腰方肌外缘压痛点"
                  className="w-full px-3 py-2 rounded-md bg-[#0B1018] border border-slate-800 text-slate-100 placeholder:text-slate-500"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="pin-type" className="block text-slate-300">
                  点位分类
                </label>
                <select
                  id="pin-type"
                  value={pinType}
                  onChange={(e) => setPinType(e.target.value as ClinicalPointType)}
                  className="w-full px-3 py-2 rounded-md bg-[#0B1018] border border-slate-800 text-slate-100"
                >
                  <option value="trigger_point">激痛点 (trigger_point)</option>
                  <option value="acupoint">经络穴位 (acupoint)</option>
                  <option value="dong_point">董氏奇穴 (dong_point)</option>
                  <option value="massage_zone">推拿松解点 (massage_zone)</option>
                  <option value="custom">通用临床标点 (custom)</option>
                </select>
              </div>
              {pinType === 'trigger_point' && (
                <div className="space-y-1">
                  <label htmlFor="pin-pain" className="block text-slate-300">
                    关联疼痛区域
                  </label>
                  <select
                    id="pin-pain"
                    value={pinPainArea}
                    onChange={(e) => setPinPainArea(e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-[#0B1018] border border-slate-800 text-slate-100"
                  >
                    {PAIN_AREA_FILTERS.filter((a) => a !== '全部疼痛区').map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="space-y-1">
                <label htmlFor="pin-source" className="block text-slate-300">
                  资料来源
                </label>
                <input
                  id="pin-source"
                  type="text"
                  value={pinSource}
                  onChange={(e) => setPinSource(e.target.value)}
                  className="w-full px-3 py-2 rounded-md bg-[#0B1018] border border-slate-800 text-slate-100"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="pin-notes" className="block text-slate-300">
                  定位与安全操作备注
                </label>
                <textarea
                  id="pin-notes"
                  rows={3}
                  value={pinNotes}
                  onChange={(e) => setPinNotes(e.target.value)}
                  placeholder="记录触诊层次或操作安全注意事项..."
                  className="w-full px-3 py-2 rounded-md bg-[#0B1018] border border-slate-800 text-slate-100 resize-none"
                />
              </div>
              {pinError && (
                <div role="alert" className="text-rose-400">
                  {pinError}
                </div>
              )}
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-cyan-500 text-slate-950 font-semibold hover:bg-cyan-400"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>保存点位记录</span>
                </button>
                {pinDraft && (
                  <button
                    type="button"
                    onClick={onCancelPinDraft}
                    className="px-3 py-2 rounded-md bg-slate-800 text-slate-300 hover:bg-slate-700"
                  >
                    清除
                  </button>
                )}
              </div>
            </form>

            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
              <span className="text-slate-500">导出标准 JSON 对接后端</span>
              <button
                type="button"
                onClick={onExportAllPoints}
                className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300"
              >
                <Download className="w-3.5 h-3.5" />
                <span>导出全部点位</span>
              </button>
            </div>
          </div>
        ) : progressiveSession ? (
          <ProgressiveQuizRunner
            session={progressiveSession}
            srsQueue={progressiveSrsQueue}
            freePracticeMode={progressiveFreeMode}
            onSelectAnswer={onSelectProgressiveAnswer}
            onRateMastery={onRateProgressiveMastery}
            onPrev={onProgressivePrev}
            onNext={onProgressiveNext}
            onFinish={onProgressiveFinish}
            onRestart={onProgressiveRestart}
            onExit={onProgressiveExit}
            onStartNextStage={(nextLevel) =>
              onStartProgressiveStage(progressiveSession.region, nextLevel, false)
            }
            onInspectIn3D={onProgressiveInspectIn3D}
          />
        ) : blindSession ? (
          <Blind3DRunner
            session={blindSession}
            onNext={onBlindNext}
            onFinish={onBlindFinish}
            onRestart={onBlindRestart}
            onExit={onBlindExit}
            onInspectStructure={(k) => {
              onBlindExit();
              onSelectStructure(k);
            }}
          />
        ) : fourDSession ? (
          <FourDQuizRunner
            session={fourDSession}
            onSelectAnswer={onSelectFourDAnswer}
            onPrev={onFourDPrev}
            onNext={onFourDNext}
            onFinish={onFourDFinish}
            onRestart={onFourDRestart}
            onExit={onFourDExit}
            onInspectStructure={(k) => {
              onFourDExit();
              onSelectStructure(k);
            }}
          />
        ) : quizSession ? (
          <QuizRunner
            session={quizSession}
            reviewQueue={reviewQueue}
            onRateReview={onRateReview}
            onSelectAnswer={onSelectQuizAnswer}
            onPrev={onQuizPrev}
            onNext={onQuizNext}
            onFinish={onQuizFinish}
            onRestart={onQuizRestart}
            onExitSession={onQuizExit}
            onInspectStructureIn3D={(k) => {
              onQuizExit();
              onSelectStructure(k);
            }}
            onInspectPointIn3D={(pid) => {
              onQuizExit();
              onSelectPoint(pid);
            }}
          />
        ) : showProgressiveMap ? (
          <ProgressiveLearningMap
            activeRegion={progressiveRegion}
            onSelectRegion={onSelectProgressiveRegion}
            progressMap={progressiveProgress}
            srsQueue={progressiveSrsQueue}
            freePracticeMode={progressiveFreeMode}
            onToggleFreePracticeMode={onToggleProgressiveFreeMode}
            onStartStage={onStartProgressiveStage}
            onStartDueReview={onStartProgressiveDueReview}
            onStartStructureDrill={onStartProgressiveStructureDrill}
          />
        ) : showAiStudio ? (
          <AiDraftReviewStudio
            drafts={aiDrafts}
            onAddDraft={onAddAiDraft}
            onUpdateDraftStatus={onUpdateAiDraftStatus}
            onDeleteDraft={onDeleteAiDraft}
            onStartApprovedQuiz={onStartApprovedAiQuiz}
            approvedCount={approvedAiCount}
          />
        ) : showFuWorkspace ? (
          <FuZhenWorkspace
            subView={fuSubView}
            selectedFuMuscleId={selectedFuMuscleId}
            onSelectFuMuscle={onSelectFuMuscle}
            selectedFuCaseId={selectedFuCaseId}
            onSelectFuCase={onSelectFuCase}
            fuCases={fuCases}
            fuOutcomes={fuOutcomes}
            onAddFuOutcome={onAddFuOutcome}
            onAddFuCase={onAddFuCase}
            onInspectStructure={onSelectStructure}
            onStartFuQuiz={onStartFuQuiz}
          />
        ) : showM11Workbench ? (
          <ClinicalDecisionWorkbench
            record={activeM11Case}
            rules={m11Rules}
            activeView={m11View}
            onChangeView={onChangeM11View}
            clinicianRole={clinicianRole}
            onChangeRole={onChangeRole}
            onToggleRuleEnabled={onToggleM11Rule}
            onUpdateRecord={onUpdateActiveM11Case}
            onInspectStructure={onSelectStructure}
            onInspectNerve={onSelectNerve}
            onInspectLandmark={onSelectLandmark}
            onJumpToFuWorkspace={onJumpToFuFromM11}
          />
        ) : showLumbarTrainer ? (
          <LumbarDiagnosisTrainer
            selectedSymptoms={lumbarSymptoms}
            onToggleSymptom={onToggleLumbarSymptom}
            examFindings={lumbarExams}
            onSetExamFinding={onSetLumbarExam}
            onResetWorkflow={onResetLumbarWorkflow}
            onInspectStructure={onSelectStructure}
            onInspectNerve={onSelectNerve}
            onInspectLandmark={onSelectLandmark}
            onSaveCaseNote={onSavePersonalDiagCase}
            savedCaseCount={personalDiagCaseCount}
          />
        ) : showClassicCaseTrainer ? (
          <ClinicalCaseTrainer
            activeCaseId={activeCaseId}
            onSelectCase={onSelectCase}
            onInspectMuscle={onSelectStructure}
            onInspectNerve={onSelectNerve}
            onInspectLandmark={onSelectLandmark}
          />
        ) : selectedImaging ? (
          <ImagingViewerCard
            imagingCase={selectedImaging}
            onSelectStructure={onSelectStructure}
            onSelectNerve={onSelectNerve}
            onSelectLandmark={onSelectLandmark}
          />
        ) : selectedMotion ? (
          /* === M02 DYNAMIC FUNCTIONAL ANATOMY DETAIL === */
          <div className="space-y-4 text-xs leading-relaxed">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-50">{selectedMotion.jointName}</h3>
              <div className="text-cyan-300 font-medium">{selectedMotion.movementName}</div>
              <div className="text-[11px] font-mono-tabular text-slate-400">
                正常参考活动度 (ROM)：{selectedMotion.normalRom}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-800/80">
              <div className="text-[11px] font-semibold text-cyan-400">主动肌 (Agonists)</div>
              <div className="flex flex-wrap gap-1.5">
                {selectedMotion.agonistKeys.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => onSelectStructure(k)}
                    className="px-2.5 py-1 rounded bg-cyan-500/15 border border-cyan-500/45 text-cyan-200 hover:bg-cyan-500/25"
                  >
                    {CLINICAL_PROFILE_BY_KEY[k]?.zhName ?? k}
                  </button>
                ))}
              </div>
              <div className="text-[11px] font-semibold text-amber-300 pt-1">拮抗肌 (Antagonists)</div>
              <div className="flex flex-wrap gap-1.5">
                {selectedMotion.antagonistKeys.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => onSelectStructure(k)}
                    className="px-2.5 py-1 rounded bg-amber-500/15 border border-amber-500/40 text-amber-200 hover:bg-amber-500/25"
                  >
                    {CLINICAL_PROFILE_BY_KEY[k]?.zhName ?? k}
                  </button>
                ))}
              </div>
              <div className="text-[11px] font-semibold text-emerald-300 pt-1">协同稳定肌 (Synergists)</div>
              <div className="flex flex-wrap gap-1.5">
                {selectedMotion.synergistKeys.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => onSelectStructure(k)}
                    className="px-2.5 py-1 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 hover:bg-emerald-500/25"
                  >
                    {CLINICAL_PROFILE_BY_KEY[k]?.zhName ?? k}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-300">运动链启动顺序</div>
              <p className="text-slate-200">{selectedMotion.motionChainNote}</p>
            </div>

            <div className="p-3 rounded-md bg-[#0C121D] border border-amber-500/35 space-y-1.5">
              <div className="text-[11px] font-semibold text-amber-300">常见代偿模式与疼痛关联</div>
              <p className="text-slate-200">{selectedMotion.compensationPattern}</p>
            </div>

            <div className="pt-2 border-t border-slate-800/80 text-[10px] text-slate-500 space-y-0.5">
              <div>
                知识属性：{formatKnowledgeTypeZh(selectedMotion.quality.knowledgeType)} ·{' '}
                {selectedMotion.quality.evidenceGrade}
              </div>
              <div>来源：{selectedMotion.quality.sourceReference}</div>
            </div>
          </div>
        ) : selectedExam ? (
          /* === M04 PHYSICAL EXAM DETAIL === */
          <div className="space-y-4 text-xs leading-relaxed">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-50">{selectedExam.name}</h3>
              <div className="text-slate-400">{selectedExam.enName}</div>
            </div>

            <div className="p-3 rounded-md bg-[#0C121D] border border-cyan-500/35 space-y-1">
              <div className="text-[11px] font-semibold text-cyan-300">检查目的</div>
              <p className="text-slate-200">{selectedExam.purpose}</p>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-300">标准操作步骤</div>
              <ol className="list-decimal pl-4 space-y-1 text-slate-200">
                {selectedExam.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </div>

            <div className="p-3 rounded-md bg-rose-950/30 border border-rose-500/40 space-y-1">
              <div className="text-[11px] font-semibold text-rose-300">阳性标准</div>
              <p className="text-rose-100/90">{selectedExam.positiveCriteria}</p>
            </div>

            <div className="space-y-1.5 text-[11px]">
              <div>
                <span className="text-emerald-300 font-medium">临床诊断价值：</span>
                <span className="text-slate-200">{selectedExam.diagnosticValue}</span>
              </div>
              <div>
                <span className="text-amber-300 font-medium">局限性与假阳性提示：</span>
                <span className="text-slate-300">{selectedExam.limitations}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-800/80">
              {selectedExam.targetStructureKeys.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => onSelectStructure(k)}
                  className="px-2 py-1 rounded bg-[#0C121D] border border-slate-800 hover:border-cyan-500/50 text-[11px] text-cyan-300"
                >
                  3D：{CLINICAL_PROFILE_BY_KEY[k]?.zhName ?? k}
                </button>
              ))}
              {selectedExam.targetNerveIds.map((nid) => (
                <button
                  key={nid}
                  type="button"
                  onClick={() => onSelectNerve(nid)}
                  className="px-2 py-1 rounded bg-[#0C121D] border border-amber-500/40 text-[11px] text-amber-200"
                >
                  查关联神经
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-800/80 text-[10px] text-slate-500 space-y-0.5">
              <div>
                知识属性：{formatKnowledgeTypeZh(selectedExam.quality.knowledgeType)} ·{' '}
                {selectedExam.quality.evidenceGrade}
              </div>
              <div>来源：{selectedExam.quality.sourceReference}</div>
            </div>
          </div>
        ) : muscleCard && relatedClinical && structureV3Links ? (
          /* === UNIFIED v3.0 STRUCTURE CLINICAL CARD === */
          <div className="space-y-4 text-xs leading-relaxed">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-50 leading-snug">
                {muscleCard.profile.zhName}
              </h3>
              <div className="text-slate-400">{muscleCard.profile.enName}</div>
              <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1.5">
                <span>{SYSTEM_ZH_LABELS[muscleCard.profile.system]}</span>
                <span aria-hidden="true">·</span>
                <span>{REGION_ZH_LABELS[muscleCard.profile.region]}</span>
                {muscleCard.profile.layer !== '非肌性' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{muscleCard.profile.layer}肌群</span>
                  </>
                )}
              </div>
            </div>

            {/* Quick 3D Action Row */}
            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onChangeViewerMode(viewerMode === 'single' ? 'standard' : 'single')
                }
                aria-pressed={viewerMode === 'single'}
                className={`py-1.5 px-2 rounded text-[11px] font-medium border transition-colors ${
                  viewerMode === 'single'
                    ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-semibold'
                    : 'bg-[#0C121D] border-slate-800 text-slate-200 hover:border-slate-700'
                }`}
              >
                单结构
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeViewerMode(viewerMode === 'related' ? 'standard' : 'related')
                }
                aria-pressed={viewerMode === 'related'}
                className={`py-1.5 px-2 rounded text-[11px] font-medium border transition-colors ${
                  viewerMode === 'related'
                    ? 'bg-amber-400 text-slate-950 border-amber-300 font-semibold'
                    : 'bg-[#0C121D] border-slate-800 text-slate-200 hover:border-amber-500/40'
                }`}
              >
                关联透视
              </button>
              <button
                type="button"
                onClick={() => onFocusStructure(muscleCard.profile.key)}
                className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded text-[11px] bg-[#0C121D] border border-slate-800 text-slate-300 hover:border-slate-700"
              >
                <Focus className="w-3 h-3" />
                <span>聚焦</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleHideStructure(muscleCard.profile.key)}
                className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded text-[11px] bg-[#0C121D] border border-slate-800 text-slate-300 hover:border-slate-700"
              >
                {hiddenKeys.includes(muscleCard.profile.key) ? (
                  <>
                    <Eye className="w-3 h-3" />
                    <span>显示</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3 h-3" />
                    <span>隐藏</span>
                  </>
                )}
              </button>
            </div>

            {/* 5-Tab Unified Knowledge Graph Navigation */}
            <div
              role="tablist"
              aria-label="解剖结构多维知识切换"
              className="grid grid-cols-5 gap-0.5 p-1 rounded-md bg-[#0B1018] border border-slate-800/90"
            >
              {[
                { id: '1d-muscle' as const, label: '解剖' },
                { id: '2d-nerve' as const, label: '神经' },
                { id: '3d-chain' as const, label: '筋膜链' },
                { id: '4d-joint' as const, label: '骨性标志' },
                { id: 'v3-links' as const, label: '全景联动' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={muscleTab === t.id}
                  onClick={() => setMuscleTab(t.id)}
                  className={`py-1.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                    muscleTab === t.id
                      ? 'bg-slate-800 text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {muscleTab === '1d-muscle' && (
              <div className="space-y-3">
                <p className="text-slate-300">{muscleCard.profile.clinicalSummary}</p>
                {muscleCard.profile.origin && (
                  <div className="pt-2.5 border-t border-slate-800/80 space-y-2.5">
                    <div>
                      <div className="text-[11px] text-slate-500">起点（Origin）</div>
                      <div className="text-slate-200 mt-0.5">{muscleCard.profile.origin}</div>
                    </div>
                    {muscleCard.profile.insertion && (
                      <div>
                        <div className="text-[11px] text-slate-500">止点（Insertion）</div>
                        <div className="text-slate-200 mt-0.5">{muscleCard.profile.insertion}</div>
                      </div>
                    )}
                    {muscleCard.profile.action && (
                      <div>
                        <div className="text-[11px] text-slate-500">主要功能（Action）</div>
                        <div className="text-slate-200 mt-0.5">{muscleCard.profile.action}</div>
                      </div>
                    )}
                    {muscleCard.profile.innervation && (
                      <div>
                        <div className="text-[11px] text-slate-500">神经支配（Innervation）</div>
                        <div className="text-amber-300 mt-0.5">{muscleCard.profile.innervation}</div>
                      </div>
                    )}
                  </div>
                )}
                {muscleCard.profile.palpationTips && (
                  <div className="pt-2.5 border-t border-slate-800/80">
                    <div className="text-[11px] font-medium text-cyan-400">体表触诊与定位要点</div>
                    <p className="text-slate-300 mt-1">{muscleCard.profile.palpationTips}</p>
                  </div>
                )}
              </div>
            )}

            {muscleTab === '2d-nerve' && (
              <div className="space-y-3">
                {muscleCard.nerves.length === 0 ? (
                  <div className="p-3 rounded bg-[#0C121D] border border-slate-800/80 text-slate-400">
                    当前结构神经支配见解剖卡：{muscleCard.profile.innervation ?? '见节段分支'}。
                  </div>
                ) : (
                  muscleCard.nerves.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => onSelectNerve(n.id)}
                      className="w-full text-left p-3 rounded-md bg-[#0C121D] border border-amber-500/35 hover:border-amber-400 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-amber-200 inline-flex items-center gap-1.5">
                          <Zap className="w-3.5 h-3.5" />
                          <span>{n.name}</span>
                        </span>
                        <span className="text-[10px] font-mono-tabular text-slate-400">
                          {n.plexus} · {n.spinalRoots}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300">{n.pathwaySummary}</p>
                      <div className="text-[11px] text-cyan-400">3D 显示神经走行与卡压点 →</div>
                    </button>
                  ))
                )}
              </div>
            )}

            {muscleTab === '3d-chain' && (
              <div className="space-y-3">
                {/* 1-2 Degree Myofascial Compensation Chain Trace */}
                {myofascialTrace && myofascialTrace.hops.length > 0 && (
                  <div
                    data-testid="myofascial-compensation-trace"
                    className="p-2.5 rounded-md bg-[#0C1320] border border-amber-500/35 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-amber-300">
                        1–2 度肌筋膜代偿链追踪
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        起点 {myofascialTrace.originCode}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {myofascialTrace.hops.map((hop) => (
                        <button
                          key={`${hop.degree}-${hop.relationId}-${hop.toStructureKey}`}
                          type="button"
                          onClick={() => onSelectStructure(hop.toStructureKey)}
                          className="w-full text-left p-2 rounded bg-[#0B1018] border border-slate-800 hover:border-amber-400/50 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-[11px] font-medium text-slate-100 truncate">
                              {hop.degree === 1 ? '1度' : '2度'} · {hop.toName}
                            </span>
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded shrink-0 ${
                                hop.relationType === 'compensation_for'
                                  ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40'
                                  : 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/35'
                              }`}
                            >
                              {hop.lateralityHint === 'contralateral'
                                ? '对侧'
                                : hop.lateralityHint === 'ipsilateral'
                                  ? '同侧'
                                  : ''}
                              {hop.relationLabelZh}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 leading-snug">
                            {hop.clinicalNote}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {muscleCard.chains.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onSelectChain(ch.id)}
                    className="w-full text-left p-3 rounded-md bg-[#0C121D] border border-emerald-500/35 hover:border-emerald-400 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-100 inline-flex items-center gap-1.5">
                        <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{ch.name}</span>
                      </span>
                      <span className="text-[10px] font-mono-tabular text-emerald-300">{ch.code}</span>
                    </div>
                    <p className="text-[11px] text-slate-300">{ch.compensationPattern}</p>
                  </button>
                ))}
                {muscleCard.muscleRelations.map(({ relation, relatedProfile }) => (
                  <button
                    key={relation.id}
                    type="button"
                    onClick={() => onSelectStructure(relatedProfile.key)}
                    className="w-full text-left p-2.5 rounded bg-[#0C121D] border border-slate-800 hover:border-cyan-500/40 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-100">{relatedProfile.zhName}</span>
                      <span className="text-[10px] text-cyan-300 shrink-0">
                        {formatRelationTypeZh(relation.relationType)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">{relation.description}</p>
                  </button>
                ))}
              </div>
            )}

            {muscleTab === '4d-joint' && (
              <div className="space-y-2.5">
                {muscleCard.landmarks.length === 0 ? (
                  <div className="p-3 rounded bg-[#0C121D] border border-slate-800/80 text-slate-400">
                    请参考起止点或在「解剖影像 → 神经骨链」查看全身骨性标志。
                  </div>
                ) : (
                  muscleCard.landmarks.map((lm) => (
                    <button
                      key={lm.id}
                      type="button"
                      onClick={() => onSelectLandmark(lm.id)}
                      className="w-full text-left p-3 rounded-md bg-[#0C121D] border border-sky-500/35 hover:border-sky-400 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sky-200 inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5" />
                          <span>{lm.name}</span>
                        </span>
                        <span className="text-[10px] text-slate-400">{lm.category}</span>
                      </div>
                      <p className="text-[11px] text-slate-300">{lm.palpationGuide}</p>
                    </button>
                  ))
                )}
              </div>
            )}

            {muscleTab === 'v3-links' && (
              <div className="space-y-3.5">
                {/* M02 Motions */}
                {structureV3Links.motions.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-cyan-400">M02 关联动态功能与 ROM</div>
                    {structureV3Links.motions.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onSelectMotion(m.id)}
                        className="w-full text-left p-2 rounded bg-[#0C121D] border border-slate-800 hover:border-cyan-500/45"
                      >
                        <div className="font-medium text-slate-100">{m.jointName} · {m.movementName}</div>
                        <div className="text-[10px] text-slate-400">{m.normalRom}</div>
                      </button>
                    ))}
                  </div>
                )}

                {/* M04 Exams */}
                {structureV3Links.exams.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-sky-300">M04 关联标准化体格检查</div>
                    {structureV3Links.exams.map((ex) => (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => onSelectExam(ex.id)}
                        className="w-full text-left p-2 rounded bg-[#0C121D] border border-slate-800 hover:border-sky-500/45"
                      >
                        <div className="font-medium text-slate-100">{ex.name}</div>
                        <div className="text-[10px] text-slate-400 truncate">{ex.purpose}</div>
                      </button>
                    ))}
                  </div>
                )}

                {/* M07 Imaging */}
                {structureV3Links.imaging.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-cyan-300">M07 关联影像与操作切面</div>
                    {structureV3Links.imaging.map((img) => (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => onSelectImaging(img.id)}
                        className="w-full text-left p-2 rounded bg-[#0C121D] border border-slate-800 hover:border-cyan-500/45 flex items-center justify-between gap-2"
                      >
                        <span className="truncate text-slate-100">{img.title}</span>
                        <span className="text-[10px] font-mono-tabular text-cyan-300 shrink-0">{img.modality}</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* M09 Fu's Subcutaneous Needling Link */}
                {structureV3Links.fuMuscles.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-teal-300">M09 浮针医学关联（独立模块跳转）</div>
                    {structureV3Links.fuMuscles.map((fm) => (
                      <button
                        key={fm.id}
                        type="button"
                        onClick={() => onSelectFuMuscle(fm.id)}
                        className="w-full text-left p-2 rounded bg-[#0C121D] border border-teal-500/40 hover:border-teal-400"
                      >
                        <div className="font-medium text-teal-200">{fm.name}</div>
                        <div className="text-[10px] text-slate-400">查看皮下层次、危险结构与 RAP 方案 →</div>
                      </button>
                    ))}
                  </div>
                )}

                {/* East-West Overlay + Muscle Tests */}
                <div className="p-2.5 rounded bg-[#0C121D] border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-200 inline-flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-cyan-400" />
                      <span>中西医同区映射（参考对照·不画等号）</span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleEastWestOverlay}
                    aria-pressed={eastWestOverlayActive}
                    className={`w-full py-1.5 rounded text-xs font-medium border ${
                      eastWestOverlayActive
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-semibold'
                        : 'bg-slate-800 text-slate-100 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    {eastWestOverlayActive ? '已开启 3D 同区叠层对比' : '开启 3D 同区叠层对比'}
                  </button>
                  {(muscleCard.triggerPoints.length > 0 || muscleCard.acupoints.length > 0) && (
                    <div className="flex flex-wrap gap-1">
                      {muscleCard.triggerPoints.map((pt) => (
                        <button
                          key={pt.id}
                          type="button"
                          onClick={() => onSelectPoint(pt.id)}
                          className="px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/35 text-[11px] text-rose-200"
                        >
                          激：{pt.name}
                        </button>
                      ))}
                      {muscleCard.acupoints.map((pt) => (
                        <button
                          key={pt.id}
                          type="button"
                          onClick={() => onSelectPoint(pt.id)}
                          className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-[11px] text-emerald-200"
                        >
                          穴：{pt.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-300 inline-flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-cyan-400" />
                    <span>肌肉快速筛查动作</span>
                  </div>
                  <MuscleTestCard tests={muscleCard.muscleTests} />
                </div>

                {/* Collapsible MySQL 8 Deliverables Inspector */}
                <div className="rounded bg-[#0C121D] border border-slate-800 overflow-hidden">
                  <button
                    type="button"
                    onClick={handleToggleSqlDrawer}
                    className="w-full px-2.5 py-2 flex items-center justify-between text-[11px] text-slate-300 hover:text-white"
                  >
                    <span>腰臀部样板间 MySQL 8 脚本（schema + seed）</span>
                    <span className="text-cyan-400">{sqlDrawerOpen ? '收起' : '查看'}</span>
                  </button>
                  {sqlDrawerOpen && (
                    <div className="p-2.5 border-t border-slate-800 space-y-2">
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => setSqlTab('schema')}
                            className={`px-2 py-0.5 rounded text-[10px] border ${
                              sqlTab === 'schema'
                                ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-200'
                                : 'bg-[#0B1018] border-slate-800 text-slate-400'
                            }`}
                          >
                            schema_v3_core.sql
                          </button>
                          <button
                            type="button"
                            onClick={() => setSqlTab('seed')}
                            className={`px-2 py-0.5 rounded text-[10px] border ${
                              sqlTab === 'seed'
                                ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-200'
                                : 'bg-[#0B1018] border-slate-800 text-slate-400'
                            }`}
                          >
                            seed_lumbar_v3.sql
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            const text =
                              sqlTab === 'schema'
                                ? sqlDeliverables?.schemaSql ?? ''
                                : sqlDeliverables?.seedSql ?? '';
                            if (!text) return;
                            try {
                              await navigator.clipboard.writeText(text);
                            } catch { /* ignore */ }
                            setSqlCopied(true);
                            window.setTimeout(() => setSqlCopied(false), 1500);
                          }}
                          className="text-[10px] text-cyan-300 hover:text-cyan-200"
                        >
                          {sqlCopied ? '已复制' : '复制 SQL'}
                        </button>
                      </div>
                      <pre className="max-h-40 overflow-auto p-2 rounded bg-[#080D16] border border-slate-800 text-[10px] font-mono text-slate-300 whitespace-pre-wrap">
                        {sqlLoading
                          ? '正在加载数据库脚本...'
                          : sqlTab === 'schema'
                            ? sqlDeliverables?.schemaSql || '未加载到 schema_v3_core.sql'
                            : sqlDeliverables?.seedSql || '未加载到 seed_lumbar_v3.sql'}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Section VII Knowledge Quality Control Metadata */}
            <div className="pt-2 border-t border-slate-800/80 text-[10px] text-slate-500">
              知识属性：解剖事实 · 统一结构编码 {muscleCard.profile.key} · 审校状态：已核验 (v3.0)
            </div>
          </div>
        ) : selectedNerve ? (
          <div className="space-y-4 text-xs leading-relaxed">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-amber-200">{selectedNerve.name}</h3>
                <span className="text-[11px] font-mono-tabular text-amber-300 shrink-0">
                  {selectedNerve.plexus} · {selectedNerve.spinalRoots}
                </span>
              </div>
              <div className="text-slate-400">{selectedNerve.enName}</div>
              <div className="text-[11px] text-slate-500">
                证据等级：{formatEvidenceLevelZh(selectedNerve.evidenceLevel)} · {selectedNerve.sourceReference}
              </div>
            </div>
            <p className="text-slate-200">{selectedNerve.pathwaySummary}</p>
            <div className="space-y-2 pt-2 border-t border-slate-800/80">
              <div className="text-[11px] font-semibold text-rose-400">易卡压解剖热点（点击 3D 聚焦）</div>
              {selectedNerve.entrapmentSites.map((site) => (
                <button
                  key={site.id}
                  type="button"
                  onClick={() => onFocusPosition(site.position)}
                  className="w-full text-left p-2.5 rounded-md bg-[#0C121D] border border-rose-500/35 hover:border-rose-400 space-y-1"
                >
                  <div className="font-semibold text-rose-200">{site.label}</div>
                  <div className="text-[11px] text-slate-300">位置：{site.anatomicalLocation}</div>
                  <div className="text-[11px] text-slate-400">机制：{site.provokingMechanism}</div>
                </button>
              ))}
            </div>
            <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800/90 space-y-1.5 text-[11px]">
              <div><span className="text-slate-500">感觉区：</span>{selectedNerve.sensoryDistribution}</div>
              <div><span className="text-slate-500">运动表现：</span>{selectedNerve.motorSigns}</div>
              <div><span className="text-slate-500">反射：</span><span className="text-amber-300">{selectedNerve.reflexChanges}</span></div>
              <div><span className="text-cyan-400">鉴别提示：</span>{selectedNerve.differentialTips}</div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {selectedNerve.innervatedStructureKeys.map((mKey) => (
                <button
                  key={mKey}
                  type="button"
                  onClick={() => onSelectStructure(mKey)}
                  className="px-2.5 py-1 rounded bg-[#0C121D] border border-slate-800 hover:border-cyan-500/50 text-slate-200"
                >
                  {CLINICAL_PROFILE_BY_KEY[mKey]?.zhName ?? mKey}
                </button>
              ))}
            </div>
          </div>
        ) : selectedLandmark ? (
          <div className="space-y-4 text-xs leading-relaxed">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-sky-200">{selectedLandmark.name}</h3>
                <span className="text-[11px] text-sky-300 shrink-0">{selectedLandmark.category}</span>
              </div>
              <div className="text-slate-400">{selectedLandmark.enName}</div>
            </div>
            <div className="p-3 rounded-md bg-[#0C121D] border border-sky-500/35 space-y-1">
              <div className="text-[11px] font-semibold text-sky-300">体表触诊定位手法</div>
              <p className="text-slate-200">{selectedLandmark.palpationGuide}</p>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">生物力学关系</div>
              <p className="text-slate-300 mt-0.5">{selectedLandmark.jointMechanics}</p>
            </div>
            <div>
              <div className="text-[11px] text-amber-400 font-medium">临床定位意义</div>
              <p className="text-slate-200 mt-0.5">{selectedLandmark.clinicalSignificance}</p>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-800/80">
              {selectedLandmark.attachedMuscleKeys.map((mKey) => (
                <button
                  key={mKey}
                  type="button"
                  onClick={() => onSelectStructure(mKey)}
                  className="px-2.5 py-1 rounded bg-[#0C121D] border border-slate-800 hover:border-cyan-500/50 text-slate-200"
                >
                  {CLINICAL_PROFILE_BY_KEY[mKey]?.zhName ?? mKey}
                </button>
              ))}
            </div>
          </div>
        ) : selectedChain ? (
          <div className="space-y-4 text-xs leading-relaxed">
            <div>
              <h3 className="text-base font-bold text-slate-50">{selectedChain.name} ({selectedChain.code})</h3>
              <div className="text-slate-400">{selectedChain.enName}</div>
            </div>
            <p className="text-slate-200">{selectedChain.summary}</p>
            <ol className="space-y-1">
              {selectedChain.orderedMuscleKeys.map((mKey, idx) => (
                <li key={mKey}>
                  <button
                    type="button"
                    onClick={() => onSelectStructure(mKey)}
                    className="w-full text-left px-2.5 py-2 rounded bg-[#0C121D] border border-slate-800 hover:border-emerald-500/45 flex items-center justify-between"
                  >
                    <span className="text-slate-100">0{idx + 1} · {CLINICAL_PROFILE_BY_KEY[mKey]?.zhName ?? mKey}</span>
                    <span className="text-[11px] text-cyan-400">查看 →</span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="p-2.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-emerald-300/90">
              经筋参考对照（独立理论体系）：{selectedChain.tcmMeridianSinewLink}
            </div>
          </div>
        ) : selectedPoint ? (
          (() => {
            const safety = getNeedleSafetyProfile(selectedPoint);
            return (
              <div className="space-y-4 text-xs leading-relaxed">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-50">{selectedPoint.name}</h3>
                    {selectedPoint.code && (
                      <span className="font-mono-tabular text-xs font-semibold text-cyan-400">
                        {selectedPoint.code}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {formatPointTypeZh(selectedPoint.type)} · {formatSideZh(selectedPoint.side)}
                    {selectedPoint.meridianName ? ` · ${selectedPoint.meridianName}` : ''}
                  </div>
                </div>

                {/* One-Click Deep Muscle / Sciatic Nerve X-ray Toggle */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={onToggleTcmDeepXray}
                    aria-pressed={tcmDeepXrayActive}
                    data-testid="point-deep-xray-btn"
                    className={`py-1.5 px-2 rounded text-[11px] font-semibold border transition-colors ${
                      tcmDeepXrayActive
                        ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                        : 'bg-[#0C121D] border-cyan-500/45 text-cyan-200 hover:bg-cyan-500/15'
                    }`}
                  >
                    {tcmDeepXrayActive ? '深层透视已开启' : '透视深层肌/神经'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectStructure(selectedPoint.structure)}
                    className="py-1.5 px-2 rounded text-[11px] font-medium bg-[#0C121D] border border-slate-700 text-slate-200 hover:border-cyan-500/50 truncate"
                  >
                    深层：{CLINICAL_PROFILE_BY_KEY[selectedPoint.structure]?.zhName ?? selectedPoint.structure} →
                  </button>
                </div>

                {/* Dual-Column Comparison: Traditional Localization/Indications vs Modern Anatomy/Safety Red Lines */}
                <div
                  data-testid="tcm-dual-comparison-card"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2"
                >
                  <div className="p-2.5 rounded-md bg-[#0C1320] border border-emerald-500/35 space-y-1.5">
                    <div className="text-[11px] font-semibold text-emerald-300">
                      传统定位与主治
                    </div>
                    {selectedPoint.locationGuide ? (
                      <p className="text-[11px] text-slate-200 leading-snug">
                        {selectedPoint.locationGuide}
                      </p>
                    ) : (
                      <p className="text-[11px] text-slate-300 leading-snug">
                        {selectedPoint.referredPainDescription ?? '体表定位参考相邻骨性标志与肌腹压痛点。'}
                      </p>
                    )}
                    {selectedPoint.indications && selectedPoint.indications.length > 0 && (
                      <div className="text-[10px] text-emerald-200/85 pt-1 border-t border-slate-800/80">
                        主治：{selectedPoint.indications.join(' · ')}
                      </div>
                    )}
                  </div>

                  <div className="p-2.5 rounded-md bg-[#16101B] border border-rose-500/40 space-y-1.5">
                    <div className="text-[11px] font-semibold text-rose-300">
                      现代解剖与安全红线
                    </div>
                    <div className="text-[11px] text-slate-200">
                      参考安全深度：<span className="font-mono text-amber-300">{safety.safeDepthMm}</span>
                    </div>
                    <p className="text-[11px] text-rose-200/90 leading-snug">
                      {safety.dangerNotes}
                    </p>
                    <div className="text-[10px] text-rose-300/90 pt-1 border-t border-rose-900/50">
                      警戒结构：{safety.nearbyDangerStructures.join('、')}
                    </div>
                  </div>
                </div>

                {/* Detailed Superficial-to-Deep Layer Profile */}
                <NeedleSafetyCard point={selectedPoint} />

                {selectedPoint.referredPainDescription && (
                  <div>
                    <div className="text-[11px] font-semibold text-rose-400">牵涉痛分布模式</div>
                    <p className="text-slate-200 mt-0.5">{selectedPoint.referredPainDescription}</p>
                  </div>
                )}
                {selectedPoint.notes && (
                  <div>
                    <div className="text-[11px] text-slate-500">临床笔记</div>
                    <p className="text-slate-200 mt-0.5">{selectedPoint.notes}</p>
                  </div>
                )}
                <div className="pt-2 border-t border-slate-800/80 text-[10px] text-slate-500">
                  来源：{selectedPoint.source} · 传统经络体系与现代解剖仅作空间与安全对照，不直接画等号
                </div>
              </div>
            );
          })()
        ) : selectedMeridian ? (
          <div className="space-y-4 text-xs leading-relaxed">
            <div>
              <h3 className="text-base font-bold text-slate-50">{selectedMeridian.name}</h3>
              <div className="text-slate-400 mt-0.5">{selectedMeridian.enName}</div>
            </div>
            <div>
              <div className="text-[11px] text-emerald-400 font-medium">脏腑络属</div>
              <p className="text-slate-200 mt-0.5">{selectedMeridian.organRelation}</p>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">循行路径</div>
              <p className="text-slate-300 mt-0.5">{selectedMeridian.pathwaySummary}</p>
            </div>
            <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
              <div className="text-[11px] text-slate-400 font-medium">本经穴位（点击查局部安全解剖）</div>
              {selectedMeridian.pointIds.map((pid) => {
                const pt = allPoints.find((p) => p.id === pid);
                if (!pt) return null;
                return (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => onSelectPoint(pt.id)}
                    className="w-full text-left px-2.5 py-2 rounded bg-[#0C121D] border border-slate-800 hover:border-emerald-500/40 flex items-center justify-between"
                  >
                    <span className="text-slate-100 font-medium">{pt.name}</span>
                    <span className="font-mono-tabular text-emerald-400">{pt.code}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : selectedDisease ? (
          <div className="space-y-4 text-xs leading-relaxed">
            <div>
              <h3 className="text-base font-bold text-slate-50">{selectedDisease.name}</h3>
              <p className="text-slate-300 mt-1.5">{selectedDisease.overview}</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {selectedDisease.relatedStructures.map((sKey) => (
                <button
                  key={sKey}
                  type="button"
                  onClick={() => onSelectStructure(sKey)}
                  className="px-2.5 py-1 rounded bg-[#0C121D] border border-slate-800 hover:border-cyan-500/50 text-slate-200"
                >
                  {CLINICAL_PROFILE_BY_KEY[sKey]?.zhName ?? sKey}
                </button>
              ))}
            </div>
            <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
              <div className="text-[11px] font-semibold text-rose-400">鉴别诊断警示</div>
              <ul className="list-disc pl-4 space-y-1 text-slate-300">
                {selectedDisease.differentialDiagnosis.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        ) : painMapSummary.length > 0 ? (
          <div className="space-y-4 text-xs leading-relaxed">
            <div className="space-y-1">
              <div className="text-[11px] font-semibold text-rose-400">
                已按牵涉痛权重反查出 {painMapSummary.length} 组候选责任肌群
              </div>
              <p className="text-slate-400">
                提示：疼痛区域仅作为临床定位线索，须结合体格检查与神经系统评估确认诊断。
              </p>
            </div>
            <div className="space-y-2">
              {painMapSummary.map((item, idx) => {
                const prof = CLINICAL_PROFILE_BY_KEY[item.structureKey];
                return (
                  <div
                    key={item.structureKey}
                    className="p-3 rounded-md bg-[#0C121D] border border-slate-800/90 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectStructure(item.structureKey)}
                        className="text-left font-semibold text-slate-100 hover:text-cyan-300"
                      >
                        {idx + 1}. {prof?.zhName ?? item.structureKey}
                      </button>
                      <span className="font-mono-tabular text-[11px] text-rose-400 shrink-0">
                        权重 {item.score}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300">{item.reasons.join('；')}</p>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* === DEFAULT v3.0 OVERVIEW GUIDE === */
          <div className="space-y-4 text-xs leading-relaxed">
            <div className="space-y-1.5">
              <h3 className="text-sm font-bold text-slate-50">
                Anatomy3D v3.0 · 个人临床解剖与诊疗学习平台
              </h3>
              <p className="text-slate-400">
                以统一三维解剖结构为底层索引，贯通解剖与动态功能、影像操作、疼痛查体、腰痛五步诊断推理、独立中医经络及独立浮针医学体系。
              </p>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-800/80">
              <div className="text-[11px] font-medium text-slate-400">推荐临床探索路径</div>
              <button
                type="button"
                onClick={onInspectLumbarQLRelated}
                className="w-full text-left p-3 rounded-md bg-[#0C1320] border border-amber-500/45 hover:border-amber-400 transition-colors"
              >
                <div className="font-semibold text-amber-200">
                  腰臀部样板间 · 腰方肌 (M_QL) 关联透视
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  一键高亮第 12 肋、髂嵴、PSIS、对侧臀中肌代偿链、同侧腰大肌协同与肋下/髂腹下神经
                </div>
              </button>

              <button
                type="button"
                onClick={() => onSelectImaging('IMG-LUMBAR-MRI-SAG')}
                className="w-full text-left p-3 rounded-md bg-[#0C121D] border border-slate-800 hover:border-cyan-500/45 transition-colors"
              >
                <div className="font-semibold text-slate-100">
                  M07 医学影像联动 · 腰椎 L4–L5 矢状位 MRI
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  点击椎间盘、硬膜囊危险区与多裂肌标注，实时同步三维解剖模型
                </div>
              </button>

              <button
                type="button"
                onClick={() => onOpenWorkbenchDemo('diagnosis')}
                className="w-full text-left p-3 rounded-md bg-[#0C121D] border border-slate-800 hover:border-amber-500/45 transition-colors"
              >
                <div className="font-semibold text-slate-100">
                  M05 临床诊断专题 · 腰痛五步推理与红旗征排查
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  对比肌筋膜、神经根、小关节、骶髂、髋臀及非肌骨危险病因六大分类
                </div>
              </button>

              <button
                type="button"
                onClick={() => onOpenWorkbenchDemo('fuzhen')}
                className="w-full text-left p-3 rounded-md bg-[#0C121D] border border-slate-800 hover:border-teal-500/45 transition-colors"
              >
                <div className="font-semibold text-slate-100">
                  M09 浮针医学（独立模块）· 患肌定位、皮下解剖与 RAP
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  包含患肌检索、皮下安全分层、审核规范流程、NRS/ROM 疗效追踪与六区病例
                </div>
              </button>

              <button
                type="button"
                onClick={() => onOpenWorkbenchDemo('learning-ai')}
                className="w-full text-left p-3 rounded-md bg-[#0C121D] border border-cyan-500/40 hover:border-cyan-400 transition-colors"
              >
                <div className="font-semibold text-cyan-200">
                  M08 渐进式学习地图 · 腰臀部 Lv.1–Lv.5 五阶闯关
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  看图识形 → 肌肉功能 → 疼痛反查 → 神经主线 → 临床三步鉴别与安全红线
                </div>
              </button>

              <button
                type="button"
                onClick={() => onSelectStructure('back_muscles_l')}
                className="w-full text-left p-3 rounded-md bg-[#0C121D] border border-slate-800 hover:border-emerald-500/45 transition-colors"
              >
                <div className="font-semibold text-slate-100">
                  统一结构知识图谱 · 背部肌群与腰方肌区（左）
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  一键查看关联动态 ROM、体格检查、MRI/CT 影像、浮针患肌与中西医对照
                </div>
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
