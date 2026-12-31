import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardList, RotateCcw, Save } from 'lucide-react';
import { CLINICAL_PROFILE_BY_KEY } from '../../data/anatomyCatalog';
import { LUMBAR_EXAM_OPTIONS, LUMBAR_SYMPTOM_FLAGS } from '../../data/v3ClinicalData';
import type { PersonalClinicalCaseNote } from '../../types/v3Clinical';
import {
  evaluateLumbarDiagnosis,
  formatKnowledgeTypeZh,
  type ExamFindingState,
} from '../../utils/v3Engines';

interface LumbarDiagnosisTrainerProps {
  selectedSymptoms: string[];
  onToggleSymptom: (id: string) => void;
  examFindings: Record<string, ExamFindingState>;
  onSetExamFinding: (id: string, state: ExamFindingState) => void;
  onResetWorkflow: () => void;
  onInspectStructure: (key: string) => void;
  onInspectNerve: (id: string) => void;
  onInspectLandmark: (id: string) => void;
  onSaveCaseNote: (note: PersonalClinicalCaseNote) => void;
  savedCaseCount: number;
}

const LIKELIHOOD_TEXT: Record<string, { label: string; color: string }> = {
  urgent_rule_out: { label: '红旗警示·优先排查', color: 'text-rose-400' },
  high: { label: '高度支持', color: 'text-emerald-300' },
  moderate: { label: '中度嫌疑', color: 'text-amber-300' },
  low: { label: '目前偏低', color: 'text-slate-500' },
};

