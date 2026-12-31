import React, { useEffect, useMemo, useRef } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Box,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {
  LUMBAR_GLUTEAL_STRUCTURES,
  STAGE_DEFINITIONS,
} from '../../data/progressiveLearningData';
import type {
  AnswerKey,
  MasteryRating,
  ProgressiveSessionState,
  ProgressiveSrsItem,
  StageLevel,
} from '../../types/progressiveLearning';
import {
  mapKeyToQuizAction,
  shouldUseTwoColumnOptions,
} from '../../utils/quizLayoutHelpers';

interface ProgressiveQuizRunnerProps {
  session: ProgressiveSessionState;
  srsQueue: Record<string, ProgressiveSrsItem>;
  freePracticeMode: boolean;
  isModalOpen?: boolean;
  onSelectAnswer: (questionId: string, pickedKey: AnswerKey) => void;
  onRateMastery: (questionId: string, rating: MasteryRating) => void;
  onPrev: () => void;
  onNext: () => void;
  onFinish: () => void;
  onRestart: () => void;
  onExit: () => void;
  onStartNextStage?: (nextLevel: StageLevel) => void;
  onInspectIn3D: (payload: {
    structureKey: string;
    nerveId?: string;
    landmarkId?: string;
  }) => void;
  onResetVisual?: () => void;
  onToggleHelp?: () => void;
  onCloseModals?: () => void;
}

const STAGE_TYPE_LABEL: Record<StageLevel, string> = {
  1: 'Lv.1 看图识形',
  2: 'Lv.2 肌肉功能',
  3: 'Lv.3 疼痛反查',
  4: 'Lv.4 神经主线',
  5: 'Lv.5 临床安全红线',
};

const VISUAL_MODE_HINT: Record<string, string> = {
  '3d_mesh': '左侧 3D 模型观察',
  '2d_anatomy': '左侧 2D 解剖图示',
  '2d_pain': '左侧 2D 牵涉痛图谱',
  text_case: '病例推理与 3D 对照',
};

/**
 * 3-Tier Zero-Scroll Immersive Answering & Review Panel:
 * - Tier 1 (shrink-0): Unclipped question type metadata + generous stem text.
 * - Tier 2 (flex-1 overflow-y-auto): Smart 2x2 / 1-col option cards + in-place Mnemonic & Explanation card.
 * - Tier 3 (shrink-0 sticky bottom): Mastery self-rating (忘记/模糊/掌握) + Prev / Next / Finish.
 */
