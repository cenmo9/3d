import React, { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Database,
  Download,
  Loader2,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  M11_ER_MERMAID,
  M11_MYSQL_DDL_SQL,
  M11_OPENAPI_SPEC,
  M11_RULE_JSON_SCHEMA,
  OUTCOME_CLASSIFICATION_ZH,
  TREATMENT_METHODS_LIBRARY,
} from '../../data/decisionRulesData';
import type {
  ClinicalCaseRecord,
  ClinicianRole,
  DecisionRule,
  OutcomeClassification,
  OutcomeTrendEvaluation,
  RuleExecutionLog,
  SafetyEvaluationResult,
} from '../../types/decisionEngine';

interface M11SafetyFollowupSpecsTabProps {
  mode: 'safety_rules' | 'followup_retro' | 'architecture_specs';
  record: ClinicalCaseRecord;
  rules: DecisionRule[];
  clinicianRole: ClinicianRole;
  onChangeRole: (role: ClinicianRole) => void;
  onToggleRuleEnabled: (ruleCode: string) => void;
  safetyEval: SafetyEvaluationResult;
  ruleLogs: RuleExecutionLog[];
  outcomeEval: OutcomeTrendEvaluation;
  onUpdateRecord: (
    updater: (prev: ClinicalCaseRecord) => ClinicalCaseRecord,
    auditAction?: string,
    auditDetail?: string,
  ) => void;
}

const ROLE_ZH: Record<ClinicianRole, string> = {
  clinician: '医生 / 治疗师',
  reviewer: '医学规则审核员',
  admin: '系统管理员',
  learner: '临床学习用户',
};