export const LumbarDiagnosisTrainer: React.FC<LumbarDiagnosisTrainerProps> = ({
  selectedSymptoms,
  onToggleSymptom,
  examFindings,
  onSetExamFinding,
  onResetWorkflow,
  onInspectStructure,
  onInspectNerve,
  onInspectLandmark,
  onSaveCaseNote,
  savedCaseCount,
}) => {
  const [caseTitle, setCaseTitle] = useState('');
  const [chiefNote, setChiefNote] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  const result = useMemo(
    () => evaluateLumbarDiagnosis(selectedSymptoms, examFindings),
    [selectedSymptoms, examFindings],
  );

  const handleSaveCase = (e: React.FormEvent) => {
    e.preventDefault();
    const title = caseTitle.trim() || `腰痛诊断推演记录 #${savedCaseCount + 1}`;
    const examText = LUMBAR_EXAM_OPTIONS.filter(
      (opt) => examFindings[opt.id] && examFindings[opt.id] !== 'untested',
    )
      .map((opt) => `${opt.label}：${examFindings[opt.id] === 'positive' ? '阳性' : '阴性'}`)
      .join('；');

    const note: PersonalClinicalCaseNote = {
      id: `DIAG-CASE-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      title,
      region: 'abdomen-lumbar',
      chiefComplaint:
        chiefNote.trim() ||
        LUMBAR_SYMPTOM_FLAGS.filter((f) => selectedSymptoms.includes(f.id))
          .map((f) => f.label)
          .join('；') ||
        '未填写主诉摘要',
      localization: `${result.compartmentSummary} · ${result.radicularSummary}`,
      examSummary: examText || '暂未录入查体结果',
      workingDiagnosis: result.workingDiagnosisText,
      uncertainties:
        result.uncertaintyNotes.join('；') || '待结合影像学与随访进一步验证',
      linkedStructureKeys: result.highlightedStructures,
    };

    onSaveCaseNote(note);
    setCaseTitle('');
    setChiefNote('');
    setSavedNotice('已保存至个人诊断病例库（左侧可随时回看）');
    window.setTimeout(() => setSavedNotice(''), 3500);
  };

  return (
    <div className="space-y-4 text-xs leading-relaxed">
      {/* Header & Reset */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-50">
            腰痛五步临床诊断推理系统
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            覆盖红旗征排查与六大核心腰痛病因对比，支持 3D 解剖实时联动与病例留存。
          </p>
        </div>
        <button
          type="button"
          onClick={onResetWorkflow}
          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 border border-slate-700 text-[11px] text-slate-300 hover:text-white whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3 h-3" />
          <span>重置</span>
        </button>
      </div>

      {/* Sticky Live Reasoning Summary / Red-Flag Emergency Lock */}
      <div className="sticky top-0 z-10 -mx-1 px-1 py-1 bg-[#0F1724]">
        {result.hasRedFlag ? (
          <div
            role="alert"
            className="p-2.5 rounded-md bg-rose-950/90 border border-rose-500/75 space-y-1 shadow-lg"
          >
            <div className="flex items-center gap-1.5 font-semibold text-rose-200">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>已触发红旗征安全锁 · 暂停保守手法与针刺</span>
            </div>
            <p className="text-[11px] text-rose-200/90 leading-snug">
              命中警示：{result.redFlagLabels.join('；')}。请优先急诊/专科行影像与系统排查。
            </p>
          </div>
        ) : (
          <div className="p-2 rounded-md bg-[#0B111C] border border-slate-800/90 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] text-slate-400">当前实时工作推断</div>
              <div className="text-[11px] font-semibold text-cyan-300 truncate">
                {result.differentials[0]
                  ? `${result.differentials[0].profile.name}（${LIKELIHOOD_TEXT[result.differentials[0].likelihood]?.label ?? ''}）`
                  : '请勾选症状或查体结果'}
              </div>
            </div>
            <div className="text-[10px] font-mono-tabular text-slate-400 shrink-0">
              已选 {selectedSymptoms.length} 项症状
            </div>
          </div>
        )}
      </div>

      {/* STEP 1: Symptom Collection */}
      <section className="space-y-2 pt-2 border-t border-slate-800/80">
        <div className="text-[11px] font-semibold text-cyan-400">
          步骤 1 · 症状采集与红旗征筛查（勾选主诉特征）
        </div>
        <div className="space-y-1.5">
          {LUMBAR_SYMPTOM_FLAGS.map((flag) => {
            const checked = selectedSymptoms.includes(flag.id);
            const isRed = flag.category === 'red_flag';
            return (
              <button
                key={flag.id}
                type="button"
                aria-pressed={checked}
                onClick={() => onToggleSymptom(flag.id)}
                className={`w-full text-left p-2 rounded border transition-colors ${
                  checked
                    ? isRed
                      ? 'bg-rose-500/20 border-rose-500/70 text-rose-100'
                      : 'bg-cyan-500/15 border-cyan-500/60 text-slate-50'
                    : isRed
                      ? 'bg-[#0C121D] border-rose-900/50 text-slate-300 hover:border-rose-500/50'
                      : 'bg-[#0C121D] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{flag.label}</span>
                  <span className="text-[10px] font-mono-tabular shrink-0 text-slate-400">
                    {checked ? '已选' : '未选'}
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">{flag.description}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* STEP 2: Anatomical Localization */}
      <section className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-1.5">
        <div className="text-[11px] font-semibold text-cyan-400">
          步骤 2 · 解剖定位判别（椎管内/外 · 根性/非根性）
        </div>
        <div className="text-slate-100 font-medium">{result.compartmentSummary}</div>
        <div className="text-[11px] text-slate-300">{result.radicularSummary}</div>
      </section>

      {/* STEP 3: Physical Examination Findings */}
      <section className="space-y-2 pt-2 border-t border-slate-800/80">
        <div className="text-[11px] font-semibold text-cyan-400">
          步骤 3 · 体格检查结果录入（阳性 / 阴性 / 未查）
        </div>
        <div className="space-y-1.5">
          {LUMBAR_EXAM_OPTIONS.map((opt) => {
            const st = examFindings[opt.id] ?? 'untested';
            return (
              <div
                key={opt.id}
                className="p-2.5 rounded bg-[#0C121D] border border-slate-800 space-y-1.5"
              >
                <div className="text-slate-200 font-medium">{opt.label}</div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { val: 'untested', label: '未查' },
                      { val: 'positive', label: '阳性 (+)' },
                      { val: 'negative', label: '阴性 (-)' },
                    ] as const
                  ).map((btn) => (
                    <button
                      key={btn.val}
                      type="button"
                      aria-pressed={st === btn.val}
                      onClick={() => onSetExamFinding(opt.id, btn.val)}
                      className={`py-1 rounded text-[11px] border transition-colors ${
                        st === btn.val
                          ? btn.val === 'positive'
                            ? 'bg-rose-500/20 border-rose-500/60 text-rose-200 font-medium'
                            : btn.val === 'negative'
                              ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200 font-medium'
                              : 'bg-slate-800 border-slate-600 text-slate-100'
                          : 'bg-[#0B1018] border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
                {st !== 'untested' && (
                  <div className="text-[10px] text-slate-400">
                    {st === 'positive' ? opt.positiveMeaning : opt.negativeMeaning}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* STEP 4: Six-Etiology Evidence Comparison */}
      <section className="space-y-2 pt-2 border-t border-slate-800/80">
        <div className="text-[11px] font-semibold text-cyan-400">
          步骤 4 · 六大病因鉴别证据对比（按匹配度实时排序）
        </div>
        <div className="space-y-2">
          {result.differentials.map((item) => {
            const meta = LIKELIHOOD_TEXT[item.likelihood] ?? LIKELIHOOD_TEXT.low;
            return (
              <div
                key={item.profile.id}
                className={`p-3 rounded-md border space-y-2 ${
                  item.likelihood === 'urgent_rule_out'
                    ? 'bg-rose-950/40 border-rose-500/60'
                    : item.likelihood === 'high'
                      ? 'bg-[#0D1826] border-cyan-500/45'
                      : 'bg-[#0C121D] border-slate-800/90'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-100">{item.profile.name}</div>
                    <div className="text-[10px] text-slate-400">
                      {item.profile.compartment} ·{' '}
                      {formatKnowledgeTypeZh(item.profile.quality.knowledgeType)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className={`text-[11px] font-semibold ${meta.color}`}>{meta.label}</div>
                    <div className="font-mono-tabular text-[10px] text-slate-400">
                      匹配 {item.score}/100
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-slate-300">{item.profile.summary}</p>

                {item.supportingMatches.length > 0 && (
                  <div className="text-[11px] text-emerald-300/90">
                    支持依据：{item.supportingMatches.join('；')}
                  </div>
                )}
                {item.opposingMatches.length > 0 && (
                  <div className="text-[11px] text-amber-300/90">
                    反对/限制依据：{item.opposingMatches.join('；')}
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {item.profile.linkedStructureKeys.slice(0, 2).map((sKey) => (
                    <button
                      key={sKey}
                      type="button"
                      onClick={() => onInspectStructure(sKey)}
                      className="px-2 py-1 rounded bg-[#0B1018] border border-slate-700 text-[10px] text-cyan-300 hover:border-cyan-400"
                    >
                      3D：{CLINICAL_PROFILE_BY_KEY[sKey]?.zhName ?? sKey}
                    </button>
                  ))}
                  {item.profile.linkedNerveIds.slice(0, 1).map((nid) => (
                    <button
                      key={nid}
                      type="button"
                      onClick={() => onInspectNerve(nid)}
                      className="px-2 py-1 rounded bg-[#0B1018] border border-amber-500/40 text-[10px] text-amber-200 hover:border-amber-400"
                    >
                      查关联神经
                    </button>
                  ))}
                  {item.profile.linkedLandmarkIds.slice(0, 1).map((lid) => (
                    <button
                      key={lid}
                      type="button"
                      onClick={() => onInspectLandmark(lid)}
                      className="px-2 py-1 rounded bg-[#0B1018] border border-sky-500/40 text-[10px] text-sky-200 hover:border-sky-400"
                    >
                      查骨性标志
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* STEP 5: Working Diagnosis, Uncertainties & Save to Personal Case Library */}
      <section className="p-3 rounded-md bg-[#0C121D] border border-cyan-500/35 space-y-2.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-cyan-300">
          <ClipboardList className="w-3.5 h-3.5" />
          <span>步骤 5 · 综合工作诊断与待补充信息</span>
        </div>

        <div className="text-xs font-semibold text-slate-50">{result.workingDiagnosisText}</div>

        {result.uncertaintyNotes.length > 0 && (
          <ul className="space-y-1 text-[11px] text-amber-200/90 list-disc pl-4">
            {result.uncertaintyNotes.map((u) => (
              <li key={u}>{u}</li>
            ))}
          </ul>
        )}

        <form onSubmit={handleSaveCase} className="space-y-2 pt-2 border-t border-slate-800/80">
          <input
            type="text"
            value={caseTitle}
            onChange={(e) => setCaseTitle(e.target.value)}
            placeholder="病例标题（例：45岁久坐右侧腰旁痛推演）"
            className="w-full px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
          />
          <textarea
            rows={2}
            value={chiefNote}
            onChange={(e) => setChiefNote(e.target.value)}
            placeholder="补充患者年龄、病程、待查影像或随访计划..."
            className="w-full px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 resize-none focus:outline-none focus:border-cyan-500"
          />
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded bg-cyan-500 text-slate-950 font-semibold hover:bg-cyan-400 transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>保存推演至个人病例库</span>
          </button>
          {savedNotice && (
            <div className="flex items-center gap-1 text-[11px] text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{savedNotice}</span>
            </div>
          )}
        </form>
      </section>
    </div>
  );
};
