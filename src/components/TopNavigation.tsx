import React, { useState } from 'react';
import { Crosshair, Info, Menu, X } from 'lucide-react';
import { ATTRIBUTION } from 'open-anatomy-3d';
import type { V3Workbench } from '../types/v3Clinical';

interface TopNavigationProps {
  activeWorkbench: V3Workbench;
  onSelectWorkbench: (wb: V3Workbench) => void;
  isPinMode: boolean;
  onTogglePinMode: () => void;
  onOpenMobileNav: () => void;
}

const WORKBENCH_ITEMS: Array<{ id: V3Workbench; label: string; shortLabel: string }> = [
  { id: 'anatomy-imaging', label: '解剖影像', shortLabel: '解剖' },
  { id: 'pain-exam', label: '疼痛查体', shortLabel: '痛查' },
  { id: 'diagnosis', label: '临床诊断', shortLabel: '诊断' },
  { id: 'tcm-meridians', label: '中医经络', shortLabel: '经络' },
  { id: 'fuzhen', label: '浮针医学', shortLabel: '浮针' },
  { id: 'learning-ai', label: '学习考核', shortLabel: '考核' },
];

export const TopNavigation: React.FC<TopNavigationProps> = ({
  activeWorkbench,
  onSelectWorkbench,
  isPinMode,
  onTogglePinMode,
  onOpenMobileNav,
}) => {
  const [aboutOpen, setAboutOpen] = useState(false);

  return (
    <header className="shrink-0 bg-[#0F1623] border-b border-slate-800/90 z-30 relative">
      {/* Desktop Single-Row 3-Zone Bar / Mobile Row 1 */}
      <div className="h-13 md:h-14 flex items-center justify-between gap-4 md:gap-6 px-3.5 md:px-6">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenMobileNav}
            aria-label="打开导航列表"
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="text-base md:text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0">
            Anatomy3D
          </span>
          <span className="hidden lg:inline text-[11px] font-mono-tabular text-slate-500 whitespace-nowrap shrink-0">
            v3.0
          </span>
        </div>

        {/* Zone 2: Desktop 6 Top-Level v3.0 Workbenches */}
        <nav
          aria-label="Anatomy3D v3.0 核心功能模块"
          className="hidden md:flex items-center gap-5 lg:gap-7 py-1"
        >
          {WORKBENCH_ITEMS.map((item) => {
            const active = activeWorkbench === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectWorkbench(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative px-1 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'text-cyan-400'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 bottom-0 h-0.5 bg-cyan-400 rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Utility Info + Primary CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setAboutOpen((v) => !v)}
            aria-expanded={aboutOpen}
            aria-label="关于与模型许可"
            title="关于与开源许可"
            className={`inline-flex items-center justify-center w-8 h-8 rounded-md border transition-colors ${
              aboutOpen
                ? 'bg-cyan-500/15 border-cyan-500/45 text-cyan-200'
                : 'bg-[#121B2B] border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-700'
            }`}
          >
            <Info className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePinMode}
            aria-pressed={isPinMode}
            className={`inline-flex items-center gap-1.5 px-3 md:px-3.5 py-1.5 md:py-2 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              isPinMode
                ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                : 'bg-slate-800 text-slate-100 border border-slate-700 hover:bg-slate-700'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>{isPinMode ? '退出标点' : '三维标点'}</span>
          </button>
        </div>
      </div>

      {/* About / CC BY 4.0 Attribution Popover */}
      {aboutOpen && (
        <div
          role="dialog"
          aria-label="关于与开源许可"
          className="absolute top-[58px] right-4 md:right-6 z-50 w-[340px] max-w-[92vw] rounded-lg bg-[#101826] border border-slate-700 shadow-2xl p-4 space-y-2.5 text-xs"
        >
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-100">关于 Anatomy3D · 模型许可</span>
            <button
              type="button"
              onClick={() => setAboutOpen(false)}
              aria-label="关闭关于弹窗"
              className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed">{ATTRIBUTION}</p>
          <p className="text-[11px] text-slate-400 leading-relaxed pt-1.5 border-t border-slate-800">
            本系统仅供医学解剖学习与病例推理记录，实际临床诊断与侵入性操作须遵循经审核专业医疗规范。
          </p>
        </div>
      )}

      {/* Mobile Full-Width 6-Entrance Strip (zero clipping at 390px) */}
      <nav
        aria-label="移动端六大功能模块"
        className="md:hidden grid grid-cols-6 border-t border-slate-800/80 bg-[#0C121D]"
      >
        {WORKBENCH_ITEMS.map((item) => {
          const active = activeWorkbench === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectWorkbench(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative py-2 text-[11px] font-medium text-center whitespace-nowrap transition-colors ${
                active
                  ? 'text-cyan-400 bg-slate-800/40'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {item.shortLabel}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-1.5 right-1.5 bottom-0 h-0.5 bg-cyan-400 rounded-full"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
