import React from 'react';
import { Check, X } from 'lucide-react';
import type { QuizOption, QuizQuestionType } from '../../types/quiz';

interface OptionGridProps {
  questionType: QuizQuestionType;
  options: QuizOption[];
  selectedKey?: 'A' | 'B' | 'C' | 'D';
  correctKey: 'A' | 'B' | 'C' | 'D';
  onSelect: (key: 'A' | 'B' | 'C' | 'D') => void;
}

export const OptionGrid: React.FC<OptionGridProps> = ({
  questionType,
  options,
  selectedKey,
  correctKey,
  onSelect,
}) => {
  const locked = Boolean(selectedKey);
  const isMuscleGrid = questionType === 'muscle_id_2d' || questionType === 'muscle_id_3d';

  return (
    <div
      role="radiogroup"
      aria-label="题目选项"
      className={isMuscleGrid ? 'grid grid-cols-2 gap-2' : 'space-y-2'}
    >
      {options.map((opt) => {
        const isPicked = selectedKey === opt.key;
        const isCorrect = opt.key === correctKey;

        let styleClass =
          'bg-[#0C121D] border-slate-800 text-slate-200 hover:border-cyan-500/50 hover:bg-slate-800/70';

        if (locked) {
          if (isCorrect) {
            styleClass = 'bg-emerald-500/15 border-emerald-500/70 text-emerald-100';
          } else if (isPicked && !isCorrect) {
            styleClass = 'bg-rose-500/15 border-rose-500/70 text-rose-100';
          } else {
            styleClass = 'bg-[#0B1018] border-slate-800/70 text-slate-500';
          }
        }

        return (
          <button
            key={opt.key}
            type="button"
            disabled={locked}
            onClick={() => onSelect(opt.key)}
            aria-pressed={isPicked}
            className={`w-full text-left rounded-md border transition-colors ${
              isMuscleGrid ? 'px-3 py-3 min-h-[56px]' : 'px-3 py-2.5'
            } ${styleClass} ${locked ? 'cursor-default' : 'cursor-pointer'}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2 min-w-0">
                <span
                  className={`font-mono-tabular text-xs font-semibold shrink-0 mt-0.5 ${
                    locked && isCorrect
                      ? 'text-emerald-400'
                      : locked && isPicked
                        ? 'text-rose-400'
                        : 'text-cyan-400'
                  }`}
                >
                  {opt.key}.
                </span>
                <span className="text-xs leading-snug font-medium">{opt.text}</span>
              </div>
              {locked && isCorrect && (
                <Check
                  aria-label="正确答案"
                  className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5"
                />
              )}
              {locked && isPicked && !isCorrect && (
                <X
                  aria-label="错误选项"
                  className="w-4 h-4 text-rose-400 shrink-0 mt-0.5"
                />
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
};
