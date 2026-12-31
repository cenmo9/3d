import React, { useMemo } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Download,
  FileJson,
  GitBranch,
  History,
  ShieldCheck,
} from 'lucide-react';
import { CLINICAL_PROFILE_BY_KEY } from '../../data/anatomyCatalog';
import {
  CASE_STATUS_ZH,
  CLINICAL_PATHWAY_STEPS,
} from '../../data/decisionRulesData';
import { NERVE_CATALOG } from '../../data/knowledgeGraph';
import {
  collectCase3DLinks,
  evaluateDecisionRules,
  evaluateImagingClinicalMatch,
  evaluateOutcomeAndRevisionAlert,
  evaluateSafetyGate,
  exportCaseReportMarkdown,
} from '../../engine/decisionEngine';
import type {
  CaseStatus,
  ClinicalCaseRecord,
  ClinicianRole,
  DecisionRule,
  M11WorkbenchView,
} from '../../types/decisionEngine';
import { M11DiagnosisAndTreatmentTab } from './M11DiagnosisAndTreatmentTab';
import { M11SafetyFollowupSpecsTab } from './M11SafetyFollowupSpecsTab';
import { M11StepLocalizationTab } from './M11StepLocalizationTab';

interface ClinicalDecisionWorkbenchProps {
  record: ClinicalCaseRecord;
  rules: DecisionRule[];
  activeView: M11WorkbenchView;
  onChangeView: (view: M11WorkbenchView) => void;
  clinicianRole: ClinicianRole;
  onChangeRole: (role: ClinicianRole) => void;
  onToggleRuleEnabled: (ruleCode: string) => void;
  onUpdateRecord: (
    updater: (prev: ClinicalCaseRecord) => ClinicalCaseRecord,
    auditAction?: string,
    auditDetail?: string,
  ) => void;
  onInspectStructure: (key: string) => void;
  onInspectNerve: (id: string) => void;
  onInspectLandmark: (id: string) => void;
  onJumpToFuWorkspace: (fuMuscleId?: string) => void;
}

