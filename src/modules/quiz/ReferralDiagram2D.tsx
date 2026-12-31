import React from 'react';
import type { ReferralDiagramPreset } from '../../types/quiz';

interface ReferralDiagram2DProps {
  preset: ReferralDiagramPreset;
}

interface DiagramSpec {
  viewLabel: string;
  landmarkHint: string;
  silhouettePath: string;
  triggerPoints: Array<{ cx: number; cy: number }>;
  referredZones: Array<{ cx: number; cy: number; rx: number; ry: number; rot?: number; primary?: boolean }>;
}

const DIAGRAM_SPECS: Record<ReferralDiagramPreset, DiagramSpec> = {
  'upper-trapezius': {
    viewLabel: '后外侧头颈肩视图',
    landmarkHint: '参考骨标：乳突 · C7 棘突 · 肩峰',
    silhouettePath:
      'M105,28 C126,28 140,42 140,64 C140,80 132,92 124,99 L126,115 C144,120 176,128 188,144 L196,178 L168,180 L164,154 L152,186 L68,186 L58,154 L52,180 L28,178 L36,144 C48,128 78,120 92,115 L94,99 C84,92 74,78 74,62 C74,40 86,28 105,28 Z',
    triggerPoints: [{ cx: 142, cy: 122 }],
    referredZones: [
      { cx: 124, cy: 84, rx: 14, ry: 28, rot: -12, primary: true },
      { cx: 132, cy: 52, rx: 16, ry: 14, rot: 15, primary: true },
      { cx: 112, cy: 48, rx: 15, ry: 10, rot: -8 },
    ],
  },
  'pectoralis-major': {
    viewLabel: '前胸与肩前视图',
    landmarkHint: '参考骨标：锁骨 · 胸骨柄 · 腋前襞',
    silhouettePath:
      'M110,26 C122,26 128,36 128,48 L128,62 C152,66 178,74 188,92 L196,172 L168,172 L162,118 L156,186 L64,186 L58,118 L52,172 L24,172 L32,92 C42,74 68,66 92,62 L92,48 C92,36 98,26 110,26 Z',
    triggerPoints: [
      { cx: 142, cy: 84 },
      { cx: 132, cy: 106 },
    ],
    referredZones: [
      { cx: 136, cy: 102, rx: 24, ry: 22, rot: -8, primary: true },
      { cx: 166, cy: 96, rx: 16, ry: 22, rot: 14, primary: true },
      { cx: 174, cy: 136, rx: 11, ry: 24, rot: 4 },
    ],
  },
  infraspinatus: {
    viewLabel: '肩胛背面与肩前投影',
    landmarkHint: '参考骨标：肩胛冈 · 冈下窝 · 盂肱关节前缘',
    silhouettePath:
      'M110,28 C122,28 128,38 128,50 L128,62 C154,68 180,78 190,98 L196,174 L168,174 L162,120 L156,186 L64,186 L58,120 L52,174 L24,174 L30,98 C40,78 66,68 92,62 L92,50 C92,38 98,28 110,28 Z',
    triggerPoints: [{ cx: 144, cy: 102 }],
    referredZones: [
      { cx: 174, cy: 96, rx: 17, ry: 20, rot: 10, primary: true },
      { cx: 180, cy: 134, rx: 12, ry: 26, rot: 6 },
    ],
  },
  'quadratus-lumborum': {
    viewLabel: '腰背与骶髂后视图',
    landmarkHint: '参考骨标：第 12 肋 · L1–L5 棘突 · 髂嵴',
    silhouettePath:
      'M56,22 L164,22 L156,82 C164,102 172,126 168,154 L158,186 L116,186 L110,148 L104,186 L62,186 L52,154 C48,126 56,102 64,82 Z',
    triggerPoints: [{ cx: 132, cy: 76 }],
    referredZones: [
      { cx: 136, cy: 112, rx: 22, ry: 24, rot: 12, primary: true },
      { cx: 156, cy: 142, rx: 16, ry: 18, rot: -10 },
    ],
  },
  'gluteus-medius': {
    viewLabel: '臀后与大腿后外侧视图',
    landmarkHint: '参考骨标：髂后上棘 · 股骨大转子 · 坐骨结节',
    silhouettePath:
      'M58,20 L162,20 L168,66 C174,92 170,118 164,142 L156,186 L118,186 L110,114 L102,186 L64,186 L56,142 C50,118 46,92 52,66 Z',
    triggerPoints: [{ cx: 142, cy: 64 }],
    referredZones: [
      { cx: 134, cy: 84, rx: 26, ry: 24, rot: -6, primary: true },
      { cx: 146, cy: 142, rx: 15, ry: 36, rot: 4 },
    ],
  },
  'soleus-calf': {
    viewLabel: '小腿后侧与足跟视图',
    landmarkHint: '参考骨标：腘窝 · 承山穴 · 跟骨结节',
    silhouettePath:
      'M84,18 L136,18 L142,58 C144,82 134,108 124,132 L124,158 C128,166 130,176 122,184 L96,184 C90,176 92,166 96,158 L96,132 C86,108 76,82 78,58 Z',
    triggerPoints: [{ cx: 110, cy: 96 }],
    referredZones: [
      { cx: 110, cy: 168, rx: 18, ry: 18, primary: true },
      { cx: 110, cy: 136, rx: 12, ry: 20 },
    ],
  },
};

