import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useProgress } from '../store/ProgressContext.jsx';

const ErrorContext = createContext(null);
const copy = {
  en: { network:'No internet connection. Your progress remains saved on this device.', restored:'Internet connection restored.', server:'The server had a problem. Please try again.', notFound:'The page was not found.', unauthorized:'Please sign in to continue.', forbidden:'You do not have permission to do that.', timeout:'This took too long. Please try again.', registration:'Registration failed. Check your details and try again.', login:'Sign in failed. Check your email and password.', save:'Could not sync progress. Your local copy is safe; we will retry.', loading:'Could not load lessons. Please try again.',  database:'The database is temporarily unavailable. Please try again.', generic:'Something went wrong. Please try again.', retry:'Try again', close:'Dismiss', crashed:'This page hit an unexpected error.' },
  ru: { network:'Нет подключения к интернету. Прогресс сохранён на этом устройстве.', restored:'Подключение к интернету восстановлено.', server:'На сервере произошла ошибка. Попробуйте ещё раз.', notFound:'Страница не найдена.', unauthorized:'Войдите в аккаунт, чтобы продолжить.', forbidden:'У вас нет доступа к этому действию.', timeout:'Превышено время ожидания. Попробуйте ещё раз.', registration:'Не удалось зарегистрироваться. Проверьте данные и повторите попытку.', login:'Не удалось войти. Проверьте почту и пароль.', save:'Не удалось синхронизировать прогресс. Локальная копия сохранена; повторим попытку.', loading:'Не удалось загрузить уроки. Попробуйте ещё раз.', database:'База данных временно недоступна. Попробуйте ещё раз.', generic:'Произошла ошибка. Попробуйте ещё раз.', retry:'Повторить', close:'Закрыть', crashed:'Произошла непредвиденная ошибка.' },
  ky: { network:'Интернет байланышы жок. Прогресс түзмөгүңүздө сакталды.', restored:'Интернет байланышы калыбына келди.', server:'Серверде ката кетти. Кайра аракет кылыңыз.', notFound:'Барак табылган жок.', unauthorized:'Улантуу үчүн аккаунтка кириңиз.', forbidden:'Бул аракетке уруксатыңыз жок.', timeout:'Күтүү убактысы өттү. Кайра аракет кылыңыз.', registration:'Катталуу ишке ашкан жок. Маалыматты текшерип, кайра аракет кылыңыз.', login:'Кирүү ишке ашкан жок. Электрондук почтаны жана сырсөздү текшериңиз.', save:'Прогрессти синхрондоо мүмкүн болгон жок. Жергиликтүү көчүрмө сакталды; кайра аракет кылабыз.', loading:'Сабактарды жүктөө мүмкүн болгон жок. Кайра аракет кылыңыз.', database:'Маалымат базасы убактылуу жеткиликсиз. Кайра аракет кылыңыз.', generic:'Ката кетти. Кайра аракет кылыңыз.', retry:'Кайра аракет', close:'Жабуу', crashed:'Күтүлбөгөн ката чыкты.' },
};

export function classifyError(error, fallback = 'generic') {
  const status = error?.status || error?.statusCode;
  const code = String(error?.code || '').toLowerCase();
  const message = String(error?.message || '').toLowerCase();
  if (status === 401) return 'unauthorized'; if (status === 403) return 'forbidden'; if (status === 404) return 'notFound';
  if (status >= 500) return 'server'; if (code.includes('timeout') || message.includes('timeout') || message.includes('timed out')) return 'timeout';
  if (!navigator.onLine || message.includes('network') || message.includes('fetch')) return 'network';
  if (error?.name === 'AuthApiError' || error?.name === 'AuthRetryableFetchError') return fallback;
  if (code.startsWith('pgrst') || code.startsWith('23') || code.startsWith('42')) return 'database';
  return fallback;
}

export function ErrorProvider({ children }) {
  const { state } = useProgress();
  const language = state.settings.language || 'en';
  const [toasts, setToasts] = useState([]);
  const dismiss = useCallback((id) => setToasts((items) => items.filter((item) => item.id !== id)), []);
  const notify = useCallback((kind, error, retry) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((items) => [...items.slice(-3), { id, kind, retry }]);
    if (error) console.error(`[ErrorHandler:${kind}]`, error);
  }, []);
  useEffect(() => {
    const down = () => notify('network'); const up = () => notify('restored');
    window.addEventListener('offline', down); window.addEventListener('online', up);
    if (!navigator.onLine) notify('network');
    return () => { window.removeEventListener('offline', down); window.removeEventListener('online', up); };
  }, [notify]);
  const value = useMemo(() => ({ notify, report: (error, fallback='generic', retry) => notify(classifyError(error, fallback), error, retry) }), [notify]);
  const messages = copy[language] || copy.en;
  return <ErrorContext.Provider value={value}>{children}<div className="error-toasts" aria-live="polite">{toasts.map((toast) => <div className={`error-toast ${toast.kind==='restored'?'success':''}`} key={toast.id}><span>{messages[toast.kind] || messages.generic}</span>{toast.retry && <button onClick={() => { dismiss(toast.id); toast.retry(); }}>{messages.retry}</button>}<button className="error-toast-close" aria-label={messages.close} onClick={() => dismiss(toast.id)}>Г—</button></div>)}</div></ErrorContext.Provider>;
}
export function useErrors() { return useContext(ErrorContext); }
export class ErrorBoundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) { console.error('[ErrorBoundary]', error); }
  render() { if (!this.state.error) return this.props.children; return <main className="error-boundary"><h1>{(copy[this.props.language]||copy.en).crashed}</h1><button onClick={()=>this.setState({error:null})}>{(copy[this.props.language]||copy.en).retry}</button></main>; }
}