function triggerDownload(filename: string, content: string, mime: string) {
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

export const ClinicalDecisionWorkbench: React.FC<ClinicalDecisionWorkbenchProps> = ({
  record,
  rules,
  activeView,
  onChangeView,
  clinicianRole,
  onChangeRole,
  onToggleRuleEnabled,
  onUpdateRecord,
  onInspectStructure,
  onInspectNerve,
  onInspectLandmark,
  onJumpToFuWorkspace,
}) => {
  const ruleEval = useMemo(() => evaluateDecisionRules(record, rules), [record, rules]);
  const safetyEval = useMemo(() => evaluateSafetyGate(record, rules), [record, rules]);
  const imagingMatch = useMemo(() => evaluateImagingClinicalMatch(record), [record]);
  const outcomeEval = useMemo(() => evaluateOutcomeAndRevisionAlert(record), [record]);
  const links3D = useMemo(() => collectCase3DLinks(record), [record]);

  const handleExportMarkdown = () => {
    const md = exportCaseReportMarkdown(record, rules);
    triggerDownload(
      `${record.caseCode}-clinical-report.md`,
      md,
      'text/markdown;charset=utf-8',
    );
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        engineVersion: 'M11-v1.0',
        caseRecord: record,
        safetyEvaluation: safetyEval,
        imagingMatch,
        outcomeEvaluation: outcomeEval,
      },
      null,
      2,
    );
    triggerDownload(
      `${record.caseCode}-clinical-record.json`,
      payload,
      'application/json;charset=utf-8',
    );
  };

  return (
    <div className="space-y-3 text-xs leading-relaxed">
      {/* Sticky Case Header & 14-State Workflow Controller */}
      <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-mono-tabular text-[10px] text-cyan-300 font-semibold whitespace-nowrap shrink-0">
                {record.caseCode}
              </span>
              <span className="font-mono-tabular text-[10px] text-slate-500 truncate">
                {record.patientCode}
              </span>
            </div>
            <h3 className="text-sm font-bold text-slate-50 truncate mt-0.5">{record.caseTitle}</h3>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleExportMarkdown}
              title="导出完整 Markdown 病例报告"
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#0B1018] border border-slate-700 hover:border-cyan-500/50 text-[10px] text-cyan-300 whitespace-nowrap"
            >
              <Download className="w-3 h-3" />
              <span>报告.md</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              title="导出结构化 JSON 病例档案"
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#0B1018] border border-slate-700 hover:border-cyan-500/50 text-[10px] text-slate-300 whitespace-nowrap"
            >
              <FileJson className="w-3 h-3" />
              <span>JSON</span>
            </button>
          </div>
        </div>

        {/* 14-State Machine Selector + Live Risk Indicator */}
        <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[10px] text-slate-400 shrink-0">病例状态机</span>
            <select
              aria-label="14 态病例流程状态"
              value={record.caseStatus}
              onChange={(e) => {
                const nextSt = e.target.value as CaseStatus;
                onUpdateRecord(
                  (p) => ({ ...p, caseStatus: nextSt }),
                  '变更病例流转状态',
                  `${CASE_STATUS_ZH[pStatus(record.caseStatus)]} -> ${CASE_STATUS_ZH[nextSt]}`,
                );
              }}
              className="px-2 py-1 rounded bg-[#0B1018] border border-slate-700 text-[11px] text-slate-100 max-w-[165px]"
            >
              {(Object.keys(CASE_STATUS_ZH) as CaseStatus[]).map((st) => (
                <option key={st} value={st}>
                  {CASE_STATUS_ZH[st]}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => onChangeView('safety_rules')}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold border whitespace-nowrap shrink-0 ${
              safetyEval.requiresUrgentReferral
                ? 'bg-rose-500/20 border-rose-500/55 text-rose-200'
                : !safetyEval.canProceedRoutineTreatment
                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-200'
                  : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
            }`}
          >
            {safetyEval.requiresUrgentReferral ? (
              <>
                <AlertOctagon className="w-3 h-3" />
                <span>P0 红旗阻断</span>
              </>
            ) : !safetyEval.canProceedRoutineTreatment ? (
              <>
                <AlertTriangle className="w-3 h-3" />
                <span>P1/P2 拦截</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-3 h-3" />
                <span>安全通过</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Persistent Global Alerts (P0 Red Flag or Two-No-Change Alert) */}
      {safetyEval.requiresUrgentReferral && (
        <div
          role="alert"
          className="p-2.5 rounded-md bg-rose-950/45 border border-rose-500/60 text-rose-100 text-[11px] space-y-1"
        >
          <div className="font-semibold flex items-center gap-1.5">
            <AlertOctagon className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span>P0 最高优先级警示：检测到危险征象或不良事件升级</span>
          </div>
          <p className="text-[10px] text-rose-200/90">
            系统已暂停常规手法、针刺与正骨放行；请立即核查神经系统体征并安排专科/急诊转诊。
          </p>
        </div>
      )}

      {outcomeEval.triggerTwoNoChangeAlert && activeView !== 'followup_retro' && (
        <button
          type="button"
          onClick={() => onChangeView('followup_retro')}
          className="w-full text-left p-2.5 rounded-md bg-amber-950/35 border border-amber-500/55 text-amber-100 text-[11px] flex items-center justify-between gap-2 hover:bg-amber-950/50"
        >
          <span>【两次无效预警】已连续 {outcomeEval.consecutiveNoChangeCount} 次治疗无改善，点击进入复盘与重新定位</span>
          <span className="text-amber-300 shrink-0">查看 →</span>
        </button>
      )}

      {/* Decoupled Clinical Pathway Horizontal Navigation (7 Compact Tabs) */}
      <div
        role="tablist"
        aria-label="M11 临床决策引擎流程步骤"
        className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-slate-800/80"
      >
        {CLINICAL_PATHWAY_STEPS.map((step) => {
          const active = activeView === step.id;
          return (
            <button
              key={step.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangeView(step.id)}
              className={`px-2 py-1.5 rounded text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/45'
                  : 'bg-[#0B1018] text-slate-400 border border-slate-800 hover:text-slate-200'
              }`}
            >
              {step.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Active Pathway View Content */}
      {activeView === 'overview' && (
        <div className="space-y-3">
          {/* Clinical Summary Metrics */}
          <div className="grid grid-cols-3 gap-2">
            <div className="p-2.5 rounded-md bg-[#0C121D] border border-slate-800">
              <div className="text-[10px] text-slate-500">疼痛评分 NRS</div>
              <div className="text-base font-bold font-mono-tabular text-cyan-300 mt-0.5">
                {record.history.nrsPain} / 10
              </div>
            </div>
            <div className="p-2.5 rounded-md bg-[#0C121D] border border-slate-800">
              <div className="text-[10px] text-slate-500">规则命中</div>
              <div className="text-base font-bold font-mono-tabular text-slate-100 mt-0.5">
                {ruleEval.triggeredLogs.length} / {rules.length}
              </div>
            </div>
            <div className="p-2.5 rounded-md bg-[#0C121D] border border-slate-800">
              <div className="text-[10px] text-slate-500">决策快照</div>
              <div className="text-base font-bold font-mono-tabular text-emerald-300 mt-0.5">
                {record.snapshots.length} 份
              </div>
            </div>
          </div>

          {/* Decoupled Pathway Step Guide */}
          <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2">
            <div className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
              <GitBranch className="w-3.5 h-3.5 text-cyan-400" />
              <span>临床核心工作流（流程与规则解耦）</span>
            </div>
            <div className="space-y-1.5">
              {CLINICAL_PATHWAY_STEPS.slice(1, 6).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onChangeView(st.id)}
                  className="w-full text-left p-2 rounded bg-[#0B1018] border border-slate-800/90 hover:border-cyan-500/45 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-slate-100">{st.title}</div>
                    <div className="text-[10px] text-slate-400 truncate">{st.goal}</div>
                  </div>
                  <span className="text-[10px] text-cyan-400 shrink-0">进入 →</span>
                </button>
              ))}
            </div>
          </div>

          {/* 3D Anatomy Sync Entities */}
          <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2">
            <div className="font-semibold text-slate-200">当前病例 3D 解剖实时联动靶点</div>
            <div className="flex flex-wrap gap-1.5">
              {links3D.structureKeys.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => onInspectStructure(k)}
                  className="px-2 py-1 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-200 text-[10px] hover:bg-cyan-500/25"
                >
                  肌骨：{CLINICAL_PROFILE_BY_KEY[k]?.zhName ?? k}
                </button>
              ))}
              {links3D.nerveIds.map((nid) => {
                const n = NERVE_CATALOG.find((item) => item.id === nid);
                return (
                  <button
                    key={nid}
                    type="button"
                    onClick={() => onInspectNerve(nid)}
                    className="px-2 py-1 rounded bg-amber-500/15 border border-amber-500/40 text-amber-200 text-[10px]"
                  >
                    神经：{n?.name ?? nid}
                  </button>
                );
              })}
              {links3D.landmarkIds.map((lm) => (
                <button
                  key={lm}
                  type="button"
                  onClick={() => onInspectLandmark(lm)}
                  className="px-2 py-1 rounded bg-sky-500/15 border border-sky-500/40 text-sky-200 text-[10px]"
                >
                  标志：{lm}
                </button>
              ))}
            </div>
          </div>

          {/* Audit Trail */}
          <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-1.5">
            <div className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
              <History className="w-3.5 h-3.5 text-slate-400" />
              <span>最近操作审计日志（{record.auditLogs.length} 条）</span>
            </div>
            <ul className="space-y-1 text-[10px] text-slate-400">
              {record.auditLogs.slice(0, 5).map((log) => (
                <li key={log.id} className="flex items-start justify-between gap-2">
                  <span className="truncate">
                    <span className="text-slate-200">{log.action}</span> · {log.detail}
                  </span>
                  <span className="font-mono-tabular text-slate-500 shrink-0">{log.timestamp}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {activeView === 'three_step' && (
        <M11StepLocalizationTab
          record={record}
          imagingMatch={imagingMatch}
          onUpdateRecord={onUpdateRecord}
          onInspectStructure={onInspectStructure}
          onInspectNerve={onInspectNerve}
          onInspectLandmark={onInspectLandmark}
        />
      )}

      {(activeView === 'diagnosis' || activeView === 'four_methods') && (
        <M11DiagnosisAndTreatmentTab
          mode={activeView}
          record={record}
          rules={rules}
          onUpdateRecord={onUpdateRecord}
          onInspectStructure={onInspectStructure}
          onJumpToFuWorkspace={onJumpToFuWorkspace}
        />
      )}

      {(activeView === 'safety_rules' ||
        activeView === 'followup_retro' ||
        activeView === 'architecture_specs') && (
        <M11SafetyFollowupSpecsTab
          mode={activeView}
          record={record}
          rules={rules}
          clinicianRole={clinicianRole}
          onChangeRole={onChangeRole}
          onToggleRuleEnabled={onToggleRuleEnabled}
          safetyEval={safetyEval}
          ruleLogs={ruleEval.logs}
          outcomeEval={outcomeEval}
          onUpdateRecord={onUpdateRecord}
        />
      )}
    </div>
  );
};

function pStatus(st: CaseStatus): CaseStatus {
  return st;
}
