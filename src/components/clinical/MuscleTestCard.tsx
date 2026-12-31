import React, { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { MuscleTestRecord } from '../../types/clinicalExtensions';

interface MuscleTestCardProps {
  tests: MuscleTestRecord[];
}

const CATEGORY_ZH: Record<MuscleTestRecord['category'], string> = {
  special: '特殊体格试验',
  stretch: '牵拉长度测试',
  resisted: '抗阻肌力试验',
};

const MotionLoopDiagram: React.FC<{
  test: MuscleTestRecord;
}> = ({ test }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % 3);
    }, 1800);
    return () => window.clearInterval(timer);
  }, [playing]);

  // Biomechanical lever angle shifts cleanly across the 3 exam phases
  const angles = [-18, 6, 30];
  const limbAngle = angles[stepIdx];

  return (
    <div className="rounded bg-[#0B1018] border border-slate-800/90 p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-cyan-300">
          动态查体力学示意（第 {stepIdx + 1}/3 步）
        </span>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? '暂停动作演示' : '播放动作演示'}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 text-[11px] text-slate-300 hover:text-white"
        >
          {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          <span>{playing ? '暂停' : '演示'}</span>
        </button>
      </div>

      {test.videoUrl ? (
        <video
          src={test.videoUrl}
          controls
          loop
          muted
          playsInline
          className="w-full rounded border border-slate-800"
        />
      ) : (
        <svg
          viewBox="0 0 220 76"
          className="w-full h-[76px]"
          role="img"
          aria-label={`${test.testName}三步力学示意`}
        >
          {/* Baseline Reference */}
          <line x1="20" y1="62" x2="200" y2="62" stroke="#1E293B" strokeWidth="1.5" />
          {/* Proximal Segment */}
          <line x1="48" y1="54" x2="104" y2="46" stroke="#64748B" strokeWidth="5" strokeLinecap="round" />
          {/* Joint Pivot */}
          <circle cx="104" cy="46" r="5" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
          {/* Dynamic Distal Lever */}
          <g
            transform={`rotate(${limbAngle} 104 46)`}
            style={{ transition: 'transform 450ms ease' }}
          >
            <line
              x1="104"
              y1="46"
              x2="164"
              y2="36"
              stroke="#E2E8F0"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <circle cx="164" cy="36" r="3.5" fill="#F43F5E" />
            {/* Resistance / Stretch Force Arrow */}
            <path
              d="M158 18 L174 28 L161 32"
              fill="none"
              stroke="#F59E0B"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          {/* Phase Indicators */}
          {[0, 1, 2].map((i) => (
            <g key={i} onClick={() => setStepIdx(i)} className="cursor-pointer">
              <rect
                x={20 + i * 62}
                y="67"
                width="54"
                height="4"
                rx="2"
                fill={i === stepIdx ? '#22D3EE' : '#1E293B'}
              />
            </g>
          ))}
        </svg>
      )}

      <div className="text-[11px] text-slate-200 leading-snug">
        {test.motionSteps[stepIdx]}
      </div>
    </div>
  );
};

export const MuscleTestCard: React.FC<MuscleTestCardProps> = ({ tests }) => {
  if (tests.length === 0) {
    return (
      <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800/80 text-xs text-slate-400">
        当前肌肉的专项体格检查操作尚未收录，可结合肌肉起止点与功能执行「反向牵拉」与「同向等长抗阻」进行临床筛查。
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {tests.map((test) => (
        <div
          key={test.id}
          className="p-3 rounded-md bg-[#0C121D] border border-slate-800/90 space-y-2.5 text-xs"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-semibold text-slate-100">{test.testName}</div>
              <div className="text-[11px] text-slate-500">{test.enName}</div>
            </div>
            <span className="text-[10px] font-medium text-cyan-300 shrink-0">
              {CATEGORY_ZH[test.category]}
            </span>
          </div>

          <MotionLoopDiagram test={test} />

          <div className="space-y-1.5 text-[11px] leading-relaxed">
            <div>
              <span className="text-slate-500">体位：</span>
              <span className="text-slate-200">{test.patientPosition}</span>
            </div>
            <div>
              <span className="text-slate-500">操作：</span>
              <span className="text-slate-300">{test.procedure}</span>
            </div>
            <div>
              <span className="text-rose-400 font-medium">阳性体征：</span>
              <span className="text-rose-200/90">{test.positiveSign}</span>
            </div>
            <div className="pt-1 border-t border-slate-800/70 text-slate-400">
              <span className="text-amber-300/90">鉴别提示：</span>
              <span>{test.differentialNote}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
