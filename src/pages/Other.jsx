import { useState } from 'react';
import { useProgress } from '../store/ProgressContext.jsx';
import Icon from '../components/Icon.jsx';
import DropdownSelect from '../components/DropdownSelect.jsx';
import { Bar, LangBadge, fmtDate } from '../components/Widgets.jsx';
import { ACHIEVEMENTS, PATHS, XP, pathProgress } from '../data/rewards.js';
import { ALL_LESSONS, findLesson } from '../data/courses.js';
import { QUIZZES } from '../data/quizzes.js';
import { CHALLENGES } from '../data/practice.js';
import { languageNames, useI18n } from '../i18n.js';
import { ThemePicker } from '../ThemeContext.jsx';

export function LearningPath() {
  const { state } = useProgress();
  const { t } = useI18n();
  const lastLesson = findLesson(state.lastLesson?.id);
  const resumeLessonId = lastLesson && !state.completedLessons[lastLesson.id]
    ? state.lastLesson.id
    : ALL_LESSONS.find((lesson) => !state.completedLessons[lesson.id])?.id;
  return (
    <div className="page">
      <div className="page-head">
        <h1>{t('Learning Paths')}</h1>
        <p className="muted">{t("Finish every step of a path to earn a +{xp} XP completion bonus. It's awarded automatically.", { xp: XP.PATH })}</p>
        {resumeLessonId && <a href={`#/courses/${resumeLessonId}`} className="btn btn-primary"><Icon name="play" size={16} /> {t('Resume last lesson')}</a>}
      </div>
      <div className="paths">
        {PATHS.map((p) => {
          const pr = pathProgress(p, state);
          const steps = [
            ...p.lessons.map((id) => ({
              id,
              label: findLesson(id).title,
              href: `#/courses/${id}`,
              done: !!state.completedLessons[id],
              inProgress: !!state.startedLessons[id] && !state.completedLessons[id],
              kind: 'book',
            })),
            ...p.quizzes.map((id) => ({ id, label: QUIZZES.find((q) => q.id === id).title, href: `#/quizzes/${id}`, done: !!state.completedQuizzes[id], kind: 'quiz' })),
            ...p.challenges.map((id) => ({ id, label: CHALLENGES.find((c) => c.id === id).title, href: '#/practice', done: !!state.challenges[id], kind: 'code' })),
          ];
          const nextStep = steps.find((s) => !s.done);
          return (
            <div key={p.id} className={`card path ${pr.complete ? 'complete' : ''}`}>
              <div className="path-head">
                <LangBadge id={p.icon} size={50} />
                <div className="grow">
                  <h3>{t(p.title)}</h3>
                  <p className="muted small">{t(p.description)}</p>
                </div>
                {pr.complete ? <span className="done-chip"><Icon name="trophy" size={16} /> +{XP.PATH} {t('XP earned')}</span> : <span className="xp-tag">+{XP.PATH} XP</span>}
              </div>
              <div className="row-between small"><span className="muted">{pr.done} / {pr.total} {t('steps')}</span><b>{Math.round(pr.pct)}%</b></div>
              <Bar pct={pr.pct} />
              <div className="steps">
                {steps.map((s, i) => (
                  <a key={s.id} href={s.href} className={`step ${s.done ? 'done' : ''} ${s.inProgress ? 'in-progress' : ''} ${nextStep === s ? 'next' : ''}`} title={s.label}>
                    <span className="step-dot">{s.done ? <Icon name="check" size={14} /> : i + 1}</span>
                    <span className="step-label"><Icon name={s.kind} size={14} /> {t(s.label)}</span>
                  </a>
                ))}
              </div>
              {nextStep && <a href={nextStep.href} className="btn btn-primary btn-sm">{t('Next: {name}', { name: t(nextStep.label) })} <Icon name="right" size={15} /></a>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Achievements() {
  const { state, stats } = useProgress();
  const { t, language } = useI18n();
  const [visibleCount, setVisibleCount] = useState(36);
  const progressOf = (a) => {
    const m = {
      'first-correct': [stats.correctAnswers, 1], 'first-lesson': [stats.lessonsDone, 1], 'xp-100': [stats.xp, 100],
      'xp-500': [stats.xp, 500], 'xp-1000': [stats.xp, 1000], 'lessons-10': [stats.lessonsDone, 10],
      'streak-7': [stats.streak, 7], 'perfect-quiz': [stats.perfectQuizzes, 1],
    }[a.id] || [0, 1];
    if (a.progress) {
      const progress = a.progress(stats);
      return { cur: progress.current, goal: progress.target };
    }
    return { cur: Math.min(m[0], m[1]), goal: m[1] };
  };
  return (
    <div className="page">
      <div className="page-head">
        <h1>{t('Achievements')}</h1>
        <p className="muted">{t('{unlocked} of {total} unlocked. Every achievement comes with an XP reward.', { unlocked: stats.achievementsUnlocked, total: ACHIEVEMENTS.length })}</p>
      </div>
      <div className="ach-grid">
        {ACHIEVEMENTS.slice(0, visibleCount).map((a) => {
          const on = state.achievements[a.id];
          const p = progressOf(a);
          return (
            <div key={a.id} className={`card ach-card ${on ? 'on' : ''}`}>
              <div className="ach-icon"><Icon name={on ? a.icon : 'lock'} size={30} /></div>
              <h3>{t(a.title, a.values)}</h3>
              <p className="muted small">{t(a.description, a.values)}</p>
              <div className="ach-meta">
                <span><Icon name="target" size={14} /> {t(a.condition, a.values)}</span>
                <span className="xp-tag">+{a.reward} XP</span>
              </div>
              {on ? <div className="cyan small">{t('Unlocked {date}', { date: fmtDate(on, language) })}</div> : (
                <>
                  <Bar pct={(p.cur / p.goal) * 100} thin />
                  <div className="muted small">{p.cur.toLocaleString()} / {p.goal.toLocaleString()}</div>
                </>
              )}
            </div>
          );
        })}
      </div>
      {visibleCount < ACHIEVEMENTS.length && (
        <button className="btn btn-ghost more" type="button" onClick={() => setVisibleCount((count) => count + 36)}>
          {t('Show more ({count})', { count: ACHIEVEMENTS.length - visibleCount })}
        </button>
      )}
    </div>
  );
}

export function Settings() {
  const { state, setSettings } = useProgress();
  const { t } = useI18n();
  const s = state.settings;
  const [name, setName] = useState(s.name);
  const [notificationNotice, setNotificationNotice] = useState('');
  const [notificationsPending, setNotificationsPending] = useState(false);
  const Toggle = ({ on, onChange, label, desc, icon, disabled = false }) => (
    <div className="setting">
      <span className="goal-icon"><Icon name={icon} size={19} /></span>
      <div className="grow"><b>{label}</b><div className="muted small">{desc}</div></div>
      <button type="button" className={`switch ${on ? 'on' : ''}`} role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}><span /></button>
    </div>
  );
  const changeStudyReminders = async (enabled) => {
    setNotificationNotice('');
    if (!enabled) {
      setSettings({ studyReminders: false });
      setNotificationNotice(t('Study reminders are off.'));
      return;
    }
    if (!('Notification' in window)) {
      setNotificationNotice(t('Browser notifications are not supported in this browser.'));
      return;
    }
    setNotificationsPending(true);
    try {
      const permission = Notification.permission === 'default'
        ? await Notification.requestPermission()
        : Notification.permission;
      if (permission !== 'granted') {
        setNotificationNotice(t('Allow notifications in your browser settings, then try again.'));
        return;
      }
      setSettings({ studyReminders: true });
      setNotificationNotice(t('Study reminders are on.'));
      try {
        new Notification(t('Study reminders are on.'), {
          body: t('Browser notifications are now enabled for your Study Planner tasks.'),
        });
      } catch (error) {
        console.error('Could not show the notification confirmation.', error);
      }
    } catch (error) {
      console.error('Could not request browser notification permission.', error);
      setNotificationNotice(t('Could not request notification permission. Please try again.'));
    } finally {
      setNotificationsPending(false);
    }
  };
  return (
    <div className="page settings-page">
      <div className="page-head"><h1>{t('Settings')}</h1><p className="muted">{t('Personalize your learning experience.')}</p></div>
      <div className="card">
        <h3 className="mb">{t('Profile')}</h3>
        <form className="row gap wrap" onSubmit={(e) => { e.preventDefault(); setSettings({ name: name.trim() || 'Learner' }); }}>
          <input className="input grow" value={name} onChange={(e) => setName(e.target.value)} maxLength={24} aria-label={t('Display name')} placeholder={t('Your name')} />
          <button className="btn btn-primary" type="submit">{t('Save name')}</button>
        </form>
      </div>
      <div className="card">
        <h3 className="mb">{t('Preferences')}</h3>
        <section className="theme-settings" aria-labelledby="theme-settings-title">
          <div>
            <h4 id="theme-settings-title">{t('Appearance & Themes')}</h4>
            <p className="muted small">{t('Choose the color palette used throughout IT Knowledge Hub.')}</p>
          </div>
          <ThemePicker />
        </section>
        <div className="setting language-setting">
          <span className="goal-icon"><Icon name="code" size={19} /></span>
          <div className="grow">
            <b>{t('Language')}</b>
            <span className="muted small language-description">{t('Choose the language used throughout the app.')}</span>
          </div>
          <DropdownSelect
            id="language"
            className="language-dropdown"
            label={t('Language')}
            value={s.language || 'en'}
            options={Object.entries(languageNames).map(([code, label]) => ({ value: code, label }))}
            onChange={(language) => setSettings({ language })}
            hideLabel
          />
        </div>
        <Toggle icon={s.sound ? 'sound' : 'mute'} label={t('Success sounds')} desc={t('Play a short sound when you earn XP or level up.')} on={s.sound} onChange={(v) => setSettings({ sound: v })} />
        <Toggle
          icon="calendar"
          label={t('Study reminders')}
          desc={t('Get browser notifications for unfinished Study Planner tasks due today or earlier.')}
          on={!!s.studyReminders}
          onChange={changeStudyReminders}
          disabled={notificationsPending}
        />
        {notificationNotice && <p className="muted small" role="status">{notificationNotice}</p>}
        <Toggle icon="sparkles" label={t('Floating XP animations')} desc={t('Show +XP numbers rising from where you clicked.')} on={s.animations} onChange={(v) => setSettings({ animations: v })} />
      </div>
    </div>
  );
}
