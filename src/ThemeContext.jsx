import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo } from 'react';
import { useProgress } from './store/ProgressContext.jsx';
import { useI18n } from './i18n.js';
import Icon from './components/Icon.jsx';

export const THEMES = [
  { id: 'default-blue', name: 'Default Blue' },
  { id: 'dark-neumorphism', name: 'Dark Neumorphism' },
  { id: 'black-gold', name: 'Black & Gold' },
  { id: 'aurora', name: 'Aurora' },
  { id: 'violet-dusk', name: 'Violet Dusk' },
  { id: 'crimson-ember', name: 'Crimson Ember' },
  { id: 'arctic-glow', name: 'Arctic Glow' },
  { id: 'solar-flare', name: 'Solar Flare' },
  { id: 'rose-quartz', name: 'Rose Quartz' },
];

const ThemeCtx = createContext(null);

export function ThemeProvider({ children }) {
  const { state, setSettings } = useProgress();
  const selectedTheme = THEMES.find((item) => item.id === state.settings.theme);
  const theme = selectedTheme ? selectedTheme.id : THEMES[0].id;

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (state.settings.theme !== theme) setSettings({ theme });
  }, [state.settings.theme, theme, setSettings]);

  const setTheme = useCallback((nextTheme) => {
    const selected = THEMES.find((item) => item.id === nextTheme);
    if (!selected) {
      throw new RangeError(`Unknown theme: ${nextTheme}`);
    }
    setSettings({ theme: nextTheme });
  }, [setSettings]);

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export function useTheme() {
  const value = useContext(ThemeCtx);
  if (!value) throw new Error('useTheme must be used within ThemeProvider');
  return value;
}

export function ThemePicker({ compact = false }) {
  const { theme, setTheme } = useTheme();
  const { t } = useI18n();
  const availableThemes = THEMES;

  if (compact) {
    const index = availableThemes.findIndex((item) => item.id === theme);
    const nextTheme = availableThemes[(index + 1) % availableThemes.length];
    return (
      <div className="theme-picker compact" role="group" aria-label={t('Theme')}>
        <button
          type="button"
          className={`theme-option theme-option-${theme} selected`}
          aria-label={t('Switch to {theme}', { theme: t(nextTheme.name) })}
          title={t('Switch to {theme}', { theme: t(nextTheme.name) })}
          onClick={() => setTheme(nextTheme.id)}
        >
          <span className="theme-preview" aria-hidden="true">
            <span className="theme-preview-accent" />
          </span>
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="theme-picker" role="group" aria-label={t('Theme')}>
        {THEMES.map(({ id, name }) => {
          return (
            <button
              key={id}
              type="button"
              className={`theme-option theme-option-${id} ${theme === id ? 'selected' : ''}`}
              aria-label={t('Use {theme} theme', { theme: t(name) })}
              aria-pressed={theme === id}
              title={t(name)}
              onClick={() => setTheme(id)}
            >
              <span className="theme-preview" aria-hidden="true">
                <span className="theme-preview-accent" />
                <span className="theme-preview-card" />
              </span>
              <span className="theme-option-name">{t(name)}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
