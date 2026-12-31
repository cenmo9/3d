import React, { useCallback, useEffect, useState } from 'react';
import { Box, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type {
  ProgressiveDiagramId,
  ProgressiveVisualType,
} from '../../types/progressiveLearning';
import { ProgressiveVisualCard } from './ProgressiveVisualCard';

interface Interactive2DStageCanvasProps {
  visualType: ProgressiveVisualType;
  diagramId?: ProgressiveDiagramId;
  revealed: boolean;
  structureLabel: string;
  resetNonce: number;
  onSwitchTo3D: () => void;
}

/**
 * Full-pane interactive 2D anatomy & referred-pain observation stage for immersive quiz mode.
 * Supports mouse-wheel zoom, pointer drag panning, quick zoom buttons, reset, and 1-click 3D comparison.
 */
export const Interactive2DStageCanvas: React.FC<Interactive2DStageCanvasProps> = ({
  visualType,
  diagramId,
  revealed,
  structureLabel,
  resetNonce,
  onSwitchTo3D,
}) => {
  const [scale, setScale] = useState<number>(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState<boolean>(false);
  const [dragOrigin, setDragOrigin] = useState<{ x: number; y: number } | null>(null);

  const resetTransform = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  // Reset zoom/pan when question diagram changes or user hits R / Reset
  useEffect(() => {
    resetTransform();
  }, [diagramId, resetNonce, resetTransform]);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.16 : -0.16;
    setScale((prev) => Math.min(2.6, Math.max(0.75, Number((prev + delta).toFixed(2)))));
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setDragging(true);
    setDragOrigin({ x: e.clientX - offset.x, y: e.clientY - offset.y });
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging || !dragOrigin) return;
    setOffset({
      x: Math.max(-240, Math.min(240, e.clientX - dragOrigin.x)),
      y: Math.max(-180, Math.min(180, e.clientY - dragOrigin.y)),
    });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!dragging) return;
    setDragging(false);
    setDragOrigin(null);
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  return (
    <div
      data-testid="immersive-2d-stage"
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className={`absolute inset-0 z-10 bg-[#0B1018] flex flex-col items-center justify-center overflow-hidden select-none ${
        dragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* Top-Right Switch to 3D Comparison Toggle */}
      <div className="absolute top-3.5 right-3.5 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={onSwitchTo3D}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#111927] hover:bg-slate-800 border border-cyan-500/45 text-xs font-medium text-cyan-200 transition-colors whitespace-nowrap shadow-md"
        >
          <Box className="w-3.5 h-3.5 text-cyan-400" />
          <span>切换到 3D 对照</span>
        </button>
      </div>

      {/* Top-Left Subtle Hint */}
      <div className="pointer-events-none absolute top-4 left-4 z-20 text-[11px] text-slate-400">
        {visualType === '2d_pain'
          ? '2D 牵涉痛与激痛点图谱 · 滚轮缩放 / 拖拽平移观察'
          : '2D 无剧透解剖示意图 · 滚轮缩放 / 拖拽平移观察'}
      </div>

      {/* Centered Zoomable & Draggable 2D Diagram */}
      <div
        className="w-[86%] max-w-[540px] transition-transform duration-75 will-change-transform"
        style={{
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
        }}
      >
        <ProgressiveVisualCard
          visualType={visualType}
          diagramId={diagramId}
          revealed={revealed}
          structureLabel={structureLabel}
          large
        />
      </div>

      {/* Minimal Bottom Floating Zoom & Reset Capsule */}
      <div
        aria-label="2D 图示缩放控制"
        className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#111927] border border-slate-700/80 shadow-xl"
      >
        <button
          type="button"
          onClick={() => setScale((s) => Math.max(0.75, Number((s - 0.2).toFixed(2))))}
          aria-label="缩小图示"
          className="inline-flex items-center justify-center w-7 h-7 rounded text-slate-300 hover:text-white hover:bg-slate-800"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <span className="text-[11px] font-mono-tabular text-slate-300 min-w-[44px] text-center">
          {Math.round(scale * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setScale((s) => Math.min(2.6, Number((s + 0.2).toFixed(2))))}
          aria-label="放大图示"
          className="inline-flex items-center justify-center w-7 h-7 rounded text-slate-300 hover:text-white hover:bg-slate-800"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <span className="h-4 w-px bg-slate-800 mx-0.5" aria-hidden="true" />
        <button
          type="button"
          onClick={resetTransform}
          className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs text-slate-300 hover:text-white hover:bg-slate-800 whitespace-nowrap"
        >
          <RotateCcw className="w-3 h-3" />
          <span>复位</span>
        </button>
      </div>
    </div>
  );
};
