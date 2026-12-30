import { useState } from 'react';
import { useProgress } from '../store/ProgressContext.jsx';
import Icon from '../components/Icon.jsx';
import ActivityChart from '../components/ActivityChart.jsx';
import DropdownSelect from '../components/DropdownSelect.jsx';
import { AnimatedNumber, Bar, LangBadge, SectionTitle, StatCard, fmtDate } from '../components/Widgets.jsx';
import { ALL_LESSONS } from '../data/courses.js';
import { ACHIEVEMENTS, ACTIVITY_TYPES, LEVELS } from '../data/rewards.js';
import { useI18n } from '../i18n.js';

export default function Dashboard() {
  const { state, stats } = useProgress();
  const { t, language } = useI18n();
  const lv = stats.level;
  const resumeLessonId = state.lastLesson?.id && !state.completedLessons[state.lastLesson.id]
    ? state.lastLesson.id
    : ALL_LESSONS.find((lesson) => !state.completedLessons[lesson.id])?.id;

  return (
    <div className="page dashboard">
      <div className="page-head row-between wrap gap">
        <div>
          <h1>{t('Welcome back, {name}!', { name: state.settings.name })}</h1>
          <p className="muted">{t('Last learning session: {date}', { date: fmtDate(state.lastSession, language) })}</p>
        </div>
        <a href={resumeLessonId ? `#/courses/${resumeLessonId}` : '#/courses'} className="btn btn-primary"><Icon name="play" size={16} /> {t('Continue learning')}</a>
      </div>

      <section className="stats-grid">
        <StatCard icon="trophy" value={stats.xp} label={t('Total XP earned')} hint={stats.xpToday ? `+${stats.xpToday} ${t('today')}` : null} />
        <StatCard icon="book" value={stats.lessonsDone} label={t('Lessons completed of {total}', { total: stats.totalLessons })} hint={t('{count} lessons remaining', { count: stats.lessonsRemaining })} />
        <StatCard icon="clock" value={stats.hours} decimals={1} suffix=" h" label={t('Learning hours')} />
        <StatCard icon="flame" value={stats.streak} suffix={stats.streak === 1 ? ` ${t('day')}` : ` ${t('days')}`} label={t('Current learning streak')} accent="orange" />
        <StatCard icon="quiz" value={stats.quizzesDone} label={t('Completed quizzes of {total}', { total: stats.totalQuizzes })} />
        <StatCard icon="target" value={Math.round(stats.overallPct)} suffix="%" label={t('Overall learning progress')} />
      </section>

      <section className="grid-2-1">
        <div className="card">
          <SectionTitle icon="chart">{t('Activity analytics')}</SectionTitle>
          <ActivityChart state={state} />
        </div>
        <div className="card">
          <SectionTitle icon="target">{t('Progress by language')}</SectionTitle>
          <div className="lang-progress">
            {stats.perCourse.map((c) => (
              <div className="lp" key={c.id}>
                <LangBadge id={c.id} size={42} />
                <div className="lp-body">
                  <div className="lp-top"><b>{t(c.name)}</b><span className="muted">{c.done} / {c.total}</span><strong>{Math.round(c.pct)}%</strong></div>
                  <Bar pct={c.pct} color="var(--button-background)" />
                </div>
              </div>
            ))}
          </div>
          <div className="mini-stats">
            <div><b>{stats.challengesDone}/{stats.totalChallenges}</b><span>{t('Challenges')}</span></div>
            <div><b>{stats.correctAnswers}</b><span>{t('Correct answers')}</span></div>
            <div><b>{state.games.won}</b><span>{t('Games won')}</span></div>
          </div>
        </div>
      </section>

      <section className="grid-2">
        <XPPanel />
        <Goals />
      </section>

      <section className="grid-2">
        <RecentActivity />
        <div className="card">
          <SectionTitle icon="trophy" right={<a href="#/achievements" className="link">{t('All achievements')} <Icon name="right" size={15} /></a>}>
            {t('Your achievements')} <span className="count">{stats.achievementsUnlocked}/{ACHIEVEMENTS.length}</span>
          </SectionTitle>
          <div className="ach-row">
            {ACHIEVEMENTS.slice(0, 8).map((a) => {
              const on = !!state.achievements[a.id];
              return (
                <div key={a.id} className={`ach-medal ${on ? 'on' : ''}`} title={`${t(a.title, a.values)}: ${t(a.description, a.values)}`}>
                  <Icon name={on ? a.icon : 'lock'} size={24} />
                  <span>{t(a.title, a.values)}</span>
                </div>
              );
            })}
          </div>
          <div className="level-ladder">
            {LEVELS.map((l) => (
              <div key={l.level} className={`rung ${lv.level >= l.level ? 'reached' : ''} ${lv.level === l.level ? 'current' : ''}`}>
                <b>{l.level}</b><span>{l.name}</span><em>{l.min.toLocaleString()} XP</em>
              </div>
            ))}
          </div>
        </div>
      </section>

      <XPHistory />
    </div>
  );
}

