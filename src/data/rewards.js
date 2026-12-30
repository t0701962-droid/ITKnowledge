import { COURSES } from './courses.js';
import { QUIZZES } from './quizzes.js';
import { CHALLENGES } from './practice.js';

export const XP = {
  CORRECT_ANSWER: 10,
  LESSON: 25,
  PERFECT_QUIZ: 50,
  CHALLENGE: 30,
  GAME_WIN: 20,
  PATH: 100,
};

export const ACTIVITY_TYPES = {
  quiz: { label: 'Quiz', icon: 'quiz' },
  lesson: { label: 'Lesson', icon: 'book' },
  perfect: { label: 'Perfect quiz', icon: 'star' },
  challenge: { label: 'Coding challenge', icon: 'code' },
  game: { label: 'Game', icon: 'gamepad' },
  path: { label: 'Learning path', icon: 'route' },
  achievement: { label: 'Achievement', icon: 'trophy' },
};

export const LEVELS = [
  { level: 1, name: 'Beginner', min: 0 },
  { level: 2, name: 'Explorer', min: 100 },
  { level: 3, name: 'Junior Coder', min: 300 },
  { level: 4, name: 'Developer', min: 700 },
  { level: 5, name: 'Advanced Developer', min: 1500 },
  { level: 6, name: 'Master Coder', min: 3000 },
];

export function levelInfo(xp) {
  let idx = 0;
  LEVELS.forEach((l, i) => { if (xp >= l.min) idx = i; });
  const cur = LEVELS[idx];
  const next = LEVELS[idx + 1] || null;
  const span = next ? next.min - cur.min : 1;
  const into = xp - cur.min;
  return {
    ...cur,
    next,
    xpIntoLevel: into,
    xpForLevel: next ? span : 0,
    remaining: next ? next.min - xp : 0,
    pct: next ? Math.min(100, (into / span) * 100) : 100,
  };
}

// Learning paths: completed automatically when all requirements are met.
export const PATHS = [
  {
    id: 'path-html',
    title: 'Web Foundations',
    icon: 'html',
    description: 'All HTML lessons, the HTML quiz and both HTML challenges.',
    lessons: COURSES[0].lessons.map((l) => l.id),
    quizzes: ['quiz-html'],
    challenges: ['ch-html-link', 'ch-html-list'],
  },
  {
    id: 'path-css',
    title: 'Styling Pro',
    icon: 'css',
    description: 'All CSS lessons, the CSS quiz and both CSS challenges.',
    lessons: COURSES[1].lessons.map((l) => l.id),
    quizzes: ['quiz-css'],
    challenges: ['ch-css-color', 'ch-css-flex'],
  },
  {
    id: 'path-js',
    title: 'JavaScript Starter',
    icon: 'js',
    description: 'All JavaScript lessons, the JS quiz and three JS challenges.',
    lessons: COURSES[2].lessons.map((l) => l.id),
    quizzes: ['quiz-js'],
    challenges: ['ch-js-sum', 'ch-js-even', 'ch-js-reverse'],
  },
];

export function pathProgress(path, s) {
  const items = [
    ...path.lessons.map((id) => !!s.completedLessons[id]),
    ...path.quizzes.map((id) => !!s.completedQuizzes[id]),
    ...path.challenges.map((id) => !!s.challenges[id]),
  ];
  const done = items.filter(Boolean).length;
  return { done, total: items.length, pct: (done / items.length) * 100, complete: done === items.length };
}

// Achievements. `test` receives the derived stats object.
const starterAchievements = [
  { id: 'first-correct', title: 'First Correct Answer', icon: 'check', description: 'Answer your first quiz question correctly.', condition: '1 correct answer', reward: 10, test: (d) => d.correctAnswers >= 1 },
  { id: 'first-lesson', title: 'First Completed Lesson', icon: 'book', description: 'Finish your very first lesson.', condition: '1 lesson completed', reward: 15, test: (d) => d.lessonsDone >= 1 },
  { id: 'xp-100', title: 'First 100 XP', icon: 'bolt', description: 'Collect your first hundred experience points.', condition: 'Reach 100 XP', reward: 20, test: (d) => d.xp >= 100 },
  { id: 'xp-500', title: '500 XP', icon: 'gem', description: 'Half a thousand points of pure knowledge.', condition: 'Reach 500 XP', reward: 50, test: (d) => d.xp >= 500 },
  { id: 'xp-1000', title: '1,000 XP', icon: 'crown', description: 'A four-digit learner. Impressive!', condition: 'Reach 1,000 XP', reward: 100, test: (d) => d.xp >= 1000 },
  { id: 'lessons-10', title: '10 Completed Lessons', icon: 'layers', description: 'Ten lessons down — the habit is forming.', condition: '10 lessons completed', reward: 75, test: (d) => d.lessonsDone >= 10 },
  { id: 'streak-7', title: '7-Day Learning Streak', icon: 'flame', description: 'Learn something every day for a week.', condition: '7-day streak', reward: 100, test: (d) => d.streak >= 7 },
  { id: 'perfect-quiz', title: 'Perfect Quiz Score', icon: 'star', description: 'Answer every question in a quiz right on the first try.', condition: '1 perfect quiz', reward: 25, test: (d) => d.perfectQuizzes >= 1 },
];

