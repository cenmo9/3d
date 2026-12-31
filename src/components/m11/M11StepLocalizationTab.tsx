import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileSearch,
  Plus,
  ShieldAlert,
  Stethoscope,
} from 'lucide-react';
import { CLINICAL_PROFILE_BY_KEY } from '../../data/anatomyCatalog';
import { PAIN_ZONES } from '../../data/clinicalExtensionsData';
import {
  PAIN_QUALITIES_LIST,
  RED_FLAG_OPTIONS,
} from '../../data/decisionRulesData';
import { NERVE_CATALOG } from '../../data/knowledgeGraph';
import type { PainZoneId } from '../../types/clinicalExtensions';
import type {
  ClinicalCaseRecord,
  ImagingEntry,
  ImagingMatchResult,
  PalpationFindingRecord,
  PainQuality,
} from '../../types/decisionEngine';

type LocalizationSubStep = 'step1_history' | 'step2_exam' | 'step3_imaging';

interface M11StepLocalizationTabProps {
  record: ClinicalCaseRecord;
  imagingMatch: ImagingMatchResult;
  onUpdateRecord: (updater: (prev: ClinicalCaseRecord) => ClinicalCaseRecord, auditAction?: string, auditDetail?: string) => void;
  onInspectStructure: (key: string) => void;
  onInspectNerve: (id: string) => void;
  onInspectLandmark: (id: string) => void;
}

const COMMON_STRUCTURES = [
  'back_muscles_l',
  'back_muscles_r',
  'gluteal_l',
  'gluteal_r',
  'hamstrings_l',
  'shin_muscles_l',
  'quadriceps_l',
  'spine_lumbar',
  'pelvis_sacrum',
  'neck_muscles',
  'shoulder_l',
];

const VERIFICATION_ZH: Record<PalpationFindingRecord['verificationLevel'], string> = {
  highly_related: '高度相关（触诊三步通过）',
  possibly_related: '可能相关（待交叉验证）',
  insufficient: '证据不足',
  not_supported: '不支持责任靶点',
};

