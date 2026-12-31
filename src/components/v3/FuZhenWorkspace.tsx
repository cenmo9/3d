import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  ClipboardCheck,
  Plus,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { CLINICAL_PROFILE_BY_KEY } from '../../data/anatomyCatalog';
import {
  FU_AFFECTED_MUSCLES,
  FU_RAP_PROTOCOLS,
  FU_TECHNIQUE_STANDARDS,
  FU_THEORIES,
} from '../../data/fuzhenData';
import type {
  FuAffectedMuscleRecord,
  FuClinicalCase,
  FuOutcomeEntry,
} from '../../types/v3Clinical';
import {
  computeFuOutcomeDelta,
  formatKnowledgeTypeZh,
  rankFuAffectedMuscles,
} from '../../utils/v3Engines';

export type FuSubView = 'theory' | 'locator' | 'rap-outcome' | 'cases';

interface FuZhenWorkspaceProps {
  subView: FuSubView;
  selectedFuMuscleId: string;
  onSelectFuMuscle: (id: string) => void;
  selectedFuCaseId: string;
  onSelectFuCase: (id: string) => void;
  fuCases: FuClinicalCase[];
  fuOutcomes: FuOutcomeEntry[];
  onAddFuOutcome: (entry: FuOutcomeEntry) => void;
  onAddFuCase: (record: FuClinicalCase) => void;
  onInspectStructure: (key: string) => void;
  onStartFuQuiz: () => void;
}

