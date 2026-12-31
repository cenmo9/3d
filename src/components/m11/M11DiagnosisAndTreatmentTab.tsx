import React, { useState } from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  CheckSquare,
  ExternalLink,
  History,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { CLINICAL_PROFILE_BY_KEY } from '../../data/anatomyCatalog';
import { TREATMENT_METHODS_LIBRARY } from '../../data/decisionRulesData';
import { FU_AFFECTED_MUSCLES } from '../../data/fuzhenData';
import { createDecisionSnapshot } from '../../engine/decisionEngine';
import type {
  AiClinicalAssistResponse,
  ClinicalCaseRecord,
  DecisionRule,
  DiagnosisConclusionStatus,
} from '../../types/decisionEngine';

interface M11DiagnosisAndTreatmentTabProps {
  mode: 'diagnosis' | 'four_methods';
  record: ClinicalCaseRecord;
  rules: DecisionRule[];
  onUpdateRecord: (
    updater: (prev: ClinicalCaseRecord) => ClinicalCaseRecord,
    auditAction?: string,
    auditDetail?: string,
  ) => void;
  onInspectStructure: (key: string) => void;
  onJumpToFuWorkspace: (fuMuscleId?: string) => void;
}

const DIAG_STATUS_ZH: Record<DiagnosisConclusionStatus, string> = {
  confirmed_by_clinician: '医生已确认',
  probable: '高度可能',
  possible: '可能（待进一步验证）',
  uncertain: '尚不明确',
  excluded: '已排除',
  pending_review: '待医生审核',
};

const SONG_METHODS = TREATMENT_METHODS_LIBRARY.filter((m) => m.stage === 'song');
const ZHENG_METHODS = TREATMENT_METHODS_LIBRARY.filter((m) => m.stage === 'zheng');