export const ProgressiveQuizRunner: React.FC<ProgressiveQuizRunnerProps> = ({
  session,
  srsQueue,
  freePracticeMode,
  isModalOpen = false,
  onSelectAnswer,
  onRateMastery,
  onPrev,
  onNext,
  onFinish,
  onRestart,
  onExit,
  onStartNextStage,
  onInspectIn3D,
  onResetVisual,
  onToggleHelp,
  onCloseModals,
}) => {
  const middleScrollRef = useRef<HTMLDivElement | null>(null);
  const currentQ = session.questions[session.currentIndex];
  const currentAnswer = currentQ ? session.answers[currentQ.id] : undefined;
  const isAnswered = Boolean(currentAnswer);
  const isLast = session.currentIndex === session.questions.length - 1;
  const canGoPrev = session.currentIndex > 0;
  const canGoNextOrFinish = isAnswered || freePracticeMode;

  const structureMeta = useMemo(
    () =>
      currentQ
        ? LUMBAR_GLUTEAL_STRUCTURES.find((s) => s.id === currentQ.structureAssetId)
        : undefined,
    [currentQ],
  );

  const useTwoColOptions = useMemo(
    () => (currentQ ? shouldUseTwoColumnOptions(currentQ.options) : false),
    [currentQ],
  );

  const srsItem = currentQ ? srsQueue[currentQ.id] : undefined;

  // Reset middle scroll position when switching questions
  useEffect(() => {
    if (middleScrollRef.current) {
      middleScrollRef.current.scrollTop = 0;
    }
  }, [currentQ?.id]);

  // Global keyboard shortcut handler for immersive quiz flow
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const action = mapKeyToQuizAction(e.key, {
        isAnswered,
        isFinished: session.finished,
        canGoPrev,
        canGoNextOrFinish,
        isModalOpen,
      });
      if (!action) return;

      e.preventDefault();
      if (action.type === 'close_modal') {
        onCloseModals?.();
      } else if (action.type === 'toggle_help') {
        onToggleHelp?.();
      } else if (action.type === 'select_option' && currentQ) {
        onSelectAnswer(currentQ.id, action.key);
      } else if (action.type === 'rate_mastery' && currentQ) {
        onRateMastery(currentQ.id, action.rating);
      } else if (action.type === 'prev') {
        onPrev();
      } else if (action.type === 'next_or_finish') {
        if (isLast) onFinish();
        else onNext();
      } else if (action.type === 'reset_view') {
        onResetVisual?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isAnswered,
    session.finished,
    canGoPrev,
    canGoNextOrFinish,
    isModalOpen,
    currentQ,
    isLast,
    onCloseModals,
    onToggleHelp,
    onSelectAnswer,
    onRateMastery,
    onPrev,
    onNext,
    onFinish,
    onResetVisual,
  ]);

  // === FINISHED SETTLEMENT SCREEN ===
  if (session.finished) {
    const total = session.questions.length;
    const correctCount = Object.values(session.answers).filter((a) => a.isCorrect).length;
    const wrongCount = Object.values(session.answers).filter((a) => !a.isCorrect).length;
    const accuracyPct = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const stageDef =
      session.stageLevel !== null
        ? STAGE_DEFINITIONS.find((s) => s.level === session.stageLevel)
        : undefined;
    const passThresholdPct = stageDef?.passThresholdPct ?? 70;
    const passed = accuracyPct >= passThresholdPct;
    const nextStageDef =
      session.newlyUnlockedLevel !== null && session.newlyUnlockedLevel !== undefined
        ? STAGE_DEFINITIONS.find((s) => s.level === session.newlyUnlockedLevel)
        : undefined;

    return (
      <div
        data-testid="progressive-quiz-summary"
        className="flex flex-col h-full bg-[#101723] overflow-y-auto p-5 md:p-6"
      >
        <div className="my-auto max-w-md mx-auto w-full space-y-5">
          <div className="rounded-lg bg-[#0C121D] border border-slate-800 p-6 text-center space-y-3">
            <Award
              className={`w-10 h-10 mx-auto ${passed ? 'text-emerald-400' : 'text-amber-400'}`}
            />
            <div className="text-3xl font-bold font-mono-tabular text-slate-50">
              {accuracyPct}%
            </div>
            <div className="text-sm font-semibold text-slate-100">
              {passed
                ? '本关达标通关'
                : `距通关门槛（${passThresholdPct}%）还差一点，错题已加入间隔复习`}
            </div>
            <div className="text-xs font-mono-tabular text-slate-400">
              答对 {correctCount} / {total} 题 · 错题 {wrongCount} 题
            </div>

            {nextStageDef && (
              <div className="pt-2">
                <div className="p-2.5 rounded-md bg-emerald-950/50 border border-emerald-500/40 text-xs text-emerald-200">
                  已解锁下一阶：{nextStageDef.code} {nextStageDef.title}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            {nextStageDef && onStartNextStage && (
              <button
                type="button"
                onClick={() => onStartNextStage(nextStageDef.level)}
                className="w-full py-2.5 px-4 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5"
              >
                <span>进入下一阶 · {nextStageDef.code} {nextStageDef.title}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onRestart}
                className="py-2.5 px-3 rounded-md bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>重练本关</span>
              </button>
              <button
                type="button"
                onClick={onExit}
                className="py-2.5 px-3 rounded-md bg-[#0C121D] border border-slate-700 hover:border-slate-600 text-slate-200 text-xs font-medium transition-colors"
              >
                返回章节目录
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!currentQ) return null;

  return (
    <div
      data-testid="progressive-quiz-runner"
      className="flex flex-col h-full min-h-0 bg-[#101723]"
    >
      {/* === TIER 1: FIXED TOP QUESTION STEM HEADER (Zero clipping) === */}
      <div className="shrink-0 px-5 pt-4 pb-3.5 border-b border-slate-800/80 bg-[#111A29] space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-slate-400 min-w-0">
            <span className="font-semibold text-cyan-300 whitespace-nowrap">
              {STAGE_TYPE_LABEL[currentQ.stageLevel]}
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="truncate">{VISUAL_MODE_HINT[currentQ.visualType] ?? '图文综合观察'}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="whitespace-nowrap">{currentQ.knowledgeTag}</span>
          </div>

          {currentQ.isRedLineCase && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-300 whitespace-nowrap shrink-0">
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
              安全红线
            </span>
          )}
        </div>

        <h2
          data-testid="quiz-question-stem"
          className="text-[16px] lg:text-[17px] font-semibold text-slate-50 leading-[1.58]"
        >
          {currentQ.stem}
        </h2>
      </div>

      {/* === TIER 2: SCROLLABLE MIDDLE AREA (Smart 2x2 / 1-col Options + In-place Explanation) === */}
      <div
        ref={middleScrollRef}
        data-testid="quiz-middle-scroll"
        className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-4"
      >
        {/* Smart 2x2 or 1-column Option Grid */}
        <div
          role="radiogroup"
          aria-label="题目选项"
          className={
            useTwoColOptions
              ? 'grid grid-cols-1 sm:grid-cols-2 gap-2.5'
              : 'grid grid-cols-1 gap-2.5'
          }
        >
          {currentQ.options.map((opt) => {
            const isPicked = currentAnswer?.pickedKey === opt.key;
            const isCorrectOpt = opt.key === currentQ.correctKey;

            let cardStyle =
              'bg-[#0C121D] border-slate-800 text-slate-100 hover:border-cyan-500/60 hover:bg-[#131E30] cursor-pointer';
            let badgeStyle = 'bg-slate-800/90 text-slate-300 border-slate-700/80';

            if (isAnswered) {
              if (isCorrectOpt) {
                cardStyle =
                  'bg-emerald-950/55 border-emerald-500/75 text-emerald-50 cursor-default';
                badgeStyle = 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold';
              } else if (isPicked) {
                cardStyle =
                  'bg-rose-950/55 border-rose-500/75 text-rose-50 cursor-default';
                badgeStyle = 'bg-rose-500 text-white border-rose-400 font-bold';
              } else {
                cardStyle =
                  'bg-[#0B1018] border-slate-800/60 text-slate-500 opacity-50 cursor-default';
                badgeStyle = 'bg-slate-900 text-slate-600 border-slate-800';
              }
            }

            return (
              <button
                key={opt.key}
                type="button"
                disabled={isAnswered}
                onClick={() => onSelectAnswer(currentQ.id, opt.key)}
                data-testid={`quiz-option-${opt.key}`}
                className={`w-full text-left px-3.5 py-3 rounded-lg border transition-all flex items-start gap-3 ${cardStyle}`}
              >
                <span
                  className={`inline-flex items-center justify-center w-6 h-6 rounded border font-mono-tabular text-xs font-semibold shrink-0 mt-0.5 ${badgeStyle}`}
                >
                  {opt.key}
                </span>
                <span className="flex-1 text-sm leading-snug">{opt.text}</span>
                {isAnswered && isCorrectOpt && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 shrink-0 mt-0.5 whitespace-nowrap">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    正确
                  </span>
                )}
                {isAnswered && isPicked && !isCorrectOpt && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-300 shrink-0 mt-0.5 whitespace-nowrap">
                    <XCircle className="w-4 h-4 text-rose-400" />
                    错选
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Before answering: clean, quiet keyboard hint in whitespace */}
        {!isAnswered && (
          <div className="pt-2 text-xs text-slate-500 flex items-center justify-between">
            <span>
              {currentQ.visualType === '3d_mesh'
                ? '可拖拽旋转左侧 3D 人体或调节皮肤透明度，从多角度确认结构后再作答。'
                : '支持滚轮缩放左侧图谱，也可随时点击右上角切换 3D 立体对照。'}
            </span>
            <span className="hidden xl:inline font-mono-tabular text-[11px] text-slate-600 whitespace-nowrap ml-3">
              按 1–4 / A–D 快速作答
            </span>
          </div>
        )}

        {/* After answering: Smooth in-place Mnemonic & Explanation Card */}
        {isAnswered && currentAnswer && (
          <div
            data-testid="quiz-explanation-card"
            className="rounded-lg bg-[#0C1320] border border-slate-800 overflow-hidden"
          >
            {/* Mnemonic Top Strip (High-contrast scannable beginner takeaway) */}
            <div className="px-4 py-2.5 bg-amber-500/10 border-b border-amber-500/25 flex items-start gap-2">
              <Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed">
                <span className="font-semibold text-amber-300 mr-1.5">小白口诀：</span>
                <span className="text-amber-100 font-medium">{currentQ.mnemonic}</span>
              </div>
            </div>

            {/* Body: Result status + Concise Anatomy Explanation */}
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span
                  className={`font-semibold inline-flex items-center gap-1.5 ${
                    currentAnswer.isCorrect ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {currentAnswer.isCorrect ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      回答正确 · {currentQ.structureLabel || structureMeta?.name || currentQ.structureKey}
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-4 h-4 text-rose-400" />
                      正确答案：{currentQ.correctKey} · {currentQ.structureLabel || structureMeta?.name || currentQ.structureKey}
                    </>
                  )}
                </span>
              </div>

              <p className="text-[13px] text-slate-200 leading-[1.65]">
                {currentQ.explanation}
              </p>

              {/* Lv.5 Structured 3-Section Clinical Review */}
              {currentQ.clinicalReview && (
                <div className="pt-2.5 border-t border-slate-800/80 space-y-2 text-xs">
                  <div className="text-slate-200">
                    <span className="text-emerald-300 font-semibold">支持证据：</span>
                    {currentQ.clinicalReview.supportingEvidence.join('；')}
                  </div>
                  <div className="text-slate-300">
                    <span className="text-amber-300 font-semibold">排除/反对证据：</span>
                    {currentQ.clinicalReview.contradictingEvidence.join('；')}
                  </div>
                  <div className="text-rose-200">
                    <span className="text-rose-300 font-semibold">临床安全底线：</span>
                    {currentQ.clinicalReview.safetyBoundary}
                  </div>
                </div>
              )}

              {/* Bottom Action Strip inside Explanation Card */}
              <div className="pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500">
                  依据：{currentQ.sourceReference}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onInspectIn3D({
                      structureKey: currentQ.structureKey,
                      nerveId: currentQ.nerveId,
                      landmarkId: currentQ.landmarkId,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/45 text-xs font-medium text-cyan-200 transition-colors whitespace-nowrap"
                >
                  <Box className="w-3.5 h-3.5 text-cyan-400" />
                  <span>一键去 3D 查看此结构 →</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* === TIER 3: STICKY BOTTOM ACTION BAR (ALWAYS VISIBLE, ZERO SCROLLING) === */}
      <div
        data-testid="quiz-sticky-footer"
        className="shrink-0 px-4 md:px-5 py-3 border-t border-slate-800/90 bg-[#0D1420] flex flex-wrap items-center justify-between gap-2.5"
      >
        {/* Left: Mastery Self-Rating (3 compact buttons side-by-side) */}
        <div className="flex items-center gap-1.5">
          {[
            {
              rating: 'forgot' as const,
              label: '忘记 (1天)',
              hotkey: 'Q',
              activeCls: 'bg-rose-500/20 border-rose-500/65 text-rose-200',
            },
            {
              rating: 'fuzzy' as const,
              label: '模糊 (1-3天)',
              hotkey: 'W',
              activeCls: 'bg-amber-500/20 border-amber-500/65 text-amber-200',
            },
            {
              rating: 'mastered' as const,
              label: '掌握 (顺延)',
              hotkey: 'E',
              activeCls: 'bg-emerald-500/20 border-emerald-500/65 text-emerald-200',
            },
          ].map((btn) => {
            const selected = currentAnswer?.masteryRating === btn.rating;
            return (
              <button
                key={btn.rating}
                type="button"
                disabled={!isAnswered}
                onClick={() => onRateMastery(currentQ.id, btn.rating)}
                title={`快捷键 ${btn.hotkey}`}
                className={`px-2 py-1.5 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap ${
                  !isAnswered
                    ? 'bg-[#0B1018] border-slate-800/80 text-slate-600 cursor-not-allowed'
                    : selected
                      ? btn.activeCls
                      : 'bg-[#121B2B] border-slate-800 text-slate-300 hover:border-slate-600 hover:text-slate-100'
                }`}
              >
                <span>{btn.label}</span>
                <span className="hidden xl:inline ml-1 text-[10px] font-mono-tabular opacity-65">
                  {btn.hotkey}
                </span>
              </button>
            );
          })}
          {isAnswered && srsItem && currentAnswer?.masteryRating && (
            <span className="hidden 2xl:inline text-[10px] font-mono-tabular text-slate-400 ml-1 whitespace-nowrap">
              {srsItem.intervalDays <= 1 ? '次日复查' : `${srsItem.intervalDays}天后`}
            </span>
          )}
        </div>

        {/* Right: Prev & Next / Finish Navigation */}
        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            disabled={!canGoPrev}
            onClick={onPrev}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#121B2B] border border-slate-800 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>上一题</span>
          </button>

          {!isLast ? (
            <button
              type="button"
              disabled={!canGoNextOrFinish}
              onClick={onNext}
              data-testid="quiz-next-btn"
              className={`inline-flex items-center gap-1 px-4 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                isAnswered
                  ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-sm'
                  : freePracticeMode
                    ? 'bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200'
                    : 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
              }`}
            >
              <span>{isAnswered ? '下一题' : freePracticeMode ? '跳过此题' : '下一题'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={!canGoNextOrFinish}
              onClick={onFinish}
              data-testid="quiz-finish-btn"
              className={`inline-flex items-center gap-1 px-4 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                isAnswered
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-sm'
                  : freePracticeMode
                    ? 'bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200'
                    : 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
              }`}
            >
              <span>完成结算</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
