import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { ALL_LESSONS, COURSES, findLesson } from '../data/courses.js';
import { useI18n, localeNames } from '../i18n.js';
import { dayKey, useProgress } from '../store/ProgressContext.jsx';
import { loadStudyPlans, STUDY_PLANS_EXPIRED_EVENT, STUDY_PLANS_STORAGE_KEY } from '../store/studyPlannerStorage.js';

const WEEKDAYS = [
  ['Monday', 1], ['Tuesday', 2], ['Wednesday', 3], ['Thursday', 4],
  ['Friday', 5], ['Saturday', 6], ['Sunday', 0],
];
const TRACKS = ['html', 'css', 'js'];

const makeId = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const dateFromKey = (key) => new Date(`${key}T12:00:00`);
const keyFromDate = (date) => dayKey(date);
const shiftDate = (key, amount) => {
  const date = dateFromKey(key);
  date.setDate(date.getDate() + amount);
  return keyFromDate(date);
};
const monthKey = (key) => key.slice(0, 7);
const shiftMonth = (key, amount) => {
  const [year, month] = key.split('-').map(Number);
  const date = new Date(year, month - 1 + amount, 1, 12);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
};
const weekStart = (key) => {
  const date = dateFromKey(key);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return keyFromDate(date);
};
const isTaskCompleted = (task, completedLessons) => (
  task.status === 'completed' || !!(task.lessonId && completedLessons[task.lessonId])
);

