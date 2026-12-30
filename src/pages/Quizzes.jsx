import { useState } from 'react';
import { useProgress } from '../store/ProgressContext.jsx';
import Icon from '../components/Icon.jsx';
import { Bar, LangBadge } from '../components/Widgets.jsx';
import { QUIZZES } from '../data/quizzes.js';
import { XP } from '../data/rewards.js';
import { useI18n } from '../i18n.js';

export default function Quizzes({ param }) {
  const quiz = QUIZZES.find((q) => q.id === param);
  if (quiz) return <QuizRunner key={quiz.id} quiz={quiz} />;
  return <QuizList />;
}

function QuizList() {
  const { state, isRewarded } = useProgress();
  const { t } = useI18n();
  return (
    <div className="page">
      <div className="page-head">
        <h1>{t('Quizzes')}</h1>
        <p className="muted">{t('Earn +{xp} XP per correct answer (once per question) and a +{bonus} XP bonus for a perfect first-try score.', { xp: XP.CORRECT_ANSWER, bonus: XP.PERFECT_QUIZ })}</p>
      </div>
      <div className="quiz-grid">
        {QUIZZES.map((q) => {
          const earned = q.questions.filter((x) => isRewarded(`answer:${x.id}`)).length;
          const best = state.quizResults[q.id];
          return (
            <div key={q.id} className={`card quiz-card ${q.courseId !== 'html' ? 'course-unlocked' : ''}`}>
              <div className="course-head">
                <LangBadge id={q.courseId} size={46} />
                <div className="course-title">
                  <h3>{t(q.title)}</h3>
                  <span className="muted small">{q.questions.length} {t('questions')}</span>
                </div>
                {q.courseId !== 'html' && (
                  <span className="course-access-badge unlocked">
                    <Icon name="check" size={14} />
                    {t('Unlocked')}
                  </span>
                )}
              </div>
              <>
                  <div className="quiz-meta">
                    <span><Icon name="bolt" size={15} className="cyan" /> {earned}/{q.questions.length} {t('answers rewarded')}</span>
                    <span><Icon name="star" size={15} className={isRewarded(`perfect:${q.id}`) ? 'gold' : 'muted'} /> {t(isRewarded(`perfect:${q.id}`) ? 'Perfect bonus earned' : 'Perfect bonus available')}</span>
                    {best && <span><Icon name="trophy" size={15} className="cyan" /> {t('Best: {score}/{total}', best)}</span>}
                  </div>
                  <Bar pct={(earned / q.questions.length) * 100} thin />
                  <a href={`#/quizzes/${q.id}`} className="btn btn-primary">{t(best ? 'Retake quiz' : 'Start quiz')} <Icon name="right" size={17} /></a>
              </>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function QuizRunner({ quiz }) {
  const { correctAnswer, finishQuiz, isRewarded } = useProgress();
  const { t } = useI18n();
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [wrong, setWrong] = useState([]); // wrong options tried on the current question
  const [firstTry, setFirstTry] = useState({}); // qid -> boolean
  const [solved, setSolved] = useState(false);
  const [gotXP, setGotXP] = useState(null);
  const [result, setResult] = useState(null);

  const q = quiz.questions[i];

  const choose = (opt) => {
    if (solved || wrong.includes(opt)) return;
    setPicked(opt);
    if (opt === q.answer) {
      setSolved(true);
      if (firstTry[q.id] === undefined) setFirstTry((f) => ({ ...f, [q.id]: true }));
      // correctAnswer returns false if this question already paid out — no duplicate XP.
      setGotXP(correctAnswer(q, quiz.title));
    } else {
      setWrong((w) => [...w, opt]);
      if (firstTry[q.id] === undefined) setFirstTry((f) => ({ ...f, [q.id]: false }));
    }
  };

  const next = () => {
    if (i + 1 < quiz.questions.length) {
      setI(i + 1); setPicked(null); setWrong([]); setSolved(false); setGotXP(null);
    } else {
      const score = quiz.questions.filter((x) => firstTry[x.id]).length;
      const bonus = finishQuiz(quiz, score, quiz.questions.length);
      setResult({ score, total: quiz.questions.length, bonus, perfect: score === quiz.questions.length });
    }
  };

  const restart = () => { setI(0); setPicked(null); setWrong([]); setFirstTry({}); setSolved(false); setGotXP(null); setResult(null); };

  if (result) {
    return (
      <div className="page quiz-page">
        <div className="card quiz-result">
          <div className={`result-icon ${result.perfect ? 'gold' : ''}`}><Icon name={result.perfect ? 'crown' : 'trophy'} size={44} /></div>
          <h1>{t(result.perfect ? 'Perfect score!' : 'Quiz complete')}</h1>
          <p className="result-score">{t('{score} / {total} correct on the first try', result)}</p>
          {result.perfect && (result.bonus
            ? <p className="cyan">{t('+{xp} XP perfect-score bonus earned!', { xp: XP.PERFECT_QUIZ })}</p>
            : <p className="muted">{t('Perfect-score bonus was already earned for this quiz.')}</p>)}
          {!result.perfect && <p className="muted">{t('Answer every question right on the first try to earn the +{xp} XP bonus.', { xp: XP.PERFECT_QUIZ })}</p>}
          <div className="hero-actions center">
            <button className="btn btn-primary" onClick={restart}><Icon name="refresh" size={17} /> {t('Try again')}</button>
            <a className="btn btn-ghost" href="#/quizzes">{t('All quizzes')}</a>
          </div>
        </div>
      </div>
    );
  }

  const already = isRewarded(`answer:${q.id}`);

  return (
    <div className="page quiz-page">
      <a href="#/quizzes" className="back"><Icon name="left" size={18} /> {t('All quizzes')}</a>
      <div className="card quiz-box">
        <div className="quiz-top">
          <span className="muted small">{t(quiz.title)} · {t('Question {n} of {total}', { n: i + 1, total: quiz.questions.length })}</span>
          {already && !solved && <span className="xp-tag muted-tag">{t('XP already earned')}</span>}
        </div>
        <Bar pct={((i + (solved ? 1 : 0)) / quiz.questions.length) * 100} thin />
        <h2 className="question">{t(q.question)}</h2>
        <div className="options">
          {q.options.map((o, idx) => {
            const isWrong = wrong.includes(idx);
            const isRight = solved && idx === q.answer;
            return (
              <button key={idx} className={`option ${isRight ? 'right' : ''} ${isWrong ? 'wrong' : ''} ${picked === idx && !isRight && !isWrong ? 'picked' : ''}`}
                onClick={() => choose(idx)} disabled={solved || isWrong}>
                <span className="opt-key">{String.fromCharCode(65 + idx)}</span>
                <code>{t(o)}</code>
                {isRight && <Icon name="check" size={18} className="opt-mark" />}
                {isWrong && <Icon name="close" size={18} className="opt-mark" />}
              </button>
            );
          })}
        </div>

        {solved && (
          <div className="feedback ok">
            <div className="fb-title"><Icon name="check" size={18} /> {t('Correct!')} {gotXP ? <span className="xp-tag">+{XP.CORRECT_ANSWER} XP</span> : <span className="xp-tag muted-tag">{t('No extra XP: already earned')}</span>}</div>
            <p>{t(q.explanation)}</p>
          </div>
        )}
        {!solved && wrong.length > 0 && (
          <div className="feedback bad">
            <div className="fb-title"><Icon name="close" size={18} /> {t('Not quite. Try again!')}</div>
            <p>{t(q.explanation)}</p>
          </div>
        )}

        <div className="quiz-actions">
          <button className="btn btn-primary" onClick={next} disabled={!solved}>
            {t(i + 1 < quiz.questions.length ? 'Next question' : 'See results')} <Icon name="right" size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}
