import React, { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Crosshair,
  Database,
  Layers,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import {
  LUMBAR_CALIBRATION_TARGETS,
  LUMBAR_MODEL_VERSION,
  type LumbarCalibrationTarget,
} from '../../data/lumbarShowcaseData';
import type { DebugSurfacePick, MeshCatalogItem } from '../AnatomyViewer';
import type { Vec3Obj } from '../../types/anatomy';

export interface DebugCoordinatePickerProps {
  active: boolean;
  onToggleActive: () => void;
  lastPick: DebugSurfacePick | null;
  meshCatalog: MeshCatalogItem[];
  skinVisible: boolean;
  skinOpacity: number;
  onToggleSkinSurfaceMode: () => void;
  onFocusTarget: (pos: Vec3Obj, structureKey: string) => void;
  onClose: () => void;
}

export const DebugCoordinatePicker: React.FC<DebugCoordinatePickerProps> = ({
  active,
  onToggleActive,
  lastPick,
  meshCatalog,
  skinVisible,
  skinOpacity,
  onToggleSkinSurfaceMode,
  onFocusTarget,
  onClose,
}) => {
  const [selectedTarget, setSelectedTarget] = useState<LumbarCalibrationTarget>(
    LUMBAR_CALIBRATION_TARGETS[0],
  );
  const [capturedMap, setCapturedMap] = useState<Record<string, DebugSurfacePick>>({});
  const [meshSearch, setMeshSearch] = useState('');
  const [showMeshCatalog, setShowMeshCatalog] = useState(false);
  const [copiedMode, setCopiedMode] = useState<'json' | 'sql' | 'meshes' | null>(null);

  const effectivePick = lastPick ?? capturedMap[selectedTarget.id] ?? null;

  const filteredMeshes = useMemo(() => {
    const q = meshSearch.trim().toLowerCase();
    if (!q) return meshCatalog;
    return meshCatalog.filter(
      (m) =>
        m.meshName.toLowerCase().includes(q) ||
        m.structureKey.toLowerCase().includes(q) ||
        m.zhName.toLowerCase().includes(q),
    );
  }, [meshCatalog, meshSearch]);

  const jsonPayload = useMemo(() => {
    if (!effectivePick) return '';
    return JSON.stringify(
      {
        target_code: selectedTarget.code,
        target_name: selectedTarget.name,
        target_kind: selectedTarget.kind,
        mesh_name: effectivePick.meshName,
        structure_key: effectivePick.structureKey,
        side: effectivePick.side,
        position: effectivePick.position,
        normal: effectivePick.normal,
        model_version: effectivePick.modelVersion || LUMBAR_MODEL_VERSION,
        sex: effectivePick.sex,
      },
      null,
      2,
    );
  }, [effectivePick, selectedTarget]);

  const sqlUpdateStatement = useMemo(() => {
    if (!effectivePick) return '';
    const { x, y, z } = effectivePick.position;
    if (selectedTarget.kind === 'acupoint') {
      return `UPDATE tcm_acupoints\nSET coord_x = ${x}, coord_y = ${y}, coord_z = ${z}, model_version = '${effectivePick.modelVersion}'\nWHERE point_code = '${selectedTarget.code}';`;
    }
    return `UPDATE bone_landmarks bl\nJOIN anatomy_structures s ON s.id = bl.structure_id\nSET bl.coord_x = ${x}, bl.coord_y = ${y}, bl.coord_z = ${z}, bl.model_version = '${effectivePick.modelVersion}'\nWHERE s.code = '${selectedTarget.code}';`;
  }, [effectivePick, selectedTarget]);

  const handleBindPickToTarget = () => {
    if (!lastPick) return;
    setCapturedMap((prev) => ({ ...prev, [selectedTarget.id]: lastPick }));
  };

  const handleCopy = async (text: string, mode: 'json' | 'sql' | 'meshes') => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for restricted clipboard environments
    }
    setCopiedMode(mode);
    window.setTimeout(() => setCopiedMode(null), 1800);
  };

  return (
    <div
      data-testid="debug-coordinate-picker"
      className="fixed bottom-3 right-3 z-50 w-[390px] max-w-[calc(100vw-24px)] max-h-[82vh] flex flex-col bg-[#0C1320] border border-cyan-500/45 rounded-xl shadow-2xl text-slate-100 overflow-hidden"
    >
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-[#101B2D] border-b border-slate-700/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Crosshair className="w-4 h-4 text-cyan-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-[12px] font-semibold text-white truncate">
              3D 坐标标定器 · ?debug=1
            </div>
            <div className="text-[10px] text-cyan-300/80 font-mono truncate">
              {LUMBAR_MODEL_VERSION} · {meshCatalog.length} Meshes
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleActive}
            data-testid="debug-picker-toggle"
            className={`px-2 py-1 rounded text-[11px] font-medium border transition-colors ${
              active
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                : 'bg-slate-800 border-slate-600 text-slate-300 hover:text-white'
            }`}
          >
            {active ? '拾取 ON' : '拾取 OFF'}
          </button>
          <button
            type="button"
            onClick={onClose}
            title="退出调试模式"
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="p-3 overflow-y-auto space-y-3 text-[12px]">
        {/* Surface Mode Bar */}
        <div className="flex items-center justify-between gap-2 bg-[#111927] border border-slate-700/70 rounded-lg px-2.5 py-2">
          <div className="text-[11px] text-slate-300">
            当前拾取层：
            <span className="text-cyan-300 font-medium">
              {skinVisible && skinOpacity > 0.2 ? '无衣物素体表皮' : '深层肌骨表面'}
            </span>
          </div>
          <button
            type="button"
            onClick={onToggleSkinSurfaceMode}
            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] text-slate-200 flex items-center gap-1"
          >
            <Layers className="w-3 h-3 text-cyan-400" />
            切换表皮/深层
          </button>
        </div>

        {/* 10 Lumbar-Gluteal Calibration Targets */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-medium text-slate-300 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-amber-400" />
              腰臀部 10 项核心标定锚点（5 骨标 + 5 腧穴）
            </span>
            <span className="text-[10px] text-slate-400">
              已绑定 {Object.keys(capturedMap).length}/10
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {LUMBAR_CALIBRATION_TARGETS.map((target) => {
              const isSelected = selectedTarget.id === target.id;
              const isCaptured = Boolean(capturedMap[target.id]);
              return (
                <button
                  key={target.id}
                  type="button"
                  onClick={() => {
                    setSelectedTarget(target);
                    onFocusTarget(target.defaultPosition, target.structureKey);
                  }}
                  className={`text-left px-2 py-1.5 rounded border text-[11px] transition-colors ${
                    isSelected
                      ? 'bg-cyan-500/15 border-cyan-400/70 text-white'
                      : 'bg-[#111927] border-slate-700/70 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-medium truncate">{target.name}</span>
                    {isCaptured && <Check className="w-3 h-3 text-emerald-400 shrink-0" />}
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono truncate">
                    {target.code} · {target.kind === 'acupoint' ? '腧穴' : '骨标'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Picked Result */}
        <div className="bg-[#111927] border border-slate-700/80 rounded-lg p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-cyan-300">
              目标：{selectedTarget.name} ({selectedTarget.code})
            </span>
            {lastPick && (
              <button
                type="button"
                onClick={handleBindPickToTarget}
                className="px-2 py-0.5 rounded bg-emerald-600/25 border border-emerald-500/50 text-emerald-200 text-[10px] hover:bg-emerald-600/35"
              >
                绑定本次拾取
              </button>
            )}
          </div>
          <div className="text-[11px] text-slate-400">
            触诊基准：{selectedTarget.palpationAnchor}
          </div>

          {effectivePick ? (
            <>
              <div className="space-y-1 text-[11px] font-mono bg-[#090F1A] rounded p-2 border border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400 shrink-0">mesh_name:</span>
                  <span className="text-cyan-300 truncate" data-testid="debug-picked-mesh">
                    {effectivePick.meshName}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400 shrink-0">structure_key:</span>
                  <span className="text-emerald-300 truncate">{effectivePick.structureKey}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400 shrink-0">pos (m):</span>
                  <span className="text-amber-300" data-testid="debug-picked-pos">
                    ({effectivePick.position.x}, {effectivePick.position.y},{' '}
                    {effectivePick.position.z})
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400 shrink-0">normal:</span>
                  <span className="text-sky-300">
                    ({effectivePick.normal.x}, {effectivePick.normal.y}, {effectivePick.normal.z})
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleCopy(jsonPayload, 'json')}
                  className="flex-1 py-1.5 px-2 rounded bg-cyan-600/25 hover:bg-cyan-600/35 border border-cyan-500/50 text-cyan-100 text-[11px] flex items-center justify-center gap-1"
                >
                  {copiedMode === 'json' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-300" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedMode === 'json' ? '已复制 JSON' : '复制坐标 JSON'}
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(sqlUpdateStatement, 'sql')}
                  className="flex-1 py-1.5 px-2 rounded bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/45 text-amber-100 text-[11px] flex items-center justify-center gap-1"
                >
                  {copiedMode === 'sql' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-300" />
                  ) : (
                    <Database className="w-3.5 h-3.5" />
                  )}
                  {copiedMode === 'sql' ? '已复制 SQL' : '复制 SQL UPDATE'}
                </button>
              </div>
            </>
          ) : (
            <div className="text-[11px] text-slate-400 bg-[#090F1A] rounded p-2.5 border border-dashed border-slate-700">
              点击 3D 人体表皮或深层肌骨表面，即可自动捕获世界坐标 (x, y, z)、法向量与真实 GLB mesh_name。
            </div>
          )}
        </div>

        {/* GLB Mesh Catalog Export */}
        <div className="bg-[#111927] border border-slate-700/80 rounded-lg overflow-hidden">
          <button
            type="button"
            onClick={() => setShowMeshCatalog((v) => !v)}
            data-testid="debug-mesh-catalog-toggle"
            className="w-full px-2.5 py-2 flex items-center justify-between text-[11px] font-medium text-slate-200 hover:bg-slate-800/60"
          >
            <span className="flex items-center gap-1.5">
              <Code2 className="w-3.5 h-3.5 text-cyan-400" />
              导出 GLB 真实 Mesh 清单 ({meshCatalog.length})
            </span>
            <span className="text-slate-400">{showMeshCatalog ? '收起' : '展开'}</span>
          </button>

          {showMeshCatalog && (
            <div className="p-2.5 border-t border-slate-700/70 space-y-2">
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={meshSearch}
                    onChange={(e) => setMeshSearch(e.target.value)}
                    placeholder="过滤 mesh_name / 中文名..."
                    className="w-full bg-[#090F1A] border border-slate-700 rounded pl-7 pr-2 py-1 text-[11px] text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(JSON.stringify(meshCatalog, null, 2), 'meshes')}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] text-cyan-200 shrink-0"
                >
                  {copiedMode === 'meshes' ? '已复制' : '复制 JSON'}
                </button>
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1 pr-1 font-mono text-[10px]">
                {filteredMeshes.map((m, idx) => (
                  <div
                    key={`${m.meshName}-${idx}`}
                    className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-[#090F1A] border border-slate-800"
                  >
                    <span className="text-cyan-300 truncate">{m.meshName}</span>
                    <span className="text-slate-400 truncate">{m.zhName}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
