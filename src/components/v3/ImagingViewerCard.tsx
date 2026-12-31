import React, { useState } from 'react';
import { AlertTriangle, Crosshair, ShieldAlert } from 'lucide-react';
import { CLINICAL_PROFILE_BY_KEY } from '../../data/anatomyCatalog';
import type { ImagingAnnotation, ImagingCaseRecord } from '../../types/v3Clinical';
import { formatKnowledgeTypeZh } from '../../utils/v3Engines';

interface ImagingViewerCardProps {
  imagingCase: ImagingCaseRecord;
  onSelectStructure: (key: string) => void;
  onSelectNerve: (id: string) => void;
  onSelectLandmark: (id: string) => void;
}

function renderImagingBackgroundSvg(preset: ImagingCaseRecord['svgPreset']) {
  if (preset === 'lumbar_mri_sagittal') {
    return (
      <g>
        <rect x="0" y="0" width="240" height="170" fill="#05080F" />
        {/* Vertebral bodies L3, L4, L5, S1 */}
        <rect x="42" y="16" width="44" height="28" rx="4" fill="#334155" stroke="#64748B" strokeWidth="1" />
        <rect x="42" y="52" width="45" height="28" rx="4" fill="#334155" stroke="#64748B" strokeWidth="1" />
        <rect x="44" y="92" width="46" height="28" rx="4" fill="#334155" stroke="#64748B" strokeWidth="1" />
        <path d="M 48 128 L 94 128 L 86 158 L 56 158 Z" fill="#334155" stroke="#64748B" strokeWidth="1" />
        {/* Discs + L4-L5 posterior herniation */}
        <rect x="44" y="45" width="42" height="6" rx="2" fill="#94A3B8" opacity="0.7" />
        <path d="M 44 81 L 96 81 Q 108 85 96 90 L 44 90 Z" fill="#F59E0B" opacity="0.85" />
        <rect x="46" y="121" width="42" height="6" rx="2" fill="#64748B" opacity="0.7" />
        {/* T2 bright CSF thecal sac */}
        <path d="M 102 10 L 138 10 L 134 162 L 106 162 Q 112 85 102 10 Z" fill="#E2E8F0" opacity="0.75" />
        {/* Cauda equina nerve threads */}
        <path d="M 118 12 Q 124 85 120 158" stroke="#475569" strokeWidth="1.5" fill="none" />
        <path d="M 124 12 Q 128 85 125 158" stroke="#475569" strokeWidth="1.2" fill="none" />
        {/* Ligamentum flavum & spinous processes */}
        <path d="M 142 22 L 178 30 L 176 42 L 142 36 Z" fill="#475569" />
        <path d="M 142 62 L 180 70 L 178 84 L 142 76 Z" fill="#475569" />
        <path d="M 142 102 L 180 110 L 176 124 L 142 116 Z" fill="#475569" />
        {/* Paraspinal multifidus / erector spinae muscle layer */}
        <path d="M 184 14 Q 214 85 198 160 L 180 158 Q 190 85 178 16 Z" fill="#1E293B" stroke="#475569" strokeWidth="1" />
      </g>
    );
  }

  if (preset === 'lumbar_ct_axial') {
    return (
      <g>
        <rect x="0" y="0" width="240" height="170" fill="#060A12" />
        {/* Abdomen / torso outline */}
        <ellipse cx="120" cy="88" rx="96" ry="68" fill="#111827" stroke="#334155" strokeWidth="1.2" />
        {/* Aorta & IVC anterior to body */}
        <circle cx="112" cy="52" r="7" fill="#991B1B" stroke="#F87171" strokeWidth="1.2" />
        <circle cx="129" cy="53" r="8" fill="#1E3A8A" stroke="#60A5FA" strokeWidth="1.2" />
        {/* Psoas & QL bilateral */}
        <ellipse cx="74" cy="90" rx="22" ry="15" fill="#1F2937" stroke="#475569" strokeWidth="1" />
        <ellipse cx="166" cy="90" rx="22" ry="15" fill="#1F2937" stroke="#475569" strokeWidth="1" />
        {/* Vertebral body + pedicles + transverse processes + facet joints + spinous process */}
        <ellipse cx="120" cy="84" rx="24" ry="18" fill="#CBD5E1" opacity="0.88" />
        <ellipse cx="120" cy="112" rx="11" ry="8" fill="#0F172A" stroke="#94A3B8" strokeWidth="1.2" />
        <path
          d="M 98 92 L 72 104 L 78 112 L 106 105 L 114 124 L 120 144 L 126 124 L 134 105 L 162 112 L 168 104 L 142 92"
          fill="#94A3B8"
          opacity="0.75"
        />
        {/* Erector spinae posterior */}
        <ellipse cx="94" cy="134" rx="19" ry="13" fill="#1E293B" stroke="#64748B" strokeWidth="1" />
        <ellipse cx="146" cy="134" rx="19" ry="13" fill="#1E293B" stroke="#64748B" strokeWidth="1" />
      </g>
    );
  }

  if (preset === 'shoulder_us_cuff') {
    return (
      <g>
        <rect x="0" y="0" width="240" height="170" fill="#04070D" />
        {/* Skin & subcutaneous echo band */}
        <rect x="14" y="14" width="212" height="14" fill="#334155" opacity="0.75" />
        {/* Deltoid striated hypoechoic band */}
        <rect x="14" y="30" width="212" height="34" fill="#1E293B" stroke="#475569" strokeWidth="1" />
        <line x1="20" y1="42" x2="218" y2="38" stroke="#64748B" strokeWidth="0.8" strokeDasharray="6 4" />
        <line x1="20" y1="54" x2="218" y2="50" stroke="#64748B" strokeWidth="0.8" strokeDasharray="8 5" />
        {/* Subacromial-subdeltoid bursa bright line */}
        <path d="M 16 74 Q 120 66 224 78" stroke="#E2E8F0" strokeWidth="2.5" fill="none" />
        {/* Supraspinatus tendon bird's beak */}
        <path d="M 24 84 Q 120 74 202 106 L 194 126 Q 118 102 24 114 Z" fill="#475569" stroke="#94A3B8" strokeWidth="1" />
        {/* Greater tuberosity hyperechoic cortex + acoustic shadow */}
        <path d="M 24 128 Q 118 112 214 144" stroke="#F8FAFC" strokeWidth="3.5" fill="none" />
        <path d="M 24 132 Q 118 116 214 148 L 214 166 L 24 166 Z" fill="#020617" opacity="0.92" />
      </g>
    );
  }

  // pelvis_xray_ap
  return (
    <g>
      <rect x="0" y="0" width="240" height="170" fill="#070B13" />
      {/* Iliac wings & sacrum */}
      <path d="M 102 32 L 138 32 L 132 94 L 120 106 L 108 94 Z" fill="#64748B" opacity="0.7" />
      <path d="M 98 38 Q 48 22 44 74 Q 46 98 76 112 L 98 92 Z" fill="#94A3B8" opacity="0.55" stroke="#CBD5E1" strokeWidth="1" />
      <path d="M 142 38 Q 192 22 196 74 Q 194 98 164 112 L 142 92 Z" fill="#94A3B8" opacity="0.55" stroke="#CBD5E1" strokeWidth="1" />
      {/* Femoral heads, necks, greater trochanters */}
      <circle cx="80" cy="102" r="13" fill="#CBD5E1" opacity="0.78" />
      <path d="M 70 108 L 52 114 L 56 156 L 76 156 L 78 118 Z" fill="#94A3B8" opacity="0.72" />
      <circle cx="160" cy="102" r="13" fill="#CBD5E1" opacity="0.78" />
      <path d="M 170 108 L 188 114 L 184 156 L 164 156 L 162 118 Z" fill="#94A3B8" opacity="0.72" />
    </g>
  );
}

