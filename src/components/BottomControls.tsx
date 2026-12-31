import React, { useEffect, useState } from 'react';
import { BookmarkPlus, ChevronDown, ChevronUp, RotateCcw, X } from 'lucide-react';
import type { AnatomySex } from 'open-anatomy-3d';
import type { CameraPreset, LayerPresetId } from '../types/anatomy';
import type { ViewerInteractionMode } from '../types/knowledgeGraph';
import type { SavedCameraView } from '../types/v3Clinical';

interface BottomControlsProps {
  sex: AnatomySex;
  onChangeSex: (sex: AnatomySex) => void;
  activePreset: LayerPresetId;
  onApplyPreset: (preset: LayerPresetId) => void;
  viewerMode: ViewerInteractionMode;
  onChangeViewerMode: (mode: ViewerInteractionMode) => void;
  skinOpacity: number;
  onChangeSkinOpacity: (val: number) => void;
  onCameraPreset: (preset: CameraPreset) => void;
  savedViews: SavedCameraView[];
  onSaveCurrentView: () => void;
  onRestoreSavedView: (view: SavedCameraView) => void;
  onDeleteSavedView: (id: string) => void;
  hasHiddenOrIsolated: boolean;
  onRestoreAll: () => void;
  /** Compact single-row floating capsule for immersive quiz mode */
  quizMinimal?: boolean;
  onQuizResetView?: () => void;
}

const CAMERA_VIEWS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'anterior', label: '前' },
  { id: 'posterior', label: '后' },
  { id: 'left', label: '左' },
  { id: 'right', label: '右' },
  { id: 'superior', label: '上' },
  { id: 'inferior', label: '下' },
  { id: 'reset', label: '复位' },
];

const QUIZ_CAMERA_VIEWS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'anterior', label: '前' },
  { id: 'posterior', label: '后' },
  { id: 'left', label: '左' },
  { id: 'right', label: '右' },
];

const VIEWER_MODES: Array<{ id: ViewerInteractionMode; label: string }> = [
  { id: 'standard', label: '标准' },
  { id: 'single', label: '单结构' },
  { id: 'related', label: '关联' },
  { id: 'clinical', label: '临床' },
  { id: 'layered', label: '分层剥离' },
];

const LAYER_PRESETS: Array<{ id: LayerPresetId; label: string }> = [
  { id: 'musculoskeletal', label: '肌骨' },
  { id: 'muscles-only', label: '仅肌肉' },
  { id: 'skeleton-only', label: '仅骨骼' },
  { id: 'internal-organs', label: '内脏' },
  { id: 'neurovascular', label: '神经血管' },
];

