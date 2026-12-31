import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Play,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { CLINICAL_PROFILE_BY_KEY } from '../../data/anatomyCatalog';
import type { AiDraftItem, KnowledgeType } from '../../types/v3Clinical';
import { formatKnowledgeTypeZh } from '../../utils/v3Engines';

interface AiDraftReviewStudioProps {
  drafts: AiDraftItem[];
  onAddDraft: (draft: AiDraftItem) => void;
  onUpdateDraftStatus: (
    id: string,
    status: AiDraftItem['status'],
    updates?: { knowledgeType?: KnowledgeType; sourceReference?: string },
  ) => void;
  onDeleteDraft: (id: string) => void;
  onStartApprovedQuiz: () => void;
  approvedCount: number;
}

const FOCUS_OPTIONS = [
  { id: 'clinical_reasoning', label: '临床鉴别与红旗征' },
  { id: 'anatomy_function', label: '功能解剖与神经支配' },
  { id: 'tcm_contrast', label: '中医经络局部安全解剖' },
  { id: 'fuzhen_theory', label: '浮针患肌理论与 RAP（严禁推算针刺参数）' },
] as const;

const STRUCTURE_CHOICES = [
  'back_muscles_l',
  'gluteal_l',
  'trapezius_l',
  'quadriceps_l',
  'forearm_muscles_l',
  'calf_l',
  'deltoid_l',
  'rotator_cuff_l',
  'iliopsoas_l',
];