function PlannerDatePicker({ value, onChange, min, language, label, t, compact = false, shortDate = false, disabled = false }) {
  const [open, setOpen] = useState(false);
  const [opensUp, setOpensUp] = useState(false);
  const [popoverMaxHeight, setPopoverMaxHeight] = useState(null);
  const [visibleMonth, setVisibleMonth] = useState(() => monthKey(value || min || dayKey()));
  const containerRef = useRef(null);
  const locale = localeNames[language] || 'en-US';
  const selectedDate = value ? dateFromKey(value) : null;
  const monthDate = dateFromKey(`${visibleMonth}-01`);
  const firstDay = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1, 12);
  const gridStart = shiftDate(keyFromDate(firstDay), -((firstDay.getDay() + 6) % 7));
  const dates = Array.from({ length: 42 }, (_, index) => shiftDate(gridStart, index));
  const weekdays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(2024, 0, index + 1, 12);
    return new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(date);
  });
  const formatDate = (date, options) => new Intl.DateTimeFormat(locale, options).format(date);

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  const toggleCalendar = () => {
    if (!open) {
      const bounds = containerRef.current?.getBoundingClientRect();
      const spaceBelow = bounds ? window.innerHeight - bounds.bottom - 24 : 360;
      const spaceAbove = bounds ? bounds.top - 24 : 360;
      const openAbove = spaceBelow < 360 && spaceAbove > spaceBelow;
      setOpensUp(openAbove);
      setPopoverMaxHeight(`${Math.max(160, Math.min(360, openAbove ? spaceAbove : spaceBelow))}px`);
      setVisibleMonth(monthKey(value || min || dayKey()));
    }
    setOpen((current) => !current);
  };

  return (
    <div className={`planner-date-control ${compact ? 'compact' : ''}`} ref={containerRef}>
      <button
        type="button"
        className={`input planner-date-input ${open ? 'is-open' : ''}`}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={disabled}
        onClick={toggleCalendar}
      >
        <span>{selectedDate ? formatDate(selectedDate, shortDate ? { day: 'numeric', month: 'short' } : { day: '2-digit', month: '2-digit', year: 'numeric' }) : label}</span>
        <Icon name="calendar" size={16} />
      </button>
      {open && (
        <div className={`planner-date-popover ${opensUp ? 'opens-up' : ''}`} style={{ maxHeight: popoverMaxHeight }} role="dialog" aria-label={formatDate(monthDate, { month: 'long', year: 'numeric' })}>
          <div className="planner-date-header">
            <strong>{formatDate(monthDate, { month: 'long', year: 'numeric' })}</strong>
            <div>
              <button type="button" aria-label={t('Previous month')} onClick={() => setVisibleMonth((current) => shiftMonth(`${current}-01`, -1))}><Icon name="left" size={15} /></button>
              <button type="button" aria-label={t('Next month')} onClick={() => setVisibleMonth((current) => shiftMonth(`${current}-01`, 1))}><Icon name="right" size={15} /></button>
            </div>
          </div>
          <div className="planner-date-grid" role="grid">
            {weekdays.map((weekday, index) => <span className="planner-date-weekday" role="columnheader" key={`${weekday}-${index}`}>{weekday}</span>)}
            {dates.map((date) => {
              const inMonth = monthKey(date) === visibleMonth;
              const disabled = Boolean(min && date < min);
              return (
                <button
                  type="button"
                  role="gridcell"
                  key={date}
                  className={`planner-date-day ${inMonth ? '' : 'outside-month'} ${value === date ? 'selected' : ''} ${date === dayKey() ? 'today' : ''}`}
                  aria-label={formatDate(dateFromKey(date), { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                  aria-pressed={value === date}
                  disabled={disabled}
                  onClick={() => { onChange(date); setOpen(false); }}
                >
                  {dateFromKey(date).getDate()}
                </button>
              );
            })}
          </div>
          <div className="planner-date-footer">
            <button type="button" onClick={() => { onChange(''); setOpen(false); }}>{t('Clear')}</button>
            <button type="button" onClick={() => { onChange(dayKey()); setVisibleMonth(monthKey(dayKey())); setOpen(false); }}>{t('Today')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
function getPlanStreak(tasks, completedLessons) {
  const days = new Set(tasks
    .filter((task) => isTaskCompleted(task, completedLessons))
    .map((task) => task.completedAt || (task.lessonId && completedLessons[task.lessonId]))
    .filter(Boolean)
    .map((completedAt) => dayKey(completedAt)));
  let cursor = dateFromKey(dayKey());
  if (!days.has(keyFromDate(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(keyFromDate(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function makeScheduledTasks(values) {
  const lessonsByTrack = values.tracks.map((track) => ALL_LESSONS.filter((lesson) => lesson.courseId === track));
  const lessons = [];
  for (let index = 0; lessonsByTrack.some((trackLessons) => index < trackLessons.length); index += 1) {
    lessonsByTrack.forEach((trackLessons) => {
      if (trackLessons[index]) lessons.push(trackLessons[index]);
    });
  }
  const topicsPerDay = Number(values.topicsPerDay);
  const minutesPerTopic = Math.max(1, Math.floor(Number(values.minutesPerDay) / topicsPerDay));
  const studyDays = new Set(values.studyDays.map(Number));
  const tasks = [];
  let lessonIndex = 0;

  for (let date = values.startDate; date <= values.endDate && lessonIndex < lessons.length; date = shiftDate(date, 1)) {
    if (!studyDays.has(dateFromKey(date).getDay())) continue;
    for (let slot = 0; slot < topicsPerDay && lessonIndex < lessons.length; slot += 1) {
      const lesson = lessons[lessonIndex];
      tasks.push({
        id: makeId('task'),
        title: lesson.title,
        courseId: lesson.courseId,
        lessonId: lesson.id,
        description: lesson.body,
        dueDate: date,
        priority: lesson.level === 'Advanced' ? 'high' : 'medium',
        status: 'planned',
        durationMinutes: minutesPerTopic,
        minutesSpent: 0,
        completedAt: null,
      });
      lessonIndex += 1;
    }
  }
  return tasks;
}

export default function StudyPlanner() {
  const { t, language } = useI18n();
  const { state: progress, addStudyTime } = useProgress();
  const [plans, setPlans] = useState(loadStudyPlans);
  const [selectedPlanId, setSelectedPlanId] = useState(null);
  const [showSavedPlans, setShowSavedPlans] = useState(false);
  const [activeDate, setActiveDate] = useState(dayKey());
  const [calendarMode, setCalendarMode] = useState('week');
  const [planEditor, setPlanEditor] = useState(null);
  const [taskEditor, setTaskEditor] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [notice, setNotice] = useState('');
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [minuteDrafts, setMinuteDrafts] = useState({});

  useEffect(() => {
    try {
      localStorage.setItem(STUDY_PLANS_STORAGE_KEY, JSON.stringify(plans));
    } catch {
      setNotice('Could not save your plan. Check browser storage availability.');
    }
  }, [plans]);

  useEffect(() => {
    const refreshExpiredPlans = () => setPlans(loadStudyPlans());
    window.addEventListener(STUDY_PLANS_EXPIRED_EVENT, refreshExpiredPlans);
    return () => window.removeEventListener(STUDY_PLANS_EXPIRED_EVENT, refreshExpiredPlans);
  }, []);

  useEffect(() => {
    if (!plans.some((plan) => plan.id === selectedPlanId)) {
      setSelectedPlanId(plans.find((plan) => plan.status === 'active')?.id || plans[0]?.id || null);
    }
  }, [plans, selectedPlanId]);

  const plan = plans.find((item) => item.id === selectedPlanId) || null;
  const tasks = plan?.tasks || [];
  const completedTasks = tasks.filter((task) => isTaskCompleted(task, progress.completedLessons)).length;
  const completedLessons = tasks.filter((task) => isTaskCompleted(task, progress.completedLessons) && task.lessonId).length;
  const remainingTasks = tasks.length - completedTasks;
  const completion = tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0;
  const trackedMinutes = tasks.reduce((sum, task) => sum + (task.status === 'completed' ? Number(task.minutesSpent || 0) : 0), 0);
  const streak = getPlanStreak(tasks, progress.completedLessons);
  const courseProgress = useMemo(() => COURSES.map((course) => {
    const courseTasks = tasks.filter((task) => task.courseId === course.id);
    const done = courseTasks.filter((task) => isTaskCompleted(task, progress.completedLessons)).length;
    return { ...course, done, total: courseTasks.length, percent: courseTasks.length ? Math.round((done / courseTasks.length) * 100) : 0 };
  }), [tasks, progress.completedLessons]);

  const updatePlan = (planId, updater) => setPlans((current) => current.map((item) => (
    item.id === planId ? updater(item) : item
  )));

  const setTask = (planId, taskId, updater) => updatePlan(planId, (item) => ({
    ...item,
    tasks: item.tasks.map((task) => task.id === taskId ? updater(task) : task),
  }));

  const handleCreatePlan = (values) => {
    const tasksForPlan = makeScheduledTasks(values);
    if (!tasksForPlan.length) return t('No lessons fit within these dates and study days.');
    const created = {
      ...values,
      id: makeId('plan'),
      status: 'active',
      createdAt: new Date().toISOString(),
      tasks: tasksForPlan,
    };
    setPlans((current) => [created, ...current]);
    setSelectedPlanId(created.id);
    setActiveDate(created.startDate);
    setPlanEditor(null);
    setNotice(t('Plan created with {count} lessons.', { count: tasksForPlan.length }));
    return '';
  };

  const handleUpdatePlan = (values) => {
    updatePlan(plan.id, (current) => ({ ...current, ...values }));
    setPlanEditor(null);
    setNotice(t('Plan settings updated. Existing scheduled tasks were kept.'));
  };

  const handleSaveTask = (values) => {
    const oldTask = taskEditor.taskId ? tasks.find((task) => task.id === taskEditor.taskId) : null;
    const nextTask = {
      ...values,
      id: oldTask?.id || makeId('task'),
      status: oldTask?.status || 'planned',
      minutesSpent: oldTask?.minutesSpent || 0,
      completedAt: oldTask?.completedAt || null,
    };
    updatePlan(plan.id, (current) => ({
      ...current,
      tasks: oldTask
        ? current.tasks.map((task) => task.id === oldTask.id ? nextTask : task)
        : [...current.tasks, nextTask],
    }));
    setTaskEditor(null);
    setNotice(t(oldTask ? 'Task updated.' : 'Task added to your plan.'));
  };

  const moveTask = (taskId, dueDate) => {
    if (!dueDate || !plan || plan.status === 'archived') return;
    setTask(plan.id, taskId, (task) => ({ ...task, dueDate }));
  };

  const completeTask = (task) => {
    if (!plan || plan.status !== 'active' || isTaskCompleted(task, progress.completedLessons)) return;
    const minutes = Number(minuteDrafts[task.id] ?? task.durationMinutes);
    if (!Number.isFinite(minutes) || minutes < 1) {
      setNotice(t('Enter at least one minute of study time before completing this task.'));
      return;
    }
    addStudyTime(minutes * 60);
    setTask(plan.id, task.id, (current) => ({
      ...current,
      status: 'completed',
      completedAt: new Date().toISOString(),
      minutesSpent: minutes,
    }));
    setMinuteDrafts((current) => {
      const next = { ...current };
      delete next[task.id];
      return next;
    });
    setNotice(t('Task completed. Lesson XP is only awarded once.'));
  };

  const runPlanAction = (action) => {
    if (!plan) return;
    if (action === 'pause' || action === 'resume') {
      updatePlan(plan.id, (current) => ({ ...current, status: action === 'pause' ? 'paused' : 'active' }));
      setNotice(t(action === 'pause' ? 'Plan paused.' : 'Plan resumed.'));
      return;
    }
    if (action === 'duplicate') {
      const copy = {
        ...plan,
        id: makeId('plan'),
        name: t('{name} (copy)', { name: plan.name }),
        status: 'active',
        createdAt: new Date().toISOString(),
        tasks: plan.tasks.map((task) => ({
          ...task,
          id: makeId('task'),
          status: 'planned',
          completedAt: null,
          minutesSpent: 0,
        })),
      };
      setPlans((current) => [copy, ...current]);
      setSelectedPlanId(copy.id);
      setNotice(t('Plan duplicated.'));
      return;
    }
    if (action === 'archive') {
      updatePlan(plan.id, (current) => ({ ...current, status: 'archived' }));
      setNotice(t('Plan archived.'));
      return;
    }
    setConfirmAction(action);
  };

  const confirmPlanAction = () => {
    if (!plan || !confirmAction) return;
    if (confirmAction === 'delete') {
      setPlans((current) => current.filter((item) => item.id !== plan.id));
      setSelectedPlanId(null);
      setNotice(t('Plan deleted.'));
    } else {
      const duration = Math.max(0, Math.round((dateFromKey(plan.endDate) - dateFromKey(plan.startDate)) / 86400000));
      const offset = Math.round((dateFromKey(dayKey()) - dateFromKey(plan.startDate)) / 86400000);
      updatePlan(plan.id, (current) => ({
        ...current,
        startDate: dayKey(),
        endDate: shiftDate(dayKey(), duration),
        status: 'active',
        tasks: current.tasks.map((task) => ({
          ...task,
          dueDate: shiftDate(task.dueDate, offset),
          status: 'planned',
          completedAt: null,
          minutesSpent: 0,
        })),
      }));
      setActiveDate(dayKey());
      setNotice(t('Plan restarted with a clean task schedule.'));
    }
    setConfirmAction(null);
  };

  const dates = useMemo(() => {
    if (calendarMode === 'day') return [activeDate];
    const start = weekStart(activeDate);
    return Array.from({ length: 7 }, (_, index) => shiftDate(start, index));
  }, [activeDate, calendarMode]);

  const shiftCalendar = (amount) => setActiveDate((current) => shiftDate(current, amount * (calendarMode === 'week' ? 7 : 1)));
  const formatDate = (key, options = { weekday: 'short', day: 'numeric' }) => new Intl.DateTimeFormat(localeNames[language] || 'en-US', options).format(dateFromKey(key));
  const handleDrop = (date) => {
    if (draggedTaskId) moveTask(draggedTaskId, date);
    setDraggedTaskId(null);
  };

  return (
    <div className="page planner-page">
      <div className="page-head planner-page-head">
        <div>
          <span className="planner-eyebrow"><Icon name="calendar" size={15} /> {t('PERSONAL LEARNING')}</span>
          <h1>{t('Study Planner')}</h1>
          <p className="muted">{t('Plan, schedule, and track your learning.')}</p>
        </div>
        <div className="planner-head-actions">
          <button className={`btn btn-ghost ${showSavedPlans ? 'active' : ''}`} aria-expanded={showSavedPlans} aria-controls="planner-saved-plans" onClick={() => setShowSavedPlans((current) => !current)}>
            <Icon name="layers" size={18} /> {t('Saved plans')} <span className="planner-saved-count">{plans.length}</span>
          </button>
          <button className="btn btn-primary" onClick={() => setPlanEditor({ mode: 'create' })}>
            <Icon name="target" size={18} /> {t('Create plan')}
          </button>
        </div>
      </div>

      {notice && <div className="planner-notice" role="status"><Icon name="check" size={17} /> <span>{notice}</span><button type="button" aria-label={t('Dismiss message')} onClick={() => setNotice('')}><Icon name="close" size={16} /></button></div>}

      {showSavedPlans && (
        <section className="card planner-saved-plans" id="planner-saved-plans" aria-label={t('Saved plans')}>
          <div className="planner-section-heading">
            <div><span className="planner-eyebrow">{t('PLAN LIBRARY')}</span><h2>{t('Saved plans')}</h2></div>
            <button type="button" className="icon-btn" aria-label={t('Close saved plans')} onClick={() => setShowSavedPlans(false)}><Icon name="close" size={16} /></button>
          </div>
          <p className="planner-saved-hint">{t('Plans are stored in this browser and automatically deleted after their end date.')}</p>
          {plans.length ? (
            <div className="planner-saved-list">
              {plans.map((item) => (
                <button key={item.id} type="button" className="planner-saved-item" onClick={() => { setSelectedPlanId(item.id); setShowSavedPlans(false); }}>
                  <span className="planner-saved-item-copy">
                    <strong>{item.name}</strong>
                    <small>{formatDate(item.startDate, { month: 'short', day: 'numeric', year: 'numeric' })} — {formatDate(item.endDate, { month: 'short', day: 'numeric', year: 'numeric' })}</small>
                  </span>
                  <span className={`planner-status status-${item.status}`}>{t(item.status)}</span>
                  <Icon name="right" size={16} />
                </button>
              ))}
            </div>
          ) : <p className="muted small">{t('No saved plans yet.')}</p>}
        </section>
      )}

      {plans.length > 0 && (
        <div className="planner-plan-strip">
          <div className="planner-plan-strip-label">{t('Your plans')}</div>
          <div className="planner-plan-tabs">
            {plans.map((item) => (
              <button key={item.id} className={`planner-plan-tab ${selectedPlanId === item.id ? 'active' : ''}`} onClick={() => setSelectedPlanId(item.id)}>
                <span className={`planner-plan-dot status-${item.status}`} />
                <span>{item.name}</span>
                <small>{t(item.status)}</small>
              </button>
            ))}
          </div>
        </div>
      )}

      {!plan ? (
        <div className="card planner-empty">
          <div className="planner-empty-icon"><Icon name="calendar" size={30} /></div>
          <h2>{t('No plans yet')}</h2>
          <p className="muted">{t('Create a plan to turn your course lessons into a personal weekly schedule.')}</p>
          <button className="btn btn-primary" onClick={() => setPlanEditor({ mode: 'create' })}><Icon name="target" size={18} /> {t('Create your first plan')}</button>
        </div>
      ) : (
        <>
          <section className="planner-plan-heading card">
            <div className="planner-plan-title">
              <div className="planner-plan-icon"><Icon name="target" size={22} /></div>
              <div>
                <div className="planner-title-line"><h2>{plan.name}</h2><span className={`planner-status status-${plan.status}`}>{t(plan.status)}</span></div>
                <p className="muted small">{formatDate(plan.startDate, { month: 'short', day: 'numeric', year: 'numeric' })} — {formatDate(plan.endDate, { month: 'short', day: 'numeric', year: 'numeric' })} · {plan.minutesPerDay} {t('min/day')} · {plan.topicsPerDay} {t('topics/day')}</p>
              </div>
            </div>
            <div className="planner-management">
              {plan.status !== 'archived' && <button className="btn btn-ghost btn-sm" onClick={() => setPlanEditor({ mode: 'edit', planId: plan.id })}><Icon name="settings" size={16} /> {t('Edit plan')}</button>}
              {plan.status !== 'archived' && (
                <button className="btn btn-ghost btn-sm" onClick={() => runPlanAction(plan.status === 'paused' ? 'resume' : 'pause')}>
                  <Icon name={plan.status === 'paused' ? 'play' : 'clock'} size={16} /> {t(plan.status === 'paused' ? 'Resume Plan' : 'Pause Plan')}
                </button>
              )}
              <button className="btn btn-ghost btn-sm" onClick={() => runPlanAction('duplicate')}><Icon name="copy" size={16} /> {t('Duplicate Plan')}</button>
              {plan.status !== 'archived' && <button className="btn btn-ghost btn-sm" onClick={() => runPlanAction('archive')}><Icon name="layers" size={16} /> {t('Archive Plan')}</button>}
              <button className="btn btn-ghost btn-sm" onClick={() => runPlanAction('restart')}><Icon name="refresh" size={16} /> {t('Restart Plan')}</button>
              <button className="btn btn-ghost btn-sm planner-delete-plan" onClick={() => runPlanAction('delete')}><Icon name="close" size={16} /> {t('Delete plan')}</button>
            </div>
          </section>

          <section className="planner-stat-grid" aria-label={t('Plan statistics')}>
            <PlannerStat icon="chart" label={t('Plan completion')} value={`${completion}%`} detail={t('{done} of {total} tasks', { done: completedTasks, total: tasks.length })} />
            <PlannerStat icon="check" label={t('Completed lessons')} value={completedLessons} detail={t('across this plan')} />
            <PlannerStat icon="layers" label={t('Tasks remaining')} value={remainingTasks} detail={t('planned topics')} />
            <PlannerStat icon="clock" label={t('Study time')} value={formatDuration(trackedMinutes, t)} detail={t('logged from completed tasks')} />
            <PlannerStat icon="flame" label={t('Study streak')} value={streak} detail={t('days in a row')} />
          </section>

          <section className="card planner-course-progress">
            <div className="planner-section-heading"><div><span className="planner-eyebrow">{t('REAL-TIME OVERVIEW')}</span><h2>{t('Progress by direction')}</h2></div><span className="planner-total-pill">{tasks.length} {t('scheduled topics')}</span></div>
            <div className="planner-course-bars">
              {courseProgress.map((course) => (
                <div className="planner-course-row" key={course.id}>
                  <div className="planner-course-name"><span className={`planner-course-mark planner-course-${course.id}`}>{course.short}</span><strong>{t(course.name)}</strong><span className="muted small">{course.done}/{course.total}</span><b>{course.percent}%</b></div>
                  <div className="planner-progress-track"><span className={`planner-progress-fill planner-fill-${course.id}`} style={{ width: `${course.percent}%` }} /></div>
                </div>
              ))}
            </div>
          </section>

          <section className="card planner-calendar">
            <div className="planner-calendar-top">
              <div className="planner-section-heading"><div><span className="planner-eyebrow">{t('YOUR SCHEDULE')}</span><h2>{t('Learning calendar')}</h2></div></div>
              <div className="planner-calendar-controls">
                <div className="planner-view-switch" role="group" aria-label={t('Calendar view')}>
                  <button className={calendarMode === 'week' ? 'active' : ''} onClick={() => setCalendarMode('week')}>{t('Week')}</button>
                  <button className={calendarMode === 'day' ? 'active' : ''} onClick={() => setCalendarMode('day')}>{t('Day')}</button>
                </div>
                <button className="icon-btn planner-arrow" aria-label={t('Previous period')} onClick={() => shiftCalendar(-1)}><Icon name="left" size={17} /></button>
                <PlannerDatePicker compact value={activeDate} onChange={(date) => date && setActiveDate(date)} language={language} label={t('Choose date')} t={t} />
                <button className="icon-btn planner-arrow" aria-label={t('Next period')} onClick={() => shiftCalendar(1)}><Icon name="right" size={17} /></button>
                <button className="btn btn-ghost btn-sm planner-today" onClick={() => setActiveDate(dayKey())}>{t('Today')}</button>
              </div>
            </div>

            {plan.status === 'paused' && <div className="planner-paused-banner"><Icon name="clock" size={17} /> {t('This plan is paused. Resume it to edit or complete scheduled tasks.')}</div>}
            {plan.status === 'archived' && <div className="planner-paused-banner"><Icon name="layers" size={17} /> {t('This plan is archived and read-only. Duplicate it to start again.')}</div>}

            <div className={`planner-calendar-grid ${calendarMode === 'day' ? 'day-view' : ''}`}>
              {dates.map((date) => {
                const dayTasks = tasks.filter((task) => task.dueDate === date).sort((a, b) => a.title.localeCompare(b.title));
                const isToday = date === dayKey();
                return (
                  <div key={date} className={`planner-day ${isToday ? 'is-today' : ''} ${date === activeDate ? 'is-selected' : ''}`} onDragOver={(event) => event.preventDefault()} onDrop={() => handleDrop(date)} onClick={() => setActiveDate(date)}>
                    <div className="planner-day-head">
                      <span>{formatDate(date, { weekday: 'short' })}</span>
                      <strong>{formatDate(date, { day: 'numeric' })}</strong>
                      {isToday && <small>{t('Today')}</small>}
                    </div>
                    <div className="planner-day-tasks">
                      {dayTasks.map((task) => (
                        <PlannerTask
                          key={task.id}
                          task={task}
                          isCompleted={isTaskCompleted(task, progress.completedLessons)}
                          planStatus={plan.status}
                          minuteValue={minuteDrafts[task.id] ?? (task.minutesSpent || task.durationMinutes)}
                          onMinuteChange={(value) => setMinuteDrafts((current) => ({ ...current, [task.id]: value }))}
                          onComplete={() => completeTask(task)}
                          onEdit={() => setTaskEditor({ taskId: task.id, initial: task })}
                          onDelete={() => updatePlan(plan.id, (current) => ({ ...current, tasks: current.tasks.filter((item) => item.id !== task.id) }))}
                          onMove={(value) => moveTask(task.id, value)}
                          onDragStart={() => setDraggedTaskId(task.id)}
                          t={t}
                          language={language}
                        />
                      ))}
                      {!dayTasks.length && <div className="planner-day-empty">{t('Drop a task here or add a new one')}</div>}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="planner-calendar-footer">
              <div className="planner-legend"><span><i className="legend-planned" />{t('Planned')}</span><span><i className="legend-done" />{t('Completed')}</span><span><i className="legend-overdue" />{t('Overdue')}</span></div>
              <button className="btn btn-primary" disabled={plan.status !== 'active'} onClick={() => setTaskEditor({ initial: { dueDate: activeDate, courseId: plan.tracks[0] || 'html' } })}><Icon name="target" size={17} /> {t('Add Task')}</button>
            </div>
          </section>
        </>
      )}

      {planEditor && (
        <PlanForm
          key={`${planEditor.mode}-${planEditor.planId || 'new'}`}
          mode={planEditor.mode}
          initial={planEditor.mode === 'edit' ? plan : null}
          onClose={() => setPlanEditor(null)}
          onSave={planEditor.mode === 'create' ? handleCreatePlan : handleUpdatePlan}
          t={t}
          language={language}
        />
      )}
      {taskEditor && plan && (
        <TaskForm
          key={taskEditor.taskId || 'new-task'}
          initial={taskEditor.initial}
          tracks={plan.tracks}
          onClose={() => setTaskEditor(null)}
          onSave={handleSaveTask}
          t={t}
          language={language}
        />
      )}
      {confirmAction && (
        <ConfirmDialog
          action={confirmAction}
          onCancel={() => setConfirmAction(null)}
          onConfirm={confirmPlanAction}
          t={t}
        />
      )}
    </div>
  );
}

function PlannerStat({ icon, label, value, detail }) {
  return (
    <div className="card planner-stat">
      <span className="planner-stat-icon"><Icon name={icon} size={19} /></span>
      <div className="planner-stat-copy"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>
    </div>
  );
}

function PlannerTask({ task, isCompleted, planStatus, minuteValue, onMinuteChange, onComplete, onEdit, onDelete, onMove, onDragStart, t, language }) {
  const overdue = !isCompleted && task.dueDate < dayKey();
  const isLocked = planStatus !== 'active';
  const taskStatus = isCompleted ? 'Completed' : overdue ? 'Overdue' : 'Planned';
  const course = COURSES.find((item) => item.id === task.courseId);
  return (
    <article
      className={`planner-task course-${task.courseId} ${isCompleted ? 'is-completed' : ''} ${overdue ? 'is-overdue' : ''}`}
      draggable={!isLocked && !isCompleted}
      onDragStart={onDragStart}
    >
      <div className="planner-task-top">
        <span className={`planner-task-course course-${task.courseId}`}>
          <span className="planner-task-course-code">{course?.short || task.courseId.toUpperCase()}</span>
          <span className="planner-task-course-name">{t(course?.name || task.courseId)}</span>
        </span>
        <div className="planner-task-badges">
          <span className={`planner-task-status task-status-${taskStatus.toLowerCase()}`}>{t(taskStatus)}</span>
          <span className={`planner-priority priority-${task.priority}`}>{t(task.priority)}</span>
        </div>
      </div>
      <h3>{task.lessonId ? <a href={`#/courses/${task.lessonId}`} onClick={(event) => event.stopPropagation()}>{task.title}</a> : task.title}</h3>
      {task.description && <p>{task.description}</p>}
      {task.lessonId && <a className="planner-open-lesson" href={`#/courses/${task.lessonId}`}><Icon name="book" size={13} /> {t('Open lesson')}</a>}
      <div className="planner-task-meta">
        <div><span>{t('Due')}</span><PlannerDatePicker compact shortDate value={task.dueDate} onChange={onMove} language={language} label={t('Due date')} t={t} disabled={isLocked || isCompleted} /></div>
        <label>{t('Minutes')} <input type="number" min="1" max="1440" value={minuteValue} onChange={(event) => onMinuteChange(event.target.value)} disabled={isLocked || isCompleted} /></label>
      </div>
      <div className="planner-task-actions">
        {isCompleted
          ? <span className="planner-task-done"><Icon name="check" size={14} /> {t('Completed')}</span>
          : <button className="btn btn-primary btn-xs" disabled={isLocked} onClick={onComplete}><Icon name="check" size={14} /> {t('Complete')}</button>}
        <button className="icon-btn planner-task-action" aria-label={t('Edit Task')} disabled={isLocked} onClick={onEdit}><Icon name="settings" size={15} /></button>
        <button className="icon-btn planner-task-action planner-task-delete" aria-label={t('Delete')} disabled={isLocked} onClick={onDelete}><Icon name="close" size={15} /></button>
      </div>
    </article>
  );
}

function PlanForm({ mode, initial, onClose, onSave, t, language }) {
  const [name, setName] = useState(initial?.name || '');
  const [tracks, setTracks] = useState(initial?.tracks || ['html', 'css', 'js']);
  const [startDate, setStartDate] = useState(initial?.startDate || dayKey());
  const [endDate, setEndDate] = useState(initial?.endDate || shiftDate(dayKey(), 30));
  const [studyDays, setStudyDays] = useState(initial?.studyDays || [1, 3, 5]);
  const [minutesPerDay, setMinutesPerDay] = useState(initial?.minutesPerDay || 45);
  const [topicsPerDay, setTopicsPerDay] = useState(initial?.topicsPerDay || 2);
  const [error, setError] = useState('');
  const toggle = (list, value) => list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

  const submit = (event) => {
    event.preventDefault();
    if (!name.trim()) return setError(t('Enter a name for your plan.'));
    if (!tracks.length || !studyDays.length) return setError(t('Choose at least one direction and one study day.'));
    if (!startDate || !endDate || endDate < startDate) return setError(t('End date must be on or after start date.'));
    const minutes = Number(minutesPerDay);
    const topics = Number(topicsPerDay);
    if (!Number.isInteger(minutes) || minutes < 5 || minutes > 720 || !Number.isInteger(topics) || topics < 1 || topics > 12) {
      return setError(t('Enter a valid daily duration and topic count.'));
    }
    const result = onSave({ name: name.trim(), tracks, startDate, endDate, studyDays, minutesPerDay: minutes, topicsPerDay: topics });
    if (result) setError(result);
  };

  return (
    <div className="planner-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="planner-modal card" role="dialog" aria-modal="true" aria-labelledby="planner-plan-form-title" onSubmit={submit}>
        <div className="planner-modal-head"><div><span className="planner-eyebrow">{t(mode === 'create' ? 'NEW LEARNING PLAN' : 'PLAN SETTINGS')}</span><h2 id="planner-plan-form-title">{t(mode === 'create' ? 'Create plan' : 'Edit plan')}</h2></div><button type="button" className="icon-btn" aria-label={t('Close')} onClick={onClose}><Icon name="close" /></button></div>
        <label className="planner-field">{t('Plan name')}<input className="input" autoFocus maxLength="80" value={name} onChange={(event) => setName(event.target.value)} placeholder={t('Example: Frontend fundamentals')} /></label>
        <fieldset className="planner-fieldset"><legend>{t('Directions')}</legend><div className="planner-check-grid">{TRACKS.map((id) => <label key={id} className={`planner-check-card ${tracks.includes(id) ? 'selected' : ''}`}><input type="checkbox" checked={tracks.includes(id)} onChange={() => setTracks((items) => toggle(items, id))} /><span className={`planner-course-mark planner-course-${id}`}>{id.toUpperCase()}</span><strong>{t(COURSES.find((course) => course.id === id).name)}</strong></label>)}</div></fieldset>
        <div className="planner-form-grid">
          <div className="planner-field"><span>{t('Start date')}</span><PlannerDatePicker value={startDate} onChange={setStartDate} language={language} label={t('Start date')} t={t} /></div>
          <div className="planner-field"><span>{t('End date')}</span><PlannerDatePicker value={endDate} onChange={setEndDate} min={startDate} language={language} label={t('End date')} t={t} /></div>
          <label className="planner-field">{t('Daily study time (minutes)')}<input className="input" type="number" min="5" max="720" value={minutesPerDay} onChange={(event) => setMinutesPerDay(event.target.value)} /></label>
          <label className="planner-field">{t('Topics per day')}<input className="input" type="number" min="1" max="12" value={topicsPerDay} onChange={(event) => setTopicsPerDay(event.target.value)} /></label>
        </div>
        <fieldset className="planner-fieldset"><legend>{t('Study days')}</legend><div className="planner-weekday-picker">{WEEKDAYS.map(([day, value]) => <label key={day} className={studyDays.includes(value) ? 'selected' : ''}><input type="checkbox" checked={studyDays.includes(value)} onChange={() => setStudyDays((items) => toggle(items, value))} />{t(day)}</label>)}</div></fieldset>
        {mode === 'edit' && <p className="planner-form-hint">{t('Changing these settings will not remove or reschedule existing tasks.')}</p>}
        {error && <p className="planner-form-error" role="alert">{error}</p>}
        <div className="planner-modal-actions"><button type="button" className="btn btn-ghost" onClick={onClose}>{t('Cancel')}</button><button type="submit" className="btn btn-primary">{t(mode === 'create' ? 'Create learning plan' : 'Save changes')}</button></div>
      </form>
    </div>
  );
}

function TaskForm({ initial, tracks, onClose, onSave, t, language }) {
  const [title, setTitle] = useState(initial?.title || '');
  const [courseId, setCourseId] = useState(initial?.courseId || tracks[0] || 'html');
  const [description, setDescription] = useState(initial?.description || '');
  const [dueDate, setDueDate] = useState(initial?.dueDate || dayKey());
  const [priority, setPriority] = useState(initial?.priority || 'medium');
  const [durationMinutes, setDurationMinutes] = useState(initial?.durationMinutes || 25);
  const [lessonId, setLessonId] = useState(initial?.lessonId || '');
  const [error, setError] = useState('');
  const lessons = ALL_LESSONS.filter((lesson) => tracks.includes(lesson.courseId));

  const chooseLesson = (id) => {
    setLessonId(id);
    const lesson = findLesson(id);
    if (!lesson) return;
    setTitle(lesson.title);
    setCourseId(lesson.courseId);
    setDescription(lesson.body);
    setDurationMinutes(lesson.minutes);
    setPriority(lesson.level === 'Advanced' ? 'high' : 'medium');
  };

  const submit = (event) => {
    event.preventDefault();
    if (!title.trim()) return setError(t('Enter a task title.'));
    const duration = Number(durationMinutes);
    if (!dueDate || !Number.isInteger(duration) || duration < 1 || duration > 1440) return setError(t('Choose a due date and a duration of at least one minute.'));
    onSave({ title: title.trim(), courseId, description: description.trim(), dueDate, priority, durationMinutes: duration, lessonId: lessonId || null });
  };

  return (
    <div className="planner-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="planner-modal card" role="dialog" aria-modal="true" aria-labelledby="planner-task-form-title" onSubmit={submit}>
        <div className="planner-modal-head"><div><span className="planner-eyebrow">{t('TASK DETAILS')}</span><h2 id="planner-task-form-title">{t(initial?.id ? 'Edit Task' : 'Add Task')}</h2></div><button type="button" className="icon-btn" aria-label={t('Close')} onClick={onClose}><Icon name="close" /></button></div>
        <label className="planner-field">{t('Related lesson (optional)')}<select className="input" value={lessonId} onChange={(event) => chooseLesson(event.target.value)}><option value="">{t('Create a custom task')}</option>{lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{t(COURSES.find((course) => course.id === lesson.courseId)?.name)} · {t(lesson.title)}</option>)}</select></label>
        <label className="planner-field">{t('Task title')}<input className="input" maxLength="120" value={title} onChange={(event) => setTitle(event.target.value)} /></label>
        <div className="planner-form-grid">
          <label className="planner-field">{t('Direction')}<select className="input" value={courseId} onChange={(event) => { setCourseId(event.target.value); setLessonId(''); }}><option value="html">HTML</option><option value="css">CSS</option><option value="js">JavaScript</option></select></label>
          <div className="planner-field"><span>{t('Due date')}</span><PlannerDatePicker value={dueDate} onChange={setDueDate} language={language} label={t('Due date')} t={t} /></div>
          <label className="planner-field">{t('Priority')}<select className="input" value={priority} onChange={(event) => setPriority(event.target.value)}>{['low', 'medium', 'high'].map((value) => <option key={value} value={value}>{t(value)}</option>)}</select></label>
          <label className="planner-field">{t('Estimated minutes')}<input className="input" type="number" min="1" max="1440" value={durationMinutes} onChange={(event) => setDurationMinutes(event.target.value)} /></label>
        </div>
        <label className="planner-field">{t('Description & notes')}<textarea className="input planner-notes" rows="4" maxLength="1000" value={description} onChange={(event) => setDescription(event.target.value)} placeholder={t('Add a short description or personal note.')} /></label>
        {error && <p className="planner-form-error" role="alert">{error}</p>}
        <div className="planner-modal-actions"><button type="button" className="btn btn-ghost" onClick={onClose}>{t('Cancel')}</button><button type="submit" className="btn btn-primary">{t('Save task')}</button></div>
      </form>
    </div>
  );
}

function ConfirmDialog({ action, onCancel, onConfirm, t }) {
  const isDelete = action === 'delete';
  return (
    <div className="planner-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onCancel()}>
      <div className="planner-modal planner-confirm-modal card" role="alertdialog" aria-modal="true" aria-labelledby="planner-confirm-title">
        <div className="planner-empty-icon"><Icon name={isDelete ? 'close' : 'refresh'} size={25} /></div>
        <h2 id="planner-confirm-title">{t(isDelete ? 'Delete this plan?' : 'Restart this plan?')}</h2>
        <p className="muted">{t(isDelete ? 'This will permanently remove this plan and its tasks from this browser.' : 'This resets task completion and moves the schedule to start today. Lesson XP already earned will not be repeated.')}</p>
        <div className="planner-modal-actions"><button className="btn btn-ghost" onClick={onCancel}>{t('Cancel')}</button><button className={`btn ${isDelete ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>{t(isDelete ? 'Delete plan' : 'Restart Plan')}</button></div>
      </div>
    </div>
  );
}

function formatDuration(minutes, t) {
  if (!minutes) return `0 ${t('min')}`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} ${t('min')}`;
  return rest ? `${hours} ${t('hr')} ${rest} ${t('min')}` : `${hours} ${t('hr')}`;
}
