import { useEffect, useRef, useState } from 'react';
import { useProgress } from '../store/ProgressContext.jsx';
import Icon from './Icon.jsx';
import { AnimatedNumber, Bar, ProgressRing } from './Widgets.jsx';
import { useI18n } from '../i18n.js';
import { ThemePicker } from '../ThemeContext.jsx';
import { useAuth } from '../auth/AuthContext.jsx';

export const NAV = [
  { path: 'home', label: 'Home', icon: 'home' },
  { path: 'courses', label: 'Courses', icon: 'book' },
  { path: 'path', label: 'Learning Path', shortLabel: 'Path', icon: 'route' },
  { path: 'quizzes', label: 'Quizzes', shortLabel: 'Tests', icon: 'quiz' },
  { path: 'practice', label: 'Practice & Games', shortLabel: 'Practice', icon: 'gamepad' },
  { path: 'dashboard', label: 'Dashboard', shortLabel: 'Overview', icon: 'chart' },
  { path: 'planner', label: 'Study Planner', shortLabel: 'Planner', icon: 'calendar' },
  { path: 'settings', label: 'Settings', icon: 'settings' },
];

export const go = (path) => { window.location.hash = `#/${path}`; };

export function Logo() {
  return (
    <a href="#/home" className="logo">
      <span className="logo-mark"><img src={`${import.meta.env.BASE_URL}it-knowledge-logo.png`} alt="" aria-hidden="true" /></span>
      <span className="logo-text">IT Knowledge <b>Hub</b></span>
    </a>
  );
}

