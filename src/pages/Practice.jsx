import { useEffect, useRef, useState } from 'react';
import { useProgress, dayKey } from '../store/ProgressContext.jsx';
import Icon from '../components/Icon.jsx';
import { LangBadge } from '../components/Widgets.jsx';
import { CHALLENGES, GAME, GAME_BANK } from '../data/practice.js';
import { CHALLENGE_HINTS } from '../data/challengeHints.js';
import { XP } from '../data/rewards.js';
import { useI18n } from '../i18n.js';

export default function Practice() {
  const { t } = useI18n();
  const [tab, setTab] = useState('challenges');
  return (
    <div className="page">
      <div className="page-head row-between">
        <div>
          <h1>{t('Practice & Games')}</h1>
          <p className="muted">{t('Coding challenges pay +{xp} XP once each. Winning {game} pays +{bonus} XP once per day.', { xp: XP.CHALLENGE, game: t(GAME.title), bonus: XP.GAME_WIN })}</p>
        </div>
        <div className="seg">
          <button className={tab === 'challenges' ? 'active' : ''} onClick={() => setTab('challenges')}>{t('Challenges')}</button>
          <button className={tab === 'game' ? 'active' : ''} onClick={() => setTab('game')}>{t(GAME.title)}</button>
        </div>
      </div>
      {tab === 'challenges' ? <Challenges /> : <Game />}
    </div>
  );
}

function Challenges() {
  const { state, completeChallenge } = useProgress();
  const { t } = useI18n();
  const [activeId, setActiveId] = useState(CHALLENGES[0].id);
  const ch = CHALLENGES.find((c) => c.id === activeId);
  const [code, setCode] = useState(ch.starter);
  const [res, setRes] = useState(null);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => { setCode(ch.starter); setRes(null); setShowHint(false); }, [ch]);

  const run = () => {
    let r;
    try { r = ch.check(code); } catch (e) { r = { ok: false, message: `Error: ${e.message}` }; }
    if (r.ok) r.xp = completeChallenge(ch);
    setRes(r);
  };

  const onKey = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const t = e.target; const s = t.selectionStart;
      const v = code.slice(0, s) + '  ' + code.slice(t.selectionEnd);
      setCode(v);
      requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = s + 2; });
    }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) run();
  };

  return (
    <div className="practice">
      <div className="card ch-list">
        {CHALLENGES.map((c) => (
          <button key={c.id} className={`ch-item ${c.id === activeId ? 'active' : ''}`} onClick={() => setActiveId(c.id)}>
            <LangBadge id={c.courseId} size={32} />
            <span>{t(c.title)}</span>
            {state.challenges[c.id] ? <Icon name="check" size={18} className="cyan" /> : <span className="xp-tag">+{XP.CHALLENGE}</span>}
          </button>
        ))}
      </div>
      <div className="card ch-editor">
        <h3>{t(ch.title)}</h3>
        <p className="muted">{t(ch.task)}</p>
        <div className="practice-hint">
            <button type="button" className="practice-hint-button" aria-expanded={showHint} onClick={() => setShowHint((shown) => !shown)}>
              <Icon name="sparkles" size={16} /> {t(showHint ? 'Hide learning hint' : 'Show learning hint')}
            </button>
            {showHint && <p role="status">{t(CHALLENGE_HINTS[ch.id])}</p>}
        </div>
        <div className="code-block editor">
          <div className="code-top"><span className="dots"><i /><i /><i /></span> solution.{ch.courseId}</div>
          <textarea value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={onKey} spellCheck="false" aria-label={t('Code editor')} />
        </div>
        <div className="row-between wrap gap">
          <span className="muted small">{t('Tip: Ctrl/⌘ + Enter to run')}</span>
          <div className="row gap">
            <button className="btn btn-ghost" onClick={() => { setCode(ch.starter); setRes(null); }}><Icon name="refresh" size={16} /> {t('Reset')}</button>
            <button className="btn btn-primary" onClick={run}><Icon name="play" size={16} /> {t('Run & check')}</button>
          </div>
        </div>
        {res && (
          <div className={`feedback ${res.ok ? 'ok' : 'bad'}`}>
            <div className="fb-title">
              <Icon name={res.ok ? 'check' : 'close'} size={18} /> {t(res.ok ? 'Challenge passed!' : 'Not yet. Keep trying!')}
              {res.ok && (res.xp ? <span className="xp-tag">+{XP.CHALLENGE} XP</span> : <span className="xp-tag muted-tag">{t('XP already earned')}</span>)}
            </div>
            <p>{t(res.message)}</p>
          </div>
        )}
      </div>
    </div>
  );
}

