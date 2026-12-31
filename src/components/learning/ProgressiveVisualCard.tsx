import React from 'react';
import type {
  ProgressiveDiagramId,
  ProgressiveVisualType,
} from '../../types/progressiveLearning';

interface ProgressiveVisualCardProps {
  visualType: ProgressiveVisualType;
  diagramId?: ProgressiveDiagramId;
  revealed: boolean;
  structureLabel: string;
  large?: boolean;
}

/**
 * Spoiler-free 2D Lumbar-Gluteal schematic SVG renderer.
 * - Before answering (`revealed === false`): zero structure name text spoilers!
 * - `2d_pain`: Blue trigger point dots (#38BDF8) + warm orange-red gradient referral zones.
 * - `2d_anatomy`: Highlighted anatomical muscle silhouette / bony landmark pin / nerve path.
 */
export const ProgressiveVisualCard: React.FC<ProgressiveVisualCardProps> = ({
  visualType,
  diagramId,
  revealed,
  structureLabel,
  large = false,
}) => {
  if (!diagramId) return null;

  const isAnterior =
    diagramId === 'lg_psoas_anatomy' || diagramId === 'lg_pain_psoas';
  const isLateral =
    diagramId === 'lg_glut_med_anatomy' ||
    diagramId === 'lg_glut_min_anatomy' ||
    diagramId === 'lg_pain_glut_min' ||
    diagramId === 'lg_landmarks_ischial_gt';

  const viewLabel = isAnterior
    ? '腰盆前视图（无文字提示）'
    : isLateral
      ? '髋外侧视图（无文字提示）'
      : '腰臀后视图（无文字提示）';

  const isPain = visualType === '2d_pain';

  return (
    <div className="rounded-lg bg-[#0E1624] border border-slate-800 overflow-hidden shadow-lg">
      <div className="px-3.5 py-2 border-b border-slate-800/80 flex items-center justify-between text-xs text-slate-300">
        <span className="font-medium">{revealed ? `解剖图解 · ${structureLabel}` : viewLabel}</span>
        {isPain ? (
          <span className="inline-flex items-center gap-3 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-sky-300">
              <span className="w-2 h-2 rounded-full bg-sky-400 inline-block" />
              激痛点
            </span>
            <span className="inline-flex items-center gap-1.5 text-orange-300">
              <span className="w-2 h-2 rounded-full bg-orange-500 inline-block" />
              牵涉痛区
            </span>
          </span>
        ) : (
          <span className="text-[11px] text-cyan-300">
            {revealed ? '已揭晓' : '识形作答'}
          </span>
        )}
      </div>

      <div
        className={`${
          large ? 'p-4 md:p-6' : 'p-2'
        } flex items-center justify-center bg-gradient-to-b from-[#090E16] to-[#0D1522]`}
      >
        <svg
          viewBox="0 0 280 185"
          role="img"
          aria-label={revealed ? `${structureLabel}示意图` : '腰臀部无剧透解剖与疼痛示意图'}
          className={
            large
              ? 'w-full max-w-[460px] h-[260px] md:h-[340px]'
              : 'w-full max-w-[290px] h-[156px]'
          }
        >
          <defs>
            <radialGradient id="painGradWarm" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#EF4444" stopOpacity="0.82" />
              <stop offset="60%" stopColor="#F97316" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#F97316" stopOpacity="0.06" />
            </radialGradient>
            <linearGradient id="muscleHighlight" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#E11D48" stopOpacity="0.58" />
            </linearGradient>
          </defs>

          {/* Base Anatomical Wireframe (Posterior / Anterior / Lateral) */}
          {!isLateral ? (
            <g stroke="#334155" strokeWidth="1.2" fill="none">
              {/* Torso & Hip Outer Contour */}
              <path
                d="M 88 12 C 84 44, 88 64, 78 86 C 68 106, 68 134, 76 178 M 192 12 C 196 44, 192 64, 202 86 C 212 106, 212 134, 204 178"
                stroke="#475569"
                strokeWidth="1.5"
              />
              {/* Lower Ribs (T11-T12) */}
              <path d="M 134 26 Q 108 32 94 42" />
              <path d="M 146 26 Q 172 32 186 42" />
              <path d="M 135 38 Q 114 44 102 52" strokeDasharray="3 2" />
              <path d="M 145 38 Q 166 44 178 52" strokeDasharray="3 2" />

              {/* Lumbar Vertebrae L1-L5 */}
              {[34, 48, 62, 76, 90].map((y) => (
                <g key={y}>
                  <rect
                    x="133"
                    y={y}
                    width="14"
                    height="10"
                    rx="2"
                    fill="#1E293B"
                    stroke="#475569"
                  />
                  {/* Transverse processes */}
                  <line x1="122" y1={y + 5} x2="133" y2={y + 5} stroke="#334155" />
                  <line x1="147" y1={y + 5} x2="158" y2={y + 5} stroke="#334155" />
                </g>
              ))}

              {/* Pelvis & Iliac Wings */}
              <path
                d="M 130 102 C 110 88, 86 90, 82 108 C 78 126, 92 142, 114 146 L 130 138 Z"
                fill="#131C2B"
                stroke="#475569"
              />
              <path
                d="M 150 102 C 170 88, 194 90, 198 108 C 202 126, 188 142, 166 146 L 150 138 Z"
                fill="#131C2B"
                stroke="#475569"
              />
              {/* Sacrum */}
              <polygon
                points="129,102 151,102 145,138 135,138"
                fill="#1E293B"
                stroke="#64748B"
              />
              {/* Femur Heads & Shafts */}
              <circle cx="96" cy="144" r="8" fill="#1E293B" stroke="#475569" />
              <circle cx="184" cy="144" r="8" fill="#1E293B" stroke="#475569" />
              <path d="M 88 144 L 82 180 M 102 148 L 100 180" />
              <path d="M 192 144 L 198 180 M 178 148 L 180 180" />
            </g>
          ) : (
            /* Lateral Hip & Pelvis Wireframe */
            <g stroke="#334155" strokeWidth="1.2" fill="none">
              <path
                d="M 110 10 C 102 52, 95 82, 96 122 C 98 146, 108 164, 116 180 M 174 10 C 180 54, 194 84, 190 124 C 186 148, 178 164, 172 180"
                stroke="#475569"
                strokeWidth="1.5"
              />
              {/* Lateral Iliac Crest & Wing */}
              <path
                d="M 108 82 C 118 58, 166 56, 178 82 C 182 100, 168 118, 146 122 C 122 120, 106 104, 108 82 Z"
                fill="#131C2B"
                stroke="#64748B"
              />
              {/* Greater Trochanter & Femur Shaft */}
              <path
                d="M 136 122 C 126 126, 124 140, 134 146 L 138 180 L 156 180 L 154 136 C 156 126, 146 120, 136 122 Z"
                fill="#1E293B"
                stroke="#64748B"
              />
              {/* Ischial Tuberosity (posterior-inferior) */}
              <circle cx="170" cy="126" r="7" fill="#1E293B" stroke="#475569" />
            </g>
          )}

          {/* === SPECIFIC DIAGRAM OVERLAYS === */}

          {/* LV.1 ANATOMY HIGHLIGHTS */}
          {diagramId === 'lg_ql_anatomy' && (
            <g>
              <polygon
                points="146,42 174,48 182,92 152,96"
                fill="url(#muscleHighlight)"
                stroke="#FB7185"
                strokeWidth="1.6"
              />
              <line x1="146" y1="42" x2="174" y2="48" stroke="#38BDF8" strokeWidth="2.4" />
              <line x1="152" y1="96" x2="182" y2="92" stroke="#38BDF8" strokeWidth="2.4" />
            </g>
          )}

          {diagramId === 'lg_multifidus_anatomy' && (
            <g>
              {[42, 56, 70, 84, 98].map((y) => (
                <g key={y}>
                  <path
                    d={`M 140 ${y} L 128 ${y + 15} L 136 ${y + 15} Z`}
                    fill="url(#muscleHighlight)"
                    stroke="#FB7185"
                    strokeWidth="1"
                  />
                  <path
                    d={`M 140 ${y} L 152 ${y + 15} L 144 ${y + 15} Z`}
                    fill="url(#muscleHighlight)"
                    stroke="#FB7185"
                    strokeWidth="1"
                  />
                </g>
              ))}
            </g>
          )}

          {diagramId === 'lg_glut_med_anatomy' && (
            <path
              d="M 114 78 C 128 64, 162 64, 174 80 L 146 132 L 132 132 Z"
              fill="url(#muscleHighlight)"
              stroke="#FB7185"
              strokeWidth="1.6"
            />
          )}

          {diagramId === 'lg_glut_min_anatomy' && (
            <path
              d="M 122 86 C 134 78, 152 80, 160 92 L 138 130 L 128 128 Z"
              fill="url(#muscleHighlight)"
              stroke="#38BDF8"
              strokeWidth="1.8"
            />
          )}

          {diagramId === 'lg_piriformis_anatomy' && (
            <g>
              <polygon
                points="148,112 188,136 186,144 146,126"
                fill="url(#muscleHighlight)"
                stroke="#FB7185"
                strokeWidth="1.6"
              />
              {/* Sciatic nerve hint below */}
              <path
                d="M 164 128 C 166 146, 164 162, 164 180"
                stroke="#FACC15"
                strokeWidth="2.5"
                strokeDasharray="4 2"
                fill="none"
              />
            </g>
          )}

          {diagramId === 'lg_landmarks_rib12' && (
            <g>
              <path
                d="M 145 38 Q 168 44 182 54"
                stroke="#38BDF8"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="176" cy="50" r="6" fill="#38BDF8" fillOpacity="0.3" stroke="#38BDF8" strokeWidth="2" />
            </g>
          )}

          {diagramId === 'lg_landmarks_iliac_crest' && (
            <g>
              <path
                d="M 84 102 C 92 88, 114 88, 128 98"
                stroke="#38BDF8"
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M 152 98 C 166 88, 188 88, 196 102"
                stroke="#38BDF8"
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
              />
              <line
                x1="82"
                y1="91"
                x2="198"
                y2="91"
                stroke="#38BDF8"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
            </g>
          )}

          {diagramId === 'lg_landmarks_facet_sij' && (
            <g>
              <circle cx="152" cy="82" r="5" fill="#38BDF8" fillOpacity="0.4" stroke="#38BDF8" strokeWidth="2" />
              <circle cx="152" cy="95" r="5" fill="#38BDF8" fillOpacity="0.4" stroke="#38BDF8" strokeWidth="2" />
              <path
                d="M 150 104 C 154 114, 152 126, 148 134"
                stroke="#F59E0B"
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          )}

          {diagramId === 'lg_landmarks_ischial_gt' && (
            <g>
              <circle cx="136" cy="134" r="8" fill="#38BDF8" fillOpacity="0.35" stroke="#38BDF8" strokeWidth="2.2" />
              <circle cx="170" cy="126" r="8" fill="#F59E0B" fillOpacity="0.35" stroke="#F59E0B" strokeWidth="2.2" />
            </g>
          )}

          {/* LV.3 PAIN REFERRAL MAPS (Blue Trigger Point + Warm Orange-Red Referral Zone) */}
          {diagramId === 'lg_pain_ql' && (
            <g>
              <ellipse cx="172" cy="98" rx="22" ry="14" fill="url(#painGradWarm)" />
              <ellipse cx="188" cy="136" rx="16" ry="16" fill="url(#painGradWarm)" />
              <ellipse cx="156" cy="118" rx="14" ry="14" fill="url(#painGradWarm)" />
              <circle cx="164" cy="64" r="4.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.4" />
              <circle cx="168" cy="82" r="4.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.4" />
            </g>
          )}

          {diagramId === 'lg_pain_glut_med' && (
            <g>
              <ellipse cx="164" cy="108" rx="34" ry="16" fill="url(#painGradWarm)" />
              <circle cx="158" cy="98" r="4.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.4" />
              <circle cx="178" cy="102" r="4.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.4" />
            </g>
          )}

          {diagramId === 'lg_pain_glut_min' && (
            <g>
              <path
                d="M 136 96 C 148 118, 152 148, 148 178"
                stroke="#F97316"
                strokeWidth="16"
                strokeLinecap="round"
                strokeOpacity="0.48"
                fill="none"
              />
              <ellipse cx="144" cy="134" rx="16" ry="38" fill="url(#painGradWarm)" />
              <circle cx="142" cy="96" r="4.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.4" />
            </g>
          )}

          {diagramId === 'lg_pain_piriformis' && (
            <g>
              <ellipse cx="172" cy="128" rx="22" ry="18" fill="url(#painGradWarm)" />
              <ellipse cx="174" cy="160" rx="14" ry="22" fill="url(#painGradWarm)" />
              <circle cx="168" cy="122" r="4.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.4" />
              <circle cx="180" cy="130" r="4.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.4" />
            </g>
          )}

          {diagramId === 'lg_pain_psoas' && (
            <g>
              {/* Vertical paraspinal band + anterior groin/upper thigh */}
              <ellipse cx="156" cy="70" rx="10" ry="36" fill="url(#painGradWarm)" />
              <ellipse cx="174" cy="150" rx="16" ry="22" fill="url(#painGradWarm)" />
              <circle cx="156" cy="84" r="4.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.4" />
              <circle cx="170" cy="126" r="4.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.4" />
            </g>
          )}

          {diagramId === 'lg_pain_erector' && (
            <g>
              <ellipse cx="156" cy="78" rx="13" ry="30" fill="url(#painGradWarm)" />
              <ellipse cx="166" cy="112" rx="18" ry="16" fill="url(#painGradWarm)" />
              <circle cx="154" cy="54" r="4.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.4" />
              <circle cx="155" cy="78" r="4.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.4" />
            </g>
          )}

          {diagramId === 'lg_pain_multifidus' && (
            <g>
              <ellipse cx="144" cy="96" rx="10" ry="18" fill="url(#painGradWarm)" />
              <circle cx="145" cy="90" r="4.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.4" />
              <circle cx="145" cy="104" r="4.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.4" />
            </g>
          )}

          {diagramId === 'lg_pain_glut_max' && (
            <g>
              <ellipse cx="168" cy="138" rx="26" ry="18" fill="url(#painGradWarm)" />
              <circle cx="156" cy="126" r="4.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.4" />
              <circle cx="176" cy="140" r="4.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.4" />
            </g>
          )}

          {/* LV.4 NERVE PATHWAY DIAGRAMS */}
          {diagramId === 'lg_nerve_l4_l5_s1' && (
            <g fill="none">
              <path d="M 146 78 C 168 92, 186 122, 186 178" stroke="#38BDF8" strokeWidth="2.4" />
              <path d="M 146 92 C 170 108, 178 138, 174 178" stroke="#FACC15" strokeWidth="2.8" />
              <path d="M 146 108 C 164 122, 166 150, 162 178" stroke="#FB7185" strokeWidth="2.4" />
              <circle cx="146" cy="78" r="3.5" fill="#38BDF8" />
              <circle cx="146" cy="92" r="3.5" fill="#FACC15" />
              <circle cx="146" cy="108" r="3.5" fill="#FB7185" />
            </g>
          )}

          {diagramId === 'lg_nerve_sciatic_piriformis' && (
            <g>
              <polygon
                points="148,112 188,132 186,140 146,124"
                fill="#F43F5E"
                fillOpacity="0.45"
                stroke="#FB7185"
                strokeWidth="1.4"
              />
              <path
                d="M 152 108 C 164 118, 166 130, 166 146 C 166 160, 166 170, 166 180"
                stroke="#FACC15"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="166" cy="134" r="6" fill="#FACC15" fillOpacity="0.3" stroke="#FACC15" strokeWidth="1.8" />
            </g>
          )}

          {diagramId === 'lg_nerve_sup_gluteal' && (
            <g>
              <polygon
                points="148,116 188,134 186,142 146,126"
                fill="#475569"
                fillOpacity="0.55"
                stroke="#94A3B8"
                strokeWidth="1.2"
              />
              <path
                d="M 152 110 C 162 104, 178 100, 192 106"
                stroke="#FACC15"
                strokeWidth="3.5"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="162" cy="107" r="5" fill="#FACC15" fillOpacity="0.35" stroke="#FACC15" strokeWidth="1.8" />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};
