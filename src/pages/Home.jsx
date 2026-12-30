import { useProgress } from '../store/ProgressContext.jsx';
import Icon from '../components/Icon.jsx';
import { AnimatedNumber, Bar, ProgressRing, StatCard } from '../components/Widgets.jsx';
import { XP } from '../data/rewards.js';
import { useI18n } from '../i18n.js';
import Footer from '../components/Footer.jsx';

export default function Home() {
  const { stats } = useProgress();
  const { t } = useI18n();
  const lv = stats.level;
  return (
    <div className="page home" id="home">
      <section className="hero">
        <div className="hero-copy">
          <span className="badge"><Icon name="sparkles" size={15} /> {t('Interactive Coding School for Beginners')}</span>
          <h1>{t('Master Programming.')}<br /><span className="grad-text">{t('Build Your Future.')}</span></h1>
          <p className="lead">{t('Your journey into web development starts here. Learn HTML, CSS, and JavaScript through structured lessons, interactive quizzes, and practical exercises.')}</p>
          <div className="hero-actions">
            <a href="#/courses" className="btn btn-primary btn-lg"><Icon name="play" size={17} /> {t('Start Learning')} <Icon name="right" size={18} /></a>
            <a href="#/quizzes" className="btn btn-ghost btn-lg"><Icon name="quiz" size={19} /> {t('Test Your Knowledge')}</a>
          </div>
        </div>

        <div className="hero-visual">
          <span className="float-chip chip-a"><Icon name="code" size={20} /></span>
          <span className="float-chip chip-b">{'{ }'}</span>
          <div className="preview card glass">
            <div className="preview-top"><span className="dots"><i /><i /><i /></span> {t('Your dashboard')}</div>
            <div className="preview-main">
              <div className="preview-progress">
                <ProgressRing pct={stats.overallPct} size={104} stroke={10} />
                <span>{t('{completed} of {total} lessons completed', { completed: stats.lessonsDone, total: stats.totalLessons })}</span>
              </div>
              <div className="preview-rows">
                <div className="p-row"><span>{t('Total XP')}</span><b><Icon name="bolt" size={16} className="cyan" /> <AnimatedNumber value={stats.xp} /></b></div>
                <div className="p-row"><span>{t('Streak')}</span><b><Icon name="flame" size={16} className="orange" /> <AnimatedNumber value={stats.streak} /> {t(stats.streak === 1 ? 'day' : 'days')}</b></div>
                <div className="p-row"><span>{t('Lessons')}</span><b><Icon name="check" size={16} className="cyan" /> {stats.lessonsDone}/{stats.totalLessons}</b></div>
              </div>
            </div>
            <div className="preview-bars">
              {stats.perCourse.map((c) => (
                <div className="pb" key={c.id}>
                  <span>{c.short}</span><Bar pct={c.pct} /><em>{Math.round(c.pct)}%</em>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card level-card">
          <div className="lc-top">
            <span className="lc-crown"><Icon name="crown" size={30} /></span>
            <div>            <h3>{t('Level')} {lv.level}</h3><span className="cyan">{t(lv.name)}</span></div>
          </div>
          <Bar pct={lv.pct} />
          <div className="lc-xp">{lv.next ? <><b>{stats.xp.toLocaleString()}</b> / {lv.next.min.toLocaleString()} XP</> : <b>{t('Max level')}</b>}</div>
          <div className="lc-reward"><Icon name="star" size={22} /> <div><b>+{XP.CORRECT_ANSWER} XP</b><span>{t('for every correct answer!')}</span></div></div>
        </div>
      </section>

      <section className="stats-row">
        <StatCard icon="trophy" value={stats.xp} label={t('Total XP')} hint={stats.xpToday ? `+${stats.xpToday} ${t('today')}` : null} />
        <StatCard icon="book" value={stats.lessonsDone} label={t('Lessons completed')} hint={stats.lessonsToday ? `+${stats.lessonsToday} ${t('today')}` : null} />
        <StatCard icon="clock" value={stats.hours} decimals={1} suffix=" h" label={t('Learning time')} />
        <StatCard icon="flame" value={stats.streak} suffix={stats.streak === 1 ? ` ${t('day')}` : ` ${t('days')}`} label={t('Current streak')} accent="orange" />
      </section>

      <section className="features">
        {[
          { icon: 'book', title: 'Structured lessons', text: '30 bite-sized lessons across HTML, CSS and JavaScript.', href: '#/courses', xp: t('+{xp} XP each', { xp: XP.LESSON }) },
          { icon: 'quiz', title: 'Interactive quizzes', text: 'Instant feedback with explanations for every answer.', href: '#/quizzes', xp: t('+{xp} XP per answer', { xp: XP.CORRECT_ANSWER }) },
          { icon: 'code', title: 'Coding challenges', text: 'Write real code that is checked right in your browser.', href: '#/practice', xp: t('+{xp} XP each', { xp: XP.CHALLENGE }) },
          { icon: 'route', title: 'Learning paths', text: 'Follow a guided path and earn a big completion bonus.', href: '#/path', xp: t('+{xp} XP bonus', { xp: XP.PATH }) },
        ].map((f) => (
          <a key={f.title} href={f.href} className="card feature">
            <span className="feature-icon"><Icon name={f.icon} size={24} /></span>
            <h4>{t(f.title)}</h4>
            <p className="muted">{t(f.text)}</p>
            <span className="xp-tag">{f.xp}</span>
          </a>
        ))}
      </section>

      <Footer />
    </div>
  );
}
