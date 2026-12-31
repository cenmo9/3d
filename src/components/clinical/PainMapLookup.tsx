import React, { useMemo, useState } from 'react';
import { Crosshair, Eraser, Zap } from 'lucide-react';
import { CLINICAL_PROFILE_BY_KEY } from '../../data/anatomyCatalog';
import { PAIN_ZONES } from '../../data/clinicalExtensionsData';
import { NERVE_CATALOG } from '../../data/knowledgeGraph';
import type { ClinicalPointRecord } from '../../types/anatomy';
import type { PainZoneId } from '../../types/clinicalExtensions';
import { rankResponsibleMusclesByPainZones } from '../../utils/clinicalEngines';

interface PainMapLookupProps {
  selectedZones: PainZoneId[];
  allPoints: ClinicalPointRecord[];
  onToggleZone: (zoneId: PainZoneId) => void;
  onClearZones: () => void;
  onSelectStructure: (key: string) => void;
  onSelectPoint: (pointId: string) => void;
  onSelectNerve: (nerveId: string) => void;
}

interface ZoneHotspot {
  id: PainZoneId;
  view: 'anterior' | 'posterior';
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  shortLabel: string;
}

const ZONE_HOTSPOTS: ZoneHotspot[] = [
  // Anterior view (viewBox 0 0 180 320)
  { id: 'neck_lateral', view: 'anterior', cx: 105, cy: 60, rx: 12, ry: 11, shortLabel: '颈侧' },
  { id: 'shoulder_anterior', view: 'anterior', cx: 125, cy: 84, rx: 15, ry: 13, shortLabel: '肩前' },
  { id: 'chest_anterior', view: 'anterior', cx: 104, cy: 99, rx: 18, ry: 15, shortLabel: '前胸' },
  { id: 'elbow_lateral', view: 'anterior', cx: 139, cy: 132, rx: 11, ry: 13, shortLabel: '肘外' },
  { id: 'thigh_lateral', view: 'anterior', cx: 118, cy: 198, rx: 11, ry: 26, shortLabel: '股外侧' },
  { id: 'knee_anterior', view: 'anterior', cx: 107, cy: 238, rx: 12, ry: 13, shortLabel: '膝前' },
  // Posterior view (viewBox 0 0 180 320)
  { id: 'occiput_temple', view: 'posterior', cx: 90, cy: 36, rx: 18, ry: 14, shortLabel: '枕颞' },
  { id: 'scapula_medial', view: 'posterior', cx: 76, cy: 96, rx: 14, ry: 20, shortLabel: '肩胛内缘' },
  { id: 'lumbar_paraspinal', view: 'posterior', cx: 78, cy: 138, rx: 14, ry: 18, shortLabel: '腰旁' },
  { id: 'gluteal_deep', view: 'posterior', cx: 74, cy: 168, rx: 18, ry: 16, shortLabel: '臀深部' },
  { id: 'calf_posterior', view: 'posterior', cx: 73, cy: 256, rx: 11, ry: 20, shortLabel: '小腿后' },
  { id: 'heel_plantar', view: 'posterior', cx: 73, cy: 298, rx: 12, ry: 10, shortLabel: '足跟' },
];