const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);

function Game() {
  const { state, finishGame, isRewarded } = useProgress();
  const { t } = useI18n();
  const [phase, setPhase] = useState('intro');
  const [deck, setDeck] = useState([]);
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(GAME.seconds);
  const [flash, setFlash] = useState(null);
  const [outcome, setOutcome] = useState(null);
  const timer = useRef(null);
  const scoreRef = useRef(0);
  const rewardedToday = isRewarded(`game:${GAME.id}:${dayKey()}`);

  const end = (finalScore) => {
    clearInterval(timer.current);
    const won = finalScore >= GAME.winAt;
    const xp = finishGame(GAME, won, finalScore);
    setOutcome({ won, xp, score: finalScore });
    setPhase('done');
  };

  const start = () => {
    setDeck(shuffle(GAME_BANK).slice(0, GAME.rounds));
    setI(0); setScore(0); scoreRef.current = 0; setTime(GAME.seconds); setOutcome(null); setPhase('play');
    clearInterval(timer.current);
    timer.current = setInterval(() => setTime((t) => t - 1), 1000);
  };

  useEffect(() => { if (phase === 'play' && time <= 0) end(scoreRef.current); }, [time, phase]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => clearInterval(timer.current), []);

  const answer = (val) => {
    if (flash) return;
    const correct = deck[i][1] === val;
    if (correct) { scoreRef.current += 1; setScore(scoreRef.current); }
    setFlash(correct ? 'ok' : 'bad');
    setTimeout(() => {
      setFlash(null);
      if (i + 1 >= deck.length) end(scoreRef.current);
      else setI(i + 1);
    }, 450);
  };

  return (
    <div className="card game">
      {phase === 'intro' && (
        <div className="game-intro">
          <span className="feature-icon big"><Icon name="gamepad" size={38} /></span>
          <h2>{t(GAME.title)}</h2>
          <p className="muted">{t('Decide if {rounds} statements are true or false in {seconds} seconds. Get {winAt} or more right to win.', { rounds: GAME.rounds, seconds: GAME.seconds, winAt: GAME.winAt })}</p>
          <p className="small">{rewardedToday ? <span className="muted">{t("Today's win bonus is already earned. Play for fun, or come back tomorrow!")}</span> : <span className="cyan">{t('Win today to earn +{xp} XP', { xp: XP.GAME_WIN })}</span>}</p>
          <p className="muted small">{t('Played {played} · Won {won}', state.games)}</p>
          <button className="btn btn-primary btn-lg" onClick={start}><Icon name="play" size={17} /> {t('Start game')}</button>
        </div>
      )}
      {phase === 'play' && deck[i] && (
        <div className={`game-play ${flash || ''}`}>
          <div className="game-hud">
            <span>{t('Round {n}/{total}', { n: i + 1, total: deck.length })}</span>
            <span className={`timer ${time <= 10 ? 'low' : ''}`}><Icon name="clock" size={16} /> {time}s</span>
            <span>{t('Score {score}', { score })}</span>
          </div>
          <div className="timebar"><div style={{ width: `${(time / GAME.seconds) * 100}%` }} /></div>
          <p className="statement">{t(deck[i][0])}</p>
          <div className="tf">
            <button className="btn btn-tf true" onClick={() => answer(true)}><Icon name="check" size={20} /> {t('True')}</button>
            <button className="btn btn-tf false" onClick={() => answer(false)}><Icon name="close" size={20} /> {t('False')}</button>
          </div>
        </div>
      )}
      {phase === 'done' && outcome && (
        <div className="game-intro">
          <span className={`feature-icon big ${outcome.won ? 'gold' : ''}`}><Icon name={outcome.won ? 'trophy' : 'refresh'} size={38} /></span>
          <h2>{t(outcome.won ? 'You won!' : 'So close!')}</h2>
          <p className="result-score"><b>{outcome.score}</b> / {GAME.rounds}</p>
          {outcome.won && (outcome.xp ? <p className="cyan">{t('+{xp} XP earned!', { xp: XP.GAME_WIN })}</p> : <p className="muted">{t("Today's win bonus was already earned.")}</p>)}
          {!outcome.won && <p className="muted">{t('You need {count} correct answers to win. Try again!', { count: GAME.winAt })}</p>}
          <button className="btn btn-primary" onClick={start}><Icon name="refresh" size={17} /> {t('Play again')}</button>
        </div>
      )}
    </div>
  );
}