function XPPanel() {
  const { stats } = useProgress();
  const { t } = useI18n();
  const lv = stats.level;
  return (
    <div className="card xp-panel">
      <SectionTitle icon="bolt">{t('XP statistics')}</SectionTitle>
      <div className="xp-level">
        <span className="lc-crown"><Icon name="crown" size={28} /></span>
        <div className="grow">
          <div className="row-between"><b>{t('Level')} {lv.level} · {t(lv.name)}</b><span className="muted small">{lv.next ? t('Next: {name}', { name: t(lv.next.name) }) : t('Max level')}</span></div>
          <Bar pct={lv.pct} />
          <div className="muted small">{lv.next ? <><b className="cyan">{lv.remaining.toLocaleString()} XP</b> {t('remaining until Level {level}', { level: lv.next.level })}</> : t('You have reached the top level.')}</div>
        </div>
      </div>
      <div className="xp-cells">
        <div><span>{t('Total XP')}</span><b><AnimatedNumber value={stats.xp} /></b></div>
        <div><span>{t('Today')}</span><b>+<AnimatedNumber value={stats.xpToday} /></b></div>
        <div><span>{t('This week')}</span><b>+<AnimatedNumber value={stats.xpWeek} /></b></div>
        <div><span>{t('To next level')}</span><b><AnimatedNumber value={lv.remaining} /></b></div>
      </div>
    </div>
  );
}

function Goals() {
  const { state, stats, setGoals } = useProgress();
  const { t } = useI18n();
  const g = state.goals;
  const items = [
    { key: 'lessons', label: t('Complete lessons'), unit: t('lessons'), icon: 'book', value: stats.lessonsToday, step: 1, min: 1, max: 20 },
    { key: 'xp', label: t('Earn XP'), unit: 'XP', icon: 'bolt', value: stats.xpToday, step: 10, min: 10, max: 1000 },
    { key: 'minutes', label: t('Spend time learning'), unit: t('min'), icon: 'clock', value: Math.floor(stats.minutesToday), step: 5, min: 5, max: 240 },
  ];
  const doneCount = items.filter((it) => it.value >= g[it.key]).length;
  return (
    <div className="card goals">
      <SectionTitle icon="target" right={<span className="count">{doneCount}/3 {t('done today')}</span>}>{t('Daily learning goals')}</SectionTitle>
      {items.map((it) => {
        const pct = Math.min(100, (it.value / g[it.key]) * 100);
        const done = pct >= 100;
        return (
          <div className={`goal ${done ? 'done' : ''}`} key={it.key}>
            <span className="goal-icon"><Icon name={done ? 'check' : it.icon} size={19} /></span>
            <div className="grow">
              <div className="goal-top">
                <span>{it.label}</span>
                <span className="muted small">{Math.min(it.value, g[it.key])} / {g[it.key]} {it.unit}</span>
              </div>
              <Bar pct={pct} thin />
            </div>
            <div className="stepper" aria-label={`${it.label} goal`}>
              <button onClick={() => setGoals({ [it.key]: Math.max(it.min, g[it.key] - it.step) })} aria-label={t('Decrease goal')}>−</button>
              <b>{g[it.key]}</b>
              <button onClick={() => setGoals({ [it.key]: Math.min(it.max, g[it.key] + it.step) })} aria-label={t('Increase goal')}>+</button>
            </div>
          </div>
        );
      })}
      <p className="muted small">{t('Learning time is counted while you study lessons, quizzes and practice.')}</p>
    </div>
  );
}

