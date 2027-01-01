import { useEffect, useRef, useState } from 'react';
import { Header, MobileNavigation, Sidebar } from './components/Layout.jsx';
import RewardLayer from './components/RewardLayer.jsx';
import { useProgress } from './store/ProgressContext.jsx';
import Home from './pages/Home.jsx';
import Courses from './pages/Courses.jsx';
import Quizzes from './pages/Quizzes.jsx';
import Practice from './pages/Practice.jsx';
import Dashboard from './pages/Dashboard.jsx';
import StudyPlanner from './pages/StudyPlanner.jsx';
import { Achievements, LearningPath, Settings } from './pages/Other.jsx';
import Auth from './pages/Auth.jsx';
import Admin from './pages/Admin.jsx';
import { AdminGuard } from './pages/Admin.jsx';
import { useI18n } from './i18n.js';
import { dayKey } from './store/ProgressContext.jsx';
import { loadStudyPlans } from './store/studyPlannerStorage.js';

const parse = () => {
  const locationRoute = window.location.hash
    ? window.location.hash.replace(/^#\/?/, '')
    : window.location.pathname.replace(/^\/+|\/+$/g, '');
  const [route = 'auth', param] = locationRoute.split(/[?#]/, 1)[0].split('/');
  return { route: route || 'auth', param };
};

const PAGES = { home: Home, courses: Courses, path: LearningPath, quizzes: Quizzes, practice: Practice, dashboard: Dashboard, planner: StudyPlanner, achievements: Achievements, settings: Settings, admin: Admin };
// Time on these pages counts as "learning time".
const STUDY_ROUTES = new Set(['courses', 'quizzes', 'practice', 'path']);
const TICK = 15;

function StudyReminderNotifications() {
  const { state } = useProgress();
  const { language, t } = useI18n();
  const translate = useRef(t);
  translate.current = t;

  useEffect(() => {
    if (!state.settings.studyReminders || !('Notification' in window) || Notification.permission !== 'granted') return undefined;

    let notifiedThisSession = false;
    const notifyForTodaysTasks = () => {
      const today = dayKey();
      const dueCount = loadStudyPlans().reduce((count, plan) => (
        count + (plan.status === 'active'
          ? plan.tasks.filter((task) => task.status !== 'completed'
            && (!task.lessonId || !state.completedLessons[task.lessonId])
            && task.dueDate <= today).length
          : 0)
      ), 0);
      if (!dueCount || notifiedThisSession) return;

      try {
        const key = `itk-study-reminder-notified-${today}`;
        if (localStorage.getItem(key)) {
          notifiedThisSession = true;
          return;
        }
        const notification = new Notification(translate.current('Study reminder'), {
          body: translate.current('You have {count} unfinished tasks due today or earlier.', { count: dueCount }),
        });
        notification.onclick = () => {
          window.focus();
          window.location.hash = '#/planner';
          notification.close();
        };
        localStorage.setItem(key, 'true');
        notifiedThisSession = true;
      } catch (error) {
        console.error('Could not show the Study Planner reminder notification.', error);
      }
    };

    notifyForTodaysTasks();
    const intervalId = window.setInterval(notifyForTodaysTasks, 60 * 1000);
    document.addEventListener('visibilitychange', notifyForTodaysTasks);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', notifyForTodaysTasks);
    };
  }, [state.settings.studyReminders, state.completedLessons, language]);

  return null;
}

function StudyTimeRecorder({ route }) {
  const { addStudyTime } = useProgress();
  const addRef = useRef(addStudyTime);
  addRef.current = addStudyTime;

  useEffect(() => {
    if (!STUDY_ROUTES.has(route)) return undefined;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') addRef.current(TICK);
    }, TICK * 1000);
    return () => window.clearInterval(id);
  }, [route]);

  return null;
}

export default function App() {
  const [{ route, param }, setLoc] = useState(parse);
  const { language, t } = useI18n();

  useEffect(() => {
    const onHash = () => { setLoc(parse()); window.scrollTo({ top: 0, behavior: 'smooth' }); };
    window.addEventListener('hashchange', onHash);
    if (!window.location.hash) {
      const pathRoute = window.location.pathname.split('/').filter(Boolean)[0];
      if (pathRoute && (PAGES[pathRoute] || pathRoute === 'auth')) return () => window.removeEventListener('hashchange', onHash);
      // If the user has already seen the auth screen (guest or signed in), go home directly
      const hasVisited = localStorage.getItem('itk-visited');
      window.location.replace(hasVisited ? '#/home' : '#/auth');
    }
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    let timeoutId;
    const cleanupExpiredPlans = () => {
      loadStudyPlans();
      const now = new Date();
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timeoutId = window.setTimeout(cleanupExpiredPlans, nextMidnight.getTime() - now.getTime() + 50);
    };
    const cleanupOnReturn = () => {
      if (document.visibilityState === 'visible') loadStudyPlans();
    };
    cleanupExpiredPlans();
    document.addEventListener('visibilitychange', cleanupOnReturn);
    return () => {
      window.clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', cleanupOnReturn);
    };
  }, []);

  const Page = PAGES[route] || Home;
  const titles = { auth: 'Welcome', home: 'Home', courses: 'Courses', path: 'Learning Path', quizzes: 'Quizzes', practice: 'Practice', dashboard: 'Dashboard', planner: 'Study Planner', achievements: 'Achievements', settings: 'Settings', admin: 'Admin Panel' };
  useEffect(() => {
    if (route === 'subscription') window.location.hash = '#/home';
  }, [route]);
  useEffect(() => {
    document.title = `${t(titles[route] || 'Home')} · IT Knowledge Hub`;
    document.documentElement.lang = language;
  }, [route, language]); // eslint-disable-line react-hooks/exhaustive-deps

  if (route === 'auth') {
    return (
      <div className="app">
        <div className="bg-grid" aria-hidden="true" />
        <div className="bg-glow" aria-hidden="true" />
        <Auth key={param} mode={param} />
      </div>
    );
  }

  return (
    <div className="app">
      <div className="bg-grid" aria-hidden="true" />
      <div className="bg-glow" aria-hidden="true" />
      <StudyReminderNotifications />
      <StudyTimeRecorder route={route} />
      <Header route={route} />
      <div className="shell">
        <Sidebar />
        <main className="main" key={`${route}/${param || ''}`}>
          {route === 'admin'
            ? <AdminGuard><Page param={param} /></AdminGuard>
            : <Page param={param} />
          }
        </main>
      </div>
      <MobileNavigation route={route} />
      <RewardLayer />
    </div>
  );
}