export const FuZhenWorkspace: React.FC<FuZhenWorkspaceProps> = ({
  subView,
  selectedFuMuscleId,
  onSelectFuMuscle,
  selectedFuCaseId,
  onSelectFuCase,
  fuCases,
  fuOutcomes,
  onAddFuOutcome,
  onAddFuCase,
  onInspectStructure,
  onStartFuQuiz,
}) => {
  const [symptomQuery, setSymptomQuery] = useState('');
  // Outcome logger form
  const [nrsBefore, setNrsBefore] = useState(7);
  const [nrsAfter, setNrsAfter] = useState(2);
  const [romBefore, setRomBefore] = useState(35);
  const [romAfter, setRomAfter] = useState(60);
  const [funcScore, setFuncScore] = useState('ODI 32% → 14%');
  const [followUpNote, setFollowUpNote] = useState('');
  const [adverseEvent, setAdverseEvent] = useState('无明显不良事件');

  // New Fu clinical case form
  const [showNewCaseForm, setShowNewCaseForm] = useState(false);
  const [newCaseRegion, setNewCaseRegion] = useState<FuClinicalCase['regionGroup']>('腰痛');
  const [newCaseTitle, setNewCaseTitle] = useState('');
  const [newCaseComplaint, setNewCaseComplaint] = useState('');
  const [newCaseMuscleId, setNewCaseMuscleId] = useState(FU_AFFECTED_MUSCLES[0].id);

  const activeMuscle: FuAffectedMuscleRecord =
    FU_AFFECTED_MUSCLES.find((m) => m.id === selectedFuMuscleId) ?? FU_AFFECTED_MUSCLES[0];

  const activeRap =
    FU_RAP_PROTOCOLS.find((r) => r.targetAffectedMuscleId === activeMuscle.id) ??
    FU_RAP_PROTOCOLS[0];

  const activeCase =
    fuCases.find((c) => c.id === selectedFuCaseId) ?? fuCases[0];

  const rankedMuscles = useMemo(
    () => rankFuAffectedMuscles(symptomQuery, 'all'),
    [symptomQuery],
  );

  const caseOutcomes = useMemo(
    () => fuOutcomes.filter((o) => o.caseId === activeCase.id),
    [fuOutcomes, activeCase.id],
  );

  const handleSaveOutcome = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: FuOutcomeEntry = {
      id: `FU-OUT-${Date.now()}`,
      caseId: activeCase.id,
      date: new Date().toISOString().slice(0, 10),
      nrsBefore,
      nrsAfter,
      romBeforeDeg: romBefore,
      romAfterDeg: romAfter,
      functionalScaleName: activeCase.initialOutcome.functionalScaleName || '功能评分',
      functionalScoreText: funcScore.trim() || '改善',
      followUpNote: followUpNote.trim() || '常规随访复测',
      adverseEvent: adverseEvent.trim() || '无',
    };
    onAddFuOutcome(entry);
    setFollowUpNote('');
  };

  const handleCreateCase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCaseTitle.trim() || !newCaseComplaint.trim()) return;
    const fm = FU_AFFECTED_MUSCLES.find((m) => m.id === newCaseMuscleId) ?? FU_AFFECTED_MUSCLES[0];
    const rap = FU_RAP_PROTOCOLS.find((r) => r.targetAffectedMuscleId === fm.id) ?? FU_RAP_PROTOCOLS[0];
    const created: FuClinicalCase = {
      id: `FU-USER-CASE-${Date.now()}`,
      regionGroup: newCaseRegion,
      title: newCaseTitle.trim(),
      chiefComplaint: newCaseComplaint.trim(),
      affectedMuscleIds: [fm.id],
      structureKeys: [fm.structureKey],
      rapProtocolId: rap.id,
      examinationFindings: `放松位触诊：${fm.palpationFeature}`,
      clinicalCourse: '按经审核浮针安全规范执行浅层处理并配合目标肌 RAP 复测。',
      initialOutcome: {
        date: new Date().toISOString().slice(0, 10),
        nrsBefore: 6,
        nrsAfter: 2,
        romBeforeDeg: 40,
        romAfterDeg: 65,
        functionalScaleName: '自定义功能评估',
        functionalScoreText: '基线录入 → 复测改善',
        followUpNote: '用户新建临床案例',
        adverseEvent: '无',
      },
      isUserCreated: true,
    };
    onAddFuCase(created);
    onSelectFuCase(created.id);
    setNewCaseTitle('');
    setNewCaseComplaint('');
    setShowNewCaseForm(false);
  };

  return (
    <div className="space-y-4 text-xs leading-relaxed">
      {/* Mandatory Compliance Banner (Always Visible in M09) */}
      <div className="p-2.5 rounded-md bg-amber-950/35 border border-amber-500/45 space-y-1">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          <span>浮针医学独立模块 · 审核规范安全边界</span>
        </div>
        <p className="text-[11px] text-amber-100/90">
          与中医经络模块独立管理。浮针进针深度、角度、方向与扫散范围仅采用经审核专业规范，严禁使用 AI 根据 3D 模型自行推算操作参数。
        </p>
      </div>

      {/* === 09.1 & 09.4: THEORY + AUDITED TECHNIQUE STANDARDS === */}
      {subView === 'theory' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-50">浮针理论体系与审核操作规范</h3>
            <button
              type="button"
              onClick={onStartFuQuiz}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-500 text-slate-950 text-[11px] font-semibold hover:bg-cyan-400 whitespace-nowrap shrink-0"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>浮针考核</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {FU_THEORIES.map((th) => (
              <div
                key={th.id}
                className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-cyan-200 inline-flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{th.title}</span>
                  </span>
                  <span className="text-[10px] text-slate-400 shrink-0">
                    {formatKnowledgeTypeZh(th.quality.knowledgeType)}
                  </span>
                </div>
                <p className="text-slate-300 text-[11px]">{th.summary}</p>
                <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-300">
                  {th.keyPoints.map((kp) => (
                    <li key={kp}>{kp}</li>
                  ))}
                </ul>
                <div className="pt-1 border-t border-slate-800/80 text-[10px] text-slate-400">
                  学术边界：{th.clinicalBoundary} · 来源：{th.quality.sourceReference}
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
            <div className="text-[11px] font-semibold text-amber-300">
              09.4 经审核浮针操作技术与风险管控规范
            </div>
            {FU_TECHNIQUE_STANDARDS.map((std) => (
              <div
                key={std.id}
                className="p-3 rounded-md bg-[#0C121D] border border-amber-500/35 space-y-2"
              >
                <div className="font-semibold text-slate-100">{std.title}</div>
                <ol className="space-y-1 text-[11px] text-slate-300">
                  {std.standardProtocolSteps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
                <div className="text-[11px] text-slate-400">
                  区域解剖差异：{std.regionalDifferences}
                </div>
                <div className="text-[11px] text-rose-300">
                  风险处置：{std.riskManagement}
                </div>
                <div className="p-2 rounded bg-[#0B1018] border border-amber-500/30 text-[10px] text-amber-200">
                  {std.complianceNotice}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* === 09.2 & 09.3: AFFECTED MUSCLE LOCATOR & SUBCUTANEOUS REGIONAL ANATOMY === */}
      {subView === 'locator' && (
        <div className="space-y-4">
          {/* Search Symptom / Provoking Action */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-cyan-400">
              09.2 患肌定位检索（按病痛部位或诱发动作匹配候选患肌）
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={symptomQuery}
                onChange={(e) => setSymptomQuery(e.target.value)}
                placeholder="输入症状或诱发动作（如：翻身、足跟痛、上下楼梯、拧毛巾）"
                className="w-full pl-8 pr-3 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {rankedMuscles.map(({ record }) => {
                const active = record.id === activeMuscle.id;
                return (
                  <button
                    key={record.id}
                    type="button"
                    onClick={() => onSelectFuMuscle(record.id)}
                    className={`px-2 py-1 rounded text-[11px] border transition-colors ${
                      active
                        ? 'bg-cyan-500/20 border-cyan-500/60 text-cyan-200 font-medium'
                        : 'bg-[#0C121D] border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {record.name.replace(/患肌群|患肌/, '')}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Affected Muscle Detail */}
          <div className="p-3 rounded-md bg-[#0C121D] border border-cyan-500/40 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-50">{activeMuscle.name}</h3>
              <button
                type="button"
                onClick={() => onInspectStructure(activeMuscle.structureKey)}
                className="text-[11px] text-cyan-400 hover:text-cyan-300 whitespace-nowrap shrink-0"
              >
                打开结构卡 →
              </button>
            </div>
            <div className="text-[11px] text-slate-400">
              关联 3D 结构：{CLINICAL_PROFILE_BY_KEY[activeMuscle.structureKey]?.zhName} · 典型病痛：
              {activeMuscle.symptomTags.join(' / ')}
            </div>
            <div className="space-y-1 text-[11px]">
              <div>
                <span className="text-slate-500">常见诱发动作：</span>
                <span className="text-slate-200">{activeMuscle.provokingActions.join('、')}</span>
              </div>
              <div>
                <span className="text-slate-500">放松位触诊特征：</span>
                <span className="text-slate-200">{activeMuscle.palpationFeature}</span>
              </div>
              <div>
                <span className="text-slate-500">功能检查：</span>
                <span className="text-slate-200">{activeMuscle.functionalCheck}</span>
              </div>
              <div>
                <span className="text-cyan-400 font-medium">判定依据：</span>
                <span className="text-slate-300">{activeMuscle.diagnosticBasis}</span>
              </div>
            </div>
          </div>

          {/* 09.3 Subcutaneous Layers & Nearby Danger Structures */}
          <div className="space-y-2 pt-2 border-t border-slate-800/80">
            <div className="text-[11px] font-semibold text-amber-300">
              09.3 针刺区域皮下层次解剖与危险结构（教学标记已同步至 3D）
            </div>
            <div className="space-y-1.5">
              {activeMuscle.subcutaneousLayers.map((lyr, idx) => (
                <div
                  key={lyr.layer}
                  className={`p-2.5 rounded border text-[11px] ${
                    lyr.isDanger
                      ? 'bg-rose-950/35 border-rose-500/50 text-rose-100'
                      : 'bg-[#0C121D] border-slate-800 text-slate-200'
                  }`}
                >
                  <div className="font-semibold flex items-center justify-between gap-2">
                    <span>
                      第 {idx + 1} 层 · {lyr.layer}
                    </span>
                    {lyr.isDanger && <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
                  </div>
                  <div className="text-slate-300 mt-0.5">{lyr.detail}</div>
                </div>
              ))}
            </div>
            <div className="p-2.5 rounded bg-[#0B1018] border border-rose-500/35 text-[11px] text-rose-200">
              邻近高危结构避让清单：{activeMuscle.nearbyDangerStructures.join(' · ')}
            </div>
          </div>
        </div>
      )}

      {/* === 09.5 & 09.6: RAP REPERFUSION TRAINING + OUTCOME TRACKER === */}
      {subView === 'rap-outcome' && (
        <div className="space-y-4">
          {/* RAP Protocol Card */}
          <div className="p-3 rounded-md bg-[#0C121D] border border-emerald-500/40 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-emerald-300 inline-flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5" />
                <span>09.5 RAP 再灌注活动方案</span>
              </span>
              <span className="text-[10px] text-slate-400">{activeRap.relatedJoint}</span>
            </div>
            <div className="text-sm font-bold text-slate-50">{activeRap.title}</div>
            <div className="space-y-1 text-[11px]">
              <div>
                <span className="text-slate-500">患者体位：</span>
                <span className="text-slate-200">{activeRap.patientPosture}</span>
              </div>
              <div>
                <span className="text-slate-500">抗阻指导：</span>
                <span className="text-slate-200">{activeRap.resistanceInstruction}</span>
              </div>
              <div>
                <span className="text-slate-500">节律次数：</span>
                <span className="text-emerald-200">{activeRap.cyclesAndDuration}</span>
              </div>
              <div>
                <span className="text-slate-500">前后对比指标：</span>
                <span className="text-slate-300">{activeRap.prePostComparisonMetrics.join(' · ')}</span>
              </div>
              <div className="text-amber-300/90">注意：{activeRap.precautions}</div>
            </div>
          </div>

          {/* 09.6 Outcome Tracker & Follow-Up Logger */}
          <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-3">
            <div className="text-[11px] font-semibold text-cyan-400">
              09.6 疗效评价与随访记录（绑定病例：{activeCase.title.slice(0, 16)}...）
            </div>

            <form onSubmit={handleSaveOutcome} className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1 text-[11px] text-slate-400">
                  <span>治前 NRS (0–10)</span>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={nrsBefore}
                    onChange={(e) => setNrsBefore(Number(e.target.value))}
                    className="w-full px-2 py-1 rounded bg-[#0B1018] border border-slate-800 text-slate-100 font-mono-tabular"
                  />
                </label>
                <label className="space-y-1 text-[11px] text-slate-400">
                  <span>治后 NRS (0–10)</span>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={nrsAfter}
                    onChange={(e) => setNrsAfter(Number(e.target.value))}
                    className="w-full px-2 py-1 rounded bg-[#0B1018] border border-slate-800 text-slate-100 font-mono-tabular"
                  />
                </label>
                <label className="space-y-1 text-[11px] text-slate-400">
                  <span>治前 ROM (°)</span>
                  <input
                    type="number"
                    min={0}
                    max={180}
                    value={romBefore}
                    onChange={(e) => setRomBefore(Number(e.target.value))}
                    className="w-full px-2 py-1 rounded bg-[#0B1018] border border-slate-800 text-slate-100 font-mono-tabular"
                  />
                </label>
                <label className="space-y-1 text-[11px] text-slate-400">
                  <span>治后 ROM (°)</span>
                  <input
                    type="number"
                    min={0}
                    max={180}
                    value={romAfter}
                    onChange={(e) => setRomAfter(Number(e.target.value))}
                    className="w-full px-2 py-1 rounded bg-[#0B1018] border border-slate-800 text-slate-100 font-mono-tabular"
                  />
                </label>
              </div>
              <input
                type="text"
                value={funcScore}
                onChange={(e) => setFuncScore(e.target.value)}
                placeholder="功能量表前后变化（如 ODI / WOMAC）"
                className="w-full px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-slate-100"
              />
              <input
                type="text"
                value={followUpNote}
                onChange={(e) => setFollowUpNote(e.target.value)}
                placeholder="随访记录与康复指导..."
                className="w-full px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-slate-100"
              />
              <input
                type="text"
                value={adverseEvent}
                onChange={(e) => setAdverseEvent(e.target.value)}
                placeholder="不良事件记录（瘀斑/晕针/无）"
                className="w-full px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-slate-100"
              />
              <button
                type="submit"
                className="w-full py-1.5 rounded bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400 transition-colors"
              >
                记录本次 NRS / ROM 疗效随访
              </button>
            </form>

            {/* Recorded Outcome Entries */}
            <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
              <div className="text-[11px] text-slate-400">
                本病例历史随访记录（{caseOutcomes.length + 1} 条）
              </div>
              {[
                { id: 'initial', caseId: activeCase.id, ...activeCase.initialOutcome },
                ...caseOutcomes,
              ].map((entry) => {
                const delta = computeFuOutcomeDelta(entry);
                return (
                  <div
                    key={entry.id}
                    className="p-2 rounded bg-[#0B1018] border border-slate-800/80 text-[11px] space-y-0.5"
                  >
                    <div className="flex items-center justify-between font-mono-tabular">
                      <span className="text-slate-400">{entry.date}</span>
                      <span className="text-emerald-300">
                        NRS {entry.nrsBefore}→{entry.nrsAfter} (-{delta.nrsReductionPct}%) · ROM +
                        {delta.romGainDeg}°
                      </span>
                    </div>
                    <div className="text-slate-300">
                      {entry.functionalScaleName}：{entry.functionalScoreText}
                    </div>
                    <div className="text-slate-400">
                      随访：{entry.followUpNote} · 不良事件：{entry.adverseEvent}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* === 09.7: CLINICAL CASES (6 REGIONS + CREATE NEW) === */}
      {subView === 'cases' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-50">09.7 浮针临床病例档案</h3>
            <button
              type="button"
              onClick={() => setShowNewCaseForm((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-[11px] text-cyan-300 hover:bg-slate-700 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showNewCaseForm ? '收起表单' : '新建病例'}</span>
            </button>
          </div>

          {showNewCaseForm && (
            <form
              onSubmit={handleCreateCase}
              className="p-3 rounded-md bg-[#0C121D] border border-cyan-500/40 space-y-2"
            >
              <div className="grid grid-cols-2 gap-2">
                <select
                  aria-label="病例所属痛区"
                  value={newCaseRegion}
                  onChange={(e) => setNewCaseRegion(e.target.value as FuClinicalCase['regionGroup'])}
                  className="px-2 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-slate-100"
                >
                  {(['颈肩痛', '腰痛', '髋臀痛', '膝痛', '肘腕痛', '踝足痛'] as const).map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="主患肌"
                  value={newCaseMuscleId}
                  onChange={(e) => setNewCaseMuscleId(e.target.value)}
                  className="px-2 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-slate-100"
                >
                  {FU_AFFECTED_MUSCLES.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={newCaseTitle}
                onChange={(e) => setNewCaseTitle(e.target.value)}
                placeholder="病例标题（例：办公室肩颈痛伴转头受限）"
                className="w-full px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-slate-100"
              />
              <textarea
                rows={2}
                value={newCaseComplaint}
                onChange={(e) => setNewCaseComplaint(e.target.value)}
                placeholder="主诉、病程与排除红旗征情况..."
                className="w-full px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-slate-100 resize-none"
              />
              <button
                type="submit"
                className="w-full py-1.5 rounded bg-cyan-500 text-slate-950 font-semibold hover:bg-cyan-400"
              >
                保存至个人浮针病例库
              </button>
            </form>
          )}

          {/* Active Case Detailed View */}
          <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="font-bold text-sm text-slate-50">{activeCase.title}</div>
              <span className="text-[10px] text-cyan-300 font-mono-tabular shrink-0">
                {activeCase.regionGroup}
              </span>
            </div>
            <div className="space-y-1.5 text-[11px]">
              <div>
                <span className="text-slate-500">主诉摘要：</span>
                <span className="text-slate-200">{activeCase.chiefComplaint}</span>
              </div>
              <div>
                <span className="text-slate-500">查体与患肌评估：</span>
                <span className="text-slate-200">{activeCase.examinationFindings}</span>
              </div>
              <div>
                <span className="text-slate-500">规范处置与 RAP：</span>
                <span className="text-slate-300">{activeCase.clinicalCourse}</span>
              </div>
            </div>

            {(() => {
              const d = computeFuOutcomeDelta(activeCase.initialOutcome);
              return (
                <div className="p-2.5 rounded bg-[#0B1018] border border-emerald-500/35 flex items-center justify-between text-[11px] font-mono-tabular">
                  <span className="text-emerald-300">
                    NRS {activeCase.initialOutcome.nrsBefore} → {activeCase.initialOutcome.nrsAfter}{' '}
                    (下降 {d.nrsReductionPct}%)
                  </span>
                  <span className="text-cyan-300">ROM +{d.romGainDeg}°</span>
                </div>
              );
            })()}

            <div className="flex flex-wrap gap-1.5 pt-1">
              {activeCase.structureKeys.map((sKey) => (
                <button
                  key={sKey}
                  type="button"
                  onClick={() => onInspectStructure(sKey)}
                  className="px-2 py-1 rounded bg-[#0B1018] border border-slate-700 text-[11px] text-cyan-300 hover:border-cyan-400"
                >
                  3D 结构：{CLINICAL_PROFILE_BY_KEY[sKey]?.zhName ?? sKey}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