export const AiDraftReviewStudio: React.FC<AiDraftReviewStudioProps> = ({
  drafts,
  onAddDraft,
  onUpdateDraftStatus,
  onDeleteDraft,
  onStartApprovedQuiz,
  approvedCount,
}) => {
  const [topic, setTopic] = useState('');
  const [structureKey, setStructureKey] = useState('back_muscles_l');
  const [focusType, setFocusType] = useState<string>('clinical_reasoning');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      setErrorMsg('请输入希望辅助生成的临床知识点或鉴别主题。');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/ai/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topic.trim(),
          structureKey,
          structureName: CLINICAL_PROFILE_BY_KEY[structureKey]?.zhName ?? structureKey,
          focusType,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || `请求失败 (${res.status})`);
        return;
      }

      const newDraft: AiDraftItem = {
        id: `AI-DRAFT-${Date.now()}`,
        createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        topic: topic.trim(),
        knowledgeType: focusType === 'anatomy_function' ? 'anatomical_fact' : 'clinical_evidence',
        sourceReference: 'AI 辅助起草（待人工医学审核确认来源）',
        status: 'pending_review',
        payload: data.draft,
      };
      onAddDraft(newDraft);
      setTopic('');
    } catch {
      setErrorMsg('无法连接服务端 AI 出题接口，请确认服务正常运行后重试。');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 text-xs leading-relaxed">
      <div className="space-y-1">
        <h3 className="text-sm font-bold text-slate-50 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span>AI 辅助出题与人工审核入库工坊</span>
        </h3>
        <p className="text-[11px] text-slate-400">
          所有 AI 生成的考题均为「待审核草稿」，须由您核对解剖事实、标注知识属性与参考来源并点击「审核入库」后，方可进入个人考核题库。
        </p>
      </div>

      {/* Generator Form */}
      <form
        onSubmit={handleGenerate}
        className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2.5"
      >
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1 text-[11px] text-slate-400">
            <span>考核方向</span>
            <select
              value={focusType}
              onChange={(e) => setFocusType(e.target.value)}
              className="w-full px-2 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-slate-100"
            >
              {FOCUS_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-[11px] text-slate-400">
            <span>关联 3D 结构</span>
            <select
              value={structureKey}
              onChange={(e) => setStructureKey(e.target.value)}
              className="w-full px-2 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-slate-100"
            >
              {STRUCTURE_CHOICES.map((k) => (
                <option key={k} value={k}>
                  {CLINICAL_PROFILE_BY_KEY[k]?.zhName ?? k}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="space-y-1">
          <label htmlFor="ai-draft-topic" className="text-[11px] text-slate-400">
            命题知识点 / 临床情景关键词
          </label>
          <textarea
            id="ai-draft-topic"
            rows={2}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="例：腰椎小关节痛与 L5 神经根病在 Kemp 试验与直腿抬高中的鉴别要点"
            className="w-full px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-slate-100 placeholder:text-slate-500 resize-none focus:outline-none focus:border-cyan-500"
          />
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-2 rounded bg-rose-950/50 border border-rose-500/50 text-rose-200 flex items-start gap-1.5 text-[11px]"
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded bg-cyan-500 text-slate-950 font-semibold hover:bg-cyan-400 disabled:opacity-50 transition-colors"
        >
          {loading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>正在起草待审核考题...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              <span>生成待审核考题草稿</span>
            </>
          )}
        </button>
      </form>

      {/* Play Approved AI Bank */}
      {approvedCount > 0 && (
        <button
          type="button"
          onClick={onStartApprovedQuiz}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded bg-emerald-500/20 border border-emerald-500/50 text-emerald-200 font-semibold hover:bg-emerald-500/30"
        >
          <Play className="w-3.5 h-3.5" />
          <span>开始已审核入库自建题库练习（{approvedCount} 题）</span>
        </button>
      )}

      {/* Human Review Queue */}
      <div className="space-y-2 pt-2 border-t border-slate-800/80">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>人工审核队列（共 {drafts.length} 条）</span>
          <span>仅「已审核入库」参与考核</span>
        </div>

        {drafts.length === 0 ? (
          <div className="p-4 rounded bg-[#0C121D] border border-slate-800/80 text-center text-slate-500">
            暂无草稿。输入知识点后即可起草并在此进行医学审核与入库。
          </div>
        ) : (
          <div className="space-y-2.5">
            {drafts.map((item) => (
              <div
                key={item.id}
                className={`p-3 rounded-md border space-y-2 ${
                  item.status === 'approved'
                    ? 'bg-emerald-950/20 border-emerald-500/45'
                    : item.status === 'rejected'
                      ? 'bg-[#0B1018] border-slate-800 opacity-60'
                      : 'bg-[#0C121D] border-amber-500/45'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="font-mono-tabular text-slate-400">
                    {item.createdAt} · {formatKnowledgeTypeZh(item.knowledgeType)}
                  </span>
                  <span
                    className={`font-semibold ${
                      item.status === 'approved'
                        ? 'text-emerald-300'
                        : item.status === 'rejected'
                          ? 'text-rose-400'
                          : 'text-amber-300'
                    }`}
                  >
                    {item.status === 'approved'
                      ? '已审核入库'
                      : item.status === 'rejected'
                        ? '已驳回'
                        : '待人工审核'}
                  </span>
                </div>

                <div className="font-medium text-slate-100">{item.payload.stem}</div>

                <ul className="space-y-0.5 text-[11px] text-slate-300">
                  {item.payload.options.map((opt) => (
                    <li
                      key={opt.key}
                      className={
                        opt.key === item.payload.correct_key ? 'text-emerald-300 font-medium' : ''
                      }
                    >
                      {opt.key}. {opt.text}
                    </li>
                  ))}
                </ul>

                <div className="text-[11px] text-slate-400">
                  解析：{item.payload.explanation}
                </div>

                <div className="flex items-center gap-1.5 pt-1">
                  {item.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateDraftStatus(item.id, 'approved', {
                          sourceReference: '人工医学审校通过入库',
                        })
                      }
                      className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded bg-emerald-500 text-slate-950 font-semibold hover:bg-emerald-400"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>审核通过入库</span>
                    </button>
                  )}
                  {item.status === 'pending_review' && (
                    <button
                      type="button"
                      onClick={() => onUpdateDraftStatus(item.id, 'rejected')}
                      className="px-2.5 py-1.5 rounded bg-slate-800 text-rose-300 hover:bg-slate-700 inline-flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>驳回</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteDraft(item.id)}
                    aria-label="删除草稿"
                    className="p-1.5 rounded bg-slate-800 text-slate-400 hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