const makeMilestones = ({ key, first, last, step = 1, title, description, condition, icon, reward, value }) =>
  Array.from({ length: Math.floor((last - first) / step) + 1 }, (_, index) => {
    const target = first + index * step;
    const currentValue = (stats) => value(stats);
    return {
      id: `${key}-${target}`,
      title,
      description,
      condition,
      icon,
      reward,
      values: { amount: target },
      test: (stats) => currentValue(stats) >= target,
      progress: (stats) => ({ current: Math.min(currentValue(stats), target), target }),
      target,
    };
  });

const milestoneAchievements = [
  ...makeMilestones({
    key: 'xp-total', first: 200, last: 30100, step: 100,
    title: 'Reach {amount} XP', description: 'Earn {amount} total XP through learning and practice.',
    condition: 'Reach {amount} XP', icon: 'bolt', reward: 5, value: (stats) => stats.xp,
  }),
  ...makeMilestones({
    key: 'streak-days', first: 8, last: 107,
    title: 'Maintain a {amount}-day streak', description: 'Keep your learning streak going for {amount} days.',
    condition: 'Reach a {amount}-day streak', icon: 'flame', reward: 5, value: (stats) => stats.streak,
  }),
  ...makeMilestones({
    key: 'study-hours', first: 1, last: 100,
    title: 'Study for {amount} hours', description: 'Spend {amount} total hours learning on the platform.',
    condition: 'Log {amount} study hours', icon: 'clock', reward: 5, value: (stats) => stats.studyHours,
  }),
  ...makeMilestones({
    key: 'game-wins', first: 1, last: 100,
    title: 'Win {amount} learning games', description: 'Win {amount} rounds in the learning games.',
    condition: 'Win {amount} games', icon: 'gamepad', reward: 5, value: (stats) => stats.gamesWon,
  }),
  ...makeMilestones({
    key: 'lessons-done', first: 2, last: 9,
    title: 'Complete {amount} lessons', description: 'Finish {amount} different course lessons.',
    condition: 'Complete {amount} lessons', icon: 'book', reward: 5, value: (stats) => stats.lessonsDone,
  }),
  ...makeMilestones({
    key: 'lessons-done', first: 11, last: COURSES.reduce((total, course) => total + course.lessons.length, 0),
    title: 'Complete {amount} lessons', description: 'Finish {amount} different course lessons.',
    condition: 'Complete {amount} lessons', icon: 'book', reward: 5, value: (stats) => stats.lessonsDone,
  }),
  ...makeMilestones({
    key: 'correct-answers', first: 2, last: QUIZZES.reduce((total, quiz) => total + quiz.questions.length, 0),
    title: 'Answer {amount} questions correctly', description: 'Get {amount} different quiz questions right.',
    condition: 'Get {amount} correct answers', icon: 'check', reward: 5, value: (stats) => stats.correctAnswers,
  }),
  ...makeMilestones({
    key: 'quizzes-done', first: 2, last: QUIZZES.length,
    title: 'Complete {amount} quizzes', description: 'Finish {amount} different knowledge-check quizzes.',
    condition: 'Complete {amount} quizzes', icon: 'quiz', reward: 10, value: (stats) => stats.quizzesDone,
  }),
  ...makeMilestones({
    key: 'challenges-done', first: 1, last: CHALLENGES.length,
    title: 'Complete {amount} coding challenges', description: 'Pass {amount} coding challenges.',
    condition: 'Pass {amount} challenges', icon: 'code', reward: 10, value: (stats) => stats.challengesDone,
  }),
  ...makeMilestones({
    key: 'paths-done', first: 1, last: PATHS.length,
    title: 'Complete {amount} learning paths', description: 'Finish all the lessons and activities in {amount} learning paths.',
    condition: 'Complete {amount} learning paths', icon: 'route', reward: 20, value: (stats) => stats.pathsDone,
  }),
];

export const ACHIEVEMENTS = [...starterAchievements, ...milestoneAchievements];