function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const M11SafetyFollowupSpecsTab: React.FC<M11SafetyFollowupSpecsTabProps> = ({
  mode,
  record,
  rules,
  clinicianRole,
  onChangeRole,
  onToggleRuleEnabled,
  safetyEval,
  ruleLogs,
  outcomeEval,
  onUpdateRecord,
}) => {
  // Server-side Safety Gate State
  const [serverChecking, setServerChecking] = useState(false);
  const [serverSafetyResp, setServerSafetyResp] = useState<{
    status: number;
    passed: boolean;
    message: string;
    evaluatedAt?: string;
    blockedCount?: number;
  } | null>(null);

  // Follow-up Session Form
  const [postNrs, setPostNrs] = useState<number>(record.history.nrsPain);
  const [postRom, setPostRom] = useState<number>(record.baseline.romDeg);
  const [sessionCls, setSessionCls] = useState<OutcomeClassification>('no_change');
  const [sessionAdverse, setSessionAdverse] = useState<string>('无');
  const [sessionNewRf, setSessionNewRf] = useState<boolean>(false);
  const [sessionFeedback, setSessionFeedback] = useState<string>('');

  // Independent Diagnostic Error Retrospective Form
  const [retroInitial, setRetroInitial] = useState(record.diagnosis.diseaseLayer);
  const [retroRevised, setRetroRevised] = useState('');
  const [retroMissedExam, setRetroMissedExam] = useState('');
  const [retroOverImaging, setRetroOverImaging] = useState(false);
  const [retroMissedAnatomy, setRetroMissedAnatomy] = useState('');
  const [retroLesson, setRetroLesson] = useState('');

  // Architecture Specs Sub-tab
  const [specTab, setSpecTab] = useState<'sql' | 'er' | 'schema' | 'api'>('sql');

  const handleServerSafetyVerify = async () => {
    setServerChecking(true);
    try {
      const resp = await fetch('/api/v1/clinical/treatment-safety-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseRecord: record, rules }),
      });
      const data = await resp.json();
      const allowed = Boolean(data.allowed);
      setServerSafetyResp({
        status: resp.status,
        passed: allowed,
        message: data.message || data.error || (resp.ok ? '服务端安全门控校验通过' : '服务端安全门控拦截'),
        evaluatedAt: data.safety?.evaluatedAt,
        blockedCount: data.safety?.blockedProcedures?.length ?? 0,
      });
      onUpdateRecord(
        (prev) => ({
          ...prev,
          caseStatus: allowed ? 'treating' : 'safety_review',
        }),
        '执行服务端治疗前安全复核',
        `HTTP ${resp.status} · ${allowed ? '通过' : '阻断'}`,
      );
    } catch (err) {
      setServerSafetyResp({
        status: 0,
        passed: false,
        message: err instanceof Error ? err.message : '无法连接服务端安全复核接口',
      });
    } finally {
      setServerChecking(false);
    }
  };

  const handleClinicianSignOff = () => {
    if (!safetyEval.canProceedRoutineTreatment) return;
    onUpdateRecord(
      (prev) => ({
        ...prev,
        safetyClinicianSignOff: {
          signed: true,
          signedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
          note: `已由 ${ROLE_ZH[clinicianRole]} 确认无 P0/P1 阻断项并核对操作安全边界`,
        },
      }),
      '医生签署治疗前安全复核',
      ROLE_ZH[clinicianRole],
    );
  };

  const handleAddSession = (e: React.FormEvent) => {
    e.preventDefault();
    const nextNo = record.sessions.length + 1;
    const prevNrs =
      record.sessions.length > 0
        ? record.sessions[record.sessions.length - 1].postNrs
        : record.baseline.nrsPain;
    const prevRom =
      record.sessions.length > 0
        ? record.sessions[record.sessions.length - 1].postRomDeg
        : record.baseline.romDeg;

    const methodNames = [
      ...(record.treatmentPlan.song.applicable ? record.treatmentPlan.song.selectedMethodCodes : []),
      ...(record.treatmentPlan.zheng.applicable ? record.treatmentPlan.zheng.selectedMethodCodes : []),
    ].map((c) => TREATMENT_METHODS_LIBRARY.find((m) => m.code === c)?.name ?? c);

    onUpdateRecord(
      (prev) => {
        const nextSessions = [
          ...prev.sessions,
          {
            id: `SESS-${Date.now()}`,
            sessionNo: nextNo,
            date: new Date().toISOString().slice(0, 10),
            appliedMethods: methodNames.length > 0 ? methodNames : ['常规保守观察'],
            targetStructureKeys: prev.treatmentPlan.song.targetStructureKeys,
            preNrs: prevNrs,
            postNrs,
            preRomDeg: prevRom,
            postRomDeg: postRom,
            functionalChangeNote: sessionFeedback.trim() || `第 ${nextNo} 次复测记录`,
            classification: sessionCls,
            adverseEvent: sessionAdverse.trim() || '无',
            newRedFlagDetected: sessionNewRf,
            patientFeedback: sessionFeedback.trim() || OUTCOME_CLASSIFICATION_ZH[sessionCls],
          },
        ];

        const tailTwoNoChange =
          nextSessions.length >= 2 &&
          ['no_change', 'worsening'].includes(nextSessions[nextSessions.length - 1].classification) &&
          ['no_change', 'worsening'].includes(nextSessions[nextSessions.length - 2].classification);

        return {
          ...prev,
          caseStatus:
            sessionNewRf || sessionCls === 'worsening' || sessionCls === 'adverse_event'
              ? 'safety_review'
              : tailTwoNoChange
                ? 'reassessment'
                : 'follow_up',
          sessions: nextSessions,
        };
      },
      '记录治疗随访与疗效复测',
      `第 ${nextNo} 次 · ${OUTCOME_CLASSIFICATION_ZH[sessionCls]} · NRS ${prevNrs}->${postNrs}`,
    );
    setSessionFeedback('');
    setSessionNewRf(false);
  };

  const handleAddRetrospective = (e: React.FormEvent) => {
    e.preventDefault();
    if (!retroRevised.trim() || !retroLesson.trim()) return;
    onUpdateRecord(
      (prev) => ({
        ...prev,
        retrospectives: [
          {
            id: `RETRO-${Date.now()}`,
            createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
            initialLocalization: prev.history.primaryLocation,
            initialDiagnosis: retroInitial.trim() || prev.diagnosis.diseaseLayer,
            revisedDiagnosis: retroRevised.trim(),
            evidenceChanged: '经疗效复测与重新查体后修订定位',
            missedExamination: retroMissedExam.trim() || '未注明',
            overReliedOnImaging: retroOverImaging,
            missedAnatomyStructures: retroMissedAnatomy.trim() || '待补充',
            treatmentFailureCause: '初诊靶点未覆盖真实责任结构或存在混合因素',
            reusableLesson: retroLesson.trim(),
          },
          ...prev.retrospectives,
        ],
      }),
      '新增诊断错误复盘记录',
      `初诊 ${retroInitial} -> 修正 ${retroRevised}`,
    );
    setRetroRevised('');
    setRetroMissedExam('');
    setRetroMissedAnatomy('');
    setRetroLesson('');
    setRetroOverImaging(false);
  };

  // ================= VIEW A: SAFETY GATE & VERSIONED RULES =================
  if (mode === 'safety_rules') {
    const canEditRules = clinicianRole === 'reviewer' || clinicianRole === 'admin';
    return (
      <div className="space-y-3 text-xs leading-relaxed">
        {/* Role Switcher */}
        <div className="p-2.5 rounded-md bg-[#0C121D] border border-slate-800 flex items-center justify-between gap-2">
          <span className="text-[11px] text-slate-400">当前操作角色（RBAC 权限演示）</span>
          <select
            aria-label="切换操作角色"
            value={clinicianRole}
            onChange={(e) => onChangeRole(e.target.value as ClinicianRole)}
            className="px-2 py-1 rounded bg-[#0B1018] border border-slate-700 text-[11px] text-cyan-200"
          >
            {(Object.keys(ROLE_ZH) as ClinicianRole[]).map((r) => (
              <option key={r} value={r}>
                {ROLE_ZH[r]}
              </option>
            ))}
          </select>
        </div>

        {/* Live Safety Gate Card + Mandatory Server-Side Re-Check */}
        <div
          className={`p-3 rounded-md border space-y-2.5 ${
            safetyEval.requiresUrgentReferral
              ? 'bg-rose-950/35 border-rose-500/60'
              : safetyEval.canProceedRoutineTreatment
                ? 'bg-emerald-950/20 border-emerald-500/45'
                : 'bg-amber-950/25 border-amber-500/50'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-100">
              {safetyEval.requiresUrgentReferral ? (
                <AlertOctagon className="w-4 h-4 text-rose-400" />
              ) : safetyEval.canProceedRoutineTreatment ? (
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              ) : (
                <ShieldAlert className="w-4 h-4 text-amber-400" />
              )}
              <span>
                {safetyEval.requiresUrgentReferral
                  ? 'P0 紧急阻断：存在危险征象，需暂停常规治疗并转诊'
                  : safetyEval.canProceedRoutineTreatment
                    ? '本地安全门控通过（可执行服务端复核）'
                    : '存在操作禁忌或缺失项（P1/P2 阻断）'}
              </span>
            </span>
          </div>

          {safetyEval.blockedProcedures.length > 0 && (
            <div className="space-y-1">
              <div className="text-[10px] font-semibold text-rose-300">被精准阻断的治疗操作：</div>
              {safetyEval.blockedProcedures.map((b) => {
                const m = TREATMENT_METHODS_LIBRARY.find((item) => item.code === b.procedureCode);
                return (
                  <div
                    key={`${b.ruleCode}-${b.procedureCode}`}
                    className="p-2 rounded bg-[#0B1018] border border-rose-500/40 text-[10px] space-y-0.5"
                  >
                    <div className="text-rose-200 font-medium">
                      [{b.ruleCode}] 阻断「{m?.name ?? b.procedureCode}」
                    </div>
                    <div className="text-slate-300">{b.reason}</div>
                    <div className="text-slate-500">证据来源：{b.evidenceSource}</div>
                  </div>
                );
              })}
            </div>
          )}

          {safetyEval.p2MissingInfoBlocks.length > 0 && (
            <div className="space-y-1">
              {safetyEval.p2MissingInfoBlocks.map((p2) => (
                <div
                  key={p2.rule_code}
                  className="p-2 rounded bg-[#0B1018] border border-amber-500/40 text-[10px] text-amber-200"
                >
                  [{p2.rule_code}] {p2.message}
                </div>
              ))}
            </div>
          )}

          {safetyEval.ruleConflicts.length > 0 && (
            <div className="text-[10px] text-rose-300">
              {safetyEval.ruleConflicts.join(' ')}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              disabled={serverChecking}
              onClick={handleServerSafetyVerify}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded bg-cyan-500 text-slate-950 font-semibold text-[11px] hover:bg-cyan-400 disabled:opacity-50 whitespace-nowrap"
            >
              {serverChecking ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5" />
              )}
              <span>执行服务端安全复核</span>
            </button>
            <button
              type="button"
              disabled={!safetyEval.canProceedRoutineTreatment || clinicianRole === 'learner'}
              onClick={handleClinicianSignOff}
              className="px-3 py-1.5 rounded bg-slate-800 border border-slate-700 text-slate-200 text-[11px] hover:bg-slate-700 disabled:opacity-40 whitespace-nowrap"
            >
              {record.safetyClinicianSignOff.signed ? '医生已签署' : '医生签署确认'}
            </button>
          </div>

          {serverSafetyResp && (
            <div
              role="status"
              className={`p-2 rounded border text-[11px] ${
                serverSafetyResp.passed
                  ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200'
                  : 'bg-rose-950/45 border-rose-500/50 text-rose-200'
              }`}
            >
              <span className="font-mono-tabular font-semibold mr-1.5">
                [HTTP {serverSafetyResp.status}]
              </span>
              {serverSafetyResp.message}
              {serverSafetyResp.evaluatedAt && (
                <span className="block text-[10px] text-slate-400 font-mono-tabular mt-0.5">
                  服务端校验时间：{serverSafetyResp.evaluatedAt} · 阻断操作数：{serverSafetyResp.blockedCount}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Versioned Rule Library + Live Execution Logs */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-200">
              可审计规则引擎与执行日志（共 {rules.length} 条 · 当前命中 {ruleLogs.filter((l) => l.triggered).length} 条）
            </span>
            <span className="text-[10px] text-slate-500">
              {canEditRules ? '可启停 P2–P5' : '只读审计视图'}
            </span>
          </div>
          <div className="space-y-1.5">
            {rules.map((r) => {
              const log = ruleLogs.find((l) => l.rule_code === r.rule_code);
              const triggered = Boolean(log?.triggered);
              const isLockedSafety = r.priority === 'P0' || r.priority === 'P1';
              return (
                <div
                  key={r.rule_code}
                  className={`p-2.5 rounded-md border space-y-1 ${
                    triggered
                      ? r.priority === 'P0' || r.priority === 'P1'
                        ? 'bg-rose-950/25 border-rose-500/45'
                        : 'bg-cyan-950/20 border-cyan-500/40'
                      : 'bg-[#0C121D] border-slate-800/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex items-center gap-1.5">
                      <span
                        className={`font-mono-tabular text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          r.priority === 'P0'
                            ? 'bg-rose-500/25 text-rose-200'
                            : r.priority === 'P1'
                              ? 'bg-amber-500/25 text-amber-200'
                              : 'bg-slate-800 text-cyan-300'
                        }`}
                      >
                        {r.priority}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-100 truncate">
                        {r.rule_name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono-tabular text-[10px] text-slate-400">
                        v{r.version}
                      </span>
                      <span
                        className={`text-[10px] ${
                          triggered ? 'text-cyan-300 font-semibold' : 'text-slate-500'
                        }`}
                      >
                        {triggered ? '已命中' : '未触发'}
                      </span>
                      {canEditRules && !isLockedSafety && (
                        <button
                          type="button"
                          onClick={() => onToggleRuleEnabled(r.rule_code)}
                          className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-300 hover:bg-slate-700"
                        >
                          {r.enabled ? '停用' : '启用'}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="text-[10px] text-slate-300">{r.result.message}</div>
                  <div className="text-[10px] text-slate-500">
                    编码：<span className="font-mono-tabular">{r.rule_code}</span> · 来源：
                    {r.source.map((s) => s.title).join('；')}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ================= VIEW B: OUTCOME FEEDBACK, 2-NO-CHANGE ALERT & RETROSPECTIVES =================
  if (mode === 'followup_retro') {
    const nrsPoints = [
      { label: '基线', nrs: record.baseline.nrsPain, rom: record.baseline.romDeg },
      ...record.sessions.map((s) => ({
        label: `第${s.sessionNo}次`,
        nrs: s.postNrs,
        rom: s.postRomDeg,
      })),
    ];

    const svgWidth = 340;
    const svgHeight = 96;
    const padX = 24;
    const padY = 14;
    const stepX = nrsPoints.length > 1 ? (svgWidth - padX * 2) / (nrsPoints.length - 1) : 0;

    const polylinePoints = nrsPoints
      .map((pt, idx) => {
        const x = padX + idx * stepX;
        const y = padY + ((10 - pt.nrs) / 10) * (svgHeight - padY * 2);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

    return (
      <div className="space-y-3 text-xs leading-relaxed">
        {/* Outcome Closed-Loop Alert Banner */}
        {outcomeEval.alertMessage && (
          <div
            role="alert"
            className={`p-3 rounded-md border flex items-start gap-2 ${
              outcomeEval.triggerWorseningSafetyAlert
                ? 'bg-rose-950/40 border-rose-500/60 text-rose-100'
                : outcomeEval.triggerTwoNoChangeAlert
                  ? 'bg-amber-950/35 border-amber-500/60 text-amber-100'
                  : 'bg-[#0C121D] border-cyan-500/40 text-cyan-200'
            }`}
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-semibold text-[11px]">{outcomeEval.alertMessage}</div>
              {outcomeEval.triggerTwoNoChangeAlert && (
                <div className="text-[10px] text-amber-200/90">
                  病例已自动进入「重新定位评估」状态，请在下方补充诊断错误复盘并重审三步定位证据。
                </div>
              )}
            </div>
          </div>
        )}

        {/* Baseline vs Trend SVG Chart */}
        <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-100">基线对照与 NRS 疼痛趋势图</span>
            <span className="font-mono-tabular text-[10px] text-cyan-300">
              基线 NRS {record.baseline.nrsPain} · ROM {record.baseline.romDeg}°
            </span>
          </div>

          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-24 bg-[#0B1018] rounded border border-slate-800/80"
            role="img"
            aria-label="NRS 疼痛评分随访趋势折线图"
          >
            {[0, 5, 10].map((val) => {
              const y = padY + ((10 - val) / 10) * (svgHeight - padY * 2);
              return (
                <g key={val}>
                  <line
                    x1={padX}
                    y1={y}
                    x2={svgWidth - padX}
                    y2={y}
                    stroke="#1e293b"
                    strokeDasharray="3 3"
                  />
                  <text x={6} y={y + 3} fill="#64748b" fontSize="9">
                    {val}
                  </text>
                </g>
              );
            })}
            {nrsPoints.length > 1 && (
              <polyline
                fill="none"
                stroke="#22d3ee"
                strokeWidth="2"
                points={polylinePoints}
              />
            )}
            {nrsPoints.map((pt, idx) => {
              const x = padX + idx * stepX;
              const y = padY + ((10 - pt.nrs) / 10) * (svgHeight - padY * 2);
              return (
                <g key={`${pt.label}-${idx}`}>
                  <circle cx={x} cy={y} r="3.5" fill="#22d3ee" />
                  <text x={x} y={svgHeight - 2} textAnchor="middle" fill="#94a3b8" fontSize="8">
                    {pt.label}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Session History List */}
          <div className="space-y-1.5">
            {record.sessions.map((s) => (
              <div
                key={s.id}
                className="p-2 rounded bg-[#0B1018] border border-slate-800/80 flex items-center justify-between gap-2 text-[11px]"
              >
                <div className="min-w-0">
                  <div className="text-slate-100 font-medium">
                    第 {s.sessionNo} 次（{s.date}）· {OUTCOME_CLASSIFICATION_ZH[s.classification]}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate">{s.functionalChangeNote}</div>
                </div>
                <div className="text-right font-mono-tabular text-[10px] text-cyan-300 shrink-0">
                  <div>NRS {s.preNrs}→{s.postNrs}</div>
                  <div className="text-slate-400">ROM {s.preRomDeg}°→{s.postRomDeg}°</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Record New Session Outcome */}
        <form
          onSubmit={handleAddSession}
          className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2"
        >
          <div className="font-semibold text-slate-100">记录新一次治疗随访与复测</div>
          <div className="grid grid-cols-3 gap-1.5">
            <div>
              <label htmlFor="m11-post-nrs" className="block text-[10px] text-slate-400">
                治疗后 NRS
              </label>
              <input
                id="m11-post-nrs"
                type="number"
                min={0}
                max={10}
                value={postNrs}
                onChange={(e) => setPostNrs(Number(e.target.value))}
                className="w-full mt-0.5 px-2 py-1 rounded bg-[#0B1018] border border-slate-800 text-slate-100 font-mono-tabular text-[11px]"
              />
            </div>
            <div>
              <label htmlFor="m11-post-rom" className="block text-[10px] text-slate-400">
                复测 ROM (°)
              </label>
              <input
                id="m11-post-rom"
                type="number"
                min={0}
                max={180}
                value={postRom}
                onChange={(e) => setPostRom(Number(e.target.value))}
                className="w-full mt-0.5 px-2 py-1 rounded bg-[#0B1018] border border-slate-800 text-slate-100 font-mono-tabular text-[11px]"
              />
            </div>
            <div>
              <label htmlFor="m11-sess-cls" className="block text-[10px] text-slate-400">
                疗效分级
              </label>
              <select
                id="m11-sess-cls"
                value={sessionCls}
                onChange={(e) => setSessionCls(e.target.value as OutcomeClassification)}
                className="w-full mt-0.5 px-1.5 py-1 rounded bg-[#0B1018] border border-slate-800 text-slate-100 text-[11px]"
              >
                {(Object.keys(OUTCOME_CLASSIFICATION_ZH) as OutcomeClassification[]).map((k) => (
                  <option key={k} value={k}>
                    {OUTCOME_CLASSIFICATION_ZH[k]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <input
              type="text"
              value={sessionFeedback}
              onChange={(e) => setSessionFeedback(e.target.value)}
              placeholder="功能变化与患者反馈..."
              className="px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-100"
            />
            <input
              type="text"
              value={sessionAdverse}
              onChange={(e) => setSessionAdverse(e.target.value)}
              placeholder="不良事件（无则填无）"
              className="px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-100"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 text-[10px] text-rose-300 cursor-pointer">
              <input
                type="checkbox"
                checked={sessionNewRf}
                onChange={(e) => setSessionNewRf(e.target.checked)}
                className="accent-rose-500"
              />
              <span>新发红旗征（立即安全升级）</span>
            </label>
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-cyan-500 text-slate-950 font-semibold text-[11px] hover:bg-cyan-400 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>记录本次随访</span>
            </button>
          </div>
        </form>

        {/* Immutable Decision Snapshots Timeline */}
        <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2">
          <div className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
            <ClipboardList className="w-3.5 h-3.5 text-cyan-400" />
            <span>不可变诊疗决策快照时间轴（{record.snapshots.length} 份）</span>
          </div>
          {record.snapshots.length === 0 ? (
            <div className="text-[11px] text-slate-500">尚未固化快照，可在「综合判断」页保存。</div>
          ) : (
            <div className="space-y-1.5">
              {record.snapshots.map((sn) => (
                <div
                  key={sn.id}
                  className="p-2 rounded bg-[#0B1018] border border-slate-800/80 space-y-0.5 text-[10px]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular text-cyan-300 font-semibold">{sn.id}</span>
                    <span className="font-mono-tabular text-slate-500">{sn.createdAt}</span>
                  </div>
                  <div className="text-slate-200">{sn.confirmedDiagnoses.join('；')}</div>
                  <div className="text-slate-400">决策依据：{sn.clinicianRationale}</div>
                  <div className="text-slate-500 font-mono-tabular">
                    规则版本：{sn.ruleVersionsUsed.join(', ') || 'baseline'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Independent Diagnostic Error Retrospective Center */}
        <form
          onSubmit={handleAddRetrospective}
          className="p-3 rounded-md bg-[#0C121D] border border-amber-500/40 space-y-2"
        >
          <div className="inline-flex items-center gap-1.5 font-semibold text-amber-200">
            <RotateCcw className="w-3.5 h-3.5" />
            <span>独立诊断错误复盘中心（{record.retrospectives.length} 条沉淀）</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <input
              type="text"
              value={retroInitial}
              onChange={(e) => setRetroInitial(e.target.value)}
              placeholder="初始诊断"
              className="px-2 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-200"
            />
            <input
              type="text"
              value={retroRevised}
              onChange={(e) => setRetroRevised(e.target.value)}
              placeholder="修正后诊断（必填）"
              className="px-2 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-200"
            />
            <input
              type="text"
              value={retroMissedExam}
              onChange={(e) => setRetroMissedExam(e.target.value)}
              placeholder="遗漏的关键体格检查"
              className="px-2 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-200"
            />
            <input
              type="text"
              value={retroMissedAnatomy}
              onChange={(e) => setRetroMissedAnatomy(e.target.value)}
              placeholder="遗漏的解剖结构/神经"
              className="px-2 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-200"
            />
          </div>
          <label className="inline-flex items-center gap-1.5 text-[10px] text-amber-200 cursor-pointer">
            <input
              type="checkbox"
              checked={retroOverImaging}
              onChange={(e) => setRetroOverImaging(e.target.checked)}
              className="accent-amber-400"
            />
            <span>存在过度依赖影像报告而忽略查体复现的情况</span>
          </label>
          <textarea
            rows={2}
            value={retroLesson}
            onChange={(e) => setRetroLesson(e.target.value)}
            placeholder="提炼可复用的临床诊断教训（必填）..."
            className="w-full px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-200 resize-none"
          />
          <button
            type="submit"
            className="w-full py-1.5 rounded bg-amber-500/20 border border-amber-500/50 text-amber-200 font-semibold text-[11px] hover:bg-amber-500/30"
          >
            沉淀诊断错误复盘
          </button>

          {record.retrospectives.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
              {record.retrospectives.map((rt) => (
                <div
                  key={rt.id}
                  className="p-2 rounded bg-[#0B1018] border border-slate-800 text-[10px] space-y-0.5"
                >
                  <div className="text-amber-200 font-medium">
                    {rt.initialDiagnosis} → {rt.revisedDiagnosis}
                  </div>
                  <div className="text-slate-400">
                    遗漏检查：{rt.missedExamination} · 过度依赖影像：{rt.overReliedOnImaging ? '是' : '否'}
                  </div>
                  <div className="text-slate-200">复盘经验：{rt.reusableLesson}</div>
                </div>
              ))}
            </div>
          )}
        </form>
      </div>
    );
  }

  // ================= VIEW C: PHASE-1 ARCHITECTURE DELIVERABLES (SQL / ER / SCHEMA / API) =================
  const specMap = {
    sql: {
      title: 'MySQL 8 完整建表 SQL（含状态机、规则版本、不可变快照与错误复盘）',
      filename: 'anatomy3d_m11_mysql8_schema.sql',
      content: M11_MYSQL_DDL_SQL,
      mime: 'application/sql;charset=utf-8',
    },
    er: {
      title: 'Mermaid ER 实体关系图（可直接渲染或导入设计文档）',
      filename: 'anatomy3d_m11_er_diagram.mmd',
      content: M11_ER_MERMAID,
      mime: 'text/plain;charset=utf-8',
    },
    schema: {
      title: 'M11 临床决策规则 JSON Schema（P0–P5 优先级与版本溯源）',
      filename: 'anatomy3d_m11_rule_schema.json',
      content: JSON.stringify(M11_RULE_JSON_SCHEMA, null, 2),
      mime: 'application/json;charset=utf-8',
    },
    api: {
      title: 'M11 REST API 接口契约（含服务端安全复核 HTTP 422 与 AI 边界）',
      filename: 'anatomy3d_m11_api_spec.json',
      content: JSON.stringify(M11_OPENAPI_SPEC, null, 2),
      mime: 'application/json;charset=utf-8',
    },
  };

  const activeSpec = specMap[specTab];

  return (
    <div className="space-y-3 text-xs leading-relaxed">
      <div className="p-2.5 rounded-md bg-[#0C121D] border border-cyan-500/35 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-cyan-200 font-semibold">
          <Database className="w-3.5 h-3.5" />
          <span>第一阶段完整交付基线（实时对接后端）</span>
        </div>
        <button
          type="button"
          onClick={() => downloadTextFile(activeSpec.filename, activeSpec.content, activeSpec.mime)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-500 text-slate-950 font-semibold text-[10px] hover:bg-cyan-400 whitespace-nowrap shrink-0"
        >
          <Download className="w-3 h-3" />
          <span>下载当前文件</span>
        </button>
      </div>

      <div
        role="tablist"
        aria-label="架构交付文档切换"
        className="grid grid-cols-4 gap-1 p-1 rounded-md bg-[#0B1018] border border-slate-800"
      >
        {[
          { id: 'sql' as const, label: 'MySQL8 SQL' },
          { id: 'er' as const, label: 'ER 实体图' },
          { id: 'schema' as const, label: '规则Schema' },
          { id: 'api' as const, label: 'REST API' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={specTab === t.id}
            onClick={() => setSpecTab(t.id)}
            className={`py-1.5 rounded text-[10px] font-medium whitespace-nowrap ${
              specTab === t.id
                ? 'bg-slate-800 text-cyan-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-2.5 rounded-md bg-[#0C121D] border border-slate-800 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-slate-200">{activeSpec.title}</span>
          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-300 shrink-0">
            <CheckCircle2 className="w-3 h-3" />
            <span>已就绪</span>
          </span>
        </div>
        <pre className="p-2.5 rounded bg-[#080C12] border border-slate-800/90 text-[10px] leading-relaxed text-slate-300 font-mono-tabular overflow-x-auto max-h-[380px] overflow-y-auto whitespace-pre">
          {activeSpec.content}
        </pre>
      </div>
    </div>
  );
};
