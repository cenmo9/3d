import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Unlock,
} from 'lucide-react';
import {
  LEARNING_REGIONS,
  LUMBAR_GLUTEAL_STRUCTURES,
  PROGRESSIVE_LEARNING_MYSQL_DDL,
} from '../../data/progressiveLearningData';
import { computeRegionStageMap } from '../../engine/progressiveLearningEngine';
import type {
  LearningRegionId,
  ProgressiveSrsItem,
  StageLevel,
  StageProgressRecord,
} from '../../types/progressiveLearning';

interface ProgressiveLearningMapProps {
  activeRegion: LearningRegionId;
  onSelectRegion: (region: LearningRegionId) => void;
  progressMap: Record<string, StageProgressRecord>;
  srsQueue: Record<string, ProgressiveSrsItem>;
  freePracticeMode: boolean;
  onToggleFreePracticeMode: () => void;
  onStartStage: (region: LearningRegionId, level: StageLevel, isFree: boolean) => void;
  onStartDueReview: (region: LearningRegionId) => void;
  onStartStructureDrill: (region: LearningRegionId, structureAssetId: string) => void;
}

export const ProgressiveLearningMap: React.FC<ProgressiveLearningMapProps> = ({
  activeRegion,
  onSelectRegion,
  progressMap,
  srsQueue,
  freePracticeMode,
  onToggleFreePracticeMode,
  onStartStage,
  onStartDueReview,
  onStartStructureDrill,
}) => {
  const [showSchema, setShowSchema] = useState(false);
  const [copiedDdl, setCopiedDdl] = useState(false);
  const [selectedStructureId, setSelectedStructureId] = useState<string>(
    LUMBAR_GLUTEAL_STRUCTURES[0].id,
  );

  const mapData = useMemo(
    () =>
      computeRegionStageMap({
        region: activeRegion,
        progressMap,
        srsQueue,
        freePracticeMode,
      }),
    [activeRegion, progressMap, srsQueue, freePracticeMode],
  );

  const totalQuestionsInRegion = useMemo(
    () => mapData.stages.reduce((acc, s) => acc + s.totalBankQuestions, 0),
    [mapData.stages],
  );

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(PROGRESSIVE_LEARNING_MYSQL_DDL);
      setCopiedDdl(true);
      setTimeout(() => setCopiedDdl(false), 1800);
    } catch {
      /* clipboard may be blocked in iframe */
    }
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Header Summary + Free Practice Switch */}
      <div className="p-3.5 rounded-md bg-[#0C121D] border border-slate-800 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <h3 className="text-sm font-bold text-slate-50 tracking-tight">
              {mapData.regionMeta.name} · 渐进式学习地图
            </h3>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {mapData.regionMeta.summary}
            </p>
          </div>
          <span className="font-mono-tabular text-[11px] text-cyan-300 shrink-0">
            {mapData.passedStagesCount}/5 阶
          </span>
        </div>

        {/* 6 Body Regions Switcher */}
        <div className="grid grid-cols-3 gap-1.5" role="tablist" aria-label="六大身体分区切换">
          {LEARNING_REGIONS.map((reg) => {
            const active = reg.id === activeRegion;
            const ready = reg.status === 'pilot_ready';
            return (
              <button
                key={reg.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectRegion(reg.id)}
                className={`px-2 py-1.5 rounded text-[11px] border transition-colors text-left flex items-center justify-between gap-1 ${
                  active
                    ? 'bg-cyan-500/15 border-cyan-500/55 text-cyan-100 font-semibold'
                    : 'bg-[#0B1018] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <span className="truncate">{reg.shortName}</span>
                <span
                  className={`text-[9px] shrink-0 ${
                    ready ? 'text-emerald-400' : 'text-slate-600'
                  }`}
                >
                  {ready ? '试点' : '规划'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Free Practice Toggle + Today's Due Review CTA */}
        <div className="pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            role="switch"
            aria-checked={freePracticeMode}
            onClick={onToggleFreePracticeMode}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-[11px] border transition-colors whitespace-nowrap ${
              freePracticeMode
                ? 'bg-amber-500/15 border-amber-500/50 text-amber-200 font-medium'
                : 'bg-[#0B1018] border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            {freePracticeMode ? (
              <Unlock className="w-3.5 h-3.5 text-amber-300" />
            ) : (
              <Lock className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span>自由练习：{freePracticeMode ? '已开启' : '关闭'}</span>
          </button>

          <button
            type="button"
            disabled={mapData.totalDueCount === 0}
            onClick={() => onStartDueReview(activeRegion)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-[11px] font-semibold transition-colors whitespace-nowrap ${
              mapData.totalDueCount > 0
                ? 'bg-rose-500 text-slate-950 hover:bg-rose-400'
                : 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="font-mono-tabular">
              今日待复习错题 ({mapData.totalDueCount})
            </span>
          </button>
        </div>
      </div>

      {/* Main Content: Ready Pilot Ladder OR Planned Region Blueprint */}
      {mapData.regionMeta.status === 'pilot_ready' ? (
        <>
          {/* 5-Stage Ladder (Lv.1 -> Lv.5) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400 px-0.5">
              <span>五阶闯关路径（单关 10 题 · ≥70% 自动解锁下一阶）</span>
              <span className="font-mono-tabular text-slate-500">
                共 {totalQuestionsInRegion} 题
              </span>
            </div>

            {mapData.stages.map((item) => {
              const { definition } = item;
              const isLocked = !item.unlocked;
              const pctWidth = Math.min(100, item.bestAccuracyPct);

              return (
                <div
                  key={definition.level}
                  data-testid={`progressive-stage-lv${definition.level}`}
                  className={`p-3 rounded-md border transition-colors space-y-2.5 ${
                    item.passed
                      ? 'bg-[#0C151F] border-emerald-500/40'
                      : isLocked
                        ? 'bg-[#0A0F18] border-slate-800/70 opacity-85'
                        : 'bg-[#0C121D] border-slate-800 hover:border-cyan-500/45'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="font-mono-tabular text-xs font-bold"
                          style={{ color: definition.accentColor }}
                        >
                          {definition.code}
                        </span>
                        <span className="text-xs font-semibold text-slate-100 truncate">
                          {definition.title}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 leading-snug">
                        {definition.subtitle}
                      </div>
                    </div>

                    {/* Explicit Status Icon + Text (Never hue-only) */}
                    <div className="shrink-0 flex items-center gap-1 text-[10px] font-medium">
                      {item.passed ? (
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>已通关</span>
                        </span>
                      ) : isLocked ? (
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Lock className="w-3.5 h-3.5" />
                          <span>未解锁</span>
                        </span>
                      ) : item.unlockedByFreeMode ? (
                        <span className="inline-flex items-center gap-1 text-amber-300">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>自由练习</span>
                        </span>
                      ) : (
                        <span className="text-cyan-300">可闯关</span>
                      )}
                    </div>
                  </div>

                  {/* Thin Progress Bar & Stats */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono-tabular">
                      <span>
                        最高正确率 {item.bestAccuracyPct}% · 门槛 {definition.passThresholdPct}%
                      </span>
                      <span>
                        题库 {item.totalBankQuestions} 题 · 已练 {item.attempts} 次
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-800/90 overflow-hidden relative">
                      {/* 70% threshold tick */}
                      <div
                        aria-hidden="true"
                        className="absolute top-0 bottom-0 w-px bg-slate-500/70"
                        style={{ left: '70%' }}
                      />
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pctWidth}%`,
                          backgroundColor: item.passed ? '#10B981' : definition.accentColor,
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-[10px] text-slate-500 truncate">
                      {isLocked
                        ? `需先通过 Lv.${definition.level - 1}（≥70%）或开启自由练习`
                        : definition.cognitiveGoal}
                    </span>

                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={() =>
                        onStartStage(
                          activeRegion,
                          definition.level,
                          item.unlockedByFreeMode,
                        )
                      }
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded text-[11px] font-semibold shrink-0 whitespace-nowrap transition-colors ${
                        isLocked
                          ? 'bg-slate-800/80 text-slate-500 cursor-not-allowed'
                          : item.unlockedByFreeMode
                            ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                            : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                      }`}
                    >
                      <Play className="w-3 h-3" />
                      <span>
                        {isLocked
                          ? '锁定'
                          : item.unlockedByFreeMode
                            ? '自由体验'
                            : item.passed
                              ? '再次挑战'
                              : `开始 Lv.${definition.level}`}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Single-Structure Targeted Drill */}
          <div className="p-3 rounded-md bg-[#0C121D] border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-200">
                单结构定向抽题（腰臀 15 核心结构）
              </span>
              <span className="text-[10px] text-slate-500">跨 Lv.1–Lv.5</span>
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="选择腰臀核心结构进行定向抽题"
                value={selectedStructureId}
                onChange={(e) => setSelectedStructureId(e.target.value)}
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded bg-[#0B1018] border border-slate-800 text-[11px] text-slate-200"
              >
                {LUMBAR_GLUTEAL_STRUCTURES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} · {s.layerGroup}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onStartStructureDrill(activeRegion, selectedStructureId)}
                className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/35 text-[11px] font-medium whitespace-nowrap shrink-0"
              >
                定向刷题
              </button>
            </div>
          </div>
        </>
      ) : (
        /* Planned Region Blueprint Card */
        <div className="p-4 rounded-md bg-[#0C121D] border border-slate-800 space-y-3">
          <div className="text-xs font-semibold text-slate-100">
            {mapData.regionMeta.name}（扩展位 · 待灌入结构题库）
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            该分区已预留完整五阶规则引擎、4 表关系索引及 3D 结构 ID 联动接口，待按「腰臀部试点」标准补充核心结构与微病例题库后即可无缝上线。
          </p>
          <div className="text-[11px] text-slate-300">
            规划核心结构数量：<span className="font-mono-tabular text-cyan-300">{mapData.regionMeta.coreStructureCount}</span> 项 · 复用相同 Lv.1–Lv.5 闯关与 1/3/7/15/30 天记忆调度引擎。
          </div>
          <button
            type="button"
            onClick={() => onSelectRegion('lumbar_gluteal')}
            className="px-3 py-1.5 rounded bg-cyan-500 text-slate-950 font-semibold text-[11px] hover:bg-cyan-400"
          >
            切回「腰臀部」完整试点开始闯关
          </button>
        </div>
      )}

      {/* Collapsible 4-Table Engineering Schema Preview */}
      <div className="rounded-md bg-[#0B1018] border border-slate-800/90 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowSchema((v) => !v)}
          className="w-full px-3 py-2 flex items-center justify-between text-[11px] text-slate-400 hover:text-slate-200 transition-colors"
        >
          <span className="inline-flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-cyan-400" />
            <span>四表数据库模型与联合索引 DDL (MySQL 8)</span>
          </span>
          {showSchema ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {showSchema && (
          <div className="px-3 pb-3 pt-1 border-t border-slate-800/80 space-y-2">
            <div className="flex items-center justify-between text-[10px] text-slate-500">
              <span>含联合索引 (stage_level, region_code, structure_key)</span>
              <button
                type="button"
                onClick={handleCopySql}
                className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300"
              >
                <Copy className="w-3 h-3" />
                <span>{copiedDdl ? '已复制 SQL' : '复制 DDL'}</span>
              </button>
            </div>
            <pre className="p-2.5 rounded bg-[#070B11] border border-slate-800 text-[10px] text-slate-300 font-mono-tabular overflow-x-auto max-h-48 leading-relaxed">
              {PROGRESSIVE_LEARNING_MYSQL_DDL}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
