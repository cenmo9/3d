import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, ClipboardCheck, Image as ImageIcon, PanelLeftOpen, PanelRightOpen } from 'lucide-react';
import type { AnatomySex, AnatomySystem } from 'open-anatomy-3d';
import {
  AnatomyViewer,
  type DebugSurfacePick,
  type MeshCatalogItem,
} from './components/AnatomyViewer';
import { BottomControls } from './components/BottomControls';
import type { FourDSessionState } from './components/clinical/FourDQuizRunner';
import { DebugCoordinatePicker } from './components/debug/DebugCoordinatePicker';
import { ImmersiveQuizHeader } from './components/learning/ImmersiveQuizHeader';
import { Interactive2DStageCanvas } from './components/learning/Interactive2DStageCanvas';
import { ProgressiveQuizRunner } from './components/learning/ProgressiveQuizRunner';
import { RightPanel } from './components/RightPanel';
import { TopNavigation } from './components/TopNavigation';
import type { FuSubView } from './components/v3/FuZhenWorkspace';
import {
  type AnatomySubTab,
  type DiagnosisSubTab,
  type LearningSubTab,
  type PainExamSubTab,
  type TcmPointCategory,
  WorkspaceSidebar,
} from './components/WorkspaceSidebar';
import { CLINICAL_PROFILE_BY_KEY, getProfilesForSex } from './data/anatomyCatalog';
import { BLIND_3D_CHALLENGES, PAIN_ZONES } from './data/clinicalExtensionsData';
import {
  BUILTIN_CLINICAL_POINTS,
  CLINICAL_DISEASES,
  MERIDIANS,
} from './data/clinicalPoints';
import {
  FU_AFFECTED_MUSCLES,
  FU_QUIZ_QUESTIONS,
  INITIAL_FU_CASES,
} from './data/fuzhenData';
import {
  CLINICAL_CASES_V2,
  FOUR_D_MULTI_QUESTIONS,
  JOINT_LANDMARKS,
  MYOFASCIAL_CHAINS,
  NERVE_CATALOG,
} from './data/knowledgeGraph';
import {
  DEFAULT_DECISION_RULES,
  SEED_CLINICAL_CASES,
} from './data/decisionRulesData';
import {
  IMAGING_CASES_V3,
  JOINT_MOTIONS_V3,
  PHYSICAL_EXAMS_V3,
  TCM_MERIDIAN_QUIZ_QUESTIONS,
} from './data/v3ClinicalData';
import {
  LUMBAR_GLUTEAL_STRUCTURES,
  STAGE_DEFINITIONS,
} from './data/progressiveLearningData';
import { collectCase3DLinks } from './engine/decisionEngine';
import {
  buildProgressiveDeck,
  evaluateProgressiveStageCompletion,
  getDueProgressiveQuestionIds,
  makeStageProgressKey,
  recordWrongAnswerToSrs,
  scheduleProgressiveSrs,
} from './engine/progressiveLearningEngine';
import type {
  ClinicalCaseRecord,
  ClinicianRole,
  DecisionRule,
  M11WorkbenchView,
} from './types/decisionEngine';
import type {
  AnswerKey,
  LearningRegionId,
  MasteryRating,
  ProgressiveSessionState,
  ProgressiveSrsItem,
  StageLevel,
  StageProgressRecord,
} from './types/progressiveLearning';
import type {
  ActiveSelection,
  CameraPreset,
  ClinicalPointRecord,
  LayerPresetId,
  PinDraft,
  SystemVisibility,
  Vec3Obj,
} from './types/anatomy';
import type {
  Blind3DSessionState,
  PainZoneId,
  ReviewQueueItem,
  ReviewRating,
} from './types/clinicalExtensions';
import type { ViewerInteractionMode } from './types/knowledgeGraph';
import type {
  QuizProgressStats,
  QuizQuestion,
  QuizQuestionType,
  QuizSessionState,
} from './types/quiz';
import type {
  AiDraftItem,
  FuClinicalCase,
  FuOutcomeEntry,
  KnowledgeType,
  PersonalClinicalCaseNote,
  SavedCameraView,
  V3Workbench,
} from './types/v3Clinical';
import {
  ensureQuestionInReviewQueue,
  evaluateBlind3DPick,
  getDueReviewQuestionIds,
  rankResponsibleMusclesByPainZones,
  scheduleNextReview,
} from './utils/clinicalEngines';
import {
  DEFAULT_SYSTEM_VISIBILITY,
  getVisibilityForPreset,
  serializePointsForExport,
} from './utils/clinicalSearch';
import {
  buildMuscle4DCard,
  getRelated3DEntitiesForMuscle,
} from './utils/knowledgeGraph';
import {
  ALL_QUIZ_QUESTIONS,
  buildQuizDeck,
  evaluateQuizSession,
} from './utils/quizEngine';
import { evaluateLumbarDiagnosis, type ExamFindingState } from './utils/v3Engines';

const STORAGE_KEYS = {
  customPins: 'anatomy3d_custom_pins_v1',
  quizStats: 'anatomy3d_quiz_stats_v1',
  reviewQueue: 'anatomy3d_review_queue_v1',
  personalDiagCases: 'anatomy3d_v3_diag_cases',
  fuCases: 'anatomy3d_v3_fu_cases',
  fuOutcomes: 'anatomy3d_v3_fu_outcomes',
  aiDrafts: 'anatomy3d_v3_ai_drafts',
  savedViews: 'anatomy3d_v3_saved_views',
  m11Cases: 'anatomy3d_m11_cases_v1',
  m11Rules: 'anatomy3d_m11_rules_v1',
  progressiveProgress: 'anatomy3d_progressive_progress_v1',
  progressiveSrs: 'anatomy3d_progressive_srs_v1',
  progressiveFreeMode: 'anatomy3d_progressive_free_v1',
};

