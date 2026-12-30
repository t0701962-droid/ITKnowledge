import { Logo } from './Layout.jsx';
import { useI18n } from '../i18n.js';

const resources = [
  { label: 'HTML', href: '#/courses/html-1' },
  { label: 'CSS', href: '#/courses/css-1' },
  { label: 'JavaScript', href: '#/courses/js-1' },
  { label: 'Learning Path', href: '#/path' },
  { label: 'Quizzes', href: '#/quizzes' },
];

const platform = [
  { label: 'Dashboard', href: '#/dashboard' },
  { label: 'Courses', href: '#/courses' },
  { label: 'Study Planner', href: '#/planner' },
  { label: 'Learning Progress', href: '#/dashboard' },
];

const socialNetworks = ['Instagram', 'Twitter'];

function SocialMark({ network }) {
  if (network === 'Instagram') {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="5" /><circle cx="12" cy="12" r="3.5" /><circle className="social-dot" cx="17.5" cy="6.8" r="1" /></svg>;
  }
  if (network === 'YouTube') {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="4" /><path className="social-fill" d="m10 9 5 3-5 3z" /></svg>;
  }
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path className="social-fill" d="M22 5.9a8.2 8.2 0 0 1-2.4.7 4.2 4.2 0 0 0 1.8-2.3 8.3 8.3 0 0 1-2.7 1 4.1 4.1 0 0 0-7 3.8 11.7 11.7 0 0 1-8.5-4.3 4.1 4.1 0 0 0 1.3 5.5 4 4 0 0 1-1.9-.5v.1a4.1 4.1 0 0 0 3.3 4 4.2 4.2 0 0 1-1.9.1 4.1 4.1 0 0 0 3.8 2.8A8.3 8.3 0 0 1 2 18.5a11.7 11.7 0 0 0 17.9-9.9v-.5A8.4 8.4 0 0 0 22 5.9Z" /></svg>;
}

export default function Footer() {
  const { t, language } = useI18n();

  return (
    <footer className={`home-footer home-footer-lang-${language}`} aria-label={t('Site footer')}>
      <div className="home-footer-main">
        <div className="home-footer-brand">
          <Logo />
          <p className="home-footer-tagline">Learn Today. Build Tomorrow.</p>
          <p className="home-footer-description">
            {t('A hands-on learning space for HTML, CSS, and JavaScript—built to turn first steps into lasting skills.')}
          </p>
        </div>

        <nav className="home-footer-column" aria-label={t('Learning resources')}>
          <h2>{t('Learning Resources')}</h2>
          <ul>
            {resources.map(({ label, href }) => (
              <li key={label}><a href={href}>{t(label)}</a></li>
            ))}
          </ul>
        </nav>

        <nav className="home-footer-column" aria-label={t('Platform navigation')}>
          <h2>{t('Platform Navigation')}</h2>
          <ul>
            {platform.map(({ label, href }) => (
              <li key={label}><a href={href}>{t(label)}</a></li>
            ))}
          </ul>
        </nav>

        <div className="home-footer-column">
          <h2>{t('Social Media')}</h2>
          <ul className="home-footer-socials" aria-label={t('Social media profiles')}>
            {socialNetworks.map((network) => (
              <li key={network}>
                <span className="home-footer-social" title={network} role="img" aria-label={network}>
                  <SocialMark network={network} />
                </span>
              </li>
            ))}
          </ul>
          <p className="home-footer-social-note">{t('Social profiles coming soon.')}</p>
        </div>

        <div className="home-footer-column">
          <h2>{t('Information')}</h2>
          <ul>
            <li><span className="home-footer-static">{t('Privacy Policy')}</span></li>
            <li><span className="home-footer-static">{t('Terms of Use')}</span></li>
          </ul>
        </div>
      </div>

      <div className="home-footer-bottom">
        <p>© {new Date().getFullYear()} IT Knowledge. {t('All rights reserved.')}</p>
        <a className="home-footer-top" href="#home" aria-label={t('Back to top')}>
          {t('Back to top')} <span aria-hidden="true">↑</span>
        </a>
      </div>
    </footer>
  );
}
