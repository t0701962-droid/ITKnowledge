import { COURSES } from '../data/courses.js';

export function getCourseAccess(courseId, progress) {
  const course = COURSES.find((item) => item.id === courseId);
  return course ? 'unlocked' : 'locked';
}

export function isCourseUnlocked(courseId, progress) {
  return getCourseAccess(courseId, progress) !== 'locked';
}

export function isLessonAvailable(lessonId, progress) {
  const course = COURSES.find((item) => item.lessons.some((lesson) => lesson.id === lessonId));
  return Boolean(course);
}

export function getLessonStatus(lessonId, progress) {
  if (!isLessonAvailable(lessonId, progress)) return 'Locked';
  if (progress?.completedLessons?.[lessonId]) return 'Completed';
  if (progress?.startedLessons?.[lessonId]) return 'In Progress';
  return 'Available';
}

export function normalizeSequentialCompletions(completedLessons = {}) {
  const knownIds = new Set(COURSES.flatMap((course) => course.lessons.map((lesson) => lesson.id)));
  return Object.fromEntries(Object.entries(completedLessons).filter(([lessonId, completedAt]) => knownIds.has(lessonId) && completedAt));
}