export const BottomControls: React.FC<BottomControlsProps> = ({
  sex,
  onChangeSex,
  activePreset,
  onApplyPreset,
  viewerMode,
  onChangeViewerMode,
  skinOpacity,
  onChangeSkinOpacity,
  onCameraPreset,
  savedViews,
  onSaveCurrentView,
  onRestoreSavedView,
  onDeleteSavedView,
  hasHiddenOrIsolated,
  onRestoreAll,
  quizMinimal = false,
  onQuizResetView,
}) => {
  const [collapsed, setCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 768) {
        setCollapsed(true);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Compact single-row floating capsule for immersive quiz mode
  if (quizMinimal) {
    const skinPct = Math.round(skinOpacity * 100);
    return (
      <div
        data-testid="quiz-minimal-controls"
        className="pointer-events-none absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex items-center max-w-[96%]"
      >
        <div className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#111927] border border-slate-700/85 shadow-xl">
          {/* Quick 4-direction views */}
          <div
            role="group"
            aria-label="快捷视角切换"
            className="flex items-center gap-0.5 bg-[#0B1018] p-0.5 rounded-md border border-slate-800"
          >
            {QUIZ_CAMERA_VIEWS.map((view) => (
              <button
                key={view.id}
                type="button"
                onClick={() => onCameraPreset(view.id)}
                className="px-2 py-1 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded transition-colors whitespace-nowrap"
              >
                {view.label}
              </button>
            ))}
          </div>

          <span aria-hidden="true" className="w-px h-4 bg-slate-800 shrink-0" />

          {/* Labeled Skin Opacity Slider (for inspecting deep muscles beneath skin) */}
          <label className="flex items-center gap-2 text-[11px] text-slate-300 whitespace-nowrap shrink-0">
            <span className="text-slate-400">皮肤透明度</span>
            <input
              type="range"
              min={0}
              max={75}
              step={5}
              value={skinPct}
              onChange={(e) => onChangeSkinOpacity(Number(e.target.value) / 100)}
              aria-label="皮肤透明度"
              className="w-20 sm:w-24 accent-cyan-400 cursor-pointer"
            />
            <span className="font-mono-tabular text-[11px] text-cyan-300 min-w-[30px] text-right">
              {skinPct}%
            </span>
          </label>

          <span aria-hidden="true" className="w-px h-4 bg-slate-800 shrink-0" />

          {/* Reset view */}
          <button
            type="button"
            onClick={() => {
              if (onQuizResetView) onQuizResetView();
              else onCameraPreset('reset');
            }}
            title="复位视角 (快捷键 R)"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
            <span>复位</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[96%] md:max-w-[820px]">
      {/* Collapse / Expand Handle */}
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        aria-expanded={!collapsed}
        aria-label={collapsed ? '展开三维视图控制栏' : '收起三维视图控制栏'}
        className="pointer-events-auto mb-1 inline-flex items-center gap-1 px-3 py-1 rounded-t-md bg-[#111927] border border-b-0 border-slate-700/80 text-[11px] text-slate-400 hover:text-slate-100 transition-colors whitespace-nowrap"
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3 h-3" />
            <span>展开三维控制</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3 h-3" />
            <span>收起控制</span>
          </>
        )}
      </button>

      {/* Main Dock (Solid dark clinical surface, no backdrop-filter over WebGL) */}
      {!collapsed && (
        <div className="pointer-events-auto flex flex-col items-center gap-1.5 px-3 py-2 rounded-lg bg-[#111927] border border-slate-700/80 shadow-xl max-w-full">
          {/* Row 1: Interaction Modes + 6-Direction Camera Views + Save View */}
          <div className="flex flex-wrap md:flex-nowrap items-center justify-center gap-2 max-w-full">
            <div
              role="group"
              aria-label="三维交互模式"
              className="flex items-center gap-0.5 bg-[#0B1018] p-0.5 rounded-md border border-slate-800 overflow-x-auto max-w-full"
            >
              {VIEWER_MODES.map((m) => {
                const active = viewerMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeViewerMode(m.id)}
                    aria-pressed={active}
                    className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>

            <span aria-hidden="true" className="hidden md:block w-px h-5 bg-slate-800" />

            <div
              role="group"
              aria-label="解剖视角切换"
              className="flex items-center gap-0.5 bg-[#0B1018] p-0.5 rounded-md border border-slate-800"
            >
              {CAMERA_VIEWS.map((view) => (
                <button
                  key={view.id}
                  type="button"
                  onClick={() => onCameraPreset(view.id)}
                  className="px-1.5 py-1 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded transition-colors whitespace-nowrap shrink-0"
                >
                  {view.label}
                </button>
              ))}
              <button
                type="button"
                onClick={onSaveCurrentView}
                title="保存当前自定义三维视角"
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-cyan-300 hover:bg-slate-800 rounded transition-colors whitespace-nowrap shrink-0"
              >
                <BookmarkPlus className="w-3 h-3" />
                <span>存视角</span>
              </button>
            </div>
          </div>

          {/* Row 2: System Layer Presets + Skin Slider + Sex Toggle + Restore */}
          <div className="flex flex-wrap md:flex-nowrap items-center justify-center gap-2 max-w-full">
            <div
              role="group"
              aria-label="系统图层预设"
              className="flex items-center gap-0.5 bg-[#0B1018] p-0.5 rounded-md border border-slate-800 overflow-x-auto max-w-full"
            >
              {LAYER_PRESETS.map((preset) => {
                const active = activePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onApplyPreset(preset.id)}
                    aria-pressed={active}
                    className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-slate-700 text-slate-100'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <label className="hidden lg:flex items-center gap-1.5 text-[11px] text-slate-400 whitespace-nowrap shrink-0">
              <span>皮肤</span>
              <input
                type="range"
                min={0}
                max={75}
                step={5}
                value={Math.round(skinOpacity * 100)}
                onChange={(e) => onChangeSkinOpacity(Number(e.target.value) / 100)}
                aria-label="皮肤透明度"
                className="w-16 accent-cyan-400 cursor-pointer"
              />
            </label>

            <div
              role="group"
              aria-label="性别解剖模型"
              className="flex items-center gap-0.5 bg-[#0B1018] p-0.5 rounded-md border border-slate-800 shrink-0"
            >
              <button
                type="button"
                onClick={() => onChangeSex('male')}
                aria-pressed={sex === 'male'}
                className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                  sex === 'male'
                    ? 'bg-slate-800 text-slate-100'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                男
              </button>
              <button
                type="button"
                onClick={() => onChangeSex('female')}
                aria-pressed={sex === 'female'}
                className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                  sex === 'female'
                    ? 'bg-slate-800 text-slate-100'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                女
              </button>
            </div>

            {hasHiddenOrIsolated && (
              <button
                type="button"
                onClick={onRestoreAll}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500/20 text-amber-200 text-[11px] font-medium hover:bg-amber-500/30 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                <span>还原</span>
              </button>
            )}
          </div>

          {/* Optional Row 3: Saved Custom Camera Views */}
          {savedViews.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1 border-t border-slate-800/80 w-full">
              <span className="text-[10px] text-slate-500">已存视角：</span>
              {savedViews.map((v) => (
                <div
                  key={v.id}
                  className="inline-flex items-center rounded bg-[#0B1018] border border-slate-800 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => onRestoreSavedView(v)}
                    className="px-2 py-0.5 text-[11px] text-cyan-300 hover:bg-slate-800 whitespace-nowrap"
                  >
                    {v.label}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSavedView(v.id)}
                    aria-label={`删除视角 ${v.label}`}
                    className="px-1 py-0.5 text-slate-500 hover:text-rose-400"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
