import type { AnswerKey, MasteryRating } from '../types/progressiveLearning';

export interface QuizOptionLike {
  key: AnswerKey;
  text: string;
}

/**
 * Smart 2x2 vs 1-column option grid decision:
 * - Short muscle/landmark/nerve names (<= 20 chars max) render cleanly in a 2x2 grid
 *   to save vertical height and enable zero-scroll answering.
 * - Long clinical case options (Lv.5 diagnosis / safety protocols) automatically fall back
 *   to a single-column 4-row list for comfortable reading without cramped line wrapping.
 */
export function shouldUseTwoColumnOptions(options: QuizOptionLike[]): boolean {
  if (options.length !== 4) return false;
  return options.every((opt) => {
    const trimmed = opt.text.trim();
    return trimmed.length <= 20 && !trimmed.includes('\n');
  });
}

export type QuizKeyboardAction =
  | { type: 'select_option'; key: AnswerKey }
  | { type: 'rate_mastery'; rating: MasteryRating }
  | { type: 'prev' }
  | { type: 'next_or_finish' }
  | { type: 'reset_view' }
  | { type: 'toggle_help' }
  | { type: 'close_modal' }
  | null;

export interface QuizKeyboardState {
  isAnswered: boolean;
  isFinished: boolean;
  canGoPrev: boolean;
  canGoNextOrFinish: boolean;
  isModalOpen: boolean;
}

/**
 * Maps a raw keyboard key into an immersive quiz action while respecting
 * answered state, modal state, and navigation guards.
 */
export function mapKeyToQuizAction(
  rawKey: string,
  state: QuizKeyboardState,
): QuizKeyboardAction {
  if (rawKey === 'Escape' && state.isModalOpen) {
    return { type: 'close_modal' };
  }
  if (rawKey === '?' || rawKey === '？') {
    return { type: 'toggle_help' };
  }
  if (state.isModalOpen || state.isFinished) {
    return null;
  }

  const lower = rawKey.toLowerCase();

  if (!state.isAnswered) {
    if (lower === '1' || lower === 'a') return { type: 'select_option', key: 'A' };
    if (lower === '2' || lower === 'b') return { type: 'select_option', key: 'B' };
    if (lower === '3' || lower === 'c') return { type: 'select_option', key: 'C' };
    if (lower === '4' || lower === 'd') return { type: 'select_option', key: 'D' };
  } else {
    if (lower === 'q') return { type: 'rate_mastery', rating: 'forgot' };
    if (lower === 'w') return { type: 'rate_mastery', rating: 'fuzzy' };
    if (lower === 'e') return { type: 'rate_mastery', rating: 'mastered' };
  }

  if (rawKey === 'ArrowLeft' && state.canGoPrev) {
    return { type: 'prev' };
  }
  if ((rawKey === 'ArrowRight' || rawKey === 'Enter') && state.canGoNextOrFinish) {
    return { type: 'next_or_finish' };
  }
  if (lower === 'r') {
    return { type: 'reset_view' };
  }

  return null;
}
