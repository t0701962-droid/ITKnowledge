import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ALL_LESSONS, COURSES } from '../data/courses.js';
import { QUIZZES } from '../data/quizzes.js';
import { CHALLENGES } from '../data/practice.js';
import { ACHIEVEMENTS, PATHS, XP, levelInfo, pathProgress } from '../data/rewards.js';
import { playSuccess, playLevelUp } from './sound.js';
import { isCourseUnlocked, isLessonAvailable, normalizeSequentialCompletions } from './courseAccess.js';
import { useAuth } from '../auth/AuthContext.jsx';
import {
  fetchLessonProgress,
  fetchXP,
  fetchSettings,
  upsertLessonProgress,
  upsertXP,
  upsertSettings,
  upsertProfile,
  upsertUserProgress,
} from '../lib/supabaseSync.js';

export { getCourseAccess, getLessonStatus, isCourseUnlocked, isLessonAvailable } from './courseAccess.js';

export const STORAGE_KEY = 'itk-progress-v2';

export const dayKey = (d = new Date()) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};

const initialState = () => ({
  version: 2,
  xp: 0,
  reference: { completed: {}, favorites: {} },
  history: [], // { id, date (ISO), type, activity, xp }
  rewarded: {}, // reward key -> ISO date. Guarantees each reward is granted once.
  completedLessons: {}, // lessonId -> ISO
  startedLessons: {}, // lessonId -> ISO
  lastLesson: null, // { id, courseId, updatedAt }
  completedQuizzes: {}, // quizId -> ISO
  quizResults: {}, // quizId -> { score, total, date }
  challenges: {}, // challengeId -> ISO
  games: { played: 0, won: 0 },
  paths: {}, // pathId -> ISO
  achievements: {}, // achievementId -> ISO
  studySeconds: {}, // YYYY-MM-DD -> seconds
  lastSession: null,
  goals: { lessons: 3, xp: 100, minutes: 30 },
  settings: { theme: 'default-blue', sound: true, audio: { volume: 100, bass: 0, mid: 0, treble: 0 }, animations: true, studyReminders: false, language: 'en', name: 'Learner' },
});

function isKnownLesson(lesson) {
  return ALL_LESSONS.some((item) => item.id === lesson?.id && item.courseId === lesson.courseId);
}

const storageKeyForUser = (userId) => userId ? `${STORAGE_KEY}:${userId}` : STORAGE_KEY;

function load(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new TypeError('Saved learning progress must be an object.');
    }
    const base = initialState();
    const { subscription: _legacySubscription, ...savedProgress } = parsed;
    return {
      ...base,
      ...savedProgress,
      completedLessons: normalizeSequentialCompletions({ ...base.completedLessons, ...parsed.completedLessons }),
      startedLessons: { ...base.startedLessons, ...parsed.startedLessons },
      lastLesson: parsed.lastLesson && typeof parsed.lastLesson.id === 'string' ? parsed.lastLesson : null,
      reference: {
        completed: { ...base.reference.completed, ...((parsed.reference && parsed.reference.completed) || {}) },
        favorites: { ...base.reference.favorites, ...((parsed.reference && parsed.reference.favorites) || {}) },
      },
      goals: { ...base.goals, ...parsed.goals },
      settings: {
        ...base.settings,
        ...parsed.settings,
        audio: { ...base.settings.audio, ...(parsed.settings && parsed.settings.audio) },
      },
      games: { ...base.games, ...parsed.games },
    };
  } catch (error) {
    console.error('Could not load saved learning progress.', error);
    return initialState();
  }
}

function save(state, storageKey) {
  try {
    const { subscription: _legacySubscription, ...progress } = state;
    localStorage.setItem(storageKey, JSON.stringify(progress));
  } catch (error) {
    console.error('Could not save learning progress.', error);
  }
}

/* ---------- derived statistics (single source of truth for every screen) ---------- */