export const M11StepLocalizationTab: React.FC<M11StepLocalizationTabProps> = ({
  record,
  imagingMatch,
  onUpdateRecord,
  onInspectStructure,
  onInspectNerve,
  onInspectLandmark,
}) => {
  const [subStep, setSubStep] = useState<LocalizationSubStep>('step1_history');

  // New palpation inline form
  const [newPalpKey, setNewPalpKey] = useState<string>('gluteal_l');
  const [newPalpTissue, setNewPalpTissue] = useState<PalpationFindingRecord['tissueType']>('肌肉');
  const [newPalpGrade, setNewPalpGrade] = useState<0 | 1 | 2 | 3>(2);
  const [newPalpTension, setNewPalpTension] = useState<PalpationFindingRecord['tissueTension']>('条索硬结');
  const [newPalpReproduce, setNewPalpReproduce] = useState<boolean>(true);
  const [newPalpCross, setNewPalpCross] = useState<boolean>(true);
  const [newPalpNote, setNewPalpNote] = useState<string>('');

  // New imaging entry form
  const [showAddImaging, setShowAddImaging] = useState(false);
  const [imgModality, setImgModality] = useState<ImagingEntry['modality']>('MRI');
  const [imgRegion, setImgRegion] = useState('腰椎平扫');
  const [imgOriginal, setImgOriginal] = useState('');
  const [imgInterp, setImgInterp] = useState('');
  const [imgSideMatch, setImgSideMatch] = useState(true);
  const [imgSegMatch, setImgSegMatch] = useState(true);
  const [imgMultilevel, setImgMultilevel] = useState(false);

  const togglePainZone = (zoneId: PainZoneId) => {
    onUpdateRecord(
      (prev) => {
        const exists = prev.history.painZoneIds.includes(zoneId);
        const nextZones = exists
          ? prev.history.painZoneIds.filter((z) => z !== zoneId)
          : [...prev.history.painZoneIds, zoneId];
        return {
          ...prev,
          history: { ...prev.history, painZoneIds: nextZones },
        };
      },
      '更新疼痛分布区',
      `切换痛区 ${zoneId}`,
    );
  };

  const togglePainQuality = (q: PainQuality) => {
    onUpdateRecord((prev) => {
      const exists = prev.history.painQualities.includes(q);
      return {
        ...prev,
        history: {
          ...prev.history,
          painQualities: exists
            ? prev.history.painQualities.filter((x) => x !== q)
            : [...prev.history.painQualities, q],
        },
      };
    });
  };

  const toggleRedFlag = (flagId: string) => {
    onUpdateRecord(
      (prev) => {
        const exists = prev.history.redFlags.includes(flagId);
        const nextFlags = exists
          ? prev.history.redFlags.filter((f) => f !== flagId)
          : [...prev.history.redFlags, flagId];
        return {
          ...prev,
          caseStatus: nextFlags.length > 0 ? 'referred' : prev.caseStatus === 'referred' ? 'diagnostic_review' : prev.caseStatus,
          history: { ...prev.history, redFlags: nextFlags },
        };
      },
      '更新红旗征筛查',
      `切换危险征象 ${flagId}`,
    );
  };

  const handleAddPalpation = (e: React.FormEvent) => {
    e.preventDefault();
    const label = CLINICAL_PROFILE_BY_KEY[newPalpKey]?.zhName ?? newPalpKey;
    const verificationLevel: PalpationFindingRecord['verificationLevel'] =
      newPalpReproduce && newPalpCross
        ? 'highly_related'
        : newPalpReproduce || newPalpGrade >= 2
          ? 'possibly_related'
          : 'insufficient';

    const item: PalpationFindingRecord = {
      id: `PALP-${Date.now()}`,
      structureKey: newPalpKey,
      structureLabel: label,
      tissueType: newPalpTissue,
      tendernessGrade: newPalpGrade,
      tissueTension: newPalpTension,
      reproducesFamiliarSymptom: newPalpReproduce,
      crossValidatedByMovement: newPalpCross,
      bilateralAsymmetry: true,
      verificationLevel,
      notes: newPalpNote.trim() || '已完成定位压痛与动作交叉复测。',
    };

    onUpdateRecord(
      (prev) => ({
        ...prev,
        examination: {
          ...prev.examination,
          palpationRecords: [item, ...prev.examination.palpationRecords],
        },
      }),
      '新增触诊三步验证',
      `绑定 3D 结构 ${label} (${verificationLevel})`,
    );
    setNewPalpNote('');
  };

  const handleAddImagingEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!imgOriginal.trim() && !imgInterp.trim()) return;
    const entry: ImagingEntry = {
      id: `IMG-${Date.now()}`,
      modality: imgModality,
      examDate: new Date().toISOString().slice(0, 10),
      bodyRegion: imgRegion.trim() || '未注明部位',
      reportOriginal: imgOriginal.trim() || '见临床解读。',
      clinicianInterpretation: imgInterp.trim() || imgOriginal.trim(),
      keyFindings: imgOriginal.trim() ? [imgOriginal.trim().slice(0, 48)] : ['已录入影像'],
      involvedSegments: imgMultilevel ? ['L4-L5', 'L5-S1'] : ['单一关注节段'],
      linkedStructureKeys: ['spine_lumbar'],
      linkedNerveIds: ['NRV-SCI'],
      linkedLandmarkIds: ['LM-L34-TP'],
      sideConsistentWithSymptoms: imgSideMatch,
      segmentConsistentWithSigns: imgSegMatch,
      multilevelAbnormality: imgMultilevel,
      safetyAlertNotes: '侵入性或手法操作前须结合解剖安全层次复核。',
    };
    onUpdateRecord(
      (prev) => ({
        ...prev,
        imaging: [entry, ...prev.imaging],
      }),
      '新增影像记录',
      `${entry.modality} · ${entry.bodyRegion}`,
    );
    setImgOriginal('');
    setImgInterp('');
    setShowAddImaging(false);
  };

  return (
    <div className="space-y-3 text-xs leading-relaxed">
      {/* 3-Step Localization Switcher */}
      <div
        role="tablist"
        aria-label="三步定位诊断切换"
        className="grid grid-cols-3 gap-1 p-1 rounded-md bg-[#0B1018] border border-slate-800"
      >
        {[
          { id: 'step1_history' as const, label: '1. 问诊定方向' },
          { id: 'step2_exam' as const, label: '2. 查体定靶点' },
          { id: 'step3_imaging' as const, label: '3. 影像定安全' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={subStep === item.id}
            onClick={() => setSubStep(item.id)}
            className={`py-1.5 px-2 rounded text-[11px] font-medium whitespace-nowrap transition-colors ${
              subStep === item.id
                ? 'bg-slate-800 text-cyan-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* ================= STEP 1: HISTORY & RED FLAGS ================= */}
      {subStep === 'step1_history' && (
        <div className="space-y-3">
          {/* Chief Complaint & NRS */}
          <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-200">主诉、痛区与疼痛强度 (NRS)</span>
              <span className="font-mono-tabular text-cyan-300 font-semibold">
                NRS {record.history.nrsPain} / 10
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="m11-primary-loc" className="block text-[10px] text-slate-400 mb-1">
                  主要疼痛部位
                </label>
                <input
                  id="m11-primary-loc"
                  type="text"
                  value={record.history.primaryLocation}
                  onChange={(e) =>
                    onUpdateRecord((p) => ({
                      ...p,
                      history: { ...p.history, primaryLocation: e.target.value },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-slate-100 text-[11px]"
                />
              </div>
              <div>
                <label htmlFor="m11-worst-pt" className="block text-[10px] text-slate-400 mb-1">
                  最痛点定位
                </label>
                <input
                  id="m11-worst-pt"
                  type="text"
                  value={record.history.worstPoint}
                  onChange={(e) =>
                    onUpdateRecord((p) => ({
                      ...p,
                      history: { ...p.history, worstPoint: e.target.value },
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-slate-100 text-[11px]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="m11-nrs-slider" className="flex justify-between text-[10px] text-slate-400">
                <span>拖动调整当前 NRS 疼痛评分</span>
                <span className="font-mono-tabular text-slate-300">{record.history.durationText}</span>
              </label>
              <input
                id="m11-nrs-slider"
                type="range"
                min={0}
                max={10}
                value={record.history.nrsPain}
                onChange={(e) =>
                  onUpdateRecord((p) => ({
                    ...p,
                    history: { ...p.history, nrsPain: Number(e.target.value) },
                  }))
                }
                className="w-full accent-cyan-400"
              />
            </div>

            {/* Pain Zones (3D Linked) */}
            <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
              <div className="text-[10px] text-slate-400">疼痛区域标记（联动 3D 解剖定位）</div>
              <div className="flex flex-wrap gap-1">
                {PAIN_ZONES.map((z) => {
                  const active = record.history.painZoneIds.includes(z.id);
                  return (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => togglePainZone(z.id)}
                      aria-pressed={active}
                      className={`px-2 py-1 rounded text-[10px] border whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-200 font-medium'
                          : 'bg-[#0B1018] border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {z.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pain Qualities */}
            <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
              <div className="text-[10px] text-slate-400">疼痛性质</div>
              <div className="flex flex-wrap gap-1">
                {PAIN_QUALITIES_LIST.map((q) => {
                  const active = record.history.painQualities.includes(q);
                  return (
                    <button
                      key={q}
                      type="button"
                      onClick={() => togglePainQuality(q)}
                      aria-pressed={active}
                      className={`px-2 py-0.5 rounded text-[10px] border whitespace-nowrap ${
                        active
                          ? 'bg-amber-500/20 border-amber-500/50 text-amber-200'
                          : 'bg-[#0B1018] border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {q}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Propagation & Motion Matrix */}
          <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2">
            <div className="font-semibold text-slate-200">传播路径与动作负荷诱发矩阵</div>
            <div className="text-[11px] text-slate-300 bg-[#0B1018] p-2 rounded border border-slate-800/80">
              路径：{record.history.propagation.origin} → {record.history.propagation.direction} →{' '}
              {record.history.propagation.endpoint}（{record.history.propagation.crossesJoint ? '跨关节放射' : '局限未跨关节'}）
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {record.history.motionMatrix.map((m, idx) => (
                <div
                  key={`${m.dimension}-${idx}`}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800/80 text-[11px]"
                >
                  <div className="min-w-0">
                    <span className="text-slate-400 mr-1.5">{m.dimension}</span>
                    <span className="text-slate-200">{m.movement}</span>
                  </div>
                  <select
                    aria-label={`${m.dimension} ${m.movement} 影响`}
                    value={m.effect}
                    onChange={(e) => {
                      const val = e.target.value as 'aggravates' | 'relieves' | 'neutral';
                      onUpdateRecord((prev) => ({
                        ...prev,
                        history: {
                          ...prev.history,
                          motionMatrix: prev.history.motionMatrix.map((item, i) =>
                            i === idx ? { ...item, effect: val } : item,
                          ),
                        },
                      }));
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] border bg-[#101723] shrink-0 ${
                      m.effect === 'aggravates'
                        ? 'border-rose-500/45 text-rose-300'
                        : m.effect === 'relieves'
                          ? 'border-emerald-500/45 text-emerald-300'
                          : 'border-slate-700 text-slate-400'
                    }`}
                  >
                    <option value="aggravates">加重症状</option>
                    <option value="relieves">缓解症状</option>
                    <option value="neutral">无明显变化</option>
                  </select>
                </div>
              ))}
            </div>
            <div className="text-[11px] text-slate-400">
              神经症状记录：<span className="text-slate-200">{record.history.sensoryAbnormalArea}</span> · 肌力：
              <span className="text-slate-200">{record.history.motorWeaknessNotes}</span>
            </div>
          </div>

          {/* Independent Red Flag Screening (P0 Highest Priority) */}
          <div className="p-3 rounded-md bg-[#0C121D] border border-rose-500/40 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-rose-300">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>独立危险征象初筛（P0 最高优先级）</span>
              </span>
              <span className="font-mono-tabular text-[10px] text-rose-200">
                已命中 {record.history.redFlags.length} 项
              </span>
            </div>
            <p className="text-[10px] text-slate-400">
              勾选任意红旗征将立即触发 P0 阻断并暂停常规手法/针刺/正骨建议，优先提示转诊或专科评估。
            </p>
            <div className="space-y-1.5">
              {RED_FLAG_OPTIONS.map((rf) => {
                const checked = record.history.redFlags.includes(rf.id);
                return (
                  <label
                    key={rf.id}
                    className={`flex items-start gap-2 p-2 rounded border cursor-pointer transition-colors ${
                      checked
                        ? 'bg-rose-950/40 border-rose-500/60 text-rose-100'
                        : 'bg-[#0B1018] border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleRedFlag(rf.id)}
                      className="mt-0.5 accent-rose-500 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium">{rf.label}</div>
                      <div className="text-[10px] text-slate-400">{rf.detail}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================= STEP 2: PHYSICAL EXAM (一看二摸三按四叩五量) ================= */}
      {subStep === 'step2_exam' && (
        <div className="space-y-3">
          {/* 一看 */}
          <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-1.5">
            <div className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
              <Eye className="w-3.5 h-3.5 text-cyan-400" />
              <span>一看（体态、步态与局部观察）</span>
            </div>
            <textarea
              aria-label="一看体态观察记录"
              rows={2}
              value={record.examination.inspectionNotes}
              onChange={(e) =>
                onUpdateRecord((p) => ({
                  ...p,
                  examination: { ...p.examination, inspectionNotes: e.target.value },
                }))
              }
              className="w-full px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-slate-200 text-[11px] resize-none"
            />
          </div>

          {/* 二摸（触诊三步验证） */}
          <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
                <Stethoscope className="w-3.5 h-3.5 text-cyan-400" />
                <span>二摸（结构化触诊三步验证）</span>
              </span>
              <span className="text-[10px] text-slate-400 font-mono-tabular">
                {record.examination.palpationRecords.length} 条记录
              </span>
            </div>

            <div className="space-y-2">
              {record.examination.palpationRecords.map((p) => (
                <div
                  key={p.id}
                  className="p-2.5 rounded bg-[#0B1018] border border-slate-800/90 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onInspectStructure(p.structureKey)}
                      className="text-[11px] font-semibold text-cyan-300 hover:underline text-left"
                    >
                      {p.structureLabel}（点击联动 3D）
                    </button>
                    <span className="text-[10px] font-mono-tabular text-amber-300 shrink-0">
                      压痛 {p.tendernessGrade}/3 · {p.tissueTension}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 text-[10px] text-slate-400">
                    <span>组织：{p.tissueType}</span>
                    <span>复现熟悉症状：{p.reproducesFamiliarSymptom ? '是' : '否'}</span>
                    <span>动作交叉验证：{p.crossValidatedByMovement ? '通过' : '待查'}</span>
                  </div>
                  <div className="text-[10px] text-emerald-300">
                    结论：{VERIFICATION_ZH[p.verificationLevel]}
                  </div>
                  <p className="text-[11px] text-slate-300">{p.notes}</p>
                </div>
              ))}
            </div>

            {/* Add New Palpation Bound to Real 3D Key */}
            <form onSubmit={handleAddPalpation} className="pt-2 border-t border-slate-800/80 space-y-2">
              <div className="text-[10px] font-semibold text-slate-300">新增触诊记录（绑定 3D 解剖结构）</div>
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  aria-label="触诊目标 3D 结构"
                  value={newPalpKey}
                  onChange={(e) => setNewPalpKey(e.target.value)}
                  className="px-2 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-200"
                >
                  {COMMON_STRUCTURES.map((k) => (
                    <option key={k} value={k}>
                      {CLINICAL_PROFILE_BY_KEY[k]?.zhName ?? k}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="组织类型"
                  value={newPalpTissue}
                  onChange={(e) =>
                    setNewPalpTissue(e.target.value as PalpationFindingRecord['tissueType'])
                  }
                  className="px-2 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-200"
                >
                  {(['肌肉', '肌腱', '筋膜', '韧带', '骨性标志', '神经通道', '关节间隙'] as const).map(
                    (t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ),
                  )}
                </select>
                <select
                  aria-label="压痛分级"
                  value={newPalpGrade}
                  onChange={(e) => setNewPalpGrade(Number(e.target.value) as 0 | 1 | 2 | 3)}
                  className="px-2 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-200"
                >
                  <option value={0}>压痛 0 级（无）</option>
                  <option value={1}>压痛 1 级（轻度）</option>
                  <option value={2}>压痛 2 级（明显）</option>
                  <option value={3}>压痛 3 级（退缩反应）</option>
                </select>
                <select
                  aria-label="组织张力"
                  value={newPalpTension}
                  onChange={(e) =>
                    setNewPalpTension(e.target.value as PalpationFindingRecord['tissueTension'])
                  }
                  className="px-2 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-200"
                >
                  {(['正常', '轻度紧张', '条索硬结', '板状僵硬'] as const).map((ts) => (
                    <option key={ts} value={ts}>
                      {ts}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-slate-300">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newPalpReproduce}
                    onChange={(e) => setNewPalpReproduce(e.target.checked)}
                    className="accent-cyan-500"
                  />
                  <span>复现患者熟悉症状</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newPalpCross}
                    onChange={(e) => setNewPalpCross(e.target.checked)}
                    className="accent-cyan-500"
                  />
                  <span>动作/负荷交叉验证</span>
                </label>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newPalpNote}
                  onChange={(e) => setNewPalpNote(e.target.value)}
                  placeholder="触诊层次、双侧对比及备注..."
                  className="flex-1 px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-200"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-cyan-500/20 border border-cyan-500/50 text-cyan-200 text-[11px] font-medium hover:bg-cyan-500/30 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3 h-3" />
                  <span>录入</span>
                </button>
              </div>
            </form>
          </div>

          {/* 三按（诱发与特殊试验） */}
          <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2">
            <div className="font-semibold text-slate-200">三按（特殊试验与诱发检查）</div>
            <div className="space-y-1.5">
              {record.examination.provocationTests.map((t) => (
                <div
                  key={t.id}
                  className="p-2.5 rounded bg-[#0B1018] border border-slate-800/90 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-100">{t.name}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      {(
                        [
                          { st: 'positive', label: '阳性 +' },
                          { st: 'negative', label: '阴性 -' },
                          { st: 'untested', label: '未查' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.st}
                          type="button"
                          onClick={() =>
                            onUpdateRecord(
                              (prev) => ({
                                ...prev,
                                examination: {
                                  ...prev.examination,
                                  provocationTests: prev.examination.provocationTests.map((item) =>
                                    item.id === t.id ? { ...item, status: opt.st } : item,
                                  ),
                                },
                              }),
                              '更新诱发试验结果',
                              `${t.name} -> ${opt.st}`,
                            )
                          }
                          className={`px-2 py-0.5 rounded text-[10px] border whitespace-nowrap ${
                            t.status === opt.st
                              ? opt.st === 'positive'
                                ? 'bg-rose-500/20 border-rose-500/50 text-rose-200 font-semibold'
                                : opt.st === 'negative'
                                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200 font-semibold'
                                  : 'bg-slate-800 border-slate-600 text-slate-200'
                              : 'bg-[#101723] border-slate-800 text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="text-[10px] text-slate-400">
                    目的：{t.purpose} · 阳性标准：{t.positiveCriteria}
                  </div>
                  <div className="text-[10px] text-amber-300/90">局限性：{t.limitations}</div>
                </div>
              ))}
            </div>
          </div>

          {/* 四叩 & 五量 */}
          <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2">
            <div className="font-semibold text-slate-200">四叩（棘突/椎旁叩击）与 五量（ROM / MMT 客观测量）</div>
            <div className="text-[11px] text-slate-300 bg-[#0B1018] p-2 rounded border border-slate-800/80">
              叩诊：{record.examination.percussionNotes}
            </div>
            <div className="space-y-1">
              {record.examination.measurements.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800/80 text-[11px]"
                >
                  <div>
                    <span className="text-slate-200 font-medium">{m.name}</span>
                    <span className="text-slate-500 ml-1.5">({m.side} · {m.posture})</span>
                  </div>
                  <span className="font-mono-tabular text-cyan-300 shrink-0">
                    {m.value}
                    {m.unit} / 参考 {m.normalRef}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Neuro Root vs Peripheral & Joint Intra vs Extra */}
          <div className="grid grid-cols-1 gap-2.5">
            <div className="p-3 rounded-md bg-[#0C121D] border border-amber-500/35 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-amber-200">神经根 vs 周围神经定位矩阵</span>
                <select
                  aria-label="神经定位假设类型"
                  value={record.examination.neuroAssessment.hypothesisType}
                  onChange={(e) =>
                    onUpdateRecord((p) => ({
                      ...p,
                      examination: {
                        ...p.examination,
                        neuroAssessment: {
                          ...p.examination.neuroAssessment,
                          hypothesisType: e.target.value as ClinicalCaseRecord['examination']['neuroAssessment']['hypothesisType'],
                        },
                      },
                    }))
                  }
                  className="px-2 py-0.5 rounded bg-[#0B1018] border border-slate-800 text-[10px] text-amber-200"
                >
                  <option value="radicular">偏向神经根受累</option>
                  <option value="peripheral">偏向周围神经卡压</option>
                  <option value="mixed">混合/双卡可能（待验证）</option>
                  <option value="uncertain">尚不明确</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[10px] text-slate-300">
                <div>疑似节段：{record.examination.neuroAssessment.suspectedRoots.join('、') || '无'}</div>
                <div>深腱反射：{record.examination.neuroAssessment.deepTendonReflexChange}</div>
                <div>皮节匹配：{record.examination.neuroAssessment.dermatomeSensoryMatch}</div>
                <div>通道压痛/Tinel：{record.examination.neuroAssessment.peripheralTinelOrChannelPos}</div>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {record.examination.neuroAssessment.suspectedPeripheralNerves.map((nid) => {
                  const n = NERVE_CATALOG.find((item) => item.id === nid);
                  return (
                    <button
                      key={nid}
                      type="button"
                      onClick={() => onInspectNerve(nid)}
                      className="px-2 py-1 rounded bg-amber-500/15 border border-amber-500/40 text-amber-200 text-[10px]"
                    >
                      3D 查看：{n?.name ?? nid}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-200">
                  关节内 vs 关节外鉴别（{record.examination.jointAssessment.targetJoint}）
                </span>
                <label className="inline-flex items-center gap-1.5 text-[10px] text-cyan-300 cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={record.examination.jointAssessment.stabilityAssessed}
                    onChange={(e) =>
                      onUpdateRecord(
                        (p) => ({
                          ...p,
                          examination: {
                            ...p.examination,
                            jointAssessment: {
                              ...p.examination.jointAssessment,
                              stabilityAssessed: e.target.checked,
                              stabilityStatus: e.target.checked ? 'stable' : 'untested',
                            },
                          },
                        }),
                        '更新关节稳定性评估',
                        e.target.checked ? '已完成稳定性评估' : '标记为未评估稳定性',
                      )
                    }
                    className="accent-cyan-500"
                  />
                  <span>已完成关节稳定性评估</span>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[10px]">
                <div className="p-2 rounded bg-[#0B1018] border border-slate-800/80">
                  <div className="text-slate-400 mb-1">关节内线索</div>
                  <div className="text-slate-200">
                    {record.examination.jointAssessment.intraArticularFindings.join('；')}
                  </div>
                </div>
                <div className="p-2 rounded bg-[#0B1018] border border-slate-800/80">
                  <div className="text-slate-400 mb-1">关节外线索</div>
                  <div className="text-slate-200">
                    {record.examination.jointAssessment.extraArticularFindings.join('；')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= STEP 3: IMAGING & CLINICAL CONCORDANCE ================= */}
      {subStep === 'step3_imaging' && (
        <div className="space-y-3">
          {/* Live Concordance Assessment Engine Card (Cases A / B / C / D) */}
          <div
            className={`p-3 rounded-md border space-y-2 ${
              imagingMatch.category === 'A_match'
                ? 'bg-emerald-950/25 border-emerald-500/45'
                : imagingMatch.category === 'D_multilevel' || imagingMatch.category === 'B_incidental'
                  ? 'bg-amber-950/25 border-amber-500/50'
                  : 'bg-[#0C121D] border-slate-700'
            }`}
          >
            <div className="flex items-center gap-1.5 font-semibold text-slate-100">
              {imagingMatch.category === 'A_match' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <span>{imagingMatch.label}</span>
            </div>
            <p className="text-[11px] text-slate-200">{imagingMatch.summary}</p>
            {imagingMatch.warnings.length > 0 && (
              <ul className="list-disc pl-4 space-y-0.5 text-[10px] text-amber-200/90">
                {imagingMatch.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            )}
            <div className="text-[10px] text-slate-400">
              下一步建议：{imagingMatch.nextSteps.join('；')}
            </div>
          </div>

          {/* Recorded Imaging Entries with Interactive Match Toggles */}
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
              <FileSearch className="w-3.5 h-3.5 text-cyan-400" />
              <span>已录入影像报告与临床核对（{record.imaging.length} 份）</span>
            </span>
            <button
              type="button"
              onClick={() => setShowAddImaging((v) => !v)}
              className="px-2 py-1 rounded bg-[#0C121D] border border-cyan-500/40 text-cyan-300 text-[10px] hover:bg-cyan-500/15 whitespace-nowrap"
            >
              {showAddImaging ? '收起录入' : '+ 录入新影像'}
            </button>
          </div>

          {showAddImaging && (
            <form
              onSubmit={handleAddImagingEntry}
              className="p-3 rounded-md bg-[#0C121D] border border-cyan-500/40 space-y-2"
            >
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  aria-label="影像模态"
                  value={imgModality}
                  onChange={(e) => setImgModality(e.target.value as ImagingEntry['modality'])}
                  className="px-2 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-200"
                >
                  <option value="MRI">MRI</option>
                  <option value="CT">CT</option>
                  <option value="X-ray">X 线</option>
                  <option value="Ultrasound">肌骨超声</option>
                  <option value="Other">其他</option>
                </select>
                <input
                  type="text"
                  value={imgRegion}
                  onChange={(e) => setImgRegion(e.target.value)}
                  placeholder="检查部位（如腰椎/肩关节）"
                  className="px-2 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-200"
                />
              </div>
              <textarea
                rows={2}
                value={imgOriginal}
                onChange={(e) => setImgOriginal(e.target.value)}
                placeholder="原始影像报告摘要..."
                className="w-full px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-200 resize-none"
              />
              <textarea
                rows={2}
                value={imgInterp}
                onChange={(e) => setImgInterp(e.target.value)}
                placeholder="医生结合查体的临床解读..."
                className="w-full px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-200 resize-none"
              />
              <div className="flex flex-wrap gap-3 text-[10px] text-slate-300">
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={imgSideMatch}
                    onChange={(e) => setImgSideMatch(e.target.checked)}
                    className="accent-cyan-500"
                  />
                  <span>侧别一致</span>
                </label>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={imgSegMatch}
                    onChange={(e) => setImgSegMatch(e.target.checked)}
                    className="accent-cyan-500"
                  />
                  <span>节段与体征一致</span>
                </label>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={imgMultilevel}
                    onChange={(e) => setImgMultilevel(e.target.checked)}
                    className="accent-amber-500"
                  />
                  <span>多节段异常（情况 D）</span>
                </label>
              </div>
              <button
                type="submit"
                className="w-full py-1.5 rounded bg-cyan-500 text-slate-950 font-semibold text-[11px] hover:bg-cyan-400"
              >
                保存影像并刷新匹配评估
              </button>
            </form>
          )}

          {record.imaging.map((img) => (
            <div
              key={img.id}
              className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-100">
                  {img.modality} · {img.bodyRegion}
                </span>
                <span className="font-mono-tabular text-[10px] text-slate-400">{img.examDate}</span>
              </div>
              <div className="p-2 rounded bg-[#0B1018] border border-slate-800/80 space-y-1 text-[11px]">
                <div className="text-[10px] text-slate-500">原始报告摘录</div>
                <p className="text-slate-300">{img.reportOriginal}</p>
              </div>
              <div className="text-[11px] text-slate-200">
                <span className="text-cyan-400 font-medium">医生解读：</span>
                {img.clinicianInterpretation}
              </div>

              {/* Live Concordance Flags (interactive to test A/B/C/D) */}
              <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-800/80 text-[10px]">
                <label className="inline-flex items-center gap-1 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={img.sideConsistentWithSymptoms}
                    onChange={(e) =>
                      onUpdateRecord((p) => ({
                        ...p,
                        imaging: p.imaging.map((item) =>
                          item.id === img.id
                            ? { ...item, sideConsistentWithSymptoms: e.target.checked }
                            : item,
                        ),
                      }))
                    }
                    className="accent-cyan-500"
                  />
                  <span>侧别与症状一致</span>
                </label>
                <label className="inline-flex items-center gap-1 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={img.segmentConsistentWithSigns}
                    onChange={(e) =>
                      onUpdateRecord((p) => ({
                        ...p,
                        imaging: p.imaging.map((item) =>
                          item.id === img.id
                            ? { ...item, segmentConsistentWithSigns: e.target.checked }
                            : item,
                        ),
                      }))
                    }
                    className="accent-cyan-500"
                  />
                  <span>节段与体征一致</span>
                </label>
                <label className="inline-flex items-center gap-1 text-amber-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={img.multilevelAbnormality}
                    onChange={(e) =>
                      onUpdateRecord((p) => ({
                        ...p,
                        imaging: p.imaging.map((item) =>
                          item.id === img.id
                            ? { ...item, multilevelAbnormality: e.target.checked }
                            : item,
                        ),
                      }))
                    }
                    className="accent-amber-500"
                  />
                  <span>多节段异常（防误判最重节段）</span>
                </label>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {img.linkedStructureKeys.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => onInspectStructure(k)}
                    className="px-2 py-0.5 rounded bg-[#0B1018] border border-slate-800 hover:border-cyan-500/50 text-[10px] text-cyan-300"
                  >
                    3D 结构：{CLINICAL_PROFILE_BY_KEY[k]?.zhName ?? k}
                  </button>
                ))}
                {img.linkedLandmarkIds.map((lm) => (
                  <button
                    key={lm}
                    type="button"
                    onClick={() => onInspectLandmark(lm)}
                    className="px-2 py-0.5 rounded bg-[#0B1018] border border-sky-500/40 text-[10px] text-sky-300"
                  >
                    3D 标志：{lm}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
