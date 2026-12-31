import type { AnatomySex } from 'open-anatomy-3d';
import {
  NEEDLE_SAFETY_PROFILES,
  PAIN_ZONES,
} from '../data/clinicalExtensionsData';
import type { ClinicalPointRecord, Vec3Obj } from '../types/anatomy';
import type {
  Blind3DChallenge,
  Blind3DEvaluation,
  NeedleSafetyProfile,
  PainMapLookupResult,
  PainZoneId,
  ReviewQueueItem,
  ReviewRating,
} from '../types/clinicalExtensions';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * 1. Pain-Map Painting Weighted Reverse Lookup
 * Given 1+ selected pain zones on the anterior/posterior body diagram,
 * aggregates and sorts responsible muscles, trigger points, and nerve entrapments by match score.
 */
export function rankResponsibleMusclesByPainZones(
  selectedZoneIds: PainZoneId[],
): PainMapLookupResult[] {
  if (selectedZoneIds.length === 0) return [];
  const zoneSet = new Set(selectedZoneIds);
  const activeZones = PAIN_ZONES.filter((z) => zoneSet.has(z.id));

  const map = new Map<string, PainMapLookupResult>();

  for (const zone of activeZones) {
    for (const m of zone.muscles) {
      const existing = map.get(m.structureKey);
      if (!existing) {
        map.set(m.structureKey, {
          structureKey: m.structureKey,
          score: m.weight,
          matchedZoneLabels: [zone.label],
          reasons: [m.reason],
          pointIds: [...m.pointIds],
          nerveEntrapments: [...zone.nerveEntrapments],
        });
      } else {
        // Multi-zone overlap boosts clinical confidence
        existing.score += Math.round(m.weight * 0.85);
        if (!existing.matchedZoneLabels.includes(zone.label)) {
          existing.matchedZoneLabels.push(zone.label);
        }
        if (!existing.reasons.includes(m.reason)) {
          existing.reasons.push(m.reason);
        }
        m.pointIds.forEach((pid) => {
          if (!existing.pointIds.includes(pid)) existing.pointIds.push(pid);
        });
        zone.nerveEntrapments.forEach((n) => {
          if (!existing.nerveEntrapments.includes(n)) existing.nerveEntrapments.push(n);
        });
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => b.score - a.score);
}

/**
 * 2. Needle Safety Depth & Anatomy Layer Resolver
 * Returns curated profile when available, or synthesizes a region-appropriate anatomical layer card.
 */
export function getNeedleSafetyProfile(
  point: ClinicalPointRecord,
): NeedleSafetyProfile {
  const curated = NEEDLE_SAFETY_PROFILES[point.id];
  if (curated) return curated;

  const isThoraxOrNeck =
    point.region === 'thorax-back' || point.region === 'head-neck';
  const isLumbar = point.region === 'abdomen-lumbar';

  return {
    pointId: point.id,
    insertionAngle: isThoraxOrNeck
      ? '沿肌纤维方向斜刺或平刺，严禁垂直向胸腔/颈深血管方向进针'
      : '垂直或微斜刺入目标肌腹/筋膜层',
    safeDepthMm: point.needlingDepth || (isThoraxOrNeck ? '10–20 mm' : isLumbar ? '25–45 mm' : '15–30 mm'),
    dangerLevel: isThoraxOrNeck ? 'high' : isLumbar ? 'moderate' : 'low',
    dangerNotes: isThoraxOrNeck
      ? '胸背部与头颈深面紧邻胸膜/肺尖、延髓及颈部大血管神经，必须严格控制进针方向与深度。'
      : isLumbar
        ? '腰腹部深层邻近肾脏下极与腹腔脏器，进针宜参照骨性标志并随体脂厚度调整深度。'
        : '四肢局部安全性较高，进针前应先触诊避开浅表静脉与主要动脉搏动点及神经干。',
    nearbyDangerStructures: isThoraxOrNeck
      ? ['胸膜与肺组织', '颈部血管神经鞘 / 锁骨下血管']
      : isLumbar
        ? ['肾脏与腹膜后腔', '脊神经根与腰动脉']
        : ['局部伴行动静脉分支', '周围神经主干'],
    layers: [
      { depthRangeMm: '0–4 mm', layerName: '皮肤与皮下组织', tissueType: 'skin', note: '快速破皮减少痛感' },
      { depthRangeMm: '4–8 mm', layerName: '浅筋膜与深筋膜层', tissueType: 'fascia', note: '可感知轻微阻力变化' },
      { depthRangeMm: isThoraxOrNeck ? '8–18 mm' : '8–28 mm', layerName: '目标肌肉/筋膜定位层', tissueType: 'muscle', note: '酸胀得气或诱发局部抽搐即止' },
      {
        depthRangeMm: isThoraxOrNeck ? '> 25 mm' : '> 40 mm',
        layerName: isThoraxOrNeck ? '深层胸膜/血管神经危险层' : '深层骨膜/血管神经束',
        tissueType: 'danger',
        note: '遇电击样锐痛或动脉搏动感须即刻退针',
      },
    ],
  };
}

/**
 * 3. Anki SM-2 Spaced Repetition Scheduler (1d -> 3d -> 7d -> 15d+)
 * Mirrors MySQL `user_review_queue` table update logic.
 */
export function scheduleNextReview(
  existing: ReviewQueueItem | undefined,
  questionId: string,
  rating: ReviewRating,
  nowMs: number = Date.now(),
): ReviewQueueItem {
  const prevEase = existing?.ease_factor ?? 2.5;
  const prevReps = existing?.repetitions ?? 0;
  const prevInterval = existing?.interval_days ?? 0;

  let nextEase = prevEase;
  let nextReps = prevReps;
  let nextIntervalDays = 1;

  if (rating === 'forgot') {
    nextReps = 0;
    nextIntervalDays = 1;
    nextEase = Math.max(1.3, Number((prevEase - 0.25).toFixed(2)));
  } else if (rating === 'fuzzy') {
    nextReps = Math.max(1, prevReps);
    nextIntervalDays = prevInterval <= 1 ? 3 : Math.max(3, Math.round(prevInterval * 1.4));
    nextEase = Math.max(1.4, Number((prevEase - 0.08).toFixed(2)));
  } else {
    // mastered
    nextReps = prevReps + 1;
    if (nextReps === 1) {
      nextIntervalDays = 3;
    } else if (nextReps === 2) {
      nextIntervalDays = 7;
    } else if (nextReps === 3) {
      nextIntervalDays = 15;
    } else {
      nextIntervalDays = Math.round(Math.max(15, prevInterval) * nextEase);
    }
    nextEase = Math.min(2.8, Number((prevEase + 0.1).toFixed(2)));
  }

  return {
    question_id: questionId,
    ease_factor: nextEase,
    interval_days: nextIntervalDays,
    repetitions: nextReps,
    next_review_at: nowMs + nextIntervalDays * DAY_MS,
    last_rating: rating,
    updated_at: nowMs,
  };
}

export function getDueReviewQuestionIds(
  queue: Record<string, ReviewQueueItem>,
  nowMs: number = Date.now(),
): string[] {
  return Object.values(queue)
    .filter((item) => item.next_review_at <= nowMs)
    .sort((a, b) => a.next_review_at - b.next_review_at)
    .map((item) => item.question_id);
}

export function ensureQuestionInReviewQueue(
  queue: Record<string, ReviewQueueItem>,
  questionId: string,
  nowMs: number = Date.now(),
): Record<string, ReviewQueueItem> {
  if (queue[questionId]) {
    // Mark immediately due for review if answered wrong again
    return {
      ...queue,
      [questionId]: {
        ...queue[questionId],
        repetitions: 0,
        interval_days: 1,
        next_review_at: nowMs,
        last_rating: 'forgot',
        updated_at: nowMs,
      },
    };
  }
  return {
    ...queue,
    [questionId]: {
      question_id: questionId,
      ease_factor: 2.3,
      interval_days: 1,
      repetitions: 0,
      next_review_at: nowMs,
      last_rating: 'forgot',
      updated_at: nowMs,
    },
  };
}

/**
 * 4. 3D Blind-Tap Euclidean Distance Evaluator
 * d = sqrt((x - x0)^2 + (y - y0)^2 + (z - z0)^2)
 */
export function getScaledTargetPosition(
  pos: Vec3Obj,
  sex: AnatomySex,
): Vec3Obj {
  if (sex === 'female') {
    return {
      x: Number((pos.x * 0.94).toFixed(4)),
      y: Number((pos.y * 0.935).toFixed(4)),
      z: pos.z,
    };
  }
  return { ...pos };
}

export function evaluateBlind3DPick(
  challenge: Blind3DChallenge,
  clickedPos: Vec3Obj,
  sex: AnatomySex = 'male',
): Blind3DEvaluation {
  const target = getScaledTargetPosition(challenge.targetPosition, sex);
  const dx = clickedPos.x - target.x;
  const dy = clickedPos.y - target.y;
  const dz = clickedPos.z - target.z;
  const distanceMeters = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const distanceCm = Number((distanceMeters * 100).toFixed(1));
  const hit = distanceMeters <= challenge.toleranceMeters;
  const accuracyGrade: Blind3DEvaluation['accuracyGrade'] =
    distanceMeters <= challenge.toleranceMeters * 0.55
      ? 'exact'
      : hit
        ? 'close'
        : 'miss';

  return {
    challengeId: challenge.id,
    clickedPosition: clickedPos,
    targetPosition: target,
    distanceMeters: Number(distanceMeters.toFixed(4)),
    distanceCm,
    accuracyGrade,
    hit,
  };
}