export const ImagingViewerCard: React.FC<ImagingViewerCardProps> = ({
  imagingCase,
  onSelectStructure,
  onSelectNerve,
  onSelectLandmark,
}) => {
  const [activeAnnId, setActiveAnnId] = useState<string>(imagingCase.annotations[0]?.id ?? '');

  const activeAnnotation: ImagingAnnotation | undefined =
    imagingCase.annotations.find((a) => a.id === activeAnnId) ?? imagingCase.annotations[0];

  const handleClickAnnotation = (ann: ImagingAnnotation) => {
    setActiveAnnId(ann.id);
    if (ann.structureKey) {
      onSelectStructure(ann.structureKey);
    } else if (ann.nerveId) {
      onSelectNerve(ann.nerveId);
    } else if (ann.landmarkId) {
      onSelectLandmark(ann.landmarkId);
    }
  };

  return (
    <div className="space-y-4 text-xs leading-relaxed">
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-50">{imagingCase.title}</h3>
          <span className="font-mono-tabular text-[11px] font-semibold text-cyan-300 shrink-0">
            {imagingCase.modality}
          </span>
        </div>
        <div className="text-[11px] text-slate-400">{imagingCase.plane}</div>
      </div>

      {/* Interactive SVG Imaging Schematic with Clickable Callout Markers */}
      <div className="rounded-md overflow-hidden border border-slate-800 bg-[#05080F]">
        <svg
          viewBox="0 0 240 170"
          role="img"
          aria-label={`${imagingCase.title} 交互解剖标注图`}
          className="w-full h-auto block"
        >
          {renderImagingBackgroundSvg(imagingCase.svgPreset)}
          {imagingCase.annotations.map((ann, idx) => {
            const isActive = activeAnnotation?.id === ann.id;
            const fill = ann.isDanger ? '#F43F5E' : '#06B6D4';
            return (
              <g
                key={ann.id}
                className="cursor-pointer"
                onClick={() => handleClickAnnotation(ann)}
              >
                {isActive && (
                  <circle
                    cx={ann.x}
                    cy={ann.y}
                    r={13}
                    fill={fill}
                    opacity={0.28}
                  />
                )}
                <circle
                  cx={ann.x}
                  cy={ann.y}
                  r={8}
                  fill={fill}
                  stroke="#0B1018"
                  strokeWidth={1.8}
                />
                <text
                  x={ann.x}
                  y={ann.y + 3.2}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="700"
                  fill="#020617"
                >
                  {idx + 1}
                </text>
              </g>
            );
          })}
        </svg>
        <div className="px-2.5 py-1.5 bg-[#0C121D] border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-400">
          <span>点击图内编号联动 3D 结构</span>
          <span className="text-rose-400">红点 = 操作危险结构</span>
        </div>
      </div>

      {/* Active Annotation Detail */}
      {activeAnnotation && (
        <div
          className={`p-3 rounded-md border space-y-1.5 ${
            activeAnnotation.isDanger
              ? 'bg-rose-950/35 border-rose-500/50'
              : 'bg-[#0C121D] border-cyan-500/40'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`font-semibold inline-flex items-center gap-1.5 ${
                activeAnnotation.isDanger ? 'text-rose-300' : 'text-cyan-200'
              }`}
            >
              {activeAnnotation.isDanger ? (
                <AlertTriangle className="w-3.5 h-3.5" />
              ) : (
                <Crosshair className="w-3.5 h-3.5" />
              )}
              <span>{activeAnnotation.label}</span>
            </span>
          </div>
          <p className="text-slate-200 text-[11px]">{activeAnnotation.detail}</p>
        </div>
      )}

      {/* Annotation Legend List */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-medium text-slate-400">图谱标注点与三维结构联动</div>
        <div className="space-y-1">
          {imagingCase.annotations.map((ann, idx) => {
            const active = activeAnnotation?.id === ann.id;
            return (
              <button
                key={ann.id}
                type="button"
                onClick={() => handleClickAnnotation(ann)}
                className={`w-full text-left px-2.5 py-2 rounded border transition-colors flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-slate-800/90 border-cyan-500/50 text-slate-50'
                    : 'bg-[#0C121D] border-slate-800/80 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span className="truncate">
                  <span
                    className={`font-mono-tabular mr-2 font-semibold ${
                      ann.isDanger ? 'text-rose-400' : 'text-cyan-400'
                    }`}
                  >
                    0{idx + 1}
                  </span>
                  {ann.label}
                </span>
                <span className="text-[10px] text-cyan-400 shrink-0">
                  {ann.structureKey || ann.nerveId || ann.landmarkId ? '联动 3D →' : '解剖注记'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Imaging Summary & Procedural Risk */}
      <div className="space-y-2 pt-2 border-t border-slate-800/80">
        <div>
          <div className="text-[11px] text-slate-500">影像判读要点</div>
          <p className="text-slate-300 mt-0.5">{imagingCase.summary}</p>
        </div>
        <div className="p-2.5 rounded bg-rose-950/30 border border-rose-500/40 space-y-1">
          <div className="text-[11px] font-semibold text-rose-300 inline-flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>操作解剖危险提示</span>
          </div>
          <p className="text-[11px] text-rose-100/90">{imagingCase.proceduralRiskNote}</p>
        </div>
      </div>

      {/* Linked 3D Structures */}
      <div className="flex flex-wrap gap-1.5">
        {imagingCase.linkedStructureKeys.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => onSelectStructure(k)}
            className="px-2 py-1 rounded bg-[#0C121D] border border-slate-800 hover:border-cyan-500/50 text-[11px] text-slate-200"
          >
            查看：{CLINICAL_PROFILE_BY_KEY[k]?.zhName ?? k}
          </button>
        ))}
      </div>

      {/* Section VII: Knowledge Quality Control Block */}
      <div className="pt-2 border-t border-slate-800/80 text-[10px] text-slate-500 space-y-0.5">
        <div>
          知识属性：{formatKnowledgeTypeZh(imagingCase.quality.knowledgeType)} ·{' '}
          {imagingCase.quality.evidenceGrade} · {imagingCase.quality.version}
        </div>
        <div>
          参考来源：{imagingCase.quality.sourceReference}（{imagingCase.quality.scopeNote}）
        </div>
      </div>
    </div>
  );
};
