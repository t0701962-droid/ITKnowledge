import { useEffect, useState } from 'react';
import { getLessonStatus, useProgress } from '../store/ProgressContext.jsx';
import Icon from '../components/Icon.jsx';
import TopicReference from '../components/TopicReference.jsx';
import { Bar, LangBadge } from '../components/Widgets.jsx';
import { ALL_LESSONS, COURSES, courseOf, findLesson } from '../data/courses.js';
import { XP } from '../data/rewards.js';
import { useI18n } from '../i18n.js';

export default function Courses({ param }) {
  if (param && findLesson(param)) return <Lesson lesson={findLesson(param)} />;
  return <CourseList />;
}

function CourseList() {
  const { state, stats } = useProgress();
  const { t } = useI18n();
  return (
    <div className="page">
      <div className="page-head">
        <h1>{t('Courses')}</h1>
        <p className="muted">{t('Complete a lesson to earn +{xp} XP. Your progress is saved automatically.', { xp: XP.LESSON })}</p>
      </div>
      <div className="course-grid">
        {COURSES.map((c) => {
          const pc = stats.perCourse.find((p) => p.id === c.id);
          return (
            <div key={c.id} className={`card course ${c.id !== 'html' ? 'course-unlocked' : ''}`}>
              <div className="course-head">
                <LangBadge id={c.id} size={46} />
                <div className="course-title">
                  <h3>{t(c.name)}</h3>
                  <span className="muted small">{pc.done} / {pc.total} {t('lessons')} · {Math.round(pc.pct)}%</span>
                </div>
                {c.id !== 'html' && (
                  <span className="course-access-badge unlocked">
                    <Icon name="check" size={14} />
                    {t('UNLOCKED')}
                  </span>
                )}
              </div>
              <p className="muted">{t(c.description)}</p>
              <Bar pct={pc.pct} color="var(--button-background)" />
              <ol className="lesson-list">
                  {c.lessons.map((l, i) => {
                    const done = !!state.completedLessons[l.id];
                    const status = getLessonStatus(l.id, state);
                    return (
                      <li key={l.id}>
                        <a href={`#/courses/${l.id}`} aria-label={`${t(l.title)}: ${t(status)}`} className={`${done && status === 'Completed' ? 'done' : ''} lesson-${status.toLowerCase().replace(' ', '-')}`}>
                          <span className="l-num">{status === 'Completed' ? <Icon name="check" size={16} /> : status === 'Locked' ? <Icon name="lock" size={14} /> : i + 1}</span>
                          <span className="l-title">{t(l.title)}</span>
                          <span className="l-meta">
                            <span>{l.minutes} {t('min')}</span>
                            <span className={`l-level level-${l.level.toLowerCase()}`}>{t(l.level)}</span>
                            <span className={`l-status status-${status.toLowerCase().replace(' ', '-')}`}>{t(status)}</span>
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ol>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Lesson({ lesson }) {
  const { state, startLesson, completeLesson } = useProgress();
  const { t } = useI18n();
  const [answer, setAnswer] = useState(null);
  const [checked, setChecked] = useState(false);
  const [draft, setDraft] = useState(lesson.exercise.starter);
  const course = courseOf(lesson.courseId);
  const idx = ALL_LESSONS.findIndex((l) => l.id === lesson.id);
  const prev = ALL_LESSONS[idx - 1];
  const next = ALL_LESSONS[idx + 1];
  const done = !!state.completedLessons[lesson.id];
  const pos = course.lessons.findIndex((l) => l.id === lesson.id) + 1;

  useEffect(() => {
    startLesson(lesson);
  }, [lesson, startLesson]);

  return (
    <div className="page lesson-page">
      <a href="#/courses" className="back"><Icon name="left" size={18} /> {t('All courses')}</a>
      <div className="card lesson">
        <div className="lesson-head">
          <LangBadge id={course.id} size={44} />
          <div>
            <span className="muted small">{t(course.name)} · {t('Lesson {n} of {total}', { n: pos, total: course.lessons.length })} · {lesson.minutes} {t('min')} · {t(lesson.level)}</span>
            <h1>{t(lesson.title)}</h1>
          </div>
          {done && <span className="done-chip"><Icon name="check" size={16} /> {t('Completed')}</span>}
        </div>
        <p className="lesson-body">{t(lesson.body)}</p>
        <section className="lesson-section">
          <h2>{t('Why use it?')}</h2>
          <p>{t(lesson.purpose)}</p>
        </section>
        <section className="lesson-section">
          <h2>{t('How it works')}</h2>
          <p>{t(lesson.how)}</p>
        </section>
        <section className="lesson-section">
          <h2>{t('Syntax')}</h2>
          <div className="code-block">
            <div className="code-top">{t('Common syntax')}</div>
            <pre><code>{lesson.syntax}</code></pre>
          </div>
        </section>
        <div className="code-block">
          <div className="code-top"><span className="dots"><i /><i /><i /></span> {t('Practical example')} · {course.id === 'js' ? 'js' : course.id}</div>
          <pre><code>{lesson.code}</code></pre>
        </div>
        <section className="lesson-section">
          <h2>{t('How the example works')}</h2>
          <div className="lesson-breakdown">
            {lesson.breakdown.map((part, index) => (
              <article key={`${part.part}-${index}`}>
                <code>{part.part}</code>
                <p>{t(part.explanation)}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="lesson-section">
          <h2>{t('Practical use')}</h2>
          <p>{t(lesson.practical)}</p>
        </section>
        <section className="lesson-section lesson-mistakes">
          <h2>{t('Common mistakes')}</h2>
          <p>{t(lesson.mistakes)}</p>
        </section>
        <section className="lesson-section lesson-exercise">
          <h2>{t('Practice task')}</h2>
          <p>{t(lesson.exercise.task)}</p>
          <label htmlFor={`exercise-${lesson.id}`}>{t('Your code')}</label>
          <textarea
            id={`exercise-${lesson.id}`}
            className="lesson-exercise-editor"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            spellCheck="false"
          />
          <details className="lesson-solution">
            <summary>{t('Show sample solution')}</summary>
            <pre><code>{lesson.exercise.solution}</code></pre>
          </details>
        </section>
        <section className="lesson-section lesson-knowledge-check">
          <h2>{t('Quick knowledge check')}</h2>
          <p>{t(lesson.quiz.question)}</p>
          <div className="lesson-choices">
            {lesson.quiz.options.map((option, index) => {
              const isCorrect = checked && index === lesson.quiz.answer;
              const isWrong = checked && answer === index && index !== lesson.quiz.answer;
              return (
                <button
                  type="button"
                  key={option}
                  className={`lesson-choice ${answer === index ? 'selected' : ''} ${isCorrect ? 'correct' : ''} ${isWrong ? 'wrong' : ''}`}
                  aria-pressed={answer === index}
                  onClick={() => { setAnswer(index); setChecked(false); }}
                >
                  <span className="lesson-choice-marker">{String.fromCharCode(65 + index)}</span>
                  <span>{t(option)}</span>
                </button>
              );
            })}
          </div>
          <button className="btn btn-primary btn-sm lesson-check-answer" type="button" disabled={answer === null} onClick={() => setChecked(true)}>
            {t('Check answer')}
          </button>
          {checked && (
            <p className={`lesson-feedback ${answer === lesson.quiz.answer ? 'correct' : 'wrong'}`} role="status">
              <Icon name={answer === lesson.quiz.answer ? 'check' : 'refresh'} size={17} />
              {answer === lesson.quiz.answer ? t('Correct!') : t('Try again')}: {t(lesson.quiz.explanation)}
            </p>
          )}
        </section>
        <div className="lesson-actions">
          {done ? (
            <>
              <span className="muted">{t('XP for this lesson has been earned. Review any time!')}</span>
              {next ? (
                <a href={`#/courses/${next.id}`} className="btn btn-primary btn-lg" style={{ paddingInline: '36px', marginLeft: '24px' }}>
                  {t('Next!')} <Icon name="right" size={18} />
                </a>
              ) : !next ? (
                <a href="#/courses" className="btn btn-ghost btn-lg" style={{ marginLeft: '24px' }}>
                  <Icon name="book" size={18} /> {t('All courses')}
                </a>
              ) : null}
            </>
          ) : (
            <button className="btn btn-primary btn-lg" disabled={!checked || answer !== lesson.quiz.answer} onClick={() => completeLesson(lesson, answer)}>
              <Icon name="check" size={18} /> {t('Complete lesson · +{xp} XP', { xp: XP.LESSON })}
            </button>
          )}
        </div>
        <TopicReference courseId={course.id} />
      </div>
      <div className="lesson-nav">
        {prev ? <a href={`#/courses/${prev.id}`} className="btn btn-ghost"><Icon name="left" size={17} /> {t(prev.title)}</a> : <span />}
      </div>
    </div>
  );
}
