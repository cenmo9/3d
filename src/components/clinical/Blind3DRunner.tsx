import React, { useState } from 'react';
import {
  ArrowRight,
  Box,
  CheckCircle2,
  Crosshair,
  Eye,
  RotateCcw,
  Target,
  XCircle,
} from 'lucide-react';
import { CLINICAL_PROFILE_BY_KEY } from '../../data/anatomyCatalog';
import type { Blind3DSessionState } from '../../types/clinicalExtensions';

interface Blind3DRunnerProps {
  session: Blind3DSessionState;
  onNext: () => void;
  onFinish: () => void;
  onRestart: () => void;
  onExit: () => void;
  onInspectStructure: (structureKey: string) => void;
}

const CATEGORY_LABEL: Record<string, string> = {
  origin: '肌肉起点盲测',
  insertion: '肌肉止点盲测',
  acupoint: '经络穴位盲测',
  trigger_point: '激痛点空间盲测',
};

export const Blind3DRunner: React.FC<Blind3DRunnerProps> = ({
  session,
  onNext,
  onFinish,
  onRestart,
  onExit,
  onInspectStructure,
}) => {
  const [showHint, setShowHint] = useState(false);

  if (session.finished) {
    const evalList = Object.values(session.results);
    const hits = evalList.filter((e) => e.hit).length;
    const avgCm =
      evalList.length > 0
        ? (
            evalList.reduce((acc, item) => acc + item.distanceCm, 0) / evalList.length
          ).toFixed(1)
        : '0.0';

    return (
      <div className="space-y-4 text-xs">
        <div>
          <div className="text-[11px] text-cyan-400 font-medium">3D 空间盲测结算</div>
          <h3 className="text-base font-bold text-slate-50 mt-0.5">
            起止点与临床穴位空间定位报告
          </h3>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 text-center">
            <div className="text-[11px] text-slate-500">命中题数</div>
            <div className="text-lg font-bold font-mono-tabular text-emerald-400 mt-1">
              {hits}/{session.challenges.length}
            </div>
          </div>
          <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 text-center">
            <div className="text-[11px] text-slate-500">平均误差</div>
            <div className="text-lg font-bold font-mono-tabular text-cyan-400 mt-1">
              {avgCm} cm
            </div>
          </div>
          <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 text-center">
            <div className="text-[11px] text-slate-500">精准命中</div>
            <div className="text-lg font-bold font-mono-tabular text-amber-400 mt-1">
              {evalList.filter((e) => e.accuracyGrade === 'exact').length}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => {
              setShowHint(false);
              onRestart();
            }}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-cyan-500 text-slate-950 font-semibold hover:bg-cyan-400"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>再来一轮盲测</span>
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

  const current = session.challenges[session.currentIndex];
  const evaluation = session.results[current.id];
  const isLast = session.currentIndex === session.challenges.length - 1;
  const progressPct = Math.round(
    ((session.currentIndex + 1) / session.challenges.length) * 100,
  );

  return (
    <div className="space-y-4 text-xs leading-relaxed">
      {/* Header Progress */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium text-cyan-400">
            {CATEGORY_LABEL[current.category] ?? '3D 盲测'}
          </span>
          <span className="font-mono-tabular text-slate-300 font-semibold">
            {session.currentIndex + 1} / {session.challenges.length}
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-cyan-500 transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Challenge Prompt */}
      <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800/90 space-y-2">
        <div className="flex items-center gap-1.5 text-sm font-bold text-slate-100">
          <Target className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>{current.title}</span>
        </div>
        <p className="text-slate-200">{current.prompt}</p>

        {!evaluation && (
          <div className="pt-1 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] text-cyan-300">
              <Crosshair className="w-3.5 h-3.5" />
              <span>请直接在左侧 3D 人体表面点击定位</span>
            </span>
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200 shrink-0"
            >
              <Eye className="w-3 h-3" />
              <span>{showHint ? '隐藏提示' : '触诊提示'}</span>
            </button>
          </div>
        )}

        {showHint && !evaluation && (
          <div className="p-2 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-amber-200/90">
            触诊定位线索：{current.hint}
          </div>
        )}
      </div>

      {/* Raycast Distance Evaluation Result */}
      {evaluation && (
        <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div
              className={`inline-flex items-center gap-1.5 font-semibold ${
                evaluation.hit ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {evaluation.hit ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {evaluation.accuracyGrade === 'exact'
                      ? '精准命中目标区'
                      : '接近标准体表定位'}
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4" />
                  <span>定位偏移（已在 3D 显示偏差连线）</span>
                </>
              )}
            </div>
            <span className="font-mono-tabular font-bold text-slate-100">
              误差 {evaluation.distanceCm} cm
            </span>
          </div>

          <div className="text-[11px] text-slate-400 font-mono-tabular">
            合格容差半径：{(current.toleranceMeters * 100).toFixed(1)} cm · 绿球为标准点 / 亮蓝球为你的落点
          </div>

          <p className="text-slate-200">{current.explanation}</p>

          <button
            type="button"
            onClick={() => onInspectStructure(current.structureKey)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-200 text-[11px] font-medium hover:bg-cyan-500/25"
          >
            <Box className="w-3.5 h-3.5" />
            <span>
              查看关联解剖：{CLINICAL_PROFILE_BY_KEY[current.structureKey]?.zhName ?? current.structureKey}
            </span>
          </button>
        </div>
      )}

      {/* Footer Actions */}
      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExit}
          className="px-3 py-2 rounded-md bg-slate-800 text-slate-300 hover:bg-slate-700"
        >
          退出盲测
        </button>

        {evaluation &&
          (isLast ? (
            <button
              type="button"
              onClick={() => {
                setShowHint(false);
                onFinish();
              }}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-md bg-cyan-500 text-slate-950 font-semibold hover:bg-cyan-400"
            >
              <span>查看盲测报告</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setShowHint(false);
                onNext();
              }}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-md bg-cyan-500 text-slate-950 font-semibold hover:bg-cyan-400"
            >
              <span>下一标点</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ))}
      </div>
    </div>
  );
};