function activeDays(s) {
  const days = new Set(s.history.map((h) => dayKey(h.date)));
  Object.entries(s.studySeconds).forEach(([d, sec]) => { if (sec >= 60) days.add(d); });
  return days;
}

function computeStreak(s) {
  const days = activeDays(s);
  const d = new Date();
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1); // today not started yet: streak still alive from yesterday
  let streak = 0;
  while (days.has(dayKey(d))) { streak++; d.setDate(d.getDate() - 1); }
  return streak;
}

export function derive(s) {
  const today = dayKey();
  const weekAgo = new Date(); weekAgo.setHours(0, 0, 0, 0); weekAgo.setDate(weekAgo.getDate() - 6);
  const perCourse = COURSES.map((c) => {
    const done = c.lessons.filter((l) => s.completedLessons[l.id]).length;
    const inProgress = c.lessons.filter((l) => s.startedLessons[l.id] && !s.completedLessons[l.id]).length;
    return { id: c.id, name: c.name, short: c.short, color: c.color, done, inProgress, remaining: c.lessons.length - done, total: c.lessons.length, pct: (done / c.lessons.length) * 100 };
  });
  const lessonsDone = ALL_LESSONS.filter((lesson) => s.completedLessons[lesson.id]).length;
  const lessonsInProgress = ALL_LESSONS.filter((lesson) => s.startedLessons[lesson.id] && !s.completedLessons[lesson.id]).length;
  const quizzesDone = Object.keys(s.completedQuizzes).length;
  const challengesDone = Object.keys(s.challenges).length;
  const totalItems = ALL_LESSONS.length + QUIZZES.length + CHALLENGES.length;
  const rewardedKeys = Object.keys(s.rewarded);
  const totalSeconds = Object.values(s.studySeconds).reduce((a, b) => a + b, 0);
  const pathsDone = Object.keys(s.paths).length;
  return {
    xp: s.xp,
    level: levelInfo(s.xp),
    lessonsDone,
    lessonsInProgress,
    lessonsRemaining: ALL_LESSONS.length - lessonsDone,
    totalLessons: ALL_LESSONS.length,
    quizzesDone,
    totalQuizzes: QUIZZES.length,
    challengesDone,
    totalChallenges: CHALLENGES.length,
    pathsDone,
    gamesWon: s.games.won,
    gamesPlayed: s.games.played,
    studyHours: totalSeconds / 3600,
    perCourse,
    overallPct: ((lessonsDone + quizzesDone + challengesDone) / totalItems) * 100,
    correctAnswers: rewardedKeys.filter((k) => k.startsWith('answer:')).length,
    perfectQuizzes: rewardedKeys.filter((k) => k.startsWith('perfect:')).length,
    streak: computeStreak(s),
    hours: totalSeconds / 3600,
    minutesToday: (s.studySeconds[today] || 0) / 60,
    xpToday: s.history.filter((h) => dayKey(h.date) === today).reduce((a, h) => a + h.xp, 0),
    xpWeek: s.history.filter((h) => new Date(h.date) >= weekAgo).reduce((a, h) => a + h.xp, 0),
    lessonsToday: Object.values(s.completedLessons).filter((d) => dayKey(d) === today).length,
    achievementsUnlocked: Object.keys(s.achievements).length,
  };
}

/* ---------- pure reward engine ---------- */

let uid = 0;
const newId = () => `${Date.now().toString(36)}-${(uid++).toString(36)}`;

function addXP(s, amount, type, activity, events) {
  const now = new Date().toISOString();
  s.xp += amount;
  s.history = [{ id: newId(), date: now, type, activity, xp: amount }, ...s.history].slice(0, 1000);
  s.lastSession = now;
  events.push({ kind: 'xp', amount, label: activity, type });
}

