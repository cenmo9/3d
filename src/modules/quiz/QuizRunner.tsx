import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Box,
  CheckCircle2,
  Crosshair,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type {
  ReviewQueueItem,
  ReviewRating,
} from '../../types/clinicalExtensions';
import type { QuizSessionState } from '../../types/quiz';
import {
  evaluateQuizSession,
  getChapterLabelForQuestion,
  getStructureDisplayName,
} from '../../utils/quizEngine';
import { OptionGrid } from './OptionGrid';
import { ReferralDiagram2D } from './ReferralDiagram2D';

interface QuizRunnerProps {
  session: QuizSessionState;
  reviewQueue?: Record<string, ReviewQueueItem>;
  onRateReview?: (questionId: string, rating: ReviewRating) => void;
  onSelectAnswer: (questionId: string, key: 'A' | 'B' | 'C' | 'D') => void;
  onPrev: () => void;
  onNext: () => void;
  onFinish: () => void;
  onRestart: () => void;
  onExitSession: () => void;
  onInspectStructureIn3D: (structureKey: string) => void;
  onInspectPointIn3D: (pointId: string) => void;
}

export const QuizRunner: React.FC<QuizRunnerProps> = ({
  session,
  reviewQueue,
  onRateReview,
  onSelectAnswer,
  onPrev,
  onNext,
  onFinish,
  onRestart,
  onExitSession,
  onInspectStructureIn3D,
  onInspectPointIn3D,
}) => {
  const evaluation = evaluateQuizSession(session.questions, session.answers);

  if (session.questions.length === 0) {
    return (
      <div className="py-10 text-center space-y-3 text-xs text-slate-400">
        <p>当前筛选条件下暂无题目。</p>
        <button
          type="button"
          onClick={onExitSession}
          className="px-4 py-2 rounded-md bg-slate-800 text-slate-200 hover:bg-slate-700"
        >
          返回题库目录
        </button>
      </div>
    );
  }

  // Final Session Summary Screen
  if (session.finished) {
    return (
      <div className="space-y-5">
        <div className="space-y-1">
          <div className="text-[11px] text-cyan-400 font-medium">测验结算报告</div>
          <h3 className="text-base font-bold text-slate-50">{session.title}</h3>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 text-center">
            <div className="text-[11px] text-slate-500">正确率</div>
            <div className="text-xl font-bold font-mono-tabular text-cyan-400 mt-1">
              {evaluation.accuracyPct}%
            </div>
          </div>
          <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 text-center">
            <div className="text-[11px] text-slate-500">答对题数</div>
            <div className="text-xl font-bold font-mono-tabular text-emerald-400 mt-1">
              {evaluation.correct}
            </div>
          </div>
          <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 text-center">
            <div className="text-[11px] text-slate-500">错题数</div>
            <div className="text-xl font-bold font-mono-tabular text-rose-400 mt-1">
              {evaluation.wrongIds.length}
            </div>
          </div>
        </div>

        {evaluation.wrongIds.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-800/80">
            <div className="text-xs font-semibold text-slate-300">错题关联结构速查</div>
            <ul className="space-y-1.5">
              {session.questions
                .filter((q) => evaluation.wrongIds.includes(q.id))
                .map((q) => (
                  <li
                    key={q.id}
                    className="p-2.5 rounded bg-[#0C121D] border border-slate-800/80 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs text-slate-200 truncate">
                        {getStructureDisplayName(q.structure_key)}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {getChapterLabelForQuestion(q)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onInspectStructureIn3D(q.structure_key)}
                      className="text-xs text-cyan-400 hover:text-cyan-300 shrink-0"
                    >
                      3D 查看 →
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        )}

        <div className="flex items-center gap-2 pt-2">
          <button
            type="button"
            onClick={onRestart}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-md bg-cyan-500 text-slate-950 text-xs font-semibold hover:bg-cyan-400 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>再来一轮</span>
          </button>
          <button
            type="button"
            onClick={onExitSession}
            className="px-4 py-2.5 rounded-md bg-slate-800 text-slate-200 text-xs hover:bg-slate-700 transition-colors"
          >
            结束测验
          </button>
        </div>
      </div>
    );
  }

  const question = session.questions[session.currentIndex];
  const pickedKey = session.answers[question.id];
  const isAnswered = Boolean(pickedKey);
  const isCorrect = pickedKey === question.correct_key;
  const progressPct = Math.round(
    ((session.currentIndex + 1) / session.questions.length) * 100,
  );
  const isLast = session.currentIndex === session.questions.length - 1;

  return (
    <div className="space-y-4">
      {/* Progress & Chapter Header */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-cyan-400 truncate">
            {getChapterLabelForQuestion(question)}
          </span>
          <span className="font-mono-tabular text-slate-300 font-semibold shrink-0">
            {session.currentIndex + 1} / {session.questions.length}
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-cyan-500 transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Stem */}
      <div className="text-[13px] font-medium text-slate-100 leading-relaxed">
        {question.stem}
      </div>

      {/* 2D Referral Diagram (for muscle_id_2d) */}
      {question.question_type === 'muscle_id_2d' && question.diagram_preset && (
        <ReferralDiagram2D preset={question.diagram_preset} />
      )}

      {/* 3D Interactive Reminder (for muscle_id_3d) */}
      {question.question_type === 'muscle_id_3d' && !isAnswered && (
        <div className="px-3 py-2 rounded-md bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-200 leading-relaxed">
          目标肌肉已在左侧三维人体模型中高亮标红，其余肌群已半透明化。请自由旋转缩放观察深浅层次后选出正确肌肉。
        </div>
      )}

      {/* Option Grid (Vertical A/B/C/D for clinical_diff, 2x2 Grid for muscle_id_*) */}
      <OptionGrid
        questionType={question.question_type}
        options={question.options}
        selectedKey={pickedKey}
        correctKey={question.correct_key}
        onSelect={(key) => onSelectAnswer(question.id, key)}
      />

      {/* Immediate Post-Answer Explanation & 3D Deep Linkage */}
      {isAnswered && (
        <div className="p-3.5 rounded-md bg-[#0C121D] border border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div
              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                isCorrect ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {isCorrect ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>回答正确 · 正确答案 {question.correct_key}</span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4" />
                  <span>回答有误 · 正确答案 {question.correct_key}</span>
                </>
              )}
            </div>
          </div>

          <div className="space-y-1 text-xs leading-relaxed">
            <div className="text-[11px] font-medium text-slate-400">
              临床鉴别与解剖解析
            </div>
            <p className="text-slate-200">{question.explanation}</p>
          </div>

          {/* Anki SM-2 Spaced Repetition Rating */}
          {onRateReview && (
            <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">遗忘曲线掌握度自评（排入间隔复习）</span>
                {reviewQueue?.[question.id] && (
                  <span className="font-mono-tabular text-cyan-400">
                    已排程：{reviewQueue[question.id].interval_days} 天后复查
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { rating: 'forgot' as const, label: '忘记 · 1天', cls: 'border-rose-500/40 text-rose-200 hover:bg-rose-500/15' },
                  { rating: 'fuzzy' as const, label: '模糊 · 3天', cls: 'border-amber-500/40 text-amber-200 hover:bg-amber-500/15' },
                  { rating: 'mastered' as const, label: '掌握 · 7天+', cls: 'border-emerald-500/40 text-emerald-200 hover:bg-emerald-500/15' },
                ].map((btn) => {
                  const active = reviewQueue?.[question.id]?.last_rating === btn.rating;
                  return (
                    <button
                      key={btn.rating}
                      type="button"
                      onClick={() => onRateReview(question.id, btn.rating)}
                      className={`py-1.5 px-2 rounded text-[11px] font-medium border transition-colors ${
                        active ? 'bg-slate-800 ring-1 ring-cyan-400/60 ' : 'bg-[#0B1018] '
                      }${btn.cls}`}
                    >
                      {btn.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3D Model Deep Linkage Actions */}
          <div className="pt-2 border-t border-slate-800/80 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onInspectStructureIn3D(question.structure_key)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-200 text-xs font-medium hover:bg-cyan-500/25 transition-colors"
            >
              <Box className="w-3.5 h-3.5" />
              <span>查看完整 3D 解剖：{getStructureDisplayName(question.structure_key)}</span>
            </button>

            {question.point_id && (
              <button
                type="button"
                onClick={() => onInspectPointIn3D(question.point_id!)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-medium hover:bg-rose-500/25 transition-colors"
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span>3D 定位关联点位</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Navigation Footer */}
      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={session.currentIndex === 0}
          onClick={onPrev}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-md bg-slate-800 text-slate-200 text-xs font-medium hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>上一题</span>
        </button>

        {isLast ? (
          <button
            type="button"
            onClick={onFinish}
            className="inline-flex items-center gap-1 px-4 py-2 rounded-md bg-cyan-500 text-slate-950 text-xs font-semibold hover:bg-cyan-400 transition-colors"
          >
            <span>查看测验报告</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onNext}
            className="inline-flex items-center gap-1 px-4 py-2 rounded-md bg-cyan-500 text-slate-950 text-xs font-semibold hover:bg-cyan-400 transition-colors"
          >
            <span>下一题</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