const DEFAULT_QUIZ_STATS: QuizProgressStats = {
  totalAnswered: 0,
  totalCorrect: 0,
  wrongQuestionIds: [],
  completedChapterIds: [],
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  // v3.0 6-Workbench Navigation State
  const [activeWorkbench, setActiveWorkbench] = useState<V3Workbench>('anatomy-imaging');
  const [anatomySubTab, setAnatomySubTab] = useState<AnatomySubTab>('structures');
  const [painExamSubTab, setPainExamSubTab] = useState<PainExamSubTab>('pain-map');
  const [diagSubTab, setDiagSubTab] = useState<DiagnosisSubTab>('m11-engine');
  const [fuSubView, setFuSubView] = useState<FuSubView>('locator');
  const [learningSubTab, setLearningSubTab] = useState<LearningSubTab>('progressive');
  const [tcmCategory, setTcmCategory] = useState<TcmPointCategory>('acupoint');

  const [viewerMode, setViewerMode] = useState<ViewerInteractionMode>('standard');

  // 3D Model & Layer State
  const [sex, setSex] = useState<AnatomySex>('male');
  const [visibility, setVisibility] = useState<SystemVisibility>({
    ...DEFAULT_SYSTEM_VISIBILITY,
  });
  const [activePreset, setActivePreset] = useState<LayerPresetId>('musculoskeletal');
  const [skinOpacity, setSkinOpacity] = useState<number>(0);

  // Unified Entity Selection & Visibility Modifiers
  const [selected, setSelected] = useState<ActiveSelection>(null);
  const [hiddenKeys, setHiddenKeys] = useState<string[]>([]);
  const [activeMeridianId, setActiveMeridianId] = useState<string | null>(null);
  const [showReferredPain, setShowReferredPain] = useState<boolean>(true);
  const [eastWestOverlayActive, setEastWestOverlayActive] = useState<boolean>(false);
  const [tcmDeepXrayActive, setTcmDeepXrayActive] = useState<boolean>(false);

  // Developer ?debug=1 Coordinate Picker (strictly hidden on normal URLs)
  const [debugModeEnabled, setDebugModeEnabled] = useState<boolean>(() => {
    try {
      return new URLSearchParams(window.location.search).get('debug') === '1';
    } catch {
      return false;
    }
  });
  const [debugPickerActive, setDebugPickerActive] = useState<boolean>(() => {
    try {
      return new URLSearchParams(window.location.search).get('debug') === '1';
    } catch {
      return false;
    }
  });
  const [debugPickMarker, setDebugPickMarker] = useState<DebugSurfacePick | null>(null);
  const [meshCatalog, setMeshCatalog] = useState<MeshCatalogItem[]>([]);

  // Custom 3D Pin Collection
  const [isPinMode, setIsPinMode] = useState<boolean>(false);
  const [pinDraft, setPinDraft] = useState<PinDraft | null>(null);
  const [customPoints, setCustomPoints] = useState<ClinicalPointRecord[]>(() =>
    loadJson(STORAGE_KEYS.customPins, []),
  );

  // M03 Pain Map
  const [paintedPainZones, setPaintedPainZones] = useState<PainZoneId[]>([]);

  // M05 5-Step Lumbar Diagnosis + Personal Case Notes
  const [lumbarSymptoms, setLumbarSymptoms] = useState<string[]>(['sym_paraspinal_ache']);
  const [lumbarExams, setLumbarExams] = useState<Record<string, ExamFindingState>>({
    exam_ql_tender: 'positive',
  });
  const [personalDiagCases, setPersonalDiagCases] = useState<PersonalClinicalCaseNote[]>(() =>
    loadJson(STORAGE_KEYS.personalDiagCases, []),
  );
  const [activeCaseId, setActiveCaseId] = useState<string>(CLINICAL_CASES_V2[0].id);

  // M11 Clinical Diagnosis & Treatment Decision Engine State
  const [m11Cases, setM11Cases] = useState<ClinicalCaseRecord[]>(() => {
    const saved = loadJson<ClinicalCaseRecord[]>(STORAGE_KEYS.m11Cases, []);
    return saved.length > 0 ? saved : SEED_CLINICAL_CASES;
  });
  const [activeM11CaseId, setActiveM11CaseId] = useState<string>(
    () => SEED_CLINICAL_CASES[0].id,
  );
  const [m11Rules, setM11Rules] = useState<DecisionRule[]>(() => {
    const saved = loadJson<DecisionRule[]>(STORAGE_KEYS.m11Rules, []);
    return saved.length > 0 ? saved : DEFAULT_DECISION_RULES;
  });
  const [m11View, setM11View] = useState<M11WorkbenchView>('overview');
  const [clinicianRole, setClinicianRole] = useState<ClinicianRole>('clinician');

  // M09 Fu's Subcutaneous Needling State (Independent First-Level Module)
  const [selectedFuMuscleId, setSelectedFuMuscleId] = useState<string>(FU_AFFECTED_MUSCLES[0].id);
  const [fuCases, setFuCases] = useState<FuClinicalCase[]>(() =>
    loadJson(STORAGE_KEYS.fuCases, INITIAL_FU_CASES),
  );
  const [selectedFuCaseId, setSelectedFuCaseId] = useState<string>(INITIAL_FU_CASES[0].id);
  const [fuOutcomes, setFuOutcomes] = useState<FuOutcomeEntry[]>(() =>
    loadJson(STORAGE_KEYS.fuOutcomes, []),
  );

  // M08 Progressive Learning (5-Stage Decoupled Module)
  const [progressiveRegion, setProgressiveRegion] = useState<LearningRegionId>('lumbar_gluteal');
  const [progressiveProgress, setProgressiveProgress] = useState<
    Record<string, StageProgressRecord>
  >(() => loadJson(STORAGE_KEYS.progressiveProgress, {}));
  const [progressiveSrsQueue, setProgressiveSrsQueue] = useState<
    Record<string, ProgressiveSrsItem>
  >(() => loadJson(STORAGE_KEYS.progressiveSrs, {}));
  const [progressiveFreeMode, setProgressiveFreeMode] = useState<boolean>(() =>
    loadJson(STORAGE_KEYS.progressiveFreeMode, false),
  );
  const [progressiveSession, setProgressiveSession] =
    useState<ProgressiveSessionState | null>(null);
  // Immersive quiz UI states (2D<->3D toggle, reset nonce, popovers, mobile tab)
  const [quizForce3DView, setQuizForce3DView] = useState<boolean>(false);
  const [quiz2DResetNonce, setQuiz2DResetNonce] = useState<number>(0);
  const [quizHelpOpen, setQuizHelpOpen] = useState<boolean>(false);
  const [quizAboutOpen, setQuizAboutOpen] = useState<boolean>(false);
  const [mobileQuizPane, setMobileQuizPane] = useState<'quiz' | 'visual'>('quiz');

  // M08 Quizzes, Anki SM-2, Blind 3D, 4D Quiz & AI Draft Review Queue
  const [quizSession, setQuizSession] = useState<QuizSessionState | null>(null);
  const [activeChapterId, setActiveChapterId] = useState<number | null>(null);
  const [unlockedAllPreview, setUnlockedAllPreview] = useState<boolean>(false);
  const [quizStats, setQuizStats] = useState<QuizProgressStats>(() =>
    loadJson(STORAGE_KEYS.quizStats, DEFAULT_QUIZ_STATS),
  );
  const [reviewQueue, setReviewQueue] = useState<Record<string, ReviewQueueItem>>(() =>
    loadJson(STORAGE_KEYS.reviewQueue, {}),
  );
  const [blindSession, setBlindSession] = useState<Blind3DSessionState | null>(null);
  const [fourDSession, setFourDSession] = useState<FourDSessionState | null>(null);
  const [aiDrafts, setAiDrafts] = useState<AiDraftItem[]>(() =>
    loadJson(STORAGE_KEYS.aiDrafts, []),
  );

  // Camera & Saved Custom Views
  const [savedViews, setSavedViews] = useState<SavedCameraView[]>(() =>
    loadJson(STORAGE_KEYS.savedViews, []),
  );
  const [captureCameraNonce, setCaptureCameraNonce] = useState<number>(0);
  const [customCameraRestore, setCustomCameraRestore] = useState<{
    position: Vec3Obj;
    target: Vec3Obj;
    nonce: number;
  } | null>(null);
  const [cameraCommand, setCameraCommand] = useState<{
    preset: CameraPreset;
    nonce: number;
  } | null>(null);
  const [focusTarget, setFocusTarget] = useState<{
    position?: Vec3Obj;
    structureKey?: string;
    nonce: number;
  } | null>(null);

  // Panel Layout State
  const [leftOpenDesktop, setLeftOpenDesktop] = useState(true);
  const [rightOpenDesktop, setRightOpenDesktop] = useState(true);
  const [mobileDrawer, setMobileDrawer] = useState<'none' | 'left' | 'right'>('none');

  // LocalStorage Persistence
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.customPins, JSON.stringify(customPoints));
    } catch { /* ignore */ }
  }, [customPoints]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.quizStats, JSON.stringify(quizStats));
    } catch { /* ignore */ }
  }, [quizStats]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.reviewQueue, JSON.stringify(reviewQueue));
    } catch { /* ignore */ }
  }, [reviewQueue]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.personalDiagCases, JSON.stringify(personalDiagCases));
    } catch { /* ignore */ }
  }, [personalDiagCases]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.fuCases, JSON.stringify(fuCases));
    } catch { /* ignore */ }
  }, [fuCases]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.fuOutcomes, JSON.stringify(fuOutcomes));
    } catch { /* ignore */ }
  }, [fuOutcomes]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.aiDrafts, JSON.stringify(aiDrafts));
    } catch { /* ignore */ }
  }, [aiDrafts]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.savedViews, JSON.stringify(savedViews));
    } catch { /* ignore */ }
  }, [savedViews]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.m11Cases, JSON.stringify(m11Cases));
    } catch { /* ignore */ }
  }, [m11Cases]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.m11Rules, JSON.stringify(m11Rules));
    } catch { /* ignore */ }
  }, [m11Rules]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.progressiveProgress,
        JSON.stringify(progressiveProgress),
      );
    } catch { /* ignore */ }
  }, [progressiveProgress]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.progressiveSrs,
        JSON.stringify(progressiveSrsQueue),
      );
    } catch { /* ignore */ }
  }, [progressiveSrsQueue]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.progressiveFreeMode,
        JSON.stringify(progressiveFreeMode),
      );
    } catch { /* ignore */ }
  }, [progressiveFreeMode]);

  const structuresForSex = useMemo(() => getProfilesForSex(sex), [sex]);
  const allPoints = useMemo(
    () => [...BUILTIN_CLINICAL_POINTS, ...customPoints],
    [customPoints],
  );

  const triggerFocus = useCallback((target: { position?: Vec3Obj; structureKey?: string }) => {
    setFocusTarget({ ...target, nonce: Date.now() + Math.random() });
  }, []);

  const triggerCamera = useCallback((preset: CameraPreset) => {
    setCameraCommand({ preset, nonce: Date.now() + Math.random() });
  }, []);

  const clearTrainingRunners = useCallback(() => {
    setQuizSession(null);
    setBlindSession(null);
    setFourDSession(null);
    setProgressiveSession(null);
  }, []);

  // Derive Active Training Modes (Classic Quiz + Progressive Learning 3D/2D Immersive Sync)
  const isImmersiveProgressiveQuiz = Boolean(progressiveSession);

  const currentProgressiveQuestion = useMemo(() => {
    if (!progressiveSession || progressiveSession.finished) return null;
    return progressiveSession.questions[progressiveSession.currentIndex] ?? null;
  }, [progressiveSession]);

  const isProgressive2DQuestion = Boolean(
    currentProgressiveQuestion &&
      (currentProgressiveQuestion.visualType === '2d_anatomy' ||
        currentProgressiveQuestion.visualType === '2d_pain') &&
      currentProgressiveQuestion.visualDiagramId,
  );

  // Show 2D interactive canvas on the left unless user toggled "切换到 3D 对照"
  const showProgressive2DStage = Boolean(
    isImmersiveProgressiveQuiz &&
      isProgressive2DQuestion &&
      !quizForce3DView &&
      !progressiveSession?.finished,
  );

  const isProgressive3DActive = Boolean(
    currentProgressiveQuestion &&
      (currentProgressiveQuestion.visualType === '3d_mesh' ||
        currentProgressiveQuestion.visualType === 'text_case' ||
        (isProgressive2DQuestion && quizForce3DView)),
  );

  const currentQuizQuestion = useMemo(() => {
    if (!quizSession || quizSession.finished) return null;
    return quizSession.questions[quizSession.currentIndex] ?? null;
  }, [quizSession]);

  const isClassic3DQuizActive = currentQuizQuestion?.question_type === 'muscle_id_3d';
  const is3DQuizActive = isProgressive3DActive || isClassic3DQuizActive;
  const quizTargetMeshKey = isProgressive3DActive
    ? currentProgressiveQuestion?.structureKey ?? null
    : isClassic3DQuizActive
      ? currentQuizQuestion.structure_key
      : null;
  const quizReveal = isProgressive3DActive
    ? Boolean(
        currentProgressiveQuestion &&
          progressiveSession?.answers[currentProgressiveQuestion.id],
      )
    : Boolean(currentQuizQuestion && quizSession?.answers[currentQuizQuestion.id]);

  const quizRevealLabel = useMemo(() => {
    if (!quizReveal) return null;
    if (isProgressive3DActive && currentProgressiveQuestion) {
      if (currentProgressiveQuestion.structureLabel) {
        return currentProgressiveQuestion.structureLabel;
      }
      const asset = LUMBAR_GLUTEAL_STRUCTURES.find(
        (s) => s.id === currentProgressiveQuestion.structureAssetId,
      );
      if (asset) return `${asset.name} · ${asset.enName}`;
      return CLINICAL_PROFILE_BY_KEY[currentProgressiveQuestion.structureKey]?.zhName ?? null;
    }
    if (isClassic3DQuizActive && currentQuizQuestion) {
      return CLINICAL_PROFILE_BY_KEY[currentQuizQuestion.structure_key]?.zhName ?? null;
    }
    return null;
  }, [quizReveal, isProgressive3DActive, currentProgressiveQuestion, isClassic3DQuizActive, currentQuizQuestion]);

  const currentBlindChallenge = useMemo(() => {
    if (!blindSession || blindSession.finished) return null;
    return blindSession.challenges[blindSession.currentIndex] ?? null;
  }, [blindSession]);

  const currentBlindEvaluation = currentBlindChallenge
    ? blindSession?.results[currentBlindChallenge.id] ?? null
    : null;

  const currentFourDQuestion = useMemo(() => {
    if (!fourDSession || fourDSession.finished) return null;
    return fourDSession.questions[fourDSession.currentIndex] ?? null;
  }, [fourDSession]);

  // Reset 2D->3D comparison toggle when moving to a new progressive question
  useEffect(() => {
    setQuizForce3DView(false);
  }, [currentProgressiveQuestion?.id]);

  // Close immersive quiz popovers when exiting session
  useEffect(() => {
    if (!progressiveSession) {
      setQuizHelpOpen(false);
      setQuizAboutOpen(false);
      setQuizForce3DView(false);
    }
  }, [progressiveSession]);

  useEffect(() => {
    if (!is3DQuizActive || !quizTargetMeshKey) return;
    setViewerMode('standard');
    setHiddenKeys((prev) => prev.filter((k) => k !== quizTargetMeshKey));
    setVisibility((prev) => ({ ...prev, muscles: true, skeleton: true, skin: false }));
    setSkinOpacity(0);
    if (isProgressive3DActive && currentProgressiveQuestion) {
      triggerCamera(currentProgressiveQuestion.recommendedView);
    }
    triggerFocus({ structureKey: quizTargetMeshKey });
  }, [
    is3DQuizActive,
    isProgressive3DActive,
    quizTargetMeshKey,
    currentQuizQuestion?.id,
    currentProgressiveQuestion,
    triggerCamera,
    triggerFocus,
  ]);

  useEffect(() => {
    if (!currentBlindChallenge) return;
    setViewerMode('standard');
    setVisibility((prev) => ({ ...prev, muscles: true, skeleton: true, skin: false }));
    setSkinOpacity(0);
    triggerCamera(currentBlindChallenge.recommendedView);
  }, [currentBlindChallenge, triggerCamera]);

  useEffect(() => {
    if (!currentFourDQuestion) return;
    setVisibility((prev) => ({ ...prev, muscles: true, skeleton: true, skin: false }));
    triggerFocus({ structureKey: currentFourDQuestion.anchorStructureKey });
  }, [currentFourDQuestion, triggerFocus]);

  const related3DForSelected = useMemo(() => {
    if (selected?.kind !== 'structure') return null;
    return getRelated3DEntitiesForMuscle(selected.key);
  }, [selected]);

  const painMapRanked = useMemo(
    () => rankResponsibleMusclesByPainZones(paintedPainZones),
    [paintedPainZones],
  );

  const lumbarResult = useMemo(
    () => evaluateLumbarDiagnosis(lumbarSymptoms, lumbarExams),
    [lumbarSymptoms, lumbarExams],
  );

  const activeCase = useMemo(
    () => CLINICAL_CASES_V2.find((c) => c.id === activeCaseId) ?? CLINICAL_CASES_V2[0],
    [activeCaseId],
  );

  const activeM11Case = useMemo(
    () => m11Cases.find((c) => c.id === activeM11CaseId) ?? m11Cases[0] ?? SEED_CLINICAL_CASES[0],
    [m11Cases, activeM11CaseId],
  );

  const m11Links3D = useMemo(() => collectCase3DLinks(activeM11Case), [activeM11Case]);

  const isolatedKey =
    viewerMode === 'single' && selected?.kind === 'structure' ? selected.key : null;

  // Derived 3D Highlighted Structure Keys
  const highlightedStructureKeys = useMemo(() => {
    if (is3DQuizActive || blindSession) return [];
    if (currentFourDQuestion) return [currentFourDQuestion.anchorStructureKey];

    if (selected?.kind === 'structure' && viewerMode === 'related' && related3DForSelected) {
      return Array.from(
        new Set([...related3DForSelected.relatedMuscleKeys, ...related3DForSelected.boneKeys]),
      );
    }
    if (selected?.kind === 'motion') {
      const m = JOINT_MOTIONS_V3.find((x) => x.id === selected.id);
      return m ? [...m.agonistKeys, ...m.synergistKeys] : [];
    }
    if (selected?.kind === 'exam') {
      const ex = PHYSICAL_EXAMS_V3.find((x) => x.id === selected.id);
      return ex ? ex.targetStructureKeys : [];
    }
    if (selected?.kind === 'imaging') {
      const img = IMAGING_CASES_V3.find((x) => x.id === selected.id);
      return img ? img.linkedStructureKeys : [];
    }
    if (selected?.kind === 'nerve') {
      const n = NERVE_CATALOG.find((item) => item.id === selected.id);
      return n ? n.innervatedStructureKeys : [];
    }
    if (selected?.kind === 'landmark') {
      const lm = JOINT_LANDMARKS.find((item) => item.id === selected.id);
      return lm ? [lm.boneStructureKey, ...lm.attachedMuscleKeys] : [];
    }
    if (selected?.kind === 'chain') {
      const ch = MYOFASCIAL_CHAINS.find((item) => item.id === selected.id);
      return ch ? ch.orderedMuscleKeys : [];
    }
    if (selected?.kind === 'point') {
      const pt = allPoints.find((p) => p.id === selected.id);
      if (tcmDeepXrayActive) {
        return Array.from(
          new Set([
            ...(pt ? [pt.structure] : []),
            'gluteal_l',
            'back_muscles_l',
            'iliopsoas_l',
          ]),
        );
      }
      return pt ? [pt.structure] : [];
    }
    if (activeWorkbench === 'tcm-meridians' && tcmDeepXrayActive) {
      return ['gluteal_l', 'back_muscles_l', 'iliopsoas_l'];
    }
    if (selected?.kind === 'disease') {
      const dis = CLINICAL_DISEASES.find((d) => d.id === selected.id);
      return dis ? dis.relatedStructures : [];
    }
    if (activeWorkbench === 'fuzhen') {
      if (fuSubView === 'cases') {
        const fc = fuCases.find((c) => c.id === selectedFuCaseId);
        return fc ? fc.structureKeys : [];
      }
      const fm = FU_AFFECTED_MUSCLES.find((m) => m.id === selectedFuMuscleId);
      return fm ? [fm.structureKey] : [];
    }
    if (activeWorkbench === 'diagnosis' && diagSubTab === 'm11-engine') {
      return m11Links3D.structureKeys;
    }
    if (activeWorkbench === 'diagnosis' && diagSubTab === 'lumbar-5step') {
      return lumbarResult.highlightedStructures;
    }
    if (activeWorkbench === 'diagnosis' && diagSubTab === 'classic-cases') {
      return activeCase.linkedMuscleKeys;
    }
    if (activeWorkbench === 'pain-exam' && painExamSubTab === 'pain-map' && painMapRanked.length > 0) {
      return painMapRanked.slice(0, 4).map((r) => r.structureKey);
    }
    return [];
  }, [
    is3DQuizActive,
    blindSession,
    currentFourDQuestion,
    selected,
    viewerMode,
    related3DForSelected,
    allPoints,
    tcmDeepXrayActive,
    activeWorkbench,
    fuSubView,
    fuCases,
    selectedFuCaseId,
    selectedFuMuscleId,
    diagSubTab,
    m11Links3D.structureKeys,
    lumbarResult.highlightedStructures,
    activeCase,
    painExamSubTab,
    painMapRanked,
  ]);

  // Derived 3D Visible Nerves
  const visibleNerves = useMemo(() => {
    if (is3DQuizActive || blindSession) return [];
    if (selected?.kind === 'nerve') {
      return NERVE_CATALOG.filter((n) => n.id === selected.id);
    }
    if (selected?.kind === 'exam') {
      const ex = PHYSICAL_EXAMS_V3.find((x) => x.id === selected.id);
      if (ex && ex.targetNerveIds.length > 0) {
        const set = new Set(ex.targetNerveIds);
        return NERVE_CATALOG.filter((n) => set.has(n.id));
      }
    }
    if (selected?.kind === 'imaging') {
      const img = IMAGING_CASES_V3.find((x) => x.id === selected.id);
      if (img && img.linkedNerveIds.length > 0) {
        const set = new Set(img.linkedNerveIds);
        return NERVE_CATALOG.filter((n) => set.has(n.id));
      }
    }
    if (selected?.kind === 'structure' && viewerMode === 'related' && related3DForSelected) {
      const set = new Set(related3DForSelected.nerveIds);
      return NERVE_CATALOG.filter((n) => set.has(n.id));
    }
    if (tcmDeepXrayActive && (activeWorkbench === 'tcm-meridians' || selected?.kind === 'point')) {
      const set = new Set(['NRV-SCI', 'NRV-SUBC', 'NRV-ILIOHYPO']);
      return NERVE_CATALOG.filter((n) => set.has(n.id));
    }
    if (activeWorkbench === 'diagnosis' && diagSubTab === 'm11-engine' && !selected) {
      const set = new Set(m11Links3D.nerveIds);
      return NERVE_CATALOG.filter((n) => set.has(n.id));
    }
    if (activeWorkbench === 'diagnosis' && diagSubTab === 'classic-cases' && !selected) {
      const set = new Set(activeCase.linkedNerveIds);
      return NERVE_CATALOG.filter((n) => set.has(n.id));
    }
    return [];
  }, [
    is3DQuizActive,
    blindSession,
    selected,
    viewerMode,
    related3DForSelected,
    tcmDeepXrayActive,
    activeWorkbench,
    diagSubTab,
    m11Links3D.nerveIds,
    activeCase,
  ]);

  // Derived 3D Visible Landmarks
  const visibleLandmarks = useMemo(() => {
    if (is3DQuizActive || blindSession) return [];
    if (selected?.kind === 'landmark') {
      return JOINT_LANDMARKS.filter((lm) => lm.id === selected.id);
    }
    if (selected?.kind === 'imaging') {
      const img = IMAGING_CASES_V3.find((x) => x.id === selected.id);
      if (img && img.linkedLandmarkIds.length > 0) {
        const set = new Set(img.linkedLandmarkIds);
        return JOINT_LANDMARKS.filter((lm) => set.has(lm.id));
      }
    }
    if (selected?.kind === 'structure' && viewerMode === 'related' && related3DForSelected) {
      const set = new Set(related3DForSelected.landmarkIds);
      return JOINT_LANDMARKS.filter((lm) => set.has(lm.id));
    }
    if (activeWorkbench === 'diagnosis' && diagSubTab === 'm11-engine' && !selected) {
      const set = new Set(m11Links3D.landmarkIds);
      return JOINT_LANDMARKS.filter((lm) => set.has(lm.id));
    }
    return [];
  }, [
    is3DQuizActive,
    blindSession,
    selected,
    viewerMode,
    related3DForSelected,
    activeWorkbench,
    diagSubTab,
    m11Links3D.landmarkIds,
  ]);

  // Derived 3D Visible Myofascial Chains
  const visibleChains = useMemo(() => {
    if (is3DQuizActive || blindSession) return [];
    if (selected?.kind === 'chain') {
      return MYOFASCIAL_CHAINS.filter((ch) => ch.id === selected.id);
    }
    if (selected?.kind === 'structure' && viewerMode === 'related' && related3DForSelected) {
      const set = new Set(related3DForSelected.chainIds);
      return MYOFASCIAL_CHAINS.filter((ch) => set.has(ch.id));
    }
    return [];
  }, [is3DQuizActive, blindSession, selected, viewerMode, related3DForSelected]);

  // Derived 3D Visible Clinical Points
  const visiblePoints = useMemo(() => {
    if (is3DQuizActive || blindSession) return [];
    if (selected?.kind === 'structure' && (eastWestOverlayActive || viewerMode === 'clinical')) {
      const card = buildMuscle4DCard(selected.key, allPoints);
      if (card) {
        const pts = [...card.triggerPoints, ...card.acupoints, ...card.dongPoints, ...customPoints];
        const seen = new Set<string>();
        return pts.filter((p) => {
          if (seen.has(p.id)) return false;
          seen.add(p.id);
          return true;
        });
      }
    }
    if (selected?.kind === 'point') {
      const pt = allPoints.find((p) => p.id === selected.id);
      if (pt) return [pt];
    }
    if (activeWorkbench === 'tcm-meridians') {
      if (tcmCategory === 'acupoint' && activeMeridianId) {
        return allPoints.filter(
          (p) => p.type === 'acupoint' && p.meridianId === activeMeridianId,
        );
      }
      return allPoints.filter((p) => p.type === tcmCategory);
    }
    if (activeWorkbench === 'pain-exam' && painExamSubTab === 'pain-map' && painMapRanked.length > 0) {
      const pidSet = new Set(painMapRanked.flatMap((r) => r.pointIds));
      return allPoints.filter((p) => pidSet.has(p.id));
    }
    return customPoints;
  }, [
    is3DQuizActive,
    blindSession,
    selected,
    eastWestOverlayActive,
    viewerMode,
    allPoints,
    customPoints,
    activeWorkbench,
    tcmCategory,
    activeMeridianId,
    painExamSubTab,
    painMapRanked,
  ]);

  // Derived 3D Visible Meridians
  const visibleMeridians = useMemo(() => {
    if (is3DQuizActive || blindSession) return [];
    if (activeWorkbench === 'tcm-meridians' && tcmCategory === 'acupoint') {
      return activeMeridianId
        ? MERIDIANS.filter((m) => m.id === activeMeridianId)
        : MERIDIANS;
    }
    if (selected?.kind === 'meridian') {
      return MERIDIANS.filter((m) => m.id === selected.id);
    }
    return [];
  }, [is3DQuizActive, blindSession, activeWorkbench, tcmCategory, activeMeridianId, selected]);

  // Derived 3D Fu's Subcutaneous Teaching Markers (strictly in M09 Fu's module)
  const visibleFuMarkers = useMemo(() => {
    if (is3DQuizActive || blindSession) return [];
    if (activeWorkbench === 'fuzhen') {
      return FU_AFFECTED_MUSCLES;
    }
    return [];
  }, [is3DQuizActive, blindSession, activeWorkbench]);

  // --- Navigation Handlers ---
  const handleSelectWorkbench = useCallback(
    (wb: V3Workbench) => {
      setActiveWorkbench(wb);
      setIsPinMode(false);
      setPinDraft(null);
      clearTrainingRunners();
      setViewerMode('standard');
      setTcmDeepXrayActive(false);
      setVisibility((prev) => ({ ...prev, muscles: true, skeleton: true, skin: false }));
      setSkinOpacity(0);

      if (wb === 'diagnosis') {
        setSelected(null);
        triggerCamera('posterior');
      } else if (wb === 'fuzhen') {
        setSelected(null);
        const fm = FU_AFFECTED_MUSCLES.find((m) => m.id === selectedFuMuscleId) ?? FU_AFFECTED_MUSCLES[0];
        triggerCamera(fm.recommendedView);
      } else if (wb === 'tcm-meridians') {
        setSelected(null);
        triggerCamera('posterior');
      } else if (wb === 'learning-ai') {
        setSelected(null);
        setRightOpenDesktop(true);
        if (window.innerWidth < 768) setMobileDrawer('right');
      }
    },
    [clearTrainingRunners, selectedFuMuscleId, triggerCamera],
  );

  const handleToggleTcmDeepXray = useCallback(() => {
    setTcmDeepXrayActive((prev) => {
      const next = !prev;
      if (next) {
        setViewerMode('layered');
        setVisibility((v) => ({
          ...v,
          skin: true,
          muscles: true,
          skeleton: true,
          nerves: true,
        }));
        setSkinOpacity(0.28);
        triggerCamera('posterior');
      } else {
        setViewerMode('standard');
        setSkinOpacity(0);
        setVisibility((v) => ({ ...v, skin: false }));
      }
      return next;
    });
  }, [triggerCamera]);

  const handleInspectLumbarQLRelated = useCallback(() => {
    clearTrainingRunners();
    setActiveWorkbench('anatomy-imaging');
    setAnatomySubTab('structures');
    setTcmDeepXrayActive(false);
    setVisibility((prev) => ({
      ...prev,
      muscles: true,
      skeleton: true,
      nerves: true,
      joints: true,
      skin: false,
    }));
    setSkinOpacity(0);
    setHiddenKeys((prev) => prev.filter((k) => k !== 'back_muscles_l'));
    setSelected({ kind: 'structure', key: 'back_muscles_l' });
    setViewerMode('related');
    setRightOpenDesktop(true);
    triggerCamera('posterior');
  }, [clearTrainingRunners, triggerCamera]);

  const handleToggleSystem = useCallback((sys: AnatomySystem) => {
    setVisibility((prev) => {
      const nextVal = !prev[sys];
      if (sys === 'skin') setSkinOpacity(nextVal ? 0.24 : 0);
      return { ...prev, [sys]: nextVal };
    });
  }, []);

  const handleApplyPreset = useCallback((preset: LayerPresetId) => {
    const next = getVisibilityForPreset(preset);
    setActivePreset(preset);
    setVisibility(next.visibility);
    setSkinOpacity(next.skinOpacity);
    setViewerMode('standard');
  }, []);

  const handleChangeSkinOpacity = useCallback((val: number) => {
    setSkinOpacity(val);
    setVisibility((prev) => ({ ...prev, skin: val > 0.01 }));
  }, []);

  const handleSelectStructure = useCallback(
    (key: string) => {
      clearTrainingRunners();
      const prof = CLINICAL_PROFILE_BY_KEY[key];
      if (prof) {
        setVisibility((prev) => (prev[prof.system] ? prev : { ...prev, [prof.system]: true }));
      }
      setHiddenKeys((prev) => prev.filter((k) => k !== key));
      setSelected({ kind: 'structure', key });
      setRightOpenDesktop(true);
      triggerFocus({ structureKey: key });
    },
    [clearTrainingRunners, triggerFocus],
  );

  const handleSelectPoint = useCallback(
    (id: string) => {
      const pt = allPoints.find((p) => p.id === id);
      if (!pt) return;
      clearTrainingRunners();
      setSelected({ kind: 'point', id });
      setRightOpenDesktop(true);
      triggerFocus({ position: pt.position });
    },
    [allPoints, clearTrainingRunners, triggerFocus],
  );

  const handleSelectMeridian = useCallback(
    (id: string) => {
      if (!id) {
        setActiveMeridianId(null);
        return;
      }
      clearTrainingRunners();
      setActiveMeridianId(id);
      setSelected({ kind: 'meridian', id });
      setRightOpenDesktop(true);
      triggerCamera(id === 'MER-BL' || id === 'MER-GV' ? 'posterior' : 'anterior');
    },
    [clearTrainingRunners, triggerCamera],
  );

  const handleSelectDisease = useCallback(
    (id: string) => {
      const dis = CLINICAL_DISEASES.find((d) => d.id === id);
      if (!dis) return;
      clearTrainingRunners();
      setSelected({ kind: 'disease', id });
      setRightOpenDesktop(true);
      if (dis.relatedStructures.length > 0) {
        triggerFocus({ structureKey: dis.relatedStructures[0] });
      }
    },
    [clearTrainingRunners, triggerFocus],
  );

  const handleSelectNerve = useCallback(
    (id: string) => {
      const nerve = NERVE_CATALOG.find((n) => n.id === id);
      if (!nerve) return;
      clearTrainingRunners();
      setVisibility((prev) => ({ ...prev, muscles: true, skeleton: true, nerves: true }));
      setSelected({ kind: 'nerve', id });
      setRightOpenDesktop(true);
      triggerCamera(nerve.recommendedView);
    },
    [clearTrainingRunners, triggerCamera],
  );

  const handleSelectLandmark = useCallback(
    (id: string) => {
      const lm = JOINT_LANDMARKS.find((item) => item.id === id);
      if (!lm) return;
      clearTrainingRunners();
      setVisibility((prev) => ({ ...prev, skeleton: true, joints: true }));
      setSelected({ kind: 'landmark', id });
      setRightOpenDesktop(true);
      triggerFocus({ position: lm.position });
    },
    [clearTrainingRunners, triggerFocus],
  );

  const handleSelectChain = useCallback(
    (id: string) => {
      const ch = MYOFASCIAL_CHAINS.find((item) => item.id === id);
      if (!ch) return;
      clearTrainingRunners();
      setVisibility((prev) => ({ ...prev, muscles: true, skeleton: true }));
      setSelected({ kind: 'chain', id });
      setRightOpenDesktop(true);
      triggerCamera(ch.recommendedView);
    },
    [clearTrainingRunners, triggerCamera],
  );

  const handleSelectMotion = useCallback(
    (id: string) => {
      const jm = JOINT_MOTIONS_V3.find((item) => item.id === id);
      if (!jm) return;
      clearTrainingRunners();
      setSelected({ kind: 'motion', id });
      setRightOpenDesktop(true);
      triggerCamera(jm.recommendedView);
    },
    [clearTrainingRunners, triggerCamera],
  );

  const handleSelectExam = useCallback(
    (id: string) => {
      const ex = PHYSICAL_EXAMS_V3.find((item) => item.id === id);
      if (!ex) return;
      clearTrainingRunners();
      setSelected({ kind: 'exam', id });
      setRightOpenDesktop(true);
      if (ex.targetStructureKeys.length > 0) {
        triggerFocus({ structureKey: ex.targetStructureKeys[0] });
      }
    },
    [clearTrainingRunners, triggerFocus],
  );

  const handleSelectImaging = useCallback(
    (id: string) => {
      const img = IMAGING_CASES_V3.find((item) => item.id === id);
      if (!img) return;
      clearTrainingRunners();
      setActiveWorkbench('anatomy-imaging');
      setAnatomySubTab('imaging');
      setSelected({ kind: 'imaging', id });
      setRightOpenDesktop(true);
      triggerCamera(img.recommendedView);
    },
    [clearTrainingRunners, triggerCamera],
  );

  const handleSelectFuMuscle = useCallback(
    (id: string) => {
      const fm = FU_AFFECTED_MUSCLES.find((m) => m.id === id);
      if (!fm) return;
      clearTrainingRunners();
      setActiveWorkbench('fuzhen');
      setSelected(null);
      setSelectedFuMuscleId(id);
      setRightOpenDesktop(true);
      triggerFocus({ position: fm.teachingMarkerPos });
    },
    [clearTrainingRunners, triggerFocus],
  );

  const handleSelectFuCase = useCallback(
    (id: string) => {
      const c = fuCases.find((item) => item.id === id);
      if (!c) return;
      clearTrainingRunners();
      setActiveWorkbench('fuzhen');
      setFuSubView('cases');
      setSelected(null);
      setSelectedFuCaseId(id);
      setRightOpenDesktop(true);
      if (c.structureKeys.length > 0) {
        triggerFocus({ structureKey: c.structureKeys[0] });
      }
    },
    [clearTrainingRunners, fuCases, triggerFocus],
  );

  const handleTogglePainZone = useCallback(
    (zoneId: PainZoneId) => {
      setPaintedPainZones((prev) => {
        const exists = prev.includes(zoneId);
        const next = exists ? prev.filter((id) => id !== zoneId) : [...prev, zoneId];
        if (!exists) {
          const meta = PAIN_ZONES.find((z) => z.id === zoneId);
          if (meta) triggerCamera(meta.view === 'posterior' ? 'posterior' : 'anterior');
        }
        return next;
      });
      setSelected(null);
      setVisibility((prev) => ({ ...prev, muscles: true, skeleton: true }));
    },
    [triggerCamera],
  );

  const handleSelectCase = useCallback(
    (caseId: string) => {
      clearTrainingRunners();
      setActiveWorkbench('diagnosis');
      setDiagSubTab('classic-cases');
      setSelected(null);
      setActiveCaseId(caseId);
      setRightOpenDesktop(true);
      const found = CLINICAL_CASES_V2.find((c) => c.id === caseId);
      if (found && found.linkedMuscleKeys.length > 0) {
        triggerFocus({ structureKey: found.linkedMuscleKeys[0] });
      }
    },
    [clearTrainingRunners, triggerFocus],
  );

  // --- M11 Clinical Decision Engine Handlers ---
  const handleUpdateActiveM11Case = useCallback(
    (
      updater: (prev: ClinicalCaseRecord) => ClinicalCaseRecord,
      auditAction?: string,
      auditDetail?: string,
    ) => {
      setM11Cases((prevList) =>
        prevList.map((item) => {
          if (item.id !== activeM11Case.id) return item;
          const updated = updater(item);
          if (!auditAction) return updated;
          return {
            ...updated,
            auditLogs: [
              {
                id: `AUD-${Date.now()}`,
                timestamp: new Date().toISOString().slice(11, 16),
                role: clinicianRole,
                action: auditAction,
                detail: auditDetail ?? '',
              },
              ...updated.auditLogs,
            ].slice(0, 40),
          };
        }),
      );
    },
    [activeM11Case.id, clinicianRole],
  );

  const handleCreateM11Case = useCallback(
    (title: string, primaryLocation: string) => {
      const today = new Date().toISOString().slice(0, 10);
      const seq = String(m11Cases.length + 1).padStart(3, '0');
      const template = SEED_CLINICAL_CASES[0];
      const newCase: ClinicalCaseRecord = {
        ...template,
        id: `CASE-NEW-${Date.now()}`,
        caseCode: `CASE-${today.slice(0, 4)}-${seq}`,
        patientCode: `PT-${today.slice(0, 4)}-${seq}`,
        caseTitle: title,
        caseDate: today,
        caseStatus: 'history_collecting',
        encounters: [
          {
            id: `ENC-${Date.now()}`,
            date: today,
            type: '初诊',
            summary: `新建病例档案：${title}`,
          },
        ],
        history: {
          ...template.history,
          primaryLocation,
          worstPoint: primaryLocation,
          onsetDate: today,
          durationText: '初诊建档',
          nrsPain: 5,
          redFlags: [],
        },
        examination: {
          ...template.examination,
          palpationRecords: [],
          provocationTests: template.examination.provocationTests.map((t) => ({
            ...t,
            status: 'untested',
          })),
        },
        imaging: [],
        diagnosis: {
          ...template.diagnosis,
          diseaseLayer: '诊断尚不明确（待三步定位查体）',
          revisions: [],
        },
        sessions: [],
        snapshots: [],
        retrospectives: [],
        safetyClinicianSignOff: { signed: false, signedAt: null, note: '' },
        auditLogs: [
          {
            id: `AUD-${Date.now()}`,
            timestamp: new Date().toISOString().slice(11, 16),
            role: clinicianRole,
            action: '新建 M11 临床病例',
            detail: `${title} (${primaryLocation})`,
          },
        ],
      };
      setM11Cases((prev) => [newCase, ...prev]);
      setActiveM11CaseId(newCase.id);
      setM11View('three_step');
      setSelected(null);
      setRightOpenDesktop(true);
    },
    [m11Cases.length, clinicianRole],
  );

  const handleToggleM11Rule = useCallback((ruleCode: string) => {
    setM11Rules((prev) =>
      prev.map((r) => {
        if (r.rule_code !== ruleCode) return r;
        if (r.priority === 'P0' || r.priority === 'P1') return r;
        return { ...r, enabled: !r.enabled };
      }),
    );
  }, []);

  const handleJumpToFuFromM11 = useCallback(
    (fuMuscleId?: string) => {
      setActiveWorkbench('fuzhen');
      setFuSubView('locator');
      setSelected(null);
      if (fuMuscleId) {
        const fm = FU_AFFECTED_MUSCLES.find((m) => m.id === fuMuscleId);
        if (fm) {
          setSelectedFuMuscleId(fm.id);
          triggerFocus({ position: fm.teachingMarkerPos });
        }
      }
      setRightOpenDesktop(true);
    },
    [triggerFocus],
  );

  // --- Saved Custom Camera Views ---
  const handleCaptureCameraView = useCallback((position: Vec3Obj, target: Vec3Obj) => {
    setSavedViews((prev) => {
      const nextIndex = prev.length + 1;
      const newView: SavedCameraView = {
        id: `VIEW-${Date.now()}`,
        label: `视角 ${nextIndex}`,
        position,
        target,
        createdAt: new Date().toISOString().slice(11, 16),
      };
      return [...prev.slice(-4), newView];
    });
  }, []);

  const handleRestoreSavedView = useCallback((view: SavedCameraView) => {
    setCustomCameraRestore({
      position: view.position,
      target: view.target,
      nonce: Date.now() + Math.random(),
    });
  }, []);

  // --- M08 Progressive Learning (5-Stage) Handlers ---
  const launchProgressiveSession = useCallback(
    (session: ProgressiveSessionState) => {
      if (session.questions.length === 0) return;
      setActiveWorkbench('learning-ai');
      setLearningSubTab('progressive');
      setIsPinMode(false);
      setPinDraft(null);
      setQuizSession(null);
      setBlindSession(null);
      setFourDSession(null);
      setSelected(null);
      setProgressiveSession(session);
      setQuizForce3DView(false);
      setMobileQuizPane('quiz');
      setMobileDrawer('none');
      setRightOpenDesktop(true);
    },
    [],
  );

  const handleStartProgressiveStage = useCallback(
    (region: LearningRegionId, level: StageLevel, isFree: boolean) => {
      const def =
        STAGE_DEFINITIONS.find((s) => s.level === level) ?? STAGE_DEFINITIONS[0];
      const questions = buildProgressiveDeck({
        mode: isFree ? 'free' : 'stage',
        region,
        stageLevel: level,
        limit: def.questionCountPerRun,
      });
      launchProgressiveSession({
        sessionId: `PS-${Date.now()}`,
        mode: isFree ? 'free' : 'stage',
        region,
        stageLevel: level,
        title: `${def.code} ${def.title}${isFree ? '（自由练习）' : ''}`,
        questions,
        currentIndex: 0,
        answers: {},
        finished: false,
        startedAt: Date.now(),
      });
    },
    [launchProgressiveSession],
  );

  const handleStartProgressiveDueReview = useCallback(
    (region: LearningRegionId) => {
      const dueIds = getDueProgressiveQuestionIds(progressiveSrsQueue, region);
      if (dueIds.length === 0) return;
      const questions = buildProgressiveDeck({
        mode: 'due_review',
        region,
        dueQuestionIds: dueIds,
        limit: Math.min(dueIds.length, 20),
      });
      launchProgressiveSession({
        sessionId: `PS-DUE-${Date.now()}`,
        mode: 'due_review',
        region,
        stageLevel: null,
        title: `今日待复习错题（${questions.length}题）`,
        questions,
        currentIndex: 0,
        answers: {},
        finished: false,
        startedAt: Date.now(),
      });
    },
    [progressiveSrsQueue, launchProgressiveSession],
  );

  const handleStartProgressiveStructureDrill = useCallback(
    (region: LearningRegionId, structureAssetId: string) => {
      const asset = LUMBAR_GLUTEAL_STRUCTURES.find((a) => a.id === structureAssetId);
      const questions = buildProgressiveDeck({
        mode: 'structure',
        region,
        structureAssetId,
        limit: 10,
      });
      if (questions.length === 0) return;
      launchProgressiveSession({
        sessionId: `PS-STR-${Date.now()}`,
        mode: 'structure',
        region,
        stageLevel: null,
        structureAssetId,
        title: `${asset?.name ?? structureAssetId} · 单结构定向（${questions.length}题）`,
        questions,
        currentIndex: 0,
        answers: {},
        finished: false,
        startedAt: Date.now(),
      });
    },
    [launchProgressiveSession],
  );

  const handleSelectProgressiveAnswer = useCallback(
    (questionId: string, pickedKey: AnswerKey) => {
      setProgressiveSession((prev) => {
        if (!prev || prev.answers[questionId]) return prev;
        const q = prev.questions.find((item) => item.id === questionId);
        if (!q) return prev;
        const isCorrect = pickedKey === q.correctKey;

        if (!isCorrect) {
          setProgressiveSrsQueue((rq) => recordWrongAnswerToSrs(rq, q));
        }

        return {
          ...prev,
          answers: {
            ...prev.answers,
            [questionId]: {
              pickedKey,
              isCorrect,
              answeredAt: Date.now(),
            },
          },
        };
      });
    },
    [],
  );

  const handleRateProgressiveMastery = useCallback(
    (questionId: string, rating: MasteryRating) => {
      setProgressiveSession((prev) => {
        if (!prev || !prev.answers[questionId]) return prev;
        const q = prev.questions.find((item) => item.id === questionId);
        if (!q) return prev;

        setProgressiveSrsQueue((rq) => ({
          ...rq,
          [questionId]: scheduleProgressiveSrs(rq[questionId], q, rating),
        }));

        return {
          ...prev,
          answers: {
            ...prev.answers,
            [questionId]: {
              ...prev.answers[questionId],
              masteryRating: rating,
            },
          },
        };
      });
    },
    [],
  );

  const handleProgressiveFinish = useCallback(() => {
    setProgressiveSession((prev) => {
      if (!prev) return prev;
      const total = prev.questions.length;
      const correctCount = Object.values(prev.answers).filter((a) => a.isCorrect).length;
      let newlyUnlockedLevel: StageLevel | null = null;

      if (prev.mode === 'stage' && prev.stageLevel !== null) {
        const key = makeStageProgressKey(prev.region, prev.stageLevel);
        const evalRes = evaluateProgressiveStageCompletion({
          region: prev.region,
          stageLevel: prev.stageLevel,
          totalQuestions: total,
          correctCount,
          existingProgress: progressiveProgress[key],
        });
        setProgressiveProgress((map) => ({
          ...map,
          [key]: evalRes.updatedRecord,
        }));
        if (evalRes.newlyPassed && evalRes.nextUnlockedLevel) {
          newlyUnlockedLevel = evalRes.nextUnlockedLevel;
        }
      }

      return {
        ...prev,
        finished: true,
        newlyUnlockedLevel,
      };
    });
  }, [progressiveProgress]);

  const handleProgressiveRestart = useCallback(() => {
    setProgressiveSession((prev) => {
      if (!prev) return prev;
      const freshDeck = buildProgressiveDeck({
        mode: prev.mode,
        region: prev.region,
        stageLevel: prev.stageLevel ?? undefined,
        structureAssetId: prev.structureAssetId,
        dueQuestionIds:
          prev.mode === 'due_review'
            ? getDueProgressiveQuestionIds(progressiveSrsQueue, prev.region)
            : undefined,
        limit: prev.questions.length,
      });
      return {
        ...prev,
        sessionId: `PS-RE-${Date.now()}`,
        questions: freshDeck.length > 0 ? freshDeck : prev.questions,
        currentIndex: 0,
        answers: {},
        finished: false,
        newlyUnlockedLevel: null,
        startedAt: Date.now(),
      };
    });
  }, [progressiveSrsQueue]);

  const handleProgressiveInspectIn3D = useCallback(
    (payload: { structureKey: string; nerveId?: string; landmarkId?: string }) => {
      setProgressiveSession(null);
      setActiveWorkbench('anatomy-imaging');
      setAnatomySubTab('structures');
      setViewerMode('related');
      handleSelectStructure(payload.structureKey);
      if (window.innerWidth < 768) {
        setMobileDrawer('right');
      }
    },
    [handleSelectStructure],
  );

  const handleResetQuizVisual = useCallback(() => {
    if (showProgressive2DStage) {
      setQuiz2DResetNonce((n) => n + 1);
    } else if (currentProgressiveQuestion) {
      setSkinOpacity(0);
      setVisibility((prev) => ({ ...prev, skin: false }));
      triggerCamera(currentProgressiveQuestion.recommendedView);
      triggerFocus({ structureKey: currentProgressiveQuestion.structureKey });
    } else {
      triggerCamera('reset');
    }
  }, [showProgressive2DStage, currentProgressiveQuestion, triggerCamera, triggerFocus]);

  // --- Quiz & Specialized Exam Launchers ---
  const launchQuizSession = useCallback(
    (session: QuizSessionState, chapterId: number | null) => {
      if (session.questions.length === 0) return;
      setActiveWorkbench('learning-ai');
      setLearningSubTab('quiz-hub');
      setIsPinMode(false);
      setPinDraft(null);
      setProgressiveSession(null);
      setBlindSession(null);
      setFourDSession(null);
      setActiveChapterId(chapterId);
      setQuizSession(session);
      setRightOpenDesktop(true);
      if (window.innerWidth < 768) setMobileDrawer('right');
    },
    [],
  );

  const handleStartTcmQuiz = useCallback(() => {
    launchQuizSession(
      {
        mode: 'random',
        title: `中医经络与局部安全考核 (${TCM_MERIDIAN_QUIZ_QUESTIONS.length}题)`,
        questions: TCM_MERIDIAN_QUIZ_QUESTIONS,
        currentIndex: 0,
        answers: {},
        finished: false,
      },
      null,
    );
  }, [launchQuizSession]);

  const handleStartFuQuiz = useCallback(() => {
    launchQuizSession(
      {
        mode: 'random',
        title: `浮针医学专项考核 (${FU_QUIZ_QUESTIONS.length}题)`,
        questions: FU_QUIZ_QUESTIONS,
        currentIndex: 0,
        answers: {},
        finished: false,
      },
      null,
    );
  }, [launchQuizSession]);

  const handleStartApprovedAiQuiz = useCallback(() => {
    const approvedQuestions: QuizQuestion[] = aiDrafts
      .filter((d) => d.status === 'approved')
      .map((d) => ({
        id: d.id,
        chapter_id: 4,
        question_type: 'clinical_diff',
        structure_key: d.payload.structure_key,
        stem: `【已审自建】${d.payload.stem}`,
        options: d.payload.options,
        correct_key: d.payload.correct_key,
        explanation: `${d.payload.explanation}（来源：${d.sourceReference}）`,
        difficulty: 2,
      }));
    if (approvedQuestions.length === 0) return;
    launchQuizSession(
      {
        mode: 'random',
        title: `已审核 AI 自建题库 (${approvedQuestions.length}题)`,
        questions: approvedQuestions,
        currentIndex: 0,
        answers: {},
        finished: false,
      },
      null,
    );
  }, [aiDrafts, launchQuizSession]);

  const handleStartChapter = useCallback(
    (chapterId: number, title: string) => {
      const questions = buildQuizDeck({ mode: 'chapter', chapterId });
      launchQuizSession(
        { mode: 'chapter', title, questions, currentIndex: 0, answers: {}, finished: false },
        chapterId,
      );
    },
    [launchQuizSession],
  );

  const handleStartRandomExam = useCallback(
    (limit: number, typeFilter: QuizQuestionType | 'all') => {
      const questions = buildQuizDeck({ mode: 'random', limit, typeFilter });
      launchQuizSession(
        {
          mode: 'random',
          title: `跨章节随机临床考察 (${questions.length}题)`,
          questions,
          currentIndex: 0,
          answers: {},
          finished: false,
        },
        null,
      );
    },
    [launchQuizSession],
  );

  const handleStartMuscleTest = useCallback(
    (variant: 'muscle_3d' | 'muscle_2d', limit: number) => {
      const questions = buildQuizDeck({ mode: variant, limit });
      launchQuizSession(
        {
          mode: variant,
          title:
            variant === 'muscle_3d'
              ? `3D 实时反查识肌 (${questions.length}题)`
              : `2D 牵涉痛图谱识肌 (${questions.length}题)`,
          questions,
          currentIndex: 0,
          answers: {},
          finished: false,
        },
        null,
      );
    },
    [launchQuizSession],
  );

  const handleStartMistakesReview = useCallback(() => {
    const questions = buildQuizDeck({
      mode: 'mistakes',
      wrongIds: quizStats.wrongQuestionIds,
    });
    if (questions.length === 0) return;
    launchQuizSession(
      {
        mode: 'mistakes',
        title: `错题复盘专项 (${questions.length}题)`,
        questions,
        currentIndex: 0,
        answers: {},
        finished: false,
      },
      null,
    );
  }, [quizStats.wrongQuestionIds, launchQuizSession]);

  const handleStartDueReview = useCallback(() => {
    const dueIds = getDueReviewQuestionIds(reviewQueue);
    const idSet = new Set(dueIds);
    const pool = [...ALL_QUIZ_QUESTIONS, ...TCM_MERIDIAN_QUIZ_QUESTIONS, ...FU_QUIZ_QUESTIONS];
    const questions = pool.filter((q) => idSet.has(q.id));
    if (questions.length === 0) return;
    launchQuizSession(
      {
        mode: 'mistakes',
        title: `今日间隔重复复习 (${questions.length}题)`,
        questions,
        currentIndex: 0,
        answers: {},
        finished: false,
      },
      null,
    );
  }, [reviewQueue, launchQuizSession]);

  const handleSelectQuizAnswer = useCallback(
    (questionId: string, key: 'A' | 'B' | 'C' | 'D') => {
      setQuizSession((prev) => {
        if (!prev || prev.answers[questionId]) return prev;
        const q = prev.questions.find((item) => item.id === questionId);
        if (!q) return prev;
        const isCorrect = key === q.correct_key;

        setQuizStats((st) => {
          const nextWrong = isCorrect
            ? st.wrongQuestionIds.filter((id) => id !== questionId)
            : st.wrongQuestionIds.includes(questionId)
              ? st.wrongQuestionIds
              : [...st.wrongQuestionIds, questionId];
          return {
            ...st,
            totalAnswered: st.totalAnswered + 1,
            totalCorrect: st.totalCorrect + (isCorrect ? 1 : 0),
            wrongQuestionIds: nextWrong,
          };
        });

        if (!isCorrect) {
          setReviewQueue((rq) => ensureQuestionInReviewQueue(rq, questionId));
        }

        return { ...prev, answers: { ...prev.answers, [questionId]: key } };
      });
    },
    [],
  );

  const handleRateReview = useCallback((questionId: string, rating: ReviewRating) => {
    setReviewQueue((prev) => ({
      ...prev,
      [questionId]: scheduleNextReview(prev[questionId], questionId, rating),
    }));
  }, []);

  const handleQuizFinish = useCallback(() => {
    setQuizSession((prev) => {
      if (!prev) return prev;
      if (prev.mode === 'chapter' && activeChapterId !== null) {
        const result = evaluateQuizSession(prev.questions, prev.answers);
        if (result.accuracyPct >= 60) {
          setQuizStats((st) =>
            st.completedChapterIds.includes(activeChapterId)
              ? st
              : { ...st, completedChapterIds: [...st.completedChapterIds, activeChapterId] },
          );
        }
      }
      return { ...prev, finished: true };
    });
  }, [activeChapterId]);

  const handleStartBlind3D = useCallback(() => {
    setActiveWorkbench('learning-ai');
    setLearningSubTab('quiz-hub');
    setIsPinMode(false);
    setQuizSession(null);
    setFourDSession(null);
    setSelected(null);
    setBlindSession({
      challenges: BLIND_3D_CHALLENGES,
      currentIndex: 0,
      results: {},
      finished: false,
    });
    setRightOpenDesktop(true);
    if (window.innerWidth < 768) setMobileDrawer('right');
  }, []);

  const handleBlindPickCoordinate = useCallback(
    (clickedPos: Vec3Obj) => {
      setBlindSession((prev) => {
        if (!prev || prev.finished) return prev;
        const challenge = prev.challenges[prev.currentIndex];
        if (!challenge || prev.results[challenge.id]) return prev;
        const evaluation = evaluateBlind3DPick(challenge, clickedPos, sex);
        return { ...prev, results: { ...prev.results, [challenge.id]: evaluation } };
      });
    },
    [sex],
  );

  const handleStartFourDQuiz = useCallback(() => {
    setActiveWorkbench('learning-ai');
    setLearningSubTab('quiz-hub');
    setIsPinMode(false);
    setQuizSession(null);
    setBlindSession(null);
    setSelected(null);
    setFourDSession({
      questions: FOUR_D_MULTI_QUESTIONS,
      currentIndex: 0,
      answers: {},
      finished: false,
    });
    setRightOpenDesktop(true);
    if (window.innerWidth < 768) setMobileDrawer('right');
  }, []);

  const handleTogglePinMode = useCallback(() => {
    setIsPinMode((prev) => {
      const next = !prev;
      if (next) {
        clearTrainingRunners();
        setRightOpenDesktop(true);
      } else {
        setPinDraft(null);
      }
      return next;
    });
  }, [clearTrainingRunners]);

  const handleSaveCustomPoint = useCallback(
    (record: ClinicalPointRecord) => {
      setCustomPoints((prev) => [record, ...prev]);
      setPinDraft(null);
      setIsPinMode(false);
      setSelected({ kind: 'point', id: record.id });
      triggerFocus({ position: record.position });
    },
    [triggerFocus],
  );

  const handleExportPoints = useCallback((pointsToExport: ClinicalPointRecord[]) => {
    const json = serializePointsForExport(pointsToExport);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `anatomy3d-v3-points-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, []);

  const activePointId =
    !is3DQuizActive && !blindSession && selected?.kind === 'point' ? selected.id : null;
  const activeNerveId = selected?.kind === 'nerve' ? selected.id : null;
  const activeLandmarkId = selected?.kind === 'landmark' ? selected.id : null;
  const activeChainId = selected?.kind === 'chain' ? selected.id : null;
  const hasHiddenOrIsolated = viewerMode !== 'standard' || hiddenKeys.length > 0;
  const isTrainingActive = Boolean(
    progressiveSession || quizSession || blindSession || fourDSession,
  );

  const renderLeftPanel = (isMobile: boolean) => (
    <WorkspaceSidebar
      activeWorkbench={activeWorkbench}
      anatomySubTab={anatomySubTab}
      onChangeAnatomySubTab={setAnatomySubTab}
      painExamSubTab={painExamSubTab}
      onChangePainExamSubTab={setPainExamSubTab}
      diagSubTab={diagSubTab}
      onChangeDiagSubTab={(tab) => {
        setDiagSubTab(tab);
        setSelected(null);
      }}
      fuSubView={fuSubView}
      onChangeFuSubView={(v) => {
        setFuSubView(v);
        setSelected(null);
      }}
      learningSubTab={learningSubTab}
      onChangeLearningSubTab={(tab) => {
        setLearningSubTab(tab);
        if (tab === 'ai-studio' || tab === 'progressive') {
          clearTrainingRunners();
          setSelected(null);
          setRightOpenDesktop(true);
        }
      }}
      tcmCategory={tcmCategory}
      onChangeTcmCategory={setTcmCategory}
      structures={structuresForSex}
      allPoints={allPoints}
      customPoints={customPoints}
      visibility={visibility}
      onToggleSystem={handleToggleSystem}
      hiddenKeys={hiddenKeys}
      onToggleHideStructure={(key) =>
        setHiddenKeys((prev) =>
          prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
        )
      }
      selected={selected}
      activeMeridianId={activeMeridianId}
      showReferredPain={showReferredPain}
      onToggleReferredPain={() => setShowReferredPain((v) => !v)}
      tcmDeepXrayActive={tcmDeepXrayActive}
      onToggleTcmDeepXray={handleToggleTcmDeepXray}
      onInspectLumbarQLRelated={handleInspectLumbarQLRelated}
      paintedPainZones={paintedPainZones}
      onTogglePainZone={handleTogglePainZone}
      onClearPainZones={() => setPaintedPainZones([])}
      activeCaseId={activeCaseId}
      onSelectCase={handleSelectCase}
      personalDiagCases={personalDiagCases}
      onDeletePersonalDiagCase={(id) =>
        setPersonalDiagCases((prev) => prev.filter((n) => n.id !== id))
      }
      m11Cases={m11Cases}
      activeM11CaseId={activeM11Case.id}
      onSelectM11Case={(id) => {
        setActiveM11CaseId(id);
        setSelected(null);
        setRightOpenDesktop(true);
      }}
      onCreateM11Case={handleCreateM11Case}
      m11View={m11View}
      onChangeM11View={(v) => {
        setM11View(v);
        setSelected(null);
        setRightOpenDesktop(true);
      }}
      clinicianRole={clinicianRole}
      selectedFuMuscleId={selectedFuMuscleId}
      onSelectFuMuscle={handleSelectFuMuscle}
      selectedFuCaseId={selectedFuCaseId}
      onSelectFuCase={handleSelectFuCase}
      fuCases={fuCases}
      progressiveRegion={progressiveRegion}
      onSelectProgressiveRegion={(reg) => {
        setProgressiveRegion(reg);
        setProgressiveSession(null);
        setSelected(null);
        setRightOpenDesktop(true);
      }}
      progressiveProgress={progressiveProgress}
      progressiveSrsQueue={progressiveSrsQueue}
      progressiveFreeMode={progressiveFreeMode}
      onToggleProgressiveFreeMode={() => setProgressiveFreeMode((v) => !v)}
      onStartProgressiveDueReview={handleStartProgressiveDueReview}
      onStartProgressiveStructureDrill={handleStartProgressiveStructureDrill}
      quizStats={quizStats}
      reviewQueue={reviewQueue}
      unlockedAllPreview={unlockedAllPreview}
      onToggleUnlockPreview={() => setUnlockedAllPreview((v) => !v)}
      aiDrafts={aiDrafts}
      onStartChapter={handleStartChapter}
      onStartRandomExam={handleStartRandomExam}
      onStartMuscleTest={handleStartMuscleTest}
      onStartDueReview={handleStartDueReview}
      onStartMistakesReview={handleStartMistakesReview}
      onStartBlind3D={handleStartBlind3D}
      onStartFourDQuiz={handleStartFourDQuiz}
      onStartTcmQuiz={handleStartTcmQuiz}
      onStartFuQuiz={handleStartFuQuiz}
      onStartApprovedAiQuiz={handleStartApprovedAiQuiz}
      onSelectStructure={handleSelectStructure}
      onSelectPoint={handleSelectPoint}
      onSelectMeridian={handleSelectMeridian}
      onSelectDisease={handleSelectDisease}
      onSelectNerve={handleSelectNerve}
      onSelectLandmark={handleSelectLandmark}
      onSelectChain={handleSelectChain}
      onSelectMotion={handleSelectMotion}
      onSelectExam={handleSelectExam}
      onSelectImaging={handleSelectImaging}
      onDeleteCustomPoint={(id) => {
        setCustomPoints((prev) => prev.filter((p) => p.id !== id));
        setSelected((curr) => (curr?.kind === 'point' && curr.id === id ? null : curr));
      }}
      onExportCustomPoints={() => handleExportPoints(customPoints)}
      onCloseMobile={isMobile ? () => setMobileDrawer('none') : undefined}
      onCollapseDesktop={!isMobile ? () => setLeftOpenDesktop(false) : undefined}
    />
  );

  const renderRightPanel = (isMobile: boolean) => (
    <RightPanel
      activeWorkbench={activeWorkbench}
      painExamSubTab={painExamSubTab}
      diagSubTab={diagSubTab}
      fuSubView={fuSubView}
      learningSubTab={learningSubTab}
      viewerMode={viewerMode}
      onChangeViewerMode={setViewerMode}
      selected={selected}
      allPoints={allPoints}
      hiddenKeys={hiddenKeys}
      eastWestOverlayActive={eastWestOverlayActive}
      onToggleEastWestOverlay={() => setEastWestOverlayActive((v) => !v)}
      tcmDeepXrayActive={tcmDeepXrayActive}
      onToggleTcmDeepXray={handleToggleTcmDeepXray}
      onInspectLumbarQLRelated={handleInspectLumbarQLRelated}
      paintedPainZones={paintedPainZones}
      isPinMode={isPinMode}
      pinDraft={pinDraft}
      customPointCount={customPoints.length}
      lumbarSymptoms={lumbarSymptoms}
      onToggleLumbarSymptom={(id) =>
        setLumbarSymptoms((prev) =>
          prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
        )
      }
      lumbarExams={lumbarExams}
      onSetLumbarExam={(id, st) =>
        setLumbarExams((prev) => ({ ...prev, [id]: st }))
      }
      onResetLumbarWorkflow={() => {
        setLumbarSymptoms([]);
        setLumbarExams({});
      }}
      onSavePersonalDiagCase={(note) =>
        setPersonalDiagCases((prev) => [note, ...prev])
      }
      personalDiagCaseCount={personalDiagCases.length}
      activeM11Case={activeM11Case}
      m11Rules={m11Rules}
      m11View={m11View}
      onChangeM11View={setM11View}
      clinicianRole={clinicianRole}
      onChangeRole={setClinicianRole}
      onToggleM11Rule={handleToggleM11Rule}
      onUpdateActiveM11Case={handleUpdateActiveM11Case}
      onJumpToFuFromM11={handleJumpToFuFromM11}
      selectedFuMuscleId={selectedFuMuscleId}
      onSelectFuMuscle={handleSelectFuMuscle}
      selectedFuCaseId={selectedFuCaseId}
      onSelectFuCase={handleSelectFuCase}
      fuCases={fuCases}
      fuOutcomes={fuOutcomes}
      onAddFuOutcome={(entry) => setFuOutcomes((prev) => [entry, ...prev])}
      onAddFuCase={(record) => setFuCases((prev) => [record, ...prev])}
      onStartFuQuiz={handleStartFuQuiz}
      progressiveRegion={progressiveRegion}
      onSelectProgressiveRegion={(reg) => {
        setProgressiveRegion(reg);
        setProgressiveSession(null);
        setSelected(null);
      }}
      progressiveProgress={progressiveProgress}
      progressiveSrsQueue={progressiveSrsQueue}
      progressiveFreeMode={progressiveFreeMode}
      onToggleProgressiveFreeMode={() => setProgressiveFreeMode((v) => !v)}
      progressiveSession={progressiveSession}
      onStartProgressiveStage={handleStartProgressiveStage}
      onStartProgressiveDueReview={handleStartProgressiveDueReview}
      onStartProgressiveStructureDrill={handleStartProgressiveStructureDrill}
      onSelectProgressiveAnswer={handleSelectProgressiveAnswer}
      onRateProgressiveMastery={handleRateProgressiveMastery}
      onProgressivePrev={() =>
        setProgressiveSession((prev) =>
          prev && prev.currentIndex > 0
            ? { ...prev, currentIndex: prev.currentIndex - 1 }
            : prev,
        )
      }
      onProgressiveNext={() =>
        setProgressiveSession((prev) =>
          prev && prev.currentIndex < prev.questions.length - 1
            ? { ...prev, currentIndex: prev.currentIndex + 1 }
            : prev,
        )
      }
      onProgressiveFinish={handleProgressiveFinish}
      onProgressiveRestart={handleProgressiveRestart}
      onProgressiveExit={() => setProgressiveSession(null)}
      onProgressiveInspectIn3D={handleProgressiveInspectIn3D}
      aiDrafts={aiDrafts}
      onAddAiDraft={(draft) => setAiDrafts((prev) => [draft, ...prev])}
      onUpdateAiDraftStatus={(
        id: string,
        status: AiDraftItem['status'],
        updates?: { knowledgeType?: KnowledgeType; sourceReference?: string },
      ) =>
        setAiDrafts((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, status, ...(updates ?? {}) } : item,
          ),
        )
      }
      onDeleteAiDraft={(id) =>
        setAiDrafts((prev) => prev.filter((d) => d.id !== id))
      }
      onStartApprovedAiQuiz={handleStartApprovedAiQuiz}
      activeCaseId={activeCaseId}
      onSelectCase={handleSelectCase}
      quizSession={quizSession}
      reviewQueue={reviewQueue}
      onRateReview={handleRateReview}
      onSelectQuizAnswer={handleSelectQuizAnswer}
      onQuizPrev={() =>
        setQuizSession((prev) =>
          prev && prev.currentIndex > 0
            ? { ...prev, currentIndex: prev.currentIndex - 1 }
            : prev,
        )
      }
      onQuizNext={() =>
        setQuizSession((prev) =>
          prev && prev.currentIndex < prev.questions.length - 1
            ? { ...prev, currentIndex: prev.currentIndex + 1 }
            : prev,
        )
      }
      onQuizFinish={handleQuizFinish}
      onQuizRestart={() =>
        setQuizSession((prev) =>
          prev ? { ...prev, currentIndex: 0, answers: {}, finished: false } : prev,
        )
      }
      onQuizExit={() => {
        setQuizSession(null);
        setActiveChapterId(null);
      }}
      blindSession={blindSession}
      onBlindNext={() =>
        setBlindSession((prev) =>
          prev && prev.currentIndex < prev.challenges.length - 1
            ? { ...prev, currentIndex: prev.currentIndex + 1 }
            : prev,
        )
      }
      onBlindFinish={() =>
        setBlindSession((prev) => (prev ? { ...prev, finished: true } : prev))
      }
      onBlindRestart={() =>
        setBlindSession((prev) =>
          prev ? { ...prev, currentIndex: 0, results: {}, finished: false } : prev,
        )
      }
      onBlindExit={() => setBlindSession(null)}
      fourDSession={fourDSession}
      onSelectFourDAnswer={(qid, key) =>
        setFourDSession((prev) =>
          prev && !prev.answers[qid]
            ? { ...prev, answers: { ...prev.answers, [qid]: key } }
            : prev,
        )
      }
      onFourDPrev={() =>
        setFourDSession((prev) =>
          prev && prev.currentIndex > 0
            ? { ...prev, currentIndex: prev.currentIndex - 1 }
            : prev,
        )
      }
      onFourDNext={() =>
        setFourDSession((prev) =>
          prev && prev.currentIndex < prev.questions.length - 1
            ? { ...prev, currentIndex: prev.currentIndex + 1 }
            : prev,
        )
      }
      onFourDFinish={() =>
        setFourDSession((prev) => (prev ? { ...prev, finished: true } : prev))
      }
      onFourDRestart={() =>
        setFourDSession((prev) =>
          prev ? { ...prev, currentIndex: 0, answers: {}, finished: false } : prev,
        )
      }
      onFourDExit={() => setFourDSession(null)}
      onToggleHideStructure={(key) =>
        setHiddenKeys((prev) =>
          prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
        )
      }
      onFocusStructure={(key) => triggerFocus({ structureKey: key })}
      onFocusPosition={(pos) => triggerFocus({ position: pos })}
      onSelectStructure={handleSelectStructure}
      onSelectPoint={handleSelectPoint}
      onSelectDisease={handleSelectDisease}
      onSelectNerve={handleSelectNerve}
      onSelectLandmark={handleSelectLandmark}
      onSelectChain={handleSelectChain}
      onSelectMotion={handleSelectMotion}
      onSelectExam={handleSelectExam}
      onSelectImaging={handleSelectImaging}
      onOpenWorkbenchDemo={(wb) => {
        handleSelectWorkbench(wb);
        setRightOpenDesktop(true);
      }}
      onSaveCustomPoint={handleSaveCustomPoint}
      onCancelPinDraft={() => setPinDraft(null)}
      onExportAllPoints={() => handleExportPoints(allPoints)}
      onCloseMobile={isMobile ? () => setMobileDrawer('none') : undefined}
      onCollapseDesktop={!isMobile ? () => setRightOpenDesktop(false) : undefined}
    />
  );

  const currentProgressiveStructureLabel = useMemo(() => {
    if (!currentProgressiveQuestion) return '';
    const asset = LUMBAR_GLUTEAL_STRUCTURES.find(
      (s) => s.id === currentProgressiveQuestion.structureAssetId,
    );
    return (
      asset?.name ??
      CLINICAL_PROFILE_BY_KEY[currentProgressiveQuestion.structureKey]?.zhName ??
      currentProgressiveQuestion.structureKey
    );
  }, [currentProgressiveQuestion]);

  return (
    <div
      data-layout-mode={isImmersiveProgressiveQuiz ? 'immersive-quiz' : 'workspace'}
      className="h-screen w-screen flex flex-col overflow-hidden bg-[#0B1018] text-slate-100"
    >
      {/* Top Bar: 52px Immersive Quiz Header during active progressive quiz; standard TopNavigation otherwise */}
      {isImmersiveProgressiveQuiz && progressiveSession ? (
        <ImmersiveQuizHeader
          title={progressiveSession.title}
          currentIndex={progressiveSession.currentIndex}
          totalCount={progressiveSession.questions.length}
          answeredCount={Object.keys(progressiveSession.answers).length}
          finished={progressiveSession.finished}
          freePracticeMode={progressiveFreeMode}
          onToggleFreePracticeMode={() => setProgressiveFreeMode((v) => !v)}
          onExit={() => setProgressiveSession(null)}
          helpOpen={quizHelpOpen}
          onToggleHelp={() => {
            setQuizAboutOpen(false);
            setQuizHelpOpen((v) => !v);
          }}
          aboutOpen={quizAboutOpen}
          onToggleAbout={() => {
            setQuizHelpOpen(false);
            setQuizAboutOpen((v) => !v);
          }}
        />
      ) : (
        <TopNavigation
          activeWorkbench={activeWorkbench}
          onSelectWorkbench={handleSelectWorkbench}
          isPinMode={isPinMode}
          onTogglePinMode={handleTogglePinMode}
          onOpenMobileNav={() => setMobileDrawer('left')}
        />
      )}

      {/* Mobile Segmented Switcher in Immersive Quiz Mode (zero cramping at 390px) */}
      {isImmersiveProgressiveQuiz && progressiveSession && !progressiveSession.finished && (
        <div
          role="tablist"
          aria-label="移动端答题与观察区切换"
          className="md:hidden shrink-0 grid grid-cols-2 bg-[#0C121D] border-b border-slate-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobileQuizPane === 'quiz'}
            onClick={() => setMobileQuizPane('quiz')}
            className={`py-2 text-xs font-medium transition-colors border-b-2 ${
              mobileQuizPane === 'quiz'
                ? 'text-cyan-300 border-cyan-400 bg-slate-800/40'
                : 'text-slate-400 border-transparent'
            }`}
          >
            答题与解析
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileQuizPane === 'visual'}
            onClick={() => setMobileQuizPane('visual')}
            className={`py-2 text-xs font-medium transition-colors border-b-2 ${
              mobileQuizPane === 'visual'
                ? 'text-cyan-300 border-cyan-400 bg-slate-800/40'
                : 'text-slate-400 border-transparent'
            }`}
          >
            {showProgressive2DStage ? '观察 2D 图谱' : '观察 3D 模型'}
          </button>
        </div>
      )}

      <main className="flex-1 flex min-h-0 relative overflow-hidden">
        {/* Desktop Left Sidebar (HIDDEN in Immersive Quiz Mode to double visual space & prevent spoilers) */}
        {!isImmersiveProgressiveQuiz && leftOpenDesktop && (
          <div className="hidden md:flex h-full shrink-0">{renderLeftPanel(false)}</div>
        )}

        {/* Center / Left Visual Observation Stage (58% width on desktop in immersive quiz mode; keeps WebGL mounted!) */}
        <section
          aria-label="三维人体解剖与临床定位交互视口"
          className={
            isImmersiveProgressiveQuiz
              ? `${
                  mobileQuizPane === 'visual' ? 'flex' : 'hidden md:flex'
                } flex-col flex-1 md:flex-none md:w-[58%] min-w-0 h-full relative`
              : 'flex-1 min-w-0 h-full relative'
          }
        >
          <AnatomyViewer
            sex={sex}
            visibility={visibility}
            skinOpacity={skinOpacity}
            selected={selected}
            isolatedKey={isolatedKey}
            xrayIsolate={viewerMode === 'single'}
            hiddenKeys={hiddenKeys}
            highlightedStructureKeys={highlightedStructureKeys}
            visiblePoints={visiblePoints}
            visibleMeridians={visibleMeridians}
            activeMeridianId={activeMeridianId}
            activePointId={activePointId}
            showReferredPain={showReferredPain}
            isPinMode={isPinMode}
            pinDraft={pinDraft}
            viewerMode={viewerMode}
            visibleNerves={visibleNerves}
            activeNerveId={activeNerveId}
            visibleLandmarks={visibleLandmarks}
            activeLandmarkId={activeLandmarkId}
            visibleChains={visibleChains}
            activeChainId={activeChainId}
            quizMode={is3DQuizActive}
            quizTargetMeshKey={quizTargetMeshKey}
            quizReveal={quizReveal}
            quizRevealLabel={quizRevealLabel}
            blindTestMode={Boolean(currentBlindChallenge)}
            blindEvaluation={currentBlindEvaluation}
            visibleFuMarkers={visibleFuMarkers}
            activeFuMuscleId={selectedFuMuscleId}
            onSelectFuMuscle={handleSelectFuMuscle}
            captureCameraNonce={captureCameraNonce}
            onCaptureCameraView={handleCaptureCameraView}
            customCameraRestore={customCameraRestore}
            cameraCommand={cameraCommand}
            focusTarget={focusTarget}
            onSelectStructure={handleSelectStructure}
            onSelectPoint={handleSelectPoint}
            onSelectNerve={handleSelectNerve}
            onSelectLandmark={handleSelectLandmark}
            onPickCoordinate={(draft) => {
              setPinDraft(draft);
              setRightOpenDesktop(true);
              setMobileDrawer('right');
            }}
            onBlindPickCoordinate={handleBlindPickCoordinate}
            debugPickerActive={debugModeEnabled && debugPickerActive}
            debugPickMarker={debugModeEnabled ? debugPickMarker : null}
            onDebugPickSurface={(pick) => setDebugPickMarker(pick)}
            onMeshCatalogReady={(_loadedSex, items) => setMeshCatalog(items)}
          />

          {/* Interactive Full-Pane 2D Stage Overlay for 2D Anatomy / Referred Pain Questions */}
          {showProgressive2DStage && currentProgressiveQuestion && (
            <Interactive2DStageCanvas
              visualType={currentProgressiveQuestion.visualType}
              diagramId={currentProgressiveQuestion.visualDiagramId}
              revealed={Boolean(progressiveSession?.answers[currentProgressiveQuestion.id])}
              structureLabel={currentProgressiveStructureLabel}
              resetNonce={quiz2DResetNonce}
              onSwitchTo3D={() => setQuizForce3DView(true)}
            />
          )}

          {/* Return-to-2D Toggle when user switched a 2D question into 3D comparison mode */}
          {isImmersiveProgressiveQuiz &&
            isProgressive2DQuestion &&
            quizForce3DView &&
            !progressiveSession?.finished && (
              <div className="absolute top-3.5 right-3.5 z-20">
                <button
                  type="button"
                  onClick={() => setQuizForce3DView(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#111927] hover:bg-slate-800 border border-cyan-500/45 text-xs font-medium text-cyan-200 transition-colors whitespace-nowrap shadow-md"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
                  <span>返回 2D 图示</span>
                </button>
              </div>
            )}

          {/* Normal Mode Desktop Reopen Panel Buttons */}
          {!isImmersiveProgressiveQuiz && !leftOpenDesktop && (
            <button
              type="button"
              onClick={() => setLeftOpenDesktop(true)}
              aria-label="展开左侧目录"
              className="hidden md:inline-flex items-center gap-1.5 absolute top-3 left-3 z-20 px-2.5 py-1.5 rounded-md bg-[#111927] border border-slate-700/80 text-xs text-slate-300 hover:text-white whitespace-nowrap"
            >
              <PanelLeftOpen className="w-4 h-4" />
              <span>目录</span>
            </button>
          )}

          {!isImmersiveProgressiveQuiz && !rightOpenDesktop && (
            <button
              type="button"
              onClick={() => setRightOpenDesktop(true)}
              aria-label="展开右侧面板"
              className="hidden md:inline-flex items-center gap-1.5 absolute top-3 right-3 z-20 px-2.5 py-1.5 rounded-md bg-[#111927] border border-slate-700/80 text-xs text-slate-300 hover:text-white whitespace-nowrap"
            >
              <PanelRightOpen className="w-4 h-4" />
              <span>{isTrainingActive ? '考核' : '详情'}</span>
            </button>
          )}

          {/* Normal Mode Mobile Floating Knowledge Drawer Trigger */}
          {!isImmersiveProgressiveQuiz && (
            <button
              type="button"
              onClick={() => setMobileDrawer('right')}
              aria-label={isTrainingActive ? '打开考核面板' : '打开临床详情'}
              className="md:hidden inline-flex items-center gap-1.5 absolute top-3 right-3 z-20 px-3 py-2 rounded-md bg-[#111927] border border-slate-700/80 text-xs font-medium text-slate-100 whitespace-nowrap"
            >
              {isTrainingActive ? (
                <>
                  <ClipboardCheck className="w-3.5 h-3.5 text-cyan-400" />
                  <span>考核面板</span>
                </>
              ) : (
                <>
                  <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
                  <span>临床详情</span>
                </>
              )}
            </button>
          )}

          {/* Bottom 3D Controls: Compact Single-Row Capsule in Quiz Mode (hidden when 2D overlay is active), Full Dock otherwise */}
          {!showProgressive2DStage && (
            <BottomControls
              sex={sex}
              onChangeSex={setSex}
              activePreset={activePreset}
              onApplyPreset={handleApplyPreset}
              viewerMode={viewerMode}
              onChangeViewerMode={setViewerMode}
              skinOpacity={skinOpacity}
              onChangeSkinOpacity={handleChangeSkinOpacity}
              onCameraPreset={triggerCamera}
              savedViews={savedViews}
              onSaveCurrentView={() => setCaptureCameraNonce((n) => n + 1)}
              onRestoreSavedView={handleRestoreSavedView}
              onDeleteSavedView={(id) =>
                setSavedViews((prev) => prev.filter((v) => v.id !== id))
              }
              hasHiddenOrIsolated={hasHiddenOrIsolated}
              onRestoreAll={() => {
                setViewerMode('standard');
                setHiddenKeys([]);
              }}
              quizMinimal={isImmersiveProgressiveQuiz}
              onQuizResetView={handleResetQuizVisual}
            />
          )}
        </section>

        {/* Right Column: Full-Height 42% Immersive Quiz Runner OR Normal RightPanel */}
        {isImmersiveProgressiveQuiz && progressiveSession ? (
          <section
            aria-label="沉浸式答题与解析区"
            className={`${
              mobileQuizPane === 'quiz' || progressiveSession.finished
                ? 'flex'
                : 'hidden md:flex'
            } flex-col flex-1 md:flex-none md:w-[42%] min-w-0 h-full border-l border-slate-800/90 overflow-hidden`}
          >
            <ProgressiveQuizRunner
              session={progressiveSession}
              srsQueue={progressiveSrsQueue}
              freePracticeMode={progressiveFreeMode}
              isModalOpen={quizHelpOpen || quizAboutOpen}
              onSelectAnswer={handleSelectProgressiveAnswer}
              onRateMastery={handleRateProgressiveMastery}
              onPrev={() =>
                setProgressiveSession((prev) =>
                  prev && prev.currentIndex > 0
                    ? { ...prev, currentIndex: prev.currentIndex - 1 }
                    : prev,
                )
              }
              onNext={() =>
                setProgressiveSession((prev) =>
                  prev && prev.currentIndex < prev.questions.length - 1
                    ? { ...prev, currentIndex: prev.currentIndex + 1 }
                    : prev,
                )
              }
              onFinish={handleProgressiveFinish}
              onRestart={handleProgressiveRestart}
              onExit={() => setProgressiveSession(null)}
              onStartNextStage={(nextLevel) =>
                handleStartProgressiveStage(progressiveSession.region, nextLevel, false)
              }
              onInspectIn3D={handleProgressiveInspectIn3D}
              onResetVisual={handleResetQuizVisual}
              onToggleHelp={() => {
                setQuizAboutOpen(false);
                setQuizHelpOpen((v) => !v);
              }}
              onCloseModals={() => {
                setQuizHelpOpen(false);
                setQuizAboutOpen(false);
              }}
            />
          </section>
        ) : (
          rightOpenDesktop && (
            <div className="hidden md:flex h-full shrink-0">{renderRightPanel(false)}</div>
          )
        )}

        {/* Normal Mode Mobile Left Drawer */}
        {!isImmersiveProgressiveQuiz && mobileDrawer === 'left' && (
          <div className="md:hidden fixed inset-0 z-40 flex">
            <div className="w-[86vw] max-w-[330px] h-full shadow-2xl">{renderLeftPanel(true)}</div>
            <button
              type="button"
              aria-label="关闭左侧目录"
              onClick={() => setMobileDrawer('none')}
              className="flex-1 bg-black/60"
            />
          </div>
        )}

        {/* Normal Mode Mobile Right Drawer */}
        {!isImmersiveProgressiveQuiz && mobileDrawer === 'right' && (
          <div className="md:hidden fixed inset-0 z-40 flex justify-end">
            <button
              type="button"
              aria-label="关闭右侧详情"
              onClick={() => setMobileDrawer('none')}
              className="flex-1 bg-black/60"
            />
            <div className="w-[90vw] max-w-[380px] h-full shadow-2xl">{renderRightPanel(true)}</div>
          </div>
        )}

        {/* Developer ?debug=1 Coordinate Picker (strictly hidden on normal URLs) */}
        {debugModeEnabled && (
          <DebugCoordinatePicker
            active={debugPickerActive}
            onToggleActive={() => setDebugPickerActive((v) => !v)}
            lastPick={debugPickMarker}
            meshCatalog={meshCatalog}
            skinVisible={visibility.skin}
            skinOpacity={skinOpacity}
            onToggleSkinSurfaceMode={() => {
              setVisibility((prev) => {
                const nextSkin = !(prev.skin && skinOpacity > 0.2);
                setSkinOpacity(nextSkin ? 0.92 : 0);
                return { ...prev, skin: nextSkin };
              });
            }}
            onFocusTarget={(pos, structureKey) => {
              triggerFocus({ position: pos, structureKey });
            }}
            onClose={() => {
              setDebugModeEnabled(false);
              setDebugPickerActive(false);
            }}
          />
        )}
      </main>
    </div>
  );
}