function RecentActivity() {
  const { state } = useProgress();
  const { t, language } = useI18n();
  const items = state.history.slice(0, 7);
  return (
    <div className="card">
      <SectionTitle icon="history">{t('Recent activity')}</SectionTitle>
      {items.length === 0 ? (
        <div className="empty"><Icon name="sparkles" size={28} /><p>{t('No activity yet. Complete your first lesson to see it here.')}</p><a href="#/courses" className="btn btn-sm btn-primary">{t('Start a lesson')}</a></div>
      ) : (
        <ul className="activity">
          {items.map((h) => (
            <li key={h.id}>
              <span className={`act-icon t-${h.type}`}><Icon name={ACTIVITY_TYPES[h.type]?.icon || 'star'} size={18} /></span>
              <div className="grow">
                <div className="act-title">{h.activity}</div>
                <div className="muted small">{fmtDate(h.date, language)}</div>
              </div>
              <span className="xp-plus">+{h.xp} XP</span>
            </li>
          ))}
          <li className="act-session">
            <span className="act-icon"><Icon name="clock" size={18} /></span>
            <div className="grow"><div className="act-title">{t('Last learning session')}</div><div className="muted small">{fmtDate(state.lastSession, language)}</div></div>
          </li>
        </ul>
      )}
    </div>
  );
}

function XPHistory() {
  const { state } = useProgress();
  const { t, language } = useI18n();
  const [filter, setFilter] = useState('all');
  const [limit, setLimit] = useState(10);
  const rows = state.history.filter((h) => filter === 'all' || h.type === filter);
  return (
    <div className="card xp-history">
      <SectionTitle icon="history" right={
        <DropdownSelect
          id="xp-history-filter"
          className="dashboard-filter"
          label={t('Filter by type')}
          value={filter}
          options={[
            { value: 'all', label: t('All types') },
            ...Object.entries(ACTIVITY_TYPES).map(([value, activity]) => ({ value, label: t(activity.label) })),
          ]}
          onChange={(value) => { setFilter(value); setLimit(10); }}
          hideLabel
        />
      }>{t('XP history')}</SectionTitle>
      {rows.length === 0 ? <p className="muted">{t('No XP transactions yet.')}</p> : (
        <>
          <div className="table" role="table">
            <div className="tr th" role="row"><span>{t('Date')}</span><span>{t('Activity')}</span><span>{t('Type')}</span><span>XP</span></div>
            {rows.slice(0, limit).map((h) => (
              <div className="tr" role="row" key={h.id}>
                <span className="muted" data-label={t('Date')}>{fmtDate(h.date, language)}</span>
                <span data-label={t('Activity')}>{t(h.activity)}</span>
                <span data-label={t('Type')}><span className={`type-chip t-${h.type}`}><Icon name={ACTIVITY_TYPES[h.type]?.icon || 'star'} size={14} /> {t(ACTIVITY_TYPES[h.type]?.label || h.type)}</span></span>
                <span className="xp-plus" data-label="XP">+{h.xp}</span>
              </div>
            ))}
          </div>
          {rows.length > limit && <button className="btn btn-ghost btn-sm more" onClick={() => setLimit(limit + 15)}>{t('Show more ({count})', { count: rows.length - limit })}</button>}
        </>
      )}
    </div>
  );
}
