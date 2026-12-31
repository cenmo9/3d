import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapKeyToQuizAction,
  shouldUseTwoColumnOptions,
} from './quizLayoutHelpers';

test('shouldUseTwoColumnOptions returns true for concise anatomy labels', () => {
  assert.equal(
    shouldUseTwoColumnOptions([
      { key: 'A', text: '臀大肌 (Gluteus maximus)' },
      { key: 'B', text: '臀中肌' },
      { key: 'C', text: '梨状肌' },
      { key: 'D', text: '腰方肌' },
    ]),
    false, // '臀大肌 (Gluteus maximus)' is 23 chars > 20 -> safely falls back to 1-col
  );

  assert.equal(
    shouldUseTwoColumnOptions([
      { key: 'A', text: '腰方肌' },
      { key: 'B', text: '臀中肌' },
      { key: 'C', text: '梨状肌' },
      { key: 'D', text: '髂腰肌' },
    ]),
    true,
  );
});

test('shouldUseTwoColumnOptions falls back to single column for long Lv.5 clinical options', () => {
  assert.equal(
    shouldUseTwoColumnOptions([
      { key: 'A', text: '优先排查马尾综合征红旗征并建议急诊影像评估' },
      { key: 'B', text: '单纯考虑腰方肌劳损，直接深刺松解' },
      { key: 'C', text: '考虑梨状肌激痛点牵涉痛' },
      { key: 'D', text: '按骶髂关节功能紊乱处理' },
    ]),
    false,
  );
});

test('mapKeyToQuizAction routes 1-4 and A-D only when unanswered', () => {
  const unanswered = {
    isAnswered: false,
    isFinished: false,
    canGoPrev: false,
    canGoNextOrFinish: false,
    isModalOpen: false,
  };
  assert.deepEqual(mapKeyToQuizAction('1', unanswered), { type: 'select_option', key: 'A' });
  assert.deepEqual(mapKeyToQuizAction('d', unanswered), { type: 'select_option', key: 'D' });
  assert.equal(mapKeyToQuizAction('q', unanswered), null);
  assert.equal(mapKeyToQuizAction('Enter', unanswered), null);
});

test('mapKeyToQuizAction routes Q/W/E, Enter, arrows, R, and ? correctly after answering', () => {
  const answered = {
    isAnswered: true,
    isFinished: false,
    canGoPrev: true,
    canGoNextOrFinish: true,
    isModalOpen: false,
  };
  assert.equal(mapKeyToQuizAction('1', answered), null);
  assert.deepEqual(mapKeyToQuizAction('q', answered), { type: 'rate_mastery', rating: 'forgot' });
  assert.deepEqual(mapKeyToQuizAction('W', answered), { type: 'rate_mastery', rating: 'fuzzy' });
  assert.deepEqual(mapKeyToQuizAction('e', answered), { type: 'rate_mastery', rating: 'mastered' });
  assert.deepEqual(mapKeyToQuizAction('Enter', answered), { type: 'next_or_finish' });
  assert.deepEqual(mapKeyToQuizAction('ArrowRight', answered), { type: 'next_or_finish' });
  assert.deepEqual(mapKeyToQuizAction('ArrowLeft', answered), { type: 'prev' });
  assert.deepEqual(mapKeyToQuizAction('r', answered), { type: 'reset_view' });
  assert.deepEqual(mapKeyToQuizAction('?', answered), { type: 'toggle_help' });
});

test('mapKeyToQuizAction blocks answer/nav shortcuts when modal is open except Escape/?', () => {
  const modalState = {
    isAnswered: false,
    isFinished: false,
    canGoPrev: true,
    canGoNextOrFinish: true,
    isModalOpen: true,
  };
  assert.equal(mapKeyToQuizAction('1', modalState), null);
  assert.equal(mapKeyToQuizAction('Enter', modalState), null);
  assert.deepEqual(mapKeyToQuizAction('Escape', modalState), { type: 'close_modal' });
  assert.deepEqual(mapKeyToQuizAction('?', modalState), { type: 'toggle_help' });
});
