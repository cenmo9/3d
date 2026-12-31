import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Compass,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { CLINICAL_PROFILE_BY_KEY } from '../../data/anatomyCatalog';
import {
  CLINICAL_CASES_V2,
  JOINT_LANDMARKS,
  NERVE_CATALOG,
} from '../../data/knowledgeGraph';
import type { ClinicalCaseV2 } from '../../types/knowledgeGraph';

interface ClinicalCaseTrainerProps {
  activeCaseId: string;
  onSelectCase: (caseId: string) => void;
  onInspectMuscle: (structureKey: string) => void;
  onInspectNerve: (nerveId: string) => void;
  onInspectLandmark: (landmarkId: string) => void;
}

type DiffLayerTab = 'cases' | 'matrix' | 'flow';

export const ClinicalCaseTrainer: React.FC<ClinicalCaseTrainerProps> = ({
  activeCaseId,
  onSelectCase,
  onInspectMuscle,
  onInspectNerve,
  onInspectLandmark,
}) => {
  const [layerTab, setLayerTab] = useState<DiffLayerTab>('cases');
  const [stepIndex, setStepIndex] = useState(0);
  const [pickedByCaseStep, setPickedByCaseStep] = useState<
    Record<string, 'A' | 'B' | 'C' | 'D'>
  >({});

  const currentCase: ClinicalCaseV2 =
    CLINICAL_CASES_V2.find((c) => c.id === activeCaseId) ?? CLINICAL_CASES_V2[0];

  const handleSwitchCase = (id: string) => {
    onSelectCase(id);
    setStepIndex(0);
  };

  const step = currentCase.steps[stepIndex] ?? currentCase.steps[0];
  const stepKey = `${currentCase.id}-${stepIndex}`;
  const pickedKey = pickedByCaseStep[stepKey];
  const pickedOption = step.options.find((o) => o.key === pickedKey);

  return (
    <div className="space-y-4 text-xs leading-relaxed">
      {/* 3-Layer Differential Trainer Switcher */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-md bg-[#0B1018] border border-slate-800/90">
        {[
          { id: 'cases' as const, label: '病例实战推理' },
          { id: 'matrix' as const, label: '三类鉴别矩阵' },
          { id: 'flow' as const, label: '临床推理路径' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setLayerTab(tab.id)}
            className={`py-1.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
              layerTab === tab.id
                ? 'bg-slate-800 text-cyan-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* LAYER 1: SYMPTOM DIFFERENTIAL MATRIX */}
      {layerTab === 'matrix' && (
        <div className="space-y-3">
          <div className="text-slate-300">
            对比<strong className="text-slate-100">肌肉损伤</strong>、
            <strong className="text-amber-300">神经卡压</strong>与
            <strong className="text-sky-300">关节/结构异常</strong>
            的典型临床线索，帮助制定下一步触诊与查体方案：
          </div>

          <div className="overflow-x-auto rounded-md border border-slate-800/90">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="bg-[#0C121D] border-b border-slate-800 text-slate-300">
                  <th className="p-2 font-semibold">评估维度</th>
                  <th className="p-2 font-semibold text-rose-300">肌肉损伤</th>
                  <th className="p-2 font-semibold text-amber-300">神经卡压</th>
                  <th className="p-2 font-semibold text-sky-300">关节/结构</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 bg-[#0B1018] text-slate-300">
                <tr>
                  <td className="p-2 text-slate-400 font-medium">疼痛形态</td>
                  <td className="p-2">局部压痛、紧绷条索或典型肌筋膜牵涉痛</td>
                  <td className="p-2">沿神经支配皮区放射，伴烧灼/电击样感</td>
                  <td className="p-2">深层钝痛，多局限于关节线、棘突或关节突旁</td>
                </tr>
                <tr>
                  <td className="p-2 text-slate-400 font-medium">诱发方式</td>
                  <td className="p-2">被动牵拉或主动等长抗阻即刻诱发疼痛</td>
                  <td className="p-2">神经张力试验、Tinel 叩击或卡压位久压加重</td>
                  <td className="p-2">关节终末端挤压（如后伸旋转、轴向负荷）加重</td>
                </tr>
                <tr>
                  <td className="p-2 text-slate-400 font-medium">感觉与肌力</td>
                  <td className="p-2">一般无真性皮节麻木；多为痛性假性无力</td>
                  <td className="p-2">明确皮节麻木/感觉减退，支配肌真性肌力下降</td>
                  <td className="p-2">常伴晨僵、弹响或关节活动度（ROM）机械受限</td>
                </tr>
                <tr>
                  <td className="p-2 text-slate-400 font-medium">定位依据</td>
                  <td className="p-2">肌腹/起止点压痛与触发点抽搐反应</td>
                  <td className="p-2">神经走行卡压热点 + 腱反射/肌节对照</td>
                  <td className="p-2">骨性标志对称性触诊 + 影像学结构验证</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="p-2.5 rounded-md bg-amber-500/10 border border-amber-500/30 flex items-start gap-2 text-[11px] text-amber-200/90">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
            <div>
              <span className="font-semibold">教学边界提示：</span>
              临床教学中常以「一片痛 / 一条线痛」辅助初筛，但并非绝对诊断标准。部分周围神经支（如皮神经或臀上皮神经）亦可表现片状痛，肌筋膜牵涉痛也可呈带状放射，须结合感觉、肌力、反射与体格检查综合鉴别。
            </div>
          </div>
        </div>
      )}

      {/* LAYER 2: 5-STEP DIAGNOSTIC REASONING FLOW */}
      {layerTab === 'flow' && (
        <div className="space-y-2.5">
          <div className="text-slate-300">
            以<strong className="text-cyan-300">肌肉为入口、神经为主线、关节为坐标、筋膜链为整体</strong>
            的标准临床五步推理流程：
          </div>
          {[
            {
              step: '01',
              title: '疼痛分布与症状分型',
              desc: '先在疼痛区域图中标定主诉痛区，分辨局部深痛、带状放射或伴麻木蚁行感。',
            },
            {
              step: '02',
              title: '骨性标志定位与结构对称触诊',
              desc: '以棘突、横突、髂后上棘、肩胛骨内侧缘等骨性标志为坐标，定位压痛点所在节段与深浅层次。',
            },
            {
              step: '03',
              title: '肌肉牵拉与等长抗阻试验',
              desc: '通过被动牵拉、等长抗阻及特殊试验（如 FAIR、Trendelenburg）验证肌源性责任肌。',
            },
            {
              step: '04',
              title: '神经走行卡压与神经根鉴别',
              desc: '沿颈/臂/腰/骶丛神经走行检查卡压热点、皮节感觉、关键肌肌力与腱反射，排除危险红旗征。',
            },
            {
              step: '05',
              title: '肌筋膜链协同与代偿追溯',
              desc: '检查同链上下游协同肌与拮抗肌失衡，避免「头痛医头、局部反复复发」。',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="p-2.5 rounded-md bg-[#0C121D] border border-slate-800/90 flex items-start gap-2.5"
            >
              <span className="font-mono-tabular text-xs font-bold text-cyan-400 shrink-0">
                {item.step}
              </span>
              <div className="space-y-0.5">
                <div className="font-semibold text-slate-100">{item.title}</div>
                <p className="text-[11px] text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* LAYER 3: STEP-BY-STEP INTERACTIVE CLINICAL CASES */}
      {layerTab === 'cases' && (
        <div className="space-y-3.5">
          {/* Case Selector Strip */}
          <div className="flex flex-wrap gap-1.5">
            {CLINICAL_CASES_V2.map((c) => {
              const active = c.id === currentCase.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSwitchCase(c.id)}
                  className={`px-2.5 py-1.5 rounded text-[11px] border transition-colors ${
                    active
                      ? 'bg-cyan-500/20 border-cyan-500/60 text-cyan-200 font-semibold'
                      : 'bg-[#0C121D] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {c.code} · {c.category}
                </button>
              );
            })}
          </div>

          {/* Chief Complaint & 5-Row Clinical Profile */}
          <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800/90 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <h4 className="text-sm font-bold text-slate-100 leading-snug">
                {currentCase.title}
              </h4>
              <span className="text-[10px] font-mono-tabular text-cyan-400 shrink-0">
                {currentCase.code}
              </span>
            </div>
            <p className="text-slate-200">{currentCase.chiefComplaint}</p>

            <dl className="grid grid-cols-1 gap-1.5 pt-2 border-t border-slate-800/80 text-[11px]">
              <div>
                <dt className="inline text-slate-500">疼痛分布：</dt>
                <dd className="inline text-slate-300">{currentCase.symptomProfile.painDistribution}</dd>
              </div>
              <div>
                <dt className="inline text-slate-500">触诊压痛：</dt>
                <dd className="inline text-slate-300">{currentCase.symptomProfile.tenderness}</dd>
              </div>
              <div>
                <dt className="inline text-slate-500">感觉异常：</dt>
                <dd className="inline text-amber-300/90">{currentCase.symptomProfile.sensation}</dd>
              </div>
              <div>
                <dt className="inline text-slate-500">肌力变化：</dt>
                <dd className="inline text-slate-300">{currentCase.symptomProfile.muscleStrength}</dd>
              </div>
              <div>
                <dt className="inline text-slate-500">神经征象：</dt>
                <dd className="inline text-slate-300">{currentCase.symptomProfile.neuroSigns}</dd>
              </div>
            </dl>
          </div>

          {/* Interactive Step Decision */}
          <div className="p-3 rounded-md bg-[#0B1018] border border-slate-800/90 space-y-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-cyan-400">
                第 {stepIndex + 1} / {currentCase.steps.length} 步决策
              </span>
              <div className="flex items-center gap-1">
                {currentCase.steps.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setStepIndex(i)}
                    className={`w-5 h-5 rounded text-[10px] font-mono-tabular ${
                      i === stepIndex
                        ? 'bg-cyan-500 text-slate-950 font-bold'
                        : pickedByCaseStep[`${currentCase.id}-${i}`]
                          ? 'bg-slate-800 text-cyan-300'
                          : 'bg-slate-900 text-slate-500'
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            </div>

            <div className="text-slate-100 font-medium">{step.prompt}</div>

            <div className="space-y-1.5">
              {step.options.map((opt) => {
                const isSelected = pickedKey === opt.key;
                const showResult = Boolean(pickedKey);
                let cls = 'bg-[#101723] border-slate-800 text-slate-200 hover:border-cyan-500/50';
                if (showResult) {
                  if (opt.isBest) {
                    cls = 'bg-emerald-500/15 border-emerald-500/60 text-emerald-100';
                  } else if (isSelected && !opt.isBest) {
                    cls = 'bg-rose-500/15 border-rose-500/60 text-rose-100';
                  } else {
                    cls = 'bg-[#0C121D] border-slate-800/60 text-slate-500';
                  }
                }
                return (
                  <button
                    key={opt.key}
                    type="button"
                    disabled={showResult}
                    onClick={() =>
                      setPickedByCaseStep((prev) => ({
                        ...prev,
                        [stepKey]: opt.key,
                      }))
                    }
                    className={`w-full text-left px-3 py-2 rounded border text-xs transition-colors flex items-start gap-2 ${cls}`}
                  >
                    <span className="font-mono-tabular font-semibold shrink-0">{opt.key}.</span>
                    <span className="flex-1">{opt.text}</span>
                  </button>
                );
              })}
            </div>

            {pickedOption && (
              <div className="p-2.5 rounded bg-[#0C121D] border border-slate-800 space-y-2">
                <div
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    pickedOption.isBest ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {pickedOption.isBest ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>推理方向合理</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4" />
                      <span>建议调整检查优先级</span>
                    </>
                  )}
                </div>
                <p className="text-[11px] text-slate-200 leading-relaxed">
                  {pickedOption.feedback}
                </p>

                <div className="flex items-center justify-between pt-1">
                  {stepIndex < currentCase.steps.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setStepIndex((i) => i + 1)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-cyan-500 text-slate-950 text-[11px] font-semibold hover:bg-cyan-400"
                    >
                      <span>进入下一步查体</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setPickedByCaseStep((prev) => {
                          const next = { ...prev };
                          currentCase.steps.forEach((_, idx) => {
                            delete next[`${currentCase.id}-${idx}`];
                          });
                          return next;
                        });
                        setStepIndex(0);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-slate-800 text-slate-200 text-[11px] hover:bg-slate-700"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>重练本病例</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 3D Linked Structures / Nerves / Landmarks */}
          <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800/80 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-cyan-300">
              <Compass className="w-3.5 h-3.5" />
              <span>病例三维结构联动核对</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {currentCase.linkedMuscleKeys.map((mKey) => (
                <button
                  key={mKey}
                  type="button"
                  onClick={() => onInspectMuscle(mKey)}
                  className="px-2 py-1 rounded bg-rose-500/10 border border-rose-500/35 text-[11px] text-rose-200 hover:bg-rose-500/20"
                >
                  肌：{CLINICAL_PROFILE_BY_KEY[mKey]?.zhName ?? mKey}
                </button>
              ))}
              {currentCase.linkedNerveIds.map((nid) => {
                const n = NERVE_CATALOG.find((item) => item.id === nid);
                if (!n) return null;
                return (
                  <button
                    key={nid}
                    type="button"
                    onClick={() => onInspectNerve(nid)}
                    className="px-2 py-1 rounded bg-amber-500/10 border border-amber-500/35 text-[11px] text-amber-200 hover:bg-amber-500/20"
                  >
                    神经：{n.name}
                  </button>
                );
              })}
              {currentCase.linkedLandmarkIds.map((lid) => {
                const lm = JOINT_LANDMARKS.find((item) => item.id === lid);
                if (!lm) return null;
                return (
                  <button
                    key={lid}
                    type="button"
                    onClick={() => onInspectLandmark(lid)}
                    className="px-2 py-1 rounded bg-sky-500/10 border border-sky-500/35 text-[11px] text-sky-200 hover:bg-sky-500/20"
                  >
                    骨标：{lm.name}
                  </button>
                );
              })}
            </div>
            <div className="text-[11px] text-slate-300 pt-1 border-t border-slate-800/70">
              <span className="text-emerald-400 font-medium">临床要点：</span>
              {currentCase.clinicalPearl}
            </div>
            <div className="text-[10px] text-slate-500">{currentCase.evidenceNote}</div>
          </div>
        </div>
      )}
    </div>
  );
};
