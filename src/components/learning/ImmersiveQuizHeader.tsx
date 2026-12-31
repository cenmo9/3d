import React from 'react';
import { ArrowLeft, Info, Keyboard, X } from 'lucide-react';
import { ATTRIBUTION } from 'open-anatomy-3d';

interface ImmersiveQuizHeaderProps {
  title: string;
  currentIndex: number;
  totalCount: number;
  answeredCount: number;
  finished: boolean;
  freePracticeMode: boolean;
  onToggleFreePracticeMode: () => void;
  onExit: () => void;
  helpOpen: boolean;
  onToggleHelp: () => void;
  aboutOpen: boolean;
  onToggleAbout: () => void;
}

const SHORTCUT_ITEMS = [
  { keys: '1 / 2 / 3 / 4 或 A / B / C / D', desc: '快速选择并锁定选项' },
  { keys: 'Enter 或 →', desc: '进入下一题（最后一题完成结算）' },
  { keys: '←', desc: '返回上一题复核' },
  { keys: 'Q / W / E', desc: '判分后自评掌握度（忘记 / 模糊 / 掌握）' },
  { keys: 'R', desc: '复位左侧 3D 模型视角或 2D 图示缩放' },
  { keys: '?', desc: '打开或关闭快捷键说明面板' },
];

export const ImmersiveQuizHeader: React.FC<ImmersiveQuizHeaderProps> = ({
  title,
  currentIndex,
  totalCount,
  answeredCount,
  finished,
  freePracticeMode,
  onToggleFreePracticeMode,
  onExit,
  helpOpen,
  onToggleHelp,
  aboutOpen,
  onToggleAbout,
}) => {
  const displayIndex = finished ? totalCount : Math.min(currentIndex + 1, totalCount);
  const progressPct =
    totalCount > 0 ? Math.round((displayIndex / totalCount) * 100) : 0;

  return (
    <header
      aria-label="沉浸式答题顶栏"
      className="h-[52px] shrink-0 bg-[#0D1420] border-b border-slate-800/90 px-3 md:px-4 flex items-center justify-between gap-3 z-30 relative"
    >
      {/* Left: Prominent Back + Stage Title */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onExit}
          aria-label="返回章节目录"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-slate-800/90 hover:bg-slate-700 border border-slate-700/80 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
          <span className="sm:hidden">目录</span>
          <span className="hidden sm:inline">返回章节目录</span>
        </button>

        <span className="hidden sm:inline-block h-4 w-px bg-slate-800 shrink-0" aria-hidden="true" />

        <h1 className="text-xs md:text-sm font-semibold text-slate-100 truncate">
          {title}
        </h1>
      </div>

      {/* Center: Clean Horizontal Progress Bar + Counter */}
      <div className="hidden md:flex items-center gap-3 w-[260px] lg:w-[320px] shrink-0">
        <div
          className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden"
          role="progressbar"
          aria-valuenow={displayIndex}
          aria-valuemin={1}
          aria-valuemax={Math.max(totalCount, 1)}
          aria-label="当前答题进度"
        >
          <div
            className="h-full bg-cyan-400 transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <span className="text-xs font-mono-tabular text-slate-200 whitespace-nowrap">
          第 {displayIndex} / {totalCount} 题
        </span>
        <span className="text-[11px] font-mono-tabular text-slate-500 whitespace-nowrap">
          已答 {answeredCount}
        </span>
      </div>

      {/* Right: Lightweight Controls (Free Practice Toggle + Shortcuts + About/License) */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Compact mobile progress */}
        <span className="md:hidden text-xs font-mono-tabular text-cyan-300 mr-1 whitespace-nowrap">
          {displayIndex}/{totalCount}
        </span>

        <button
          type="button"
          role="switch"
          aria-checked={freePracticeMode}
          onClick={onToggleFreePracticeMode}
          title="开启后允许跳过未答题目自由浏览"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap ${
            freePracticeMode
              ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-200'
              : 'bg-[#121B2B] border-slate-800 text-slate-300 hover:border-slate-700 hover:text-slate-100'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              freePracticeMode ? 'bg-emerald-400' : 'bg-slate-600'
            }`}
            aria-hidden="true"
          />
          <span>自由练习</span>
        </button>

        <button
          type="button"
          onClick={onToggleHelp}
          aria-expanded={helpOpen}
          aria-label="快捷键说明"
          className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border text-xs transition-colors whitespace-nowrap ${
            helpOpen
              ? 'bg-cyan-500/15 border-cyan-500/45 text-cyan-200'
              : 'bg-[#121B2B] border-slate-800 text-slate-300 hover:border-slate-700 hover:text-slate-100'
          }`}
        >
          <Keyboard className="w-3.5 h-3.5" />
          <span>快捷键 (?)</span>
        </button>

        <button
          type="button"
          onClick={onToggleAbout}
          aria-expanded={aboutOpen}
          aria-label="关于与许可信息"
          className={`inline-flex items-center justify-center w-8 h-8 rounded-md border transition-colors ${
            aboutOpen
              ? 'bg-cyan-500/15 border-cyan-500/45 text-cyan-200'
              : 'bg-[#121B2B] border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-100'
          }`}
        >
          <Info className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Keyboard Shortcuts Popover */}
      {helpOpen && (
        <div
          role="dialog"
          aria-label="答题快捷键说明"
          className="absolute top-[56px] right-3 md:right-4 z-50 w-[320px] max-w-[92vw] rounded-lg bg-[#101826] border border-slate-700 shadow-2xl p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-100">键盘快捷键（沉浸刷题）</span>
            <button
              type="button"
              onClick={onToggleHelp}
              aria-label="关闭快捷键说明"
              className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-2 text-xs">
            {SHORTCUT_ITEMS.map((item) => (
              <div
                key={item.keys}
                className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800/80 last:border-0 last:pb-0"
              >
                <kbd className="px-1.5 py-0.5 rounded bg-[#0B1018] border border-slate-700 font-mono-tabular text-[11px] text-cyan-300 shrink-0">
                  {item.keys}
                </kbd>
                <span className="text-slate-300 text-right text-[11px]">{item.desc}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Attribution & License Popover */}
      {aboutOpen && (
        <div
          role="dialog"
          aria-label="关于与开源许可"
          className="absolute top-[56px] right-3 md:right-4 z-50 w-[340px] max-w-[92vw] rounded-lg bg-[#101826] border border-slate-700 shadow-2xl p-4 space-y-2.5 text-xs"
        >
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-100">Anatomy3D · 开源模型与免责声明</span>
            <button
              type="button"
              onClick={onToggleAbout}
              aria-label="关闭关于信息"
              className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed">{ATTRIBUTION}</p>
          <p className="text-[11px] text-slate-400 leading-relaxed pt-1 border-t border-slate-800">
            本系统仅供医学解剖学习与临床推理训练，实际临床诊疗与侵入性操作须遵循经审核的专业医疗规范。
          </p>
        </div>
      )}
    </header>
  );
};
