import { useRef, useState } from 'react';
import { useProgress, STORAGE_KEY } from '../store/ProgressContext.jsx';
import { useAuth } from '../auth/AuthContext.jsx';
import { Logo, go } from '../components/Layout.jsx';
import Icon from '../components/Icon.jsx';
import DropdownSelect from '../components/DropdownSelect.jsx';
import { languageNames, useI18n } from '../i18n.js';
import { ThemePicker } from '../ThemeContext.jsx';
import { useErrors } from '../errors/ErrorSystem.jsx';

export default function Auth({ mode: initialMode }) {
  const { state, setSettings } = useProgress();
  const { configured, signUp, signIn, resetPassword, updatePassword, signInWithProvider } = useAuth();
  const { t } = useI18n();
  const { report } = useErrors();
  const [mode, setMode] = useState(['signin', 'recover', 'reset'].includes(initialMode) ? initialMode : 'signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [introStep, setIntroStep] = useState(-1);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [authPending, setAuthPending] = useState(false);
  const [learningGoal, setLearningGoal] = useState('build');
  const [providerPending, setProviderPending] = useState('');
  const submitLock = useRef(false);
  const providerLock = useRef(false);
  const isSignup = mode === 'signup';
  const isRecovery = mode === 'recover';
  const isReset = mode === 'reset';

  const submit = async (event) => {
    event.preventDefault();
    if (submitLock.current || providerLock.current) return;
    submitLock.current = true;
    setAuthError('');
    setAuthNotice('');
    setAuthPending(true);

    try {
      let signupResult;
      if (isSignup) {
        const displayName = name.trim() || 'Learner';
        if (configured) {
          signupResult = await signUp(email, password, displayName);
          // Profile row + clean state are created by ProgressContext when
          // onAuthStateChange fires. Do NOT call setSettings() here — it would
          // write to localStorage under the wrong key (guest key) and leak
          // into the new user's fresh state.
        } else {
          // Offline / guest mode: safe to set name locally.
          setSettings({ name: displayName });
        }
        if (configured && !signupResult?.session) {
          setAuthNotice(t('Check your email to confirm your account before signing in.'));
          setMode('signin');
        } else setIntroStep(0);
      } else if (isRecovery) {
        if (!configured) throw new Error(t('Account sign-in is unavailable. Continue as a guest instead.'));
        await resetPassword(email);
        setAuthNotice(t('Password reset email sent. Check your inbox.'));
      } else if (isReset) {
        if (password !== confirmPassword) throw new Error(t('Passwords do not match.'));
        await updatePassword(password);
        setAuthNotice(t('Your password has been updated. You can sign in now.'));
        setPassword('');
        setConfirmPassword('');
        setMode('signin');
      } else {
        if (!configured) {
          setAuthError(t('Account sign-in is unavailable. Continue as a guest instead.'));
          return;
        }
        await signIn(email, password);
        // Clear the shared guest localStorage key so it never bleeds into
        // the authenticated user's session.
        localStorage.removeItem(STORAGE_KEY);
        localStorage.setItem('itk-visited', '1');
        go('home');
      }
    } catch (error) {
      setAuthError(error.message || t('Authentication failed. Please try again.'));
      report(error, isSignup ? 'registration' : 'login', () => submit(event));
    } finally {
      submitLock.current = false;
      setAuthPending(false);
    }
  };

  const finishIntro = () => { localStorage.setItem('itk-visited', '1'); go('home'); };

  const continueWithProvider = async (provider) => {
    if (submitLock.current || providerLock.current) return;
    providerLock.current = true;
    setAuthError('');
    setProviderPending(provider);
    try {
      await signInWithProvider(provider);
    } catch (error) {
      setAuthError(error.message || t('Authentication failed. Please try again.'));
      setProviderPending('');
    } finally {
      providerLock.current = false;
    }
  };

  const switchMode = (nextMode) => {
    if (submitLock.current || providerLock.current) return;
    setAuthError('');
    setAuthNotice('');
    setMode(nextMode);
  };

  if (introStep >= 0) {
    const displayName = name.trim() || t('Learner');
    const goals = [
      { id: 'build', icon: 'code', title: t('Build projects'), text: t('Create real websites and applications.') },
      { id: 'career', icon: 'target', title: t('Start a career'), text: t('Learn the skills employers are looking for.') },
      { id: 'fun', icon: 'sparkles', title: t('Learn for fun'), text: t('Explore web development at your own pace.') },
    ];

    return (
      <main className="welcome-intro">
        <div className="welcome-orb welcome-orb-a" />
        <div className="welcome-orb welcome-orb-b" />
        <div className="welcome-grid" />
        <div className="welcome-shell">
          <div className="welcome-progress" aria-label={t('Welcome progress')}>
            {[0, 1, 2].map((step) => (
              <span key={step} className={step <= introStep ? 'active' : ''} />
            ))}
          </div>

          {introStep === 0 && (
            <section className="welcome-slide welcome-slide-main" key="welcome">
              <div className="welcome-avatar" aria-hidden="true">
                <span>{displayName.slice(0, 1).toUpperCase()}</span>
                <i className="welcome-spark spark-one"><Icon name="sparkles" size={18} /></i>
                <i className="welcome-spark spark-two"><Icon name="star" size={16} /></i>
                <i className="welcome-spark spark-three"><Icon name="bolt" size={16} /></i>
              </div>
              <span className="welcome-kicker"><Icon name="check" size={15} /> {t('Account created')}</span>
              <h1>{t('Welcome aboard,')}<br /><span>{displayName}</span></h1>
              <p>{t('Your learning journey starts now. We will turn every small step into real progress.')}</p>
              <button className="btn welcome-next" type="button" onClick={() => setIntroStep(1)}>
                {t('Let\u2019s personalize it')} <Icon name="right" size={18} />
              </button>
            </section>
          )}

          {introStep === 1 && (
            <section className="welcome-slide" key="goal">
              <span className="welcome-kicker">{t('Step 1 of 2')}</span>
              <h1>{t('What brings you here?')}</h1>
              <p>{t('Choose your main goal. You can change your direction anytime.')}</p>
              <div className="welcome-goals" role="radiogroup" aria-label={t('Learning goal')}>
                {goals.map((goal) => (
                  <button
                    key={goal.id}
                    type="button"
                    role="radio"
                    aria-checked={learningGoal === goal.id}
                    className={`welcome-goal ${learningGoal === goal.id ? 'selected' : ''}`}
                    onClick={() => setLearningGoal(goal.id)}
                  >
                    <span className="welcome-goal-icon"><Icon name={goal.icon} size={24} /></span>
                    <span><b>{goal.title}</b><small>{goal.text}</small></span>
                    <span className="welcome-radio"><i /></span>
                  </button>
                ))}
              </div>
              <div className="welcome-actions">
                <button className="btn welcome-back" type="button" onClick={() => setIntroStep(0)}>{t('Back')}</button>
                <button className="btn welcome-next" type="button" onClick={() => setIntroStep(2)}>
                  {t('Continue')} <Icon name="right" size={18} />
                </button>
              </div>
            </section>
          )}

          {introStep === 2 && (
            <section className="welcome-slide welcome-ready" key="ready">
              <div className="welcome-ready-icon" aria-hidden="true">
                <span><img src="/it-knowledge-logo.png" alt="" /></span>
              </div>
              <span className="welcome-kicker">{t('You are ready')}</span>
              <h1>{t('Your first win is waiting')}</h1>
              <p>{t('Start with a short HTML lesson and earn your first XP. Small steps add up fast.')}</p>
              <div className="welcome-roadmap" aria-label={t('Learning roadmap')}>
                <span className="done"><Icon name="check" size={16} /><b>{t('Account')}</b></span>
                <i />
                <span className="current"><Icon name="book" size={16} /><b>{t('Learn')}</b></span>
                <i />
                <span><Icon name="trophy" size={16} /><b>{t('Grow')}</b></span>
              </div>
              <button className="btn welcome-next welcome-start" type="button" onClick={finishIntro}>
                {t('Start learning')} <Icon name="right" size={18} />
              </button>
              <button className="welcome-later" type="button" onClick={() => setIntroStep(1)}>{t('Back to goals')}</button>
            </section>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="auth-page">
      <header className="auth-header">
        <Logo />
        <div className="auth-header-right">
          <span className="muted small">{t('Already learning with us?')}</span>
          <button className="btn btn-ghost btn-sm" type="button" onClick={() => setMode(isSignup ? 'signin' : 'signup')}>
            {t(isSignup ? 'Sign in' : 'Sign up')}
          </button>
          <DropdownSelect
            id="auth-language"
            className="auth-language"
            label={t('Language')}
            value={state.settings.language || 'en'}
            options={Object.entries(languageNames).map(([value, label]) => ({ value, label }))}
            onChange={(language) => setSettings({ language })}
            hideLabel
          />
          <ThemePicker compact />
        </div>
      </header>

      <section className="auth-content">
        <div className="auth-intro">
          <span className="badge"><Icon name="sparkles" size={15} /> {t('Interactive Coding School for Beginners')}</span>
          <h1>{t('Build skills.')}<br /><span className="grad-text">{t('Unlock your future.')}</span></h1>
          <p className="lead">{t('Learn web development one small win at a time. Your courses, practice, and progress all start here.')}</p>
          <div className="auth-highlights">
            <div><span className="feature-icon"><Icon name="book" size={22} /></span><span><b>{t('Learn at your pace')}</b><small className="muted">{t('Guided HTML, CSS, and JavaScript lessons')}</small></span></div>
            <div><span className="feature-icon"><Icon name="target" size={22} /></span><span><b>{t('Practice as you go')}</b><small className="muted">{t('Quizzes and coding challenges')}</small></span></div>
            <div><span className="feature-icon"><Icon name="trophy" size={22} /></span><span><b>{t('Celebrate progress')}</b><small className="muted">{t('Earn XP and build your learning streak')}</small></span></div>
          </div>
        </div>

        <div className="card auth-card">
          <div className="auth-card-heading">
          <span className="feature-icon big"><Icon name={isSignup ? 'user' : 'lock'} size={30} /></span>
          <span className="muted small">{t(isSignup ? 'START YOUR JOURNEY' : isRecovery ? 'PASSWORD RECOVERY' : isReset ? 'CHOOSE A NEW PASSWORD' : 'WELCOME BACK')}</span>
          <h2>{t(isSignup ? 'Create your account' : isRecovery ? 'Forgot password?' : isReset ? 'Choose a new password' : 'Sign in to your account')}</h2>
          <p className="muted">{t(isSignup ? 'Set up your profile and start learning today.' : isRecovery ? 'Enter your email and we will send a secure recovery link.' : isReset ? 'Choose a new password for your account.' : 'Pick up where you left off.')}</p>
          </div>

          {!isRecovery && !isReset && <div className="auth-tabs" role="tablist" aria-label={t('Account access')}>
            <button type="button" role="tab" aria-selected={isSignup} className={isSignup ? 'active' : ''} onClick={() => switchMode('signup')}>{t('Sign up')}</button>
            <button type="button" role="tab" aria-selected={!isSignup} className={!isSignup ? 'active' : ''} onClick={() => switchMode('signin')}>{t('Sign in')}</button>
          </div>}

          {!isRecovery && !isReset && <div className="auth-provider-buttons" aria-label="Social sign-in">
            <button className="btn btn-ghost" type="button" disabled={!!providerPending || authPending} onClick={() => continueWithProvider('google')}>
              <span className="auth-provider-mark auth-provider-google" aria-hidden="true">G</span>
              {providerPending === 'google' ? t('Connecting…') : t('Continue with Google')}
            </button>
            <button className="btn btn-ghost" type="button" disabled={!!providerPending || authPending} onClick={() => continueWithProvider('github')}>
              <svg className="auth-provider-mark auth-provider-github" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.55.1.76-.24.76-.53v-2.05c-3.1.67-3.76-1.32-3.76-1.32-.5-1.29-1.23-1.63-1.23-1.63-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15 1 1.7 2.62 1.21 3.26.92.1-.72.39-1.21.71-1.49-2.48-.28-5.09-1.24-5.09-5.53 0-1.22.44-2.21 1.15-2.99-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.14a10.6 10.6 0 0 1 5.55 0c2.11-1.44 3.05-1.14 3.05-1.14.61 1.54.23 2.68.11 2.96.72.78 1.15 1.77 1.15 2.99 0 4.3-2.62 5.24-5.11 5.52.4.35.76 1.03.76 2.08V22c0 .29.2.63.77.52A11.1 11.1 0 0 0 12 .9Z"/></svg>
              {providerPending === 'github' ? t('Connecting…') : t('Continue with GitHub')}
            </button>
          </div>}

          <form key={mode} className="auth-form auth-form-transition" onSubmit={submit}>
            {isSignup && (
              <label>
                <span>{t('Your name')}</span>
                <input autoComplete="name" name="name" placeholder={t('e.g. Alex Morgan')} required value={name} onChange={(e) => setName(e.target.value)} />
              </label>
            )}
            {!isReset && <label>
              <span>{t('Email address')}</span>
              <input autoComplete="email" name="email" type="email" placeholder="you@example.com" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>}
            {!isRecovery && <label>
              <span>{t('Password')}</span>
              <input autoComplete={isSignup || isReset ? 'new-password' : 'current-password'} name="password" type="password" minLength={8} placeholder={t('At least 8 characters')} required value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>}
            {isReset && <label>
              <span>{t('Confirm new password')}</span>
              <input autoComplete="new-password" name="confirm-password" type="password" minLength={8} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
            </label>}
            <button className="btn btn-primary btn-lg auth-submit" type="submit" disabled={authPending}>
              {authPending ? '...' : t(isSignup ? 'Create account & explore' : isRecovery ? 'Send recovery email' : isReset ? 'Update password' : 'Sign in & explore')} <Icon name="right" size={18} />
            </button>
          </form>

          {mode === 'signin' && <p className="auth-mode-switch"><button type="button" className="link" onClick={() => switchMode('recover')}>{t('Forgot password?')}</button></p>}
          {!isRecovery && !isReset && <p className="auth-mode-switch">
            <span>{t(isSignup ? 'Already have an account?' : "Don't have an account?")}</span>{' '}
            <button type="button" className="link" disabled={authPending || !!providerPending} onClick={() => switchMode(isSignup ? 'signin' : 'signup')}>
              {t(isSignup ? 'Log in' : 'Register')}
            </button>
          </p>}

          {authNotice && <p className="auth-success" role="status">{authNotice}</p>}
          {authError && <p className="auth-error" role="alert">{authError}</p>}
          {!isRecovery && !isReset && <button className="auth-guest link" type="button" onClick={() => { localStorage.setItem('itk-visited', '1'); go('home'); }}>
            {t('Explore as a guest')} <Icon name="right" size={16} />
          </button>}
          {(isRecovery || isReset) && <button className="auth-guest link" type="button" onClick={() => switchMode('signin')}>{t('Back to sign in')}</button>}
        </div>
      </section>

      <footer className="auth-footer"><span>© IT Knowledge Hub</span><span>{t('Learn. Practice. Grow.')}</span></footer>
    </main>
  );
}
