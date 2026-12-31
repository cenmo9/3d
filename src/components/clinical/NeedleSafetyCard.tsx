import React from 'react';
import { AlertTriangle, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { ClinicalPointRecord } from '../../types/anatomy';
import type { TissueLayerType } from '../../types/clinicalExtensions';
import { getNeedleSafetyProfile } from '../../utils/clinicalEngines';

interface NeedleSafetyCardProps {
  point: ClinicalPointRecord;
}

const LAYER_STYLES: Record<TissueLayerType, { bar: string; label: string }> = {
  skin: { bar: 'bg-slate-400', label: '表皮' },
  fascia: { bar: 'bg-sky-400', label: '筋膜' },
  muscle: { bar: 'bg-emerald-400', label: '目标层' },
  deep_muscle: { bar: 'bg-amber-400', label: '深肌层' },
  danger: { bar: 'bg-rose-500', label: '危险层' },
};

export const NeedleSafetyCard: React.FC<NeedleSafetyCardProps> = ({ point }) => {
  const profile = getNeedleSafetyProfile(point);

  const dangerMeta =
    profile.dangerLevel === 'high'
      ? {
          icon: ShieldAlert,
          title: '高风险解剖区 · 严控深度与方向',
          border: 'border-rose-500/45',
          accent: 'text-rose-300',
        }
      : profile.dangerLevel === 'moderate'
        ? {
            icon: AlertTriangle,
            title: '中度风险区 · 关注深层血管神经',
            border: 'border-amber-500/40',
            accent: 'text-amber-300',
          }
        : {
            icon: ShieldCheck,
            title: '常规安全区 · 避开浅表血管神经',
            border: 'border-emerald-500/35',
            accent: 'text-emerald-300',
          };

  const DangerIcon = dangerMeta.icon;

  return (
    <div className={`p-3 rounded-md bg-[#0C121D] border ${dangerMeta.border} space-y-3`}>
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5">
          <div className="text-[11px] font-semibold text-slate-200">
            进针安全深度与解剖层次透视
          </div>
          <div className={`inline-flex items-center gap-1 text-[11px] ${dangerMeta.accent}`}>
            <DangerIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{dangerMeta.title}</span>
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-[10px] text-slate-500">建议安全深度</div>
          <div className="text-xs font-mono-tabular font-semibold text-cyan-300">
            {profile.safeDepthMm}
          </div>
        </div>
      </div>

      {/* Angle Guidance */}
      <div className="text-[11px] text-slate-300 bg-[#0B1018] border border-slate-800/80 rounded px-2.5 py-2">
        <span className="text-slate-500">进针方向：</span>
        <span>{profile.insertionAngle}</span>
      </div>

      {/* Layer-by-Layer Depth Ruler */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">
          由浅入深解剖剖面序列
        </div>
        <ol className="space-y-1.5">
          {profile.layers.map((layer, index) => {
            const st = LAYER_STYLES[layer.tissueType];
            return (
              <li
                key={`${layer.layerName}-${index}`}
                className="flex items-stretch gap-2.5 text-[11px]"
              >
                <div className="flex flex-col items-center shrink-0 pt-1">
                  <span className={`w-2 h-2 rounded-sm ${st.bar}`} aria-hidden="true" />
                  {index < profile.layers.length - 1 && (
                    <span className="w-px flex-1 bg-slate-800 mt-1" aria-hidden="true" />
                  )}
                </div>
                <div className="flex-1 min-w-0 pb-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-medium ${
                        layer.tissueType === 'danger' ? 'text-rose-300' : 'text-slate-200'
                      }`}
                    >
                      {layer.layerName}
                    </span>
                    <span className="font-mono-tabular text-[10px] text-slate-400 shrink-0">
                      {layer.depthRangeMm}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
                    {layer.note}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Danger Structures & Warning */}
      <div className="pt-2 border-t border-slate-800/80 space-y-1 text-[11px]">
        <div className="text-rose-300/90 font-medium">
          邻近危险结构：{profile.nearbyDangerStructures.join('、')}
        </div>
        <p className="text-slate-400 leading-relaxed">{profile.dangerNotes}</p>
      </div>
    </div>
  );
};