export const PainMapLookup: React.FC<PainMapLookupProps> = ({
  selectedZones,
  allPoints,
  onToggleZone,
  onClearZones,
  onSelectStructure,
  onSelectPoint,
  onSelectNerve,
}) => {
  const [bodyView, setBodyView] = useState<'posterior' | 'anterior'>('posterior');

  const rankedResults = useMemo(
    () => rankResponsibleMusclesByPainZones(selectedZones),
    [selectedZones],
  );

  const visibleHotspots = useMemo(
    () => ZONE_HOTSPOTS.filter((h) => h.view === bodyView),
    [bodyView],
  );

  const activeZoneMetas = useMemo(
    () => PAIN_ZONES.filter((z) => selectedZones.includes(z.id)),
    [selectedZones],
  );

  const allSuspectedNerves = useMemo(() => {
    const names = new Set<string>();
    activeZoneMetas.forEach((z) => z.nerveEntrapments.forEach((n) => names.add(n)));
    return Array.from(names);
  }, [activeZoneMetas]);

  const findMatchingNerveId = (nerveLabel: string): string | null => {
    const found = NERVE_CATALOG.find(
      (n) => nerveLabel.includes(n.name) || n.name.includes(nerveLabel.split('（')[0]),
    );
    return found?.id ?? null;
  };

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="grid grid-cols-2 gap-1 p-0.5 rounded bg-[#0B1018] border border-slate-800/90 flex-1">
          <button
            type="button"
            onClick={() => setBodyView('posterior')}
            className={`py-1.5 text-xs font-medium rounded transition-colors ${
              bodyView === 'posterior'
                ? 'bg-slate-800 text-cyan-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            背面痛区
          </button>
          <button
            type="button"
            onClick={() => setBodyView('anterior')}
            className={`py-1.5 text-xs font-medium rounded transition-colors ${
              bodyView === 'anterior'
                ? 'bg-slate-800 text-cyan-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            正面痛区
          </button>
        </div>
        {selectedZones.length > 0 && (
          <button
            type="button"
            onClick={onClearZones}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-slate-800 text-slate-300 hover:text-white text-[11px] whitespace-nowrap shrink-0"
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>清空({selectedZones.length})</span>
          </button>
        )}
      </div>

      {/* Interactive 2D Anterior/Posterior Pain-Zone Map */}
      <div className="rounded-md bg-[#0B1018] border border-slate-800/90 p-2.5">
        <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
          <span>点选或叠加涂抹患者主诉疼痛区域</span>
          <span className="font-mono-tabular text-cyan-400">
            {bodyView === 'posterior' ? 'POSTERIOR' : 'ANTERIOR'}
          </span>
        </div>

        <svg
          viewBox="0 0 180 320"
          className="w-full max-h-[250px] mx-auto select-none"
          role="img"
          aria-label={bodyView === 'posterior' ? '人体背面疼痛区域点选图' : '人体正面疼痛区域点选图'}
        >
          {/* Minimal Clinical Body Silhouette */}
          <g fill="#151F30" stroke="#334155" strokeWidth="1.2">
            {/* Head & Neck */}
            <ellipse cx="90" cy="30" rx="16" ry="20" />
            <rect x="81" y="48" width="18" height="16" rx="4" />
            {/* Torso */}
            <path d="M56 68 Q90 60 124 68 L130 112 L117 156 L122 182 Q90 192 58 182 L63 156 L50 112 Z" />
            {/* Left & Right Arms */}
            <path d="M56 70 L39 116 L32 166 L44 168 L53 122 L61 92 Z" />
            <path d="M124 70 L141 116 L148 166 L136 168 L127 122 L119 92 Z" />
            {/* Left & Right Legs */}
            <path d="M59 180 L64 242 L66 304 L82 304 L84 240 L89 186 Z" />
            <path d="M121 180 L116 242 L114 304 L98 304 L96 240 L91 186 Z" />
          </g>

          {/* Midline & Spine / Sternum Reference */}
          <line
            x1="90"
            y1="56"
            x2="90"
            y2="178"
            stroke="#1E293B"
            strokeDasharray="3 3"
            strokeWidth="1"
          />
          {bodyView === 'posterior' && (
            <>
              <path d="M65 80 L83 84 L79 115 L63 105 Z" fill="none" stroke="#293548" strokeWidth="1" />
              <path d="M115 80 L97 84 L101 115 L117 105 Z" fill="none" stroke="#293548" strokeWidth="1" />
            </>
          )}

          {/* Clickable Pain Zones */}
          {visibleHotspots.map((hz) => {
            const active = selectedZones.includes(hz.id);
            return (
              <g
                key={hz.id}
                role="button"
                tabIndex={0}
                aria-pressed={active}
                aria-label={PAIN_ZONES.find((z) => z.id === hz.id)?.label ?? hz.shortLabel}
                onClick={() => onToggleZone(hz.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onToggleZone(hz.id);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                <ellipse
                  cx={hz.cx}
                  cy={hz.cy}
                  rx={hz.rx}
                  ry={hz.ry}
                  fill={active ? 'rgba(244, 63, 94, 0.58)' : 'rgba(56, 189, 248, 0.14)'}
                  stroke={active ? '#FB7185' : '#38BDF8'}
                  strokeWidth={active ? 1.8 : 1}
                />
                <text
                  x={hz.cx}
                  y={hz.cy + 3}
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight={active ? '700' : '500'}
                  fill={active ? '#FFF1F2' : '#CBD5E1'}
                  style={{ pointerEvents: 'none' }}
                >
                  {hz.shortLabel}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Quick Text Zone Toggles for Current View */}
        <div className="flex flex-wrap gap-1.5 mt-2 pt-2 border-t border-slate-800/80">
          {PAIN_ZONES.filter((z) => z.view === bodyView).map((z) => {
            const active = selectedZones.includes(z.id);
            return (
              <button
                key={z.id}
                type="button"
                onClick={() => onToggleZone(z.id)}
                aria-pressed={active}
                className={`px-2 py-1 rounded text-[11px] border transition-colors ${
                  active
                    ? 'bg-rose-500/20 border-rose-400/70 text-rose-100 font-medium'
                    : 'bg-[#101723] border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {z.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Reverse Lookup Results */}
      {selectedZones.length === 0 ? (
        <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800/80 text-xs text-slate-400 leading-relaxed">
          点击上方人体痛区（如<span className="text-slate-200">「肩胛骨内侧缘痛」</span>或
          <span className="text-slate-200">「臀部深处坐骨痛」</span>），系统将按匹配权重反查责任肌群、牵涉激痛点与潜在神经卡压，并同步高亮三维模型。
        </div>
      ) : (
        <div className="space-y-3">
          {/* Nerve Entrapment Alerts */}
          {allSuspectedNerves.length > 0 && (
            <div className="p-2.5 rounded-md bg-[#0C121D] border border-amber-500/35 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                <Zap className="w-3.5 h-3.5 shrink-0" />
                <span>优先排查的潜在神经卡压</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {allSuspectedNerves.map((nerveName) => {
                  const matchedId = findMatchingNerveId(nerveName);
                  return matchedId ? (
                    <button
                      key={nerveName}
                      type="button"
                      onClick={() => onSelectNerve(matchedId)}
                      className="text-[11px] px-2 py-1 rounded bg-amber-500/15 border border-amber-500/40 text-amber-200 hover:bg-amber-500/25 transition-colors"
                    >
                      {nerveName} →
                    </button>
                  ) : (
                    <span
                      key={nerveName}
                      className="text-[11px] px-2 py-1 rounded bg-slate-900 border border-slate-800 text-slate-300"
                    >
                      {nerveName}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Ranked Responsible Muscles */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>责任肌群权重排序（前 {rankedResults.length} 项）</span>
              <span className="text-cyan-400">已同步高亮 3D</span>
            </div>
            <ul className="space-y-1.5">
              {rankedResults.map((res, idx) => {
                const prof = CLINICAL_PROFILE_BY_KEY[res.structureKey];
                return (
                  <li
                    key={res.structureKey}
                    className="p-2.5 rounded-md bg-[#0C121D] border border-slate-800/90 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectStructure(res.structureKey)}
                        className="text-left group min-w-0"
                      >
                        <div className="text-xs font-semibold text-slate-100 group-hover:text-cyan-300 transition-colors">
                          {idx + 1}. {prof?.zhName ?? res.structureKey}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          覆盖痛区：{res.matchedZoneLabels.join('、')}
                        </div>
                      </button>
                      <span className="text-[11px] font-mono-tabular font-semibold text-rose-400 shrink-0">
                        权重 {res.score}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      {res.reasons[0]}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => onSelectStructure(res.structureKey)}
                        className="text-[11px] text-cyan-400 hover:text-cyan-300"
                      >
                        查看四维肌卡 →
                      </button>
                      {res.pointIds.map((pid) => {
                        const pt = allPoints.find((p) => p.id === pid);
                        if (!pt) return null;
                        return (
                          <button
                            key={pid}
                            type="button"
                            onClick={() => onSelectPoint(pid)}
                            className="inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded bg-rose-500/10 border border-rose-500/30 text-rose-200 hover:bg-rose-500/20"
                          >
                            <Crosshair className="w-3 h-3" />
                            <span>{pt.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