export function Header({ route }) {
  const { state, stats, xpPulse } = useProgress();
  const { t, language } = useI18n();
  const { user, isAdmin, signOut: authSignOut } = useAuth();
  const [menu, setMenu] = useState(false);
  const [accountMenu, setAccountMenu] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const menuRef = useRef(null);
  const accountMenuRef = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(false);
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target)) setAccountMenu(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  useEffect(() => { setDrawer(false); setMenu(false); setAccountMenu(false); }, [route]);
  useEffect(() => {
    if (drawer) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [drawer]);

  const initials = state.settings.name.trim().slice(0, 1).toUpperCase() || 'L';
  const signOut = () => {
    setMenu(false);
    setAccountMenu(false);
    // Sign out from Supabase (non-fatal if it fails).
    authSignOut?.().catch(() => {});
    // Clear auth-related localStorage — ProgressContext will hard-reset in-memory state
    // when onAuthStateChange fires with a null user. We also wipe the guest key so
    // a subsequent guest session starts clean.
    localStorage.removeItem('itk-visited');
    window.location.hash = '#/auth';
  };

  return (
    <>
      <header className={`header header-lang-${language}`}>
      <button className="icon-btn burger" onClick={() => setDrawer(true)} aria-label={t('Open menu')}><Icon name="menu" /></button>
      <Logo />
      <nav className="nav" aria-label={t('Main')}>
        {NAV.map((n) => (
          <a
            key={n.path}
            href={`#/${n.path}`}
            className={`nav-link ${route === n.path ? 'active' : ''}`}
            aria-label={t(n.label)}
            title={t(n.label)}
          >
            {t(n.label)}
          </a>
        ))}
      </nav>
      <div className="header-right">
        <a href="#/dashboard" className="xp-pill" key={xpPulse} title="Total XP">
          <Icon name="bolt" size={16} /> <AnimatedNumber value={state.xp} duration={700} /> <span>XP</span>
        </a>
        <div className="account-menu" ref={accountMenuRef}>
          <button className="account-menu-btn" aria-label={t('Account')} onClick={() => setAccountMenu((open) => !open)} aria-expanded={accountMenu} aria-haspopup="menu">
            <Icon name="user" size={17} /> <span>{language === 'ru' ? t('Account') : 'Account'}</span> <Icon name="chevron" size={15} />
          </button>
          {accountMenu && (
            <div className="profile-menu account-menu-dropdown" role="menu">
              <div className="account-menu-heading">
                    <strong>{t('Account access')}</strong>
                    <span className="muted small">{t('Choose how to continue')}</span>
              </div>
                  {user ? (
                    <button type="button" role="menuitem" className="account-menu-signout" onClick={signOut}><Icon name="user" size={17} /> {t('Sign out')}</button>
                  ) : (
                    <>
                      <a href="#/auth/signin" role="menuitem"><Icon name="lock" size={17} /> {t('Sign in')}</a>
                      <a href="#/auth/signup" role="menuitem"><Icon name="user" size={17} /> {t('Sign up')}</a>
                    </>
                  )}
            </div>
          )}
        </div>
        <ThemePicker compact />
        <div className="profile" ref={menuRef}>
          <button className="profile-btn" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-haspopup="menu">
            <span className="avatar">{initials}</span>
            <span className="profile-name">{state.settings.name}</span>
            <Icon name="chevron" size={16} />
          </button>
          {menu && (
            <div className="profile-menu" role="menu">
              <div className="pm-head">
                <span className="avatar lg">{initials}</span>
                <div>
                  <strong>{state.settings.name}</strong>
                  <div className="muted small">{t('Level')} {stats.level.level} · {t(stats.level.name)}</div>
                </div>
              </div>
              <Bar pct={stats.level.pct} thin />
              <div className="muted small pm-xp">{stats.level.next ? t('XP to Level {level}', { level: stats.level.next.level }) : t('Max level reached')}</div>
              <a href="#/dashboard" role="menuitem"><Icon name="chart" size={17} /> {t('Dashboard')}</a>
              <a href="#/achievements" role="menuitem"><Icon name="trophy" size={17} /> {t('Achievements')}</a>
              <a href="#/settings" role="menuitem"><Icon name="settings" size={17} /> {t('Settings')}</a>
              {isAdmin && <a href="#/admin" role="menuitem" className="pm-admin-link"><Icon name="crown" size={17} /> Admin Panel</a>}
              {user && <button type="button" className="profile-menu-signout" role="menuitem" onClick={signOut}>{t('Sign out')}</button>}
            </div>
          )}
        </div>
      </div>

      </header>
      {drawer && <div className="drawer-backdrop" onClick={() => setDrawer(false)} />}
      <aside className={`drawer ${drawer ? 'open' : ''}`} aria-hidden={!drawer}>
        <div className="drawer-head">
          <Logo />
          <button className="icon-btn" onClick={() => setDrawer(false)} aria-label={t('Close menu')}><Icon name="close" /></button>
        </div>
        <nav className="drawer-nav">
          {[...NAV, { path: 'achievements', label: 'Achievements', icon: 'trophy' }].map((item) => (
            <a key={item.path} href={`#/${item.path}`} className={route === item.path ? 'active' : ''}><Icon name={item.icon} size={19} /> {t(item.label)}</a>
          ))}
          {isAdmin && <a href="#/admin" className={route === 'admin' ? 'active admin-nav-link' : 'admin-nav-link'}><Icon name="crown" size={19} /> Admin Panel</a>}
        </nav>
        <div className="drawer-foot">
          <div className="muted small">{t('Level')} {stats.level.level} · {t(stats.level.name)}</div>
          <Bar pct={stats.level.pct} thin />
        </div>
      </aside>
    </>
  );
}

const MOBILE_PRIMARY = [
  { path: 'home', label: 'Home', icon: 'home' },
  { path: 'courses', label: 'Courses', icon: 'book' },
  { path: 'path', label: 'Learning Path', icon: 'route' },
  { path: 'practice', label: 'Practice & Games', icon: 'gamepad' },
];
const MOBILE_MORE = [
  { path: 'quizzes', label: 'Quizzes', icon: 'quiz' },
  { path: 'dashboard', label: 'Dashboard', icon: 'chart' },
  { path: 'planner', label: 'Study Planner', icon: 'calendar' },
  { path: 'settings', label: 'Settings', icon: 'settings' },
  { path: 'achievements', label: 'Achievements', icon: 'trophy' },
];

export function MobileNavigation({ route }) {
  const { t, language } = useI18n();
  const [open, setOpen] = useState(false);
  const touchStart = useRef(null);
  const moreActive = MOBILE_MORE.some((item) => item.path === route) || route === 'admin';
  const close = () => setOpen(false);
  useEffect(() => { close(); }, [route]);
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => { if (event.key === 'Escape') close(); };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const shortLabels = language === 'ru'
    ? ['Главная', 'Курсы', 'Путь', 'Практика', 'Ещё']
    : language === 'ky'
      ? ['Башкы бет', 'Курстар', 'Жол', 'Практика', 'Дагы']
      : ['Home', 'Courses', 'Path', 'Practice', 'More'];
  const items = [...MOBILE_PRIMARY, { path: 'more', label: 'More', icon: 'layers' }];

  return (
    <>
      {open && <button className="mobile-more-backdrop" aria-label={t('Close menu')} onClick={close} />}
      <section id="mobile-more-sheet" className={`mobile-more-sheet${open ? ' open' : ''}`} role="dialog" aria-modal={open ? 'true' : undefined}
        aria-label={language === 'ru' ? 'Дополнительные разделы' : language === 'ky' ? 'Кошумча бөлүмдөр' : 'More sections'} aria-hidden={!open} inert={!open}
        onTouchStart={(event) => { touchStart.current = event.touches[0]?.clientY ?? null; }}
        onTouchEnd={(event) => { const end = event.changedTouches[0]?.clientY; if (touchStart.current !== null && end - touchStart.current > 55) close(); touchStart.current = null; }}>
        <div className="mobile-sheet-handle" aria-hidden="true" />
        <div className="mobile-sheet-heading">
          <h2>{language === 'ru' ? 'Ещё разделы' : language === 'ky' ? 'Башка бөлүмдөр' : 'More sections'}</h2>
          <button className="icon-btn" onClick={close} aria-label={t('Close menu')}><Icon name="close" size={19} /></button>
        </div>
        <nav className="mobile-sheet-links" aria-label={language === 'ru' ? 'Дополнительная навигация' : 'Additional navigation'}>
          {MOBILE_MORE.map((item) => <a key={item.path} href={`#/${item.path}`} className={route === item.path ? 'active' : ''} aria-current={route === item.path ? 'page' : undefined}>
            <Icon name={item.icon} size={20} /> <span>{t(item.label)}</span>
          </a>)}
        </nav>
      </section>
      <nav className="mobile-bottom-nav" aria-label={t('Main')}>
        {items.map((item, index) => {
          const active = item.path === 'more' ? moreActive : route === item.path;
          const className = `mobile-nav-item${active ? ' active' : ''}`;
          return item.path === 'more'
            ? <button key={item.path} type="button" className={className} onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="mobile-more-sheet" aria-current={active ? 'page' : undefined}><Icon name={item.icon} size={22} /><span>{shortLabels[index]}</span></button>
            : <a key={item.path} href={`#/${item.path}`} className={className} aria-label={t(item.label)} aria-current={active ? 'page' : undefined}><Icon name={item.icon} size={22} /><span>{shortLabels[index]}</span></a>;
        })}
      </nav>
    </>
  );
}

export function Sidebar() {
  const { stats } = useProgress();
  const { t } = useI18n();
  return (
    <aside className="sidebar">
      <div className="card side-progress">
        <h4>{t('Your progress')}</h4>
        <ProgressRing pct={stats.overallPct} size={128} stroke={11} label={t('overall')} />
        <div className="side-xp"><Icon name="trophy" size={18} className="cyan" /> <strong><AnimatedNumber value={stats.xp} /> XP</strong></div>
        <div className="muted small">{t('Level')} {stats.level.level}: {t(stats.level.name)}</div>
        <Bar pct={stats.level.pct} thin />
      </div>
      <div className="card side-cta">
        <Icon name="sparkles" size={26} className="cyan" />
        <h4>{t('Keep learning!')}</h4>
        <p className="muted small">{stats.streak > 0 ? t("You're on a {days}-day streak. Don't break it!", { days: stats.streak }) : t('Complete a lesson today to start your streak.')}</p>
        <a href="#/courses" className="btn btn-sm btn-primary">{t('Continue')} <Icon name="right" size={16} /></a>
      </div>
    </aside>
  );
}
