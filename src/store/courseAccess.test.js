import assert from 'node:assert/strict';
import test from 'node:test';
import { COURSES } from '../data/courses.js';
import { getCourseAccess, getLessonStatus, isCourseUnlocked, isLessonAvailable, normalizeSequentialCompletions } from './courseAccess.js';

test('every existing course is available with empty progress', () => {
  for (const course of COURSES) {
    assert.equal(getCourseAccess(course.id, { completedLessons: {} }), 'unlocked');
    assert.equal(isCourseUnlocked(course.id, { completedLessons: {} }), true);
  }
});

test('every lesson can be opened directly from a first login', () => {
  for (const course of COURSES) {
    for (const lesson of course.lessons) {
      assert.equal(isLessonAvailable(lesson.id, { completedLessons: {} }), true);
      assert.equal(getLessonStatus(lesson.id, { completedLessons: {} }), 'Available');
    }
  }
});

test('lesson status still reflects saved completion and in-progress data', () => {
  const lesson = COURSES.find((course) => course.id === 'js').lessons[3];
  const progress = {
    completedLessons: { [lesson.id]: '2026-12-10T00:00:00.000Z' },
    startedLessons: {},
  };
  assert.equal(getLessonStatus(lesson.id, progress), 'Completed');
  assert.equal(getLessonStatus(lesson.id, { startedLessons: { [lesson.id]: '2026-12-10T00:00:00.000Z' } }), 'In Progress');
});

test('normalization preserves completed lessons in any order and filters unknown ids', () => {
  const cssLessons = COURSES.find((course) => course.id === 'css').lessons;
  const normalized = normalizeSequentialCompletions({
    [cssLessons[2].id]: '2026-12-10T00:00:00.000Z',
    'unknown-lesson': '2026-12-10T00:00:00.000Z',
  });
  assert.equal(normalized[cssLessons[2].id], '2026-12-10T00:00:00.000Z');
  assert.equal(normalized['unknown-lesson'], undefined);
});

test('unknown course and lesson ids remain invalid', () => {
  assert.equal(getCourseAccess('unknown-course', {}), 'locked');
  assert.equal(isLessonAvailable('unknown-lesson', {}), false);
});
