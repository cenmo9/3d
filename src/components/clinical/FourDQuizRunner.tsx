import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Box,
  CheckCircle2,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type {
  FourDMultiQuestion,
  FourDQuestionDimension,
} from '../../types/knowledgeGraph';
import { formatEvidenceLevelZh } from '../../utils/knowledgeGraph';

export interface FourDSessionState {
  questions: FourDMultiQuestion[];
  currentIndex: number;
  answers: Record<string, 'A' | 'B' | 'C' | 'D'>;
  finished: boolean;
}

interface FourDQuizRunnerProps {
  session: FourDSessionState;
  onSelectAnswer: (questionId: string, key: 'A' | 'B' | 'C' | 'D') => void;
  onPrev: () => void;
  onNext: () => void;
  onFinish: () => void;
  onRestart: () => void;
  onExit: () => void;
  onInspectStructure: (structureKey: string) => void;
}

const DIM_LABELS: Record<FourDQuestionDimension, { label: string; accent: string }> = {
  muscle: { label: '第一维 · 肌肉本体', accent: 'text-rose-300' },
  nerve: { label: '第二维 · 神经关系', accent: 'text-amber-300' },
  landmark: { label: '第四维 · 骨骼关节', accent: 'text-sky-300' },
  chain: { label: '第三维 · 肌筋膜链', accent: 'text-emerald-300' },
};

export const FourDQuizRunner: React.FC<FourDQuizRunnerProps> = ({
  session,
  onSelectAnswer,
  onPrev,
  onNext,
  onFinish,
  onRestart,
  onExit,
  onInspectStructure,
}) => {
  if (session.finished) {
    const correctCount = session.questions.filter(
      (q) => session.answers[q.id] === q.correct_key,
    ).length;
    const pct =
      session.questions.length > 0
        ? Math.round((correctCount / session.questions.length) * 100)
        : 0;

    return (
      <div className="space-y-4 text-xs">
        <div>
          <div className="text-[11px] text-cyan-400 font-medium">四维联合考核报告</div>
          <h3 className="text-base font-bold text-slate-50 mt-0.5">
            肌肉—神经—关节—筋膜链多角度通关评估
          </h3>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 text-center">
            <div className="text-[11px] text-slate-500">综合正确率</div>
            <div className="text-xl font-bold font-mono-tabular text-cyan-400 mt-1">
              {pct}%
            </div>
          </div>
          <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 text-center">
            <div className="text-[11px] text-slate-500">答对题数</div>
            <div className="text-xl font-bold font-mono-tabular text-emerald-400 mt-1">
              {correctCount} / {session.questions.length}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRestart}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-cyan-500 text-slate-950 font-semibold hover:bg-cyan-400"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>重新挑战四维考题</span>
          </button>
          <button
            type="button"
            onClick={onExit}
            className="px-4 py-2 rounded-md bg-slate-800 text-slate-200 hover:bg-slate-700"
          >
            返回
          </button>
        </div>
      </div>
    );
  }

  const q = session.questions[session.currentIndex];
  const picked = session.answers[q.id];
  const isAnswered = Boolean(picked);
  const isCorrect = picked === q.correct_key;
  const dim = DIM_LABELS[q.dimension];
  const isLast = session.currentIndex === session.questions.length - 1;

  return (
    <div className="space-y-4 text-xs leading-relaxed">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className={`font-semibold ${dim.accent}`}>{dim.label}</span>
          <span className="font-mono-tabular text-slate-300 font-semibold">
            {session.currentIndex + 1} / {session.questions.length}
          </span>
        </div>
        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <span>核心解剖锚点：{q.anchorTitle}</span>
          <span>证据等级：{formatEvidenceLevelZh(q.evidenceLevel)}</span>
        </div>
      </div>

      <div className="text-[13px] font-medium text-slate-100 leading-relaxed">{q.stem}</div>

      <div className="space-y-1.5">
        {q.options.map((opt) => {
          let cls = 'bg-[#0C121D] border-slate-800 text-slate-200 hover:border-cyan-500/50';
          if (isAnswered) {
            if (opt.key === q.correct_key) {
              cls = 'bg-emerald-500/15 border-emerald-500/60 text-emerald-100';
            } else if (opt.key === picked) {
              cls = 'bg-rose-500/15 border-rose-500/60 text-rose-100';
            } else {
              cls = 'bg-[#0B1018] border-slate-800/60 text-slate-500';
            }
          }
          return (
            <button
              key={opt.key}
              type="button"
              disabled={isAnswered}
              onClick={() => onSelectAnswer(q.id, opt.key)}
              className={`w-full text-left px-3 py-2.5 rounded-md border transition-colors flex items-start gap-2 ${cls}`}
            >
              <span className="font-mono-tabular font-semibold shrink-0">{opt.key}.</span>
              <span>{opt.text}</span>
            </button>
          );
        })}
      </div>

      {isAnswered && (
        <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2.5">
          <div
            className={`inline-flex items-center gap-1.5 font-semibold ${
              isCorrect ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {isCorrect ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>回答正确 · 正确答案 {q.correct_key}</span>
              </>
            ) : (
              <>
                <XCircle className="w-4 h-4" />
                <span>回答有误 · 正确答案 {q.correct_key}</span>
              </>
            )}
          </div>
          <p className="text-slate-200">{q.explanation}</p>
          <button
            type="button"
            onClick={() => onInspectStructure(q.anchorStructureKey)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-200 text-[11px] hover:bg-cyan-500/25"
          >
            <Box className="w-3.5 h-3.5" />
            <span>打开该锚点的四维肌卡</span>
          </button>
        </div>
      )}

      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={session.currentIndex === 0}
          onClick={onPrev}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-md bg-slate-800 text-slate-200 disabled:opacity-40"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>上一题</span>
        </button>

        {isLast ? (
          <button
            type="button"
            onClick={onFinish}
            className="px-4 py-2 rounded-md bg-cyan-500 text-slate-950 font-semibold hover:bg-cyan-400"
          >
            完成四维考核
          </button>
        ) : (
          <button
            type="button"
            onClick={onNext}
            className="inline-flex items-center gap-1 px-4 py-2 rounded-md bg-cyan-500 text-slate-950 font-semibold hover:bg-cyan-400"
          >
            <span>下一维考题</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