export const M11DiagnosisAndTreatmentTab: React.FC<M11DiagnosisAndTreatmentTabProps> = ({
  mode,
  record,
  rules,
  onUpdateRecord,
  onInspectStructure,
  onJumpToFuWorkspace,
}) => {
  // Snapshot & Revision Form State
  const [snapshotRationale, setSnapshotRationale] = useState('');
  const [snapshotSavedMsg, setSnapshotSavedMsg] = useState('');
  const [revNewDiag, setRevNewDiag] = useState('');
  const [revReason, setRevReason] = useState('');

  // Section 15 AI Auxiliary Analysis State
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiResult, setAiResult] = useState<AiClinicalAssistResponse | null>(null);

  const handleSaveSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    const snap = createDecisionSnapshot(
      record,
      rules,
      mode === 'diagnosis' ? 'diagnosis_confirmed' : 'treatment_planned',
      snapshotRationale,
    );
    onUpdateRecord(
      (prev) => ({
        ...prev,
        snapshots: [snap, ...prev.snapshots],
      }),
      '保存不可变诊疗决策快照',
      `${snap.id} (${snap.trigger})`,
    );
    setSnapshotRationale('');
    setSnapshotSavedMsg(`已归档决策快照 ${snap.id}（含当前命中规则版本与证据摘要）`);
    window.setTimeout(() => setSnapshotSavedMsg(''), 4000);
  };

  const handleAddRevision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revNewDiag.trim() || !revReason.trim()) return;
    onUpdateRecord(
      (prev) => ({
        ...prev,
        diagnosis: {
          ...prev.diagnosis,
          diseaseLayer: revNewDiag.trim(),
          revisions: [
            {
              id: `REV-${Date.now()}`,
              timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
              actor: '执业医师',
              previousDiagnosis: prev.diagnosis.diseaseLayer,
              newDiagnosis: revNewDiag.trim(),
              reason: revReason.trim(),
              evidenceChanged: '结合新查体/随访复测证据更新工作诊断',
            },
            ...prev.diagnosis.revisions,
          ],
        },
      }),
      '修正临床诊断',
      `更新工作诊断为：${revNewDiag.trim()}`,
    );
    setRevNewDiag('');
    setRevReason('');
  };

  const handleRequestAiAssist = async () => {
    setAiLoading(true);
    setAiError('');
    try {
      const resp = await fetch('/api/v1/clinical/ai-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caseRecord: record,
          focusQuestion: aiQuestion.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.assist) {
        setAiError(data.error || `AI 辅助整理暂不可用（HTTP ${resp.status}）`);
        setAiResult(null);
      } else {
        setAiResult(data.assist as AiClinicalAssistResponse);
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : '网络请求失败');
      setAiResult(null);
    } finally {
      setAiLoading(false);
    }
  };

  const toggleMethodCode = (stage: 'song' | 'zheng', code: string) => {
    onUpdateRecord(
      (prev) => {
        const current = prev.treatmentPlan[stage].selectedMethodCodes;
        const next = current.includes(code)
          ? current.filter((c) => c !== code)
          : [...current, code];
        return {
          ...prev,
          treatmentPlan: {
            ...prev.treatmentPlan,
            [stage]: {
              ...prev.treatmentPlan[stage],
              selectedMethodCodes: next,
            },
          },
        };
      },
      `调整「${stage === 'song' ? '松' : '正'}」治疗方式`,
      `切换 ${code}`,
    );
  };

  if (mode === 'diagnosis') {
    return (
      <div className="space-y-3 text-xs leading-relaxed">
        {/* 5-Layer Diagnostic Model */}
        <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2">
          <div className="font-semibold text-slate-100">五层临床诊断模型（症状 → 功能 → 结构 → 病理 → 工作诊断）</div>
          <div className="space-y-1.5 text-[11px]">
            <div>
              <label htmlFor="m11-sym-layer" className="text-[10px] text-slate-400 block">
                1. 症状层
              </label>
              <input
                id="m11-sym-layer"
                type="text"
                value={record.diagnosis.symptomLayer}
                onChange={(e) =>
                  onUpdateRecord((p) => ({
                    ...p,
                    diagnosis: { ...p.diagnosis, symptomLayer: e.target.value },
                  }))
                }
                className="w-full mt-0.5 px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="m11-func-layer" className="text-[10px] text-slate-400 block">
                2. 功能层
              </label>
              <input
                id="m11-func-layer"
                type="text"
                value={record.diagnosis.functionLayer}
                onChange={(e) =>
                  onUpdateRecord((p) => ({
                    ...p,
                    diagnosis: { ...p.diagnosis, functionLayer: e.target.value },
                  }))
                }
                className="w-full mt-0.5 px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-slate-100"
              />
            </div>
            <div>
              <div className="text-[10px] text-slate-400 mb-1">3. 解剖结构层（点击高亮 3D）</div>
              <div className="flex flex-wrap gap-1.5">
                {record.diagnosis.structureLayer.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => onInspectStructure(k)}
                    className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-200 text-[10px]"
                  >
                    {CLINICAL_PROFILE_BY_KEY[k]?.zhName ?? k}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="m11-path-layer" className="text-[10px] text-slate-400 block">
                4. 病理机制层
              </label>
              <input
                id="m11-path-layer"
                type="text"
                value={record.diagnosis.pathologyLayer}
                onChange={(e) =>
                  onUpdateRecord((p) => ({
                    ...p,
                    diagnosis: { ...p.diagnosis, pathologyLayer: e.target.value },
                  }))
                }
                className="w-full mt-0.5 px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="m11-dis-layer" className="text-[10px] text-cyan-400 block font-medium">
                5. 工作诊断层（医生最终确认）
              </label>
              <input
                id="m11-dis-layer"
                type="text"
                value={record.diagnosis.diseaseLayer}
                onChange={(e) =>
                  onUpdateRecord((p) => ({
                    ...p,
                    diagnosis: { ...p.diagnosis, diseaseLayer: e.target.value },
                  }))
                }
                className="w-full mt-0.5 px-2.5 py-1.5 rounded bg-[#0B1018] border border-cyan-500/40 text-slate-50 font-medium"
              />
            </div>
            <div>
              <label htmlFor="m11-uncertain" className="text-[10px] text-amber-300 block">
                不确定性声明（允许“诊断尚不明确”，禁止编造概率）
              </label>
              <textarea
                id="m11-uncertain"
                rows={2}
                value={record.diagnosis.uncertaintyStatement}
                onChange={(e) =>
                  onUpdateRecord((p) => ({
                    ...p,
                    diagnosis: { ...p.diagnosis, uncertaintyStatement: e.target.value },
                  }))
                }
                className="w-full mt-0.5 px-2.5 py-1.5 rounded bg-[#0B1018] border border-amber-500/35 text-slate-200 resize-none"
              />
            </div>
          </div>
        </div>

        {/* Candidate Diagnoses + 3-Column Evidence (支持 / 反对 / 缺失) */}
        <div className="space-y-2">
          <div className="font-semibold text-slate-200">
            候选诊断鉴别矩阵（支持 / 反对 / 缺失证据三栏）
          </div>
          {record.diagnosis.candidates.map((cand) => (
            <div
              key={cand.id}
              className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-slate-100">{cand.name}</div>
                  <div className="text-[10px] text-slate-400">{cand.compartment}</div>
                </div>
                <select
                  aria-label={`诊断 ${cand.name} 医生审核状态`}
                  value={cand.status}
                  onChange={(e) => {
                    const st = e.target.value as DiagnosisConclusionStatus;
                    onUpdateRecord(
                      (p) => ({
                        ...p,
                        diagnosis: {
                          ...p.diagnosis,
                          candidates: p.diagnosis.candidates.map((item) =>
                            item.id === cand.id ? { ...item, status: st } : item,
                          ),
                        },
                      }),
                      '更新候选诊断状态',
                      `${cand.name} -> ${DIAG_STATUS_ZH[st]}`,
                    );
                  }}
                  className="px-2 py-1 rounded bg-[#0B1018] border border-slate-700 text-[10px] text-cyan-200 shrink-0"
                >
                  {(Object.keys(DIAG_STATUS_ZH) as DiagnosisConclusionStatus[]).map((st) => (
                    <option key={st} value={st}>
                      {DIAG_STATUS_ZH[st]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                <div className="p-2 rounded bg-emerald-950/20 border border-emerald-500/30 space-y-1">
                  <div className="font-semibold text-emerald-300">支持证据</div>
                  <ul className="space-y-0.5 text-slate-300">
                    {cand.evidence.supporting.map((e) => (
                      <li key={e}>· {e}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-2 rounded bg-rose-950/20 border border-rose-500/30 space-y-1">
                  <div className="font-semibold text-rose-300">反对证据</div>
                  <ul className="space-y-0.5 text-slate-300">
                    {cand.evidence.contradicting.map((e) => (
                      <li key={e}>· {e}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-2 rounded bg-amber-950/20 border border-amber-500/30 space-y-1">
                  <div className="font-semibold text-amber-300">缺失信息</div>
                  <ul className="space-y-0.5 text-slate-300">
                    {cand.evidence.missing.map((e) => (
                      <li key={e}>· {e}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Save Immutable Decision Snapshot */}
        <form
          onSubmit={handleSaveSnapshot}
          className="p-3 rounded-md bg-[#0C121D] border border-cyan-500/40 space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-200">
              <BookmarkCheck className="w-3.5 h-3.5" />
              <span>保存不可变诊疗决策快照</span>
            </span>
            <span className="font-mono-tabular text-[10px] text-slate-400">
              已存 {record.snapshots.length} 份
            </span>
          </div>
          <input
            type="text"
            value={snapshotRationale}
            onChange={(e) => setSnapshotRationale(e.target.value)}
            placeholder="记录本次确认诊断/治疗的医生决策依据（将永久固化）..."
            className="w-full px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-100"
          />
          <button
            type="submit"
            className="w-full py-1.5 rounded bg-cyan-500 text-slate-950 font-semibold text-[11px] hover:bg-cyan-400"
          >
            固化当前诊疗决策快照
          </button>
          {snapshotSavedMsg && (
            <div className="text-[11px] text-emerald-300">{snapshotSavedMsg}</div>
          )}
        </form>

        {/* Diagnostic Revision History */}
        <form
          onSubmit={handleAddRevision}
          className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2"
        >
          <div className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
            <History className="w-3.5 h-3.5 text-slate-400" />
            <span>记录诊断修正历史（{record.diagnosis.revisions.length} 条）</span>
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            <input
              type="text"
              value={revNewDiag}
              onChange={(e) => setRevNewDiag(e.target.value)}
              placeholder="修正后的工作诊断..."
              className="w-full px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-100"
            />
            <div className="flex gap-1.5">
              <input
                type="text"
                value={revReason}
                onChange={(e) => setRevReason(e.target.value)}
                placeholder="修正依据（如：新查体/随访无效）..."
                className="flex-1 px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-100"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded bg-slate-800 text-slate-200 text-[11px] hover:bg-slate-700 whitespace-nowrap shrink-0"
              >
                追加修正
              </button>
            </div>
          </div>
          {record.diagnosis.revisions.length > 0 && (
            <ul className="space-y-1 pt-1 border-t border-slate-800/80 text-[10px] text-slate-400">
              {record.diagnosis.revisions.slice(0, 3).map((r) => (
                <li key={r.id}>
                  <span className="font-mono-tabular text-slate-500">{r.timestamp}</span> ·{' '}
                  <span className="text-slate-200">{r.newDiagnosis}</span>（{r.reason}）
                </li>
              ))}
            </ul>
          )}
        </form>

        {/* Section 15: AI Auxiliary Structured Reasoning (Strictly Audited, Non-Decisive) */}
        <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-100">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>AI 辅助结构化整理（第 15 节合规边界）</span>
            </span>
            <span className="text-[10px] text-amber-300 shrink-0">须医生审核</span>
          </div>
          <p className="text-[10px] text-slate-400">
            AI 仅用于整理主诉摘要、支持/反对/缺失证据与待查项目；严禁下达最终诊断或推算浮针进针深度/角度/扫散范围。
          </p>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={aiQuestion}
              onChange={(e) => setAiQuestion(e.target.value)}
              placeholder="可选：补充想整理的鉴别问题（如：还需要补查哪项神经体征？）"
              className="flex-1 px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-100"
            />
            <button
              type="button"
              disabled={aiLoading}
              onClick={handleRequestAiAssist}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-slate-800 border border-cyan-500/40 text-cyan-200 text-[11px] hover:bg-slate-700 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{aiLoading ? '整理中' : 'AI 整理'}</span>
            </button>
          </div>
          {aiError && (
            <div role="alert" className="p-2 rounded bg-rose-950/35 border border-rose-500/40 text-[11px] text-rose-200 flex items-start gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{aiError}</span>
            </div>
          )}
          {aiResult && (
            <div className="p-2.5 rounded bg-[#0B1018] border border-cyan-500/35 space-y-1.5 text-[11px]">
              <div className="text-cyan-300 font-semibold">
                AI 结构化草稿（requires_clinician_review: true）
              </div>
              <p className="text-slate-200">{aiResult.case_summary}</p>
              <div className="text-[10px] text-slate-300">
                <span className="text-emerald-300">建议补查：</span>
                {aiResult.suggested_examinations.join('；')}
              </div>
              <div className="text-[10px] text-rose-300">
                安全关注：{aiResult.safety_concerns.join('；')}
              </div>
              <div className="text-[10px] text-amber-300">
                不确定性：{aiResult.uncertainties.join('；')}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ================= FOUR-METHOD TREATMENT DECISION ENGINE (辨松正固) =================
  return (
    <div className="space-y-3 text-xs leading-relaxed">
      {/* 1. 辨 (Differentiation & Staging) */}
      <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-cyan-300">一、辨（病期、病性、组织层次与阶段目标）</span>
          <select
            aria-label="病期分期"
            value={record.treatmentPlan.bian.acuity}
            onChange={(e) =>
              onUpdateRecord((p) => ({
                ...p,
                treatmentPlan: {
                  ...p.treatmentPlan,
                  bian: {
                    ...p.treatmentPlan.bian,
                    acuity: e.target.value as ClinicalCaseRecord['treatmentPlan']['bian']['acuity'],
                  },
                },
              }))
            }
            className="px-2 py-0.5 rounded bg-[#0B1018] border border-slate-700 text-[10px] text-cyan-200"
          >
            {(['急性期', '亚急性期', '慢性期', '反复发作期', '功能恢复期'] as const).map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>
        <div className="text-[11px] text-slate-300">
          涉及层次：{record.treatmentPlan.bian.tissueLayers.join('、')} · 病性标签：
          {record.treatmentPlan.bian.natureTags.join('、')}
        </div>
        <textarea
          aria-label="阶段治疗目标"
          rows={2}
          value={record.treatmentPlan.bian.treatmentGoals}
          onChange={(e) =>
            onUpdateRecord((p) => ({
              ...p,
              treatmentPlan: {
                ...p.treatmentPlan,
                bian: { ...p.treatmentPlan.bian, treatmentGoals: e.target.value },
              },
            }))
          }
          className="w-full px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-200 resize-none"
        />
        <div className="text-[10px] text-amber-300">
          暂缓策略：{record.treatmentPlan.bian.deferredApproaches}
        </div>
      </div>

      {/* 2. 松 (Soft Tissue Release + Double-Crush + M09 Fu's Link) */}
      <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-teal-300">二、松（软组织靶点松解 · 联动 M09 浮针）</span>
          <label className="inline-flex items-center gap-1.5 text-[10px] text-slate-300 cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={record.treatmentPlan.song.applicable}
              onChange={(e) =>
                onUpdateRecord((p) => ({
                  ...p,
                  treatmentPlan: {
                    ...p.treatmentPlan,
                    song: { ...p.treatmentPlan.song, applicable: e.target.checked },
                  },
                }))
              }
              className="accent-teal-400"
            />
            <span>适用本环节</span>
          </label>
        </div>

        {!record.treatmentPlan.song.applicable ? (
          <input
            type="text"
            value={record.treatmentPlan.song.notApplicableReason}
            onChange={(e) =>
              onUpdateRecord((p) => ({
                ...p,
                treatmentPlan: {
                  ...p.treatmentPlan,
                  song: { ...p.treatmentPlan.song, notApplicableReason: e.target.value },
                },
              }))
            }
            placeholder="必填：记录不适用「松」法的临床原因..."
            className="w-full px-2.5 py-1.5 rounded bg-[#0B1018] border border-amber-500/40 text-[11px] text-slate-200"
          />
        ) : (
          <>
            <div className="space-y-1.5">
              {SONG_METHODS.map((m) => {
                const checked = record.treatmentPlan.song.selectedMethodCodes.includes(m.code);
                return (
                  <label
                    key={m.code}
                    className={`flex items-start gap-2 p-2 rounded border cursor-pointer ${
                      checked
                        ? 'bg-teal-950/25 border-teal-500/50 text-slate-100'
                        : 'bg-[#0B1018] border-slate-800 text-slate-400'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMethodCode('song', m.code)}
                      className="mt-0.5 accent-teal-400 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium flex items-center gap-1.5">
                        <span>{m.name}</span>
                        {m.riskLevel === 'high_invasive' && (
                          <span className="text-[10px] text-rose-300">高风险侵入</span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400">{m.standardSource}</div>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 text-[10px] pt-1">
              <span className="text-slate-400">双卡/神经通道松解假设：</span>
              <select
                aria-label="双卡假设状态"
                value={record.treatmentPlan.song.doubleCrushHypothesis}
                onChange={(e) =>
                  onUpdateRecord((p) => ({
                    ...p,
                    treatmentPlan: {
                      ...p.treatmentPlan,
                      song: {
                        ...p.treatmentPlan.song,
                        doubleCrushHypothesis: e.target.value as ClinicalCaseRecord['treatmentPlan']['song']['doubleCrushHypothesis'],
                      },
                    },
                  }))
                }
                className="px-2 py-1 rounded bg-[#0B1018] border border-slate-800 text-slate-200"
              >
                <option value="none">无明确神经双卡</option>
                <option value="proximal">偏近端神经根/出口受累</option>
                <option value="distal">偏远端周围通道卡压</option>
                <option value="double_crush_to_verify">疑似双卡（待分步验证）</option>
              </select>
            </div>

            {/* M09 Fu's Compliance Bridge */}
            <div className="p-2.5 rounded bg-[#0B1018] border border-teal-500/35 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-teal-200">
                  M09 浮针患肌与 RAP 联动（严格合规）
                </span>
                <button
                  type="button"
                  onClick={() => onJumpToFuWorkspace(record.treatmentPlan.song.linkedFuMuscleId)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-teal-500/20 border border-teal-500/45 text-teal-200 text-[10px] hover:bg-teal-500/30 whitespace-nowrap shrink-0"
                >
                  <span>进入 M09 浮针工作台</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
              <div className="text-[10px] text-slate-400">
                关联患肌参考：
                {FU_AFFECTED_MUSCLES.find((f) => f.id === record.treatmentPlan.song.linkedFuMuscleId)?.name ??
                  '竖脊肌/腰方肌'}
                。操作须严格遵循经审核浮针教材规范，本引擎绝不通过 AI 计算进针深度、角度、方向或扫散范围。
              </div>
            </div>
          </>
        )}
      </div>

      {/* 3. 正 (Joint Alignment / Mobilization with Mandatory Pre-Checks) */}
      <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-amber-300">三、正（关节对位与力学调整 · 独立评估）</span>
          <label className="inline-flex items-center gap-1.5 text-[10px] text-slate-300 cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={record.treatmentPlan.zheng.applicable}
              onChange={(e) =>
                onUpdateRecord((p) => ({
                  ...p,
                  treatmentPlan: {
                    ...p.treatmentPlan,
                    zheng: { ...p.treatmentPlan.zheng, applicable: e.target.checked },
                  },
                }))
              }
              className="accent-amber-400"
            />
            <span>适用本环节</span>
          </label>
        </div>

        {!record.treatmentPlan.zheng.applicable ? (
          <input
            type="text"
            value={record.treatmentPlan.zheng.notApplicableReason}
            onChange={(e) =>
              onUpdateRecord((p) => ({
                ...p,
                treatmentPlan: {
                  ...p.treatmentPlan,
                  zheng: { ...p.treatmentPlan.zheng, notApplicableReason: e.target.value },
                },
              }))
            }
            placeholder="必填：记录不适用「正」法的原因（如：单纯软组织病/禁忌正骨）..."
            className="w-full px-2.5 py-1.5 rounded bg-[#0B1018] border border-amber-500/40 text-[11px] text-slate-200"
          />
        ) : (
          <>
            <div className="space-y-1.5">
              {ZHENG_METHODS.map((m) => {
                const checked = record.treatmentPlan.zheng.selectedMethodCodes.includes(m.code);
                return (
                  <label
                    key={m.code}
                    className={`flex items-start gap-2 p-2 rounded border cursor-pointer ${
                      checked
                        ? 'bg-amber-950/25 border-amber-500/50 text-slate-100'
                        : 'bg-[#0B1018] border-slate-800 text-slate-400'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMethodCode('zheng', m.code)}
                      className="mt-0.5 accent-amber-400 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium">{m.name}</div>
                      <div className="text-[10px] text-slate-400">禁忌：{m.contraindications}</div>
                    </div>
                  </label>
                );
              })}
            </div>

            {/* 5 Mandatory Pre-checks for Zheng */}
            <div className="p-2.5 rounded bg-[#0B1018] border border-amber-500/35 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-amber-200">
                <CheckSquare className="w-3 h-3" />
                <span>正骨 / 关节松动术前 5 项强制核查（缺失将触发 P2 阻断）</span>
              </div>
              <div className="grid grid-cols-1 gap-1 text-[10px]">
                {(
                  [
                    { key: 'diagnosisSufficient', label: '1. 明确机械性关节受限依据充分' },
                    { key: 'noRedFlags', label: '2. 已排除骨折/脊髓压迫/马尾综合征等红旗征' },
                    { key: 'noContraindications', label: '3. 已排除重度骨质疏松、血管及凝血禁忌' },
                    { key: 'stabilityEvaluated', label: '4. 已完成目标节段关节稳定性评估' },
                    { key: 'informedConsent', label: '5. 已向患者告知操作风险并取得知情同意' },
                  ] as const
                ).map((chk) => (
                  <label key={chk.key} className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={record.treatmentPlan.zheng.preCheckConfirmed[chk.key]}
                      onChange={(e) =>
                        onUpdateRecord((p) => ({
                          ...p,
                          treatmentPlan: {
                            ...p.treatmentPlan,
                            zheng: {
                              ...p.treatmentPlan.zheng,
                              preCheckConfirmed: {
                                ...p.treatmentPlan.zheng.preCheckConfirmed,
                                [chk.key]: e.target.checked,
                              },
                            },
                          },
                        }))
                      }
                      className="accent-amber-400"
                    />
                    <span>{chk.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* 4. 固 (Rehab Exercise Prescription & Lifestyle) */}
      <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-emerald-300">四、固（主动稳定运动处方与长期防复发）</span>
          <label className="inline-flex items-center gap-1.5 text-[10px] text-slate-300 cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={record.treatmentPlan.gu.applicable}
              onChange={(e) =>
                onUpdateRecord((p) => ({
                  ...p,
                  treatmentPlan: {
                    ...p.treatmentPlan,
                    gu: { ...p.treatmentPlan.gu, applicable: e.target.checked },
                  },
                }))
              }
              className="accent-emerald-400"
            />
            <span>适用本环节</span>
          </label>
        </div>

        {!record.treatmentPlan.gu.applicable ? (
          <input
            type="text"
            value={record.treatmentPlan.gu.notApplicableReason}
            onChange={(e) =>
              onUpdateRecord((p) => ({
                ...p,
                treatmentPlan: {
                  ...p.treatmentPlan,
                  gu: { ...p.treatmentPlan.gu, notApplicableReason: e.target.value },
                },
              }))
            }
            placeholder="必填：记录暂缓「固」法的原因（如：急性神经根水肿期）..."
            className="w-full px-2.5 py-1.5 rounded bg-[#0B1018] border border-amber-500/40 text-[11px] text-slate-200"
          />
        ) : (
          <div className="space-y-2">
            {record.treatmentPlan.gu.prescriptions.map((rx) => (
              <div
                key={rx.id}
                className="p-2.5 rounded bg-[#0B1018] border border-emerald-500/30 space-y-1 text-[11px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-emerald-200">{rx.name}</span>
                  <span className="font-mono-tabular text-[10px] text-slate-400 shrink-0">
                    {rx.dosage} · {rx.frequency}
                  </span>
                </div>
                <div className="text-[10px] text-slate-300">目标肌群：{rx.targetMuscles}</div>
                <div className="text-[10px] text-cyan-300">进阶标准：{rx.progressionCriteria}</div>
                <div className="text-[10px] text-rose-300">停训红线：{rx.stopCriteria}</div>
              </div>
            ))}
            <div className="text-[10px] text-slate-300 bg-[#0B1018] p-2 rounded border border-slate-800">
              姿势与呼吸建议：{record.treatmentPlan.gu.lifestyleAndBreathing} · 复诊计划：
              {record.treatmentPlan.gu.followUpSchedule}
            </div>
          </div>
        )}
      </div>

      <div className="p-2.5 rounded bg-[#0C121D] border border-cyan-500/35 flex items-center gap-2 text-[11px] text-cyan-200">
        <ShieldCheck className="w-4 h-4 shrink-0" />
        <span>方案调整完成后，请切至「安全规则」标签执行服务端强制安全复核（HTTP 422 阻断保护）。</span>
      </div>
    </div>
  );
};