export const ReferralDiagram2D: React.FC<ReferralDiagram2DProps> = ({ preset }) => {
  const spec = DIAGRAM_SPECS[preset];

  return (
    <div className="rounded-md bg-[#0B1018] border border-slate-800 p-3 space-y-2">
      <div className="flex items-center justify-between text-[11px] text-slate-400">
        <span>{spec.viewLabel}</span>
        <span className="text-slate-500">蓝点: 激痛点 · 橙红: 牵涉痛区</span>
      </div>
      <div className="flex items-center justify-center bg-[#080C13] rounded border border-slate-800/70 py-2">
        <svg
          viewBox="0 0 220 204"
          className="w-48 h-44"
          role="img"
          aria-label={`二维牵涉痛示意图：${spec.viewLabel}`}
        >
          <defs>
            <radialGradient id={`ref-primary-${preset}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.82" />
              <stop offset="55%" stopColor="#f97316" stopOpacity="0.46" />
              <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`ref-spill-${preset}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fb923c" stopOpacity="0.62" />
              <stop offset="65%" stopColor="#f97316" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Subtle reference midline */}
          <line
            x1="110"
            y1="14"
            x2="110"
            y2="192"
            stroke="#1e293b"
            strokeWidth="1"
            strokeDasharray="3 3"
          />

          {/* Anatomical region silhouette */}
          <path
            d={spec.silhouettePath}
            fill="#162032"
            stroke="#334155"
            strokeWidth="1.5"
          />

          {/* Orange-red referred pain thermal halos */}
          {spec.referredZones.map((z, i) => (
            <ellipse
              key={i}
              cx={z.cx}
              cy={z.cy}
              rx={z.rx}
              ry={z.ry}
              transform={z.rot ? `rotate(${z.rot} ${z.cx} ${z.cy})` : undefined}
              fill={`url(#${z.primary ? `ref-primary-${preset}` : `ref-spill-${preset}`})`}
            />
          ))}

          {/* Blue trigger point markers */}
          {spec.triggerPoints.map((tp, i) => (
            <g key={i}>
              <circle cx={tp.cx} cy={tp.cy} r="7.5" fill="#38bdf8" fillOpacity="0.24" />
              <circle
                cx={tp.cx}
                cy={tp.cy}
                r="4"
                fill="#0ea5e9"
                stroke="#e0f2fe"
                strokeWidth="1.5"
              />
            </g>
          ))}
        </svg>
      </div>
      <div className="text-[11px] text-slate-500 text-center">{spec.landmarkHint}</div>
    </div>
  );
};