// Unlocks paths and achievements whose conditions are now true. Loops because
// one reward can unlock another (e.g. an achievement pushing XP past 100).
function settleMilestones(s, events) {
  let changed = true;
  while (changed) {
    changed = false;
    for (const p of PATHS) {
      if (!s.paths[p.id] && pathProgress(p, s).complete) {
        s.paths = { ...s.paths, [p.id]: new Date().toISOString() };
        s.rewarded = { ...s.rewarded, [`path:${p.id}`]: new Date().toISOString() };
        addXP(s, XP.PATH, 'path', `Completed path: ${p.title}`, events);
        changed = true;
      }
    }
    const d = derive(s);
    for (const a of ACHIEVEMENTS) {
      if (!s.achievements[a.id] && a.test(d)) {
        s.achievements = { ...s.achievements, [a.id]: new Date().toISOString() };
        events.push({ kind: 'achievement', achievement: a });
        const title = a.values
          ? a.title.replace(/\{amount\}/g, a.values.amount.toLocaleString())
          : a.title;
        addXP(s, a.reward, 'achievement', `Achievement: ${title}`, events);
        changed = true;
      }
    }
  }
}

/* ---------- context ---------- */

const Ctx = createContext(null);

export function ProgressProvider({ children }) {
  const { user, loading: authLoading } = useAuth();

  // We track the previous user id so we can detect sign-out / user switch.
  const prevUserIdRef = useRef(undefined); // undefined = not yet resolved

  const storageKey = storageKeyForUser(user?.id);
  const storageKeyRef = useRef(storageKey);
  storageKeyRef.current = storageKey;
  const loadedStorageKeyRef = useRef(null);
  const [state, setState] = useState(initialState);
  const stateRef = useRef(state);
  const [toasts, setToasts] = useState([]);
  const [floaters, setFloaters] = useState([]);
  const [levelUp, setLevelUp] = useState(null);
  const [xpPulse, setXpPulse] = useState(0);
  const pointer = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 });

  useEffect(() => {
    if (authLoading) return;

    const currentUserId = user?.id ?? null;
    const previousUserId = prevUserIdRef.current;

    // ── SIGN-OUT or USER SWITCH ──────────────────────────────────────────
    // When the user changes (or logs out) we always hard-reset to a clean
    // initial state so that no data from the previous session leaks into the
    // new one.  We do this BEFORE loading anything from localStorage.
    if (previousUserId !== undefined && previousUserId !== currentUserId) {
      const fresh = initialState();
      stateRef.current = fresh;
      loadedStorageKeyRef.current = null;
      setState(fresh);
      setToasts([]);
      setFloaters([]);
      setLevelUp(null);
      setXpPulse(0);
    }

    prevUserIdRef.current = currentUserId;

    // ── GUEST (not logged in) ────────────────────────────────────────────
    if (!user) {
      const loaded = load(storageKey); // shared guest key
      stateRef.current = loaded;
      loadedStorageKeyRef.current = storageKey;
      setState(loaded);
      return;
    }

    // ── AUTHENTICATED USER ───────────────────────────────────────────────
    // 1. Start from a clean slate (zero XP, no lessons) — remote is authoritative.
    //    We only use user-scoped localStorage as a local cache for offline use,
    //    never as a source that can pollute another user's session.
    const localCache = load(storageKey); // keyed by user.id — safe per-user cache

    // Show the local cache immediately so the UI is responsive, but then
    // overwrite it fully with remote data once it arrives.
    stateRef.current = localCache;
    loadedStorageKeyRef.current = storageKey;
    setState(localCache);

    (async () => {
      try {
        // Ensure a profile row exists for this user (no-op if already exists).
        await upsertProfile(user.id, {
          // OAuth providers use different metadata keys. Preserve a useful
          // provider name rather than replacing an existing profile with Learner.
          username: user.user_metadata?.display_name
            || user.user_metadata?.full_name
            || user.user_metadata?.name
            || user.user_metadata?.user_name
            || 'Learner',
        });

        const [remoteProgress, remoteXP, remoteSettings] = await Promise.all([
          fetchLessonProgress(user.id),
          fetchXP(user.id),
          fetchSettings(user.id),
        ]);

        // Build the authoritative state from remote data.
        // Remote always wins — it is the single source of truth for authenticated users.
        setState((prev) => {
          // Guard: if the user changed while we were fetching, discard this result.
          if (storageKeyRef.current !== storageKeyForUser(user.id)) return prev;

          let merged = { ...prev };

          // Remote lesson completions fully replace local ones.
          if (remoteProgress !== null) {
            merged = {
              ...merged,
              completedLessons: normalizeSequentialCompletions(remoteProgress),
            };
          }

          // Remote XP is authoritative (a new user will have null/0 here).
          if (remoteXP !== null) {
            merged = { ...merged, xp: remoteXP.xp ?? 0 };
          }

          // Remote settings win (allows cross-device sync).
          if (remoteSettings !== null) {
            merged = {
              ...merged,
              settings: {
                ...merged.settings,
                theme: remoteSettings.theme || merged.settings.theme,
                language: remoteSettings.language || merged.settings.language,
                studyReminders: remoteSettings.notifications ?? merged.settings.studyReminders,
              },
            };
          }

          stateRef.current = merged;
          save(merged, storageKeyRef.current);
          return merged;
        });
      } catch (err) {
        console.error('[ProgressContext] Supabase fetch failed, using local cache.', err);
      }
    })();
  // We intentionally re-run only when the auth state resolves or the user changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user?.id]);

  useEffect(() => {
    const onDown = (e) => { pointer.current = { x: e.clientX, y: e.clientY }; };
    window.addEventListener('pointerdown', onDown, true);
    return () => window.removeEventListener('pointerdown', onDown, true);
  }, []);

  const commit = useCallback((next) => {
    stateRef.current = next;
    if (loadedStorageKeyRef.current === storageKeyRef.current) {
      save(next, storageKeyRef.current);
    }
    setState(next);
  }, []);
  // ── Supabase push sync ──────────────────────────────────────────────────
  // After every state change we push the relevant data back to Supabase.
  // We debounce 2 s so rapid XP/lesson sequences are batched into one write.
  const syncTimerRef = useRef(null);
  useEffect(() => {
    if (!user) return;
    clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(async () => {
      const s = stateRef.current;
      const derived = derive(s);
      try {
        await Promise.all([
          // Per-lesson completion rows
          ...Object.entries(s.completedLessons).map(([lessonId, completedAt]) =>
            upsertLessonProgress(user.id, lessonId, completedAt),
          ),
          // Aggregate counters
          upsertUserProgress(user.id, {
            totalXp: s.xp,
            completedLessons: derived.lessonsDone,
            completedQuizzes: derived.quizzesDone,
            correctAnswers: derived.correctAnswers,
            incorrectAnswers: 0, // tracked via rewarded keys; no separate counter yet
          }),
          // XP + streak row
          upsertXP(user.id, {
            xp: s.xp,
            level: derived.level.level,
            streak: derived.streak,
            lastActivity: s.lastSession,
          }),
          // Settings
          upsertSettings(user.id, {
            theme: s.settings.theme,
            language: s.settings.language,
            notifications: s.settings.studyReminders ?? false,
          }),
        ]);
      } catch (err) {
        console.error('[ProgressContext] Supabase push failed.', err);
      }
    }, 2000);
    return () => clearTimeout(syncTimerRef.current);
  }, [state, user]); // eslint-disable-line react-hooks/exhaustive-deps

  const emit = useCallback((events, levelBefore, levelAfter) => {
    const { sound, animations, audio } = stateRef.current.settings;
    const xpEvents = events.filter((e) => e.kind === 'xp');
    if (xpEvents.length) {
      setXpPulse((n) => n + 1);
      if (animations) {
        const { x, y } = pointer.current;
        const items = xpEvents.map((e, i) => ({ id: newId(), amount: e.amount, x, y: y - i * 34 }));
        setFloaters((f) => [...f, ...items]);
        setTimeout(() => setFloaters((f) => f.filter((it) => !items.includes(it))), 1600);
      }
    }
    const toastItems = events
      .filter((e) => e.kind === 'achievement' || (e.kind === 'xp' && e.type !== 'achievement'))
      .map((e) => ({ id: newId(), ...e }));
    if (toastItems.length) {
      setToasts((t) => [...t, ...toastItems].slice(-5));
      toastItems.forEach((it) => setTimeout(() => setToasts((t) => t.filter((x) => x.id !== it.id)), it.kind === 'achievement' ? 5000 : 3200));
    }
    if (levelAfter.level > levelBefore.level) {
      setTimeout(() => setLevelUp(levelAfter), 450);
      if (sound) playLevelUp(audio);
    } else if (xpEvents.length && sound) {
      playSuccess(audio);
    }
  }, []);

  /**
   * Grant a reward exactly once.
   * key: unique reward key (e.g. "answer:qh1"); returns false if already granted.
   * mutate: optional function applying related progress changes to the draft state.
   */
  const reward = useCallback(({ key, xp, type, activity, mutate }) => {
    const prev = stateRef.current;
    if (key && prev.rewarded[key]) {
      if (mutate) { const s = { ...prev }; mutate(s); commit(s); }
      return false;
    }
    const s = { ...prev };
    const events = [];
    if (mutate) mutate(s);
    if (key) s.rewarded = { ...s.rewarded, [key]: new Date().toISOString() };
    const awardedXP = xp;
    if (awardedXP > 0) addXP(s, awardedXP, type, activity, events);
    settleMilestones(s, events);
    commit(s);
    emit(events, levelInfo(prev.xp), levelInfo(s.xp));
    return true;
  }, [commit, emit]);

  const update = useCallback((fn) => {
    const s = { ...stateRef.current };
    fn(s);
    const events = [];
    const before = levelInfo(s.xp);
    settleMilestones(s, events);
    commit(s);
    if (events.length) emit(events, before, levelInfo(s.xp));
  }, [commit, emit]);

  const startLesson = useCallback((lesson) => {
    if (!isKnownLesson(lesson) || !isLessonAvailable(lesson.id, stateRef.current)) return false;
    update((s) => {
      const now = new Date().toISOString();
      if (!s.completedLessons[lesson.id] && !s.startedLessons[lesson.id]) {
        s.startedLessons = { ...s.startedLessons, [lesson.id]: now };
      }
      s.lastLesson = { id: lesson.id, courseId: lesson.courseId, updatedAt: now };
    });
    return true;
  }, [update]);

  // check streak achievements etc. once on load
  useEffect(() => { update(() => {}); }, [update]);

  const api = useMemo(() => {
    const isRewarded = (key) => !!state.rewarded[key];
    return {
      state,
      stats: derive(state),
      toasts,
      floaters,
      levelUp,
      xpPulse,
      dismissLevelUp: () => setLevelUp(null),
      dismissToast: (id) => setToasts((t) => t.filter((x) => x.id !== id)),
      isRewarded,
      toggleReferenceFavorite: (id) => update((s) => {
        const favorites = { ...s.reference.favorites };
        if (favorites[id]) delete favorites[id];
        else favorites[id] = true;
        s.reference = { ...s.reference, favorites };
      }),
      completeReference: (id, done) => update((s) => {
        const completed = { ...s.reference.completed };
        if (done) completed[id] = true;
        else delete completed[id];
        s.reference = { ...s.reference, completed };
      }),

      startLesson,
      completeLesson: (lesson, answerIndex) => {
        const knownLesson = ALL_LESSONS.find((item) => item.id === lesson?.id && item.courseId === lesson.courseId);
        if (!knownLesson
          || !isLessonAvailable(knownLesson.id, stateRef.current)
          || answerIndex !== knownLesson.quiz?.answer) return false;
        const mutate = (s) => {
          const now = new Date().toISOString();
          if (!s.completedLessons[knownLesson.id]) s.completedLessons = { ...s.completedLessons, [knownLesson.id]: now };
          if (!s.startedLessons[knownLesson.id]) s.startedLessons = { ...s.startedLessons, [knownLesson.id]: now };
          s.lastLesson = { id: knownLesson.id, courseId: knownLesson.courseId, updatedAt: now };
        };
        return reward({
          key: `lesson:${knownLesson.id}`, xp: XP.LESSON, type: 'lesson', activity: `Lesson: ${knownLesson.title}`, mutate,
        });
      },
      correctAnswer: (question, quizTitle) => {
        const quiz = QUIZZES.find((item) => item.questions.some((entry) => entry.id === question?.id));
        if (!quiz || !isCourseUnlocked(quiz.courseId, stateRef.current)) return false;
        return reward({
          key: `answer:${question.id}`, xp: XP.CORRECT_ANSWER, type: 'quiz', activity: `Correct answer · ${quizTitle}`,
        });
      },
      finishQuiz: (quiz, score, total) => {
        const knownQuiz = QUIZZES.find((item) => item.id === quiz?.id && item.courseId === quiz.courseId);
        if (!knownQuiz || !isCourseUnlocked(knownQuiz.courseId, stateRef.current)) return false;
        const perfect = score === total;
        const mutate = (s) => {
          if (!s.completedQuizzes[quiz.id]) s.completedQuizzes = { ...s.completedQuizzes, [quiz.id]: new Date().toISOString() };
          const best = s.quizResults[quiz.id];
          if (!best || score >= best.score) s.quizResults = { ...s.quizResults, [quiz.id]: { score, total, date: new Date().toISOString() } };
        };
        if (perfect) return reward({ key: `perfect:${quiz.id}`, xp: XP.PERFECT_QUIZ, type: 'perfect', activity: `Perfect score · ${quiz.title}`, mutate });
        update(mutate);
        return false;
      },
      completeChallenge: (ch) => reward({
        key: `challenge:${ch.id}`, xp: XP.CHALLENGE, type: 'challenge', activity: `Challenge: ${ch.title}`,
        mutate: (s) => { if (!s.challenges[ch.id]) s.challenges = { ...s.challenges, [ch.id]: new Date().toISOString() }; },
      }),
      // Game wins are rewarded once per game per day, so replaying cannot farm XP.
      finishGame: (game, won, score) => {
        const mutate = (s) => { s.games = { played: s.games.played + 1, won: s.games.won + (won ? 1 : 0) }; };
        if (!won) { update(mutate); return false; }
        return reward({ key: `game:${game.id}:${dayKey()}`, xp: XP.GAME_WIN, type: 'game', activity: `Won ${game.title} (${score}/${game.rounds})`, mutate });
      },
      addStudyTime: (seconds) => update((s) => {
        const k = dayKey();
        s.studySeconds = { ...s.studySeconds, [k]: (s.studySeconds[k] || 0) + seconds };
        s.lastSession = new Date().toISOString();
      }),
      setGoals: (goals) => update((s) => { s.goals = { ...s.goals, ...goals }; }),
      setSettings: (settings) => update((s) => {
        s.settings = {
          ...s.settings,
          ...settings,
          audio: settings.audio ? { ...s.settings.audio, ...settings.audio } : s.settings.audio,
        };
      }),
      resetProgress: () => {
        const fresh = {
          ...initialState(),
          settings: stateRef.current.settings,
          goals: stateRef.current.goals,
        };
        commit(fresh);
      },
    };
  }, [state, toasts, floaters, levelUp, xpPulse, reward, startLesson, update, commit]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export const useProgress = () => useContext(Ctx);
