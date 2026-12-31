import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_QUIZ_QUESTIONS,
  AUTO_3D_MUSCLE_QUESTIONS,
  buildQuizDeck,
  evaluateQuizSession,
  getChapterLabelForQuestion,
  getChaptersWithCounts,
  groupChaptersByRegion,
} from './quizEngine';

test('cold-start generator auto-creates 3D muscle ID questions with 4 unique options and anatomical explanations', () => {
  assert.ok(AUTO_3D_MUSCLE_QUESTIONS.length >= 18);
  for (const q of AUTO_3D_MUSCLE_QUESTIONS) {
    assert.equal(q.question_type, 'muscle_id_3d');
    assert.equal(q.options.length, 4);
    const uniqueTexts = new Set(q.options.map((o) => o.text));
    assert.equal(uniqueTexts.size, 4, `Duplicate option in ${q.id}`);
    assert.ok(q.options.some((o) => o.key === q.correct_key));
    assert.ok(q.explanation.length > 10);
  }
});

test('chapters aggregate question counts and group cleanly by body region', () => {
  const chapters = getChaptersWithCounts();
  assert.equal(chapters.length, 9);
  assert.ok(chapters.every((c) => c.question_count >= 1));

  const grouped = groupChaptersByRegion(chapters);
  assert.equal(grouped.length, 5);
  assert.equal(grouped[0].region, '头颈与五官');
});

test('deck builder supports chapter mode, random limit, 2D/3D muscle mode, and mistake review', () => {
  const ch10 = buildQuizDeck({ mode: 'chapter', chapterId: 3 });
  assert.ok(ch10.length >= 3);
  assert.ok(ch10.every((q) => q.chapter_id === 3));

  const rand20 = buildQuizDeck({ mode: 'random', limit: 20, shuffleSeed: 42 });
  assert.equal(rand20.length, 20);

  const only2d = buildQuizDeck({ mode: 'muscle_2d', shuffleSeed: 7 });
  assert.ok(only2d.length >= 6);
  assert.ok(only2d.every((q) => q.question_type === 'muscle_id_2d'));

  const only3d = buildQuizDeck({ mode: 'muscle_3d', limit: 10, shuffleSeed: 9 });
  assert.equal(only3d.length, 10);
  assert.ok(only3d.every((q) => q.question_type === 'muscle_id_3d'));

  const mistakes = buildQuizDeck({
    mode: 'mistakes',
    wrongIds: [ALL_QUIZ_QUESTIONS[0].id, ALL_QUIZ_QUESTIONS[1].id],
  });
  assert.equal(mistakes.length, 2);
});

test('session evaluation calculates accuracy and collects wrong IDs accurately', () => {
  const deck = buildQuizDeck({ mode: 'chapter', chapterId: 3 }).slice(0, 2);
  const wrongKey = deck[1].correct_key === 'A' ? 'B' : 'A';
  const result = evaluateQuizSession(deck, {
    [deck[0].id]: deck[0].correct_key,
    [deck[1].id]: wrongKey,
  });

  assert.equal(result.total, 2);
  assert.equal(result.answered, 2);
  assert.equal(result.correct, 1);
  assert.equal(result.accuracyPct, 50);
  assert.deepEqual(result.wrongIds, [deck[1].id]);
  assert.match(getChapterLabelForQuestion(deck[0]), /第 10 章/);
});
