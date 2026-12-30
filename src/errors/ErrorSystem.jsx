import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useProgress } from '../store/ProgressContext.jsx';

const ErrorContext = createContext(null);
const copy = {
  en: { network:'No internet connection. Your progress remains saved on this device.', restored:'Internet connection restored.', server:'The server had a problem. Please try again.', notFound:'The page was not found.', unauthorized:'Please sign in to continue.', forbidden:'You do not have permission to do that.', timeout:'This took too long. Please try again.', registration:'Registration failed. Check your details and try again.', login:'Sign in failed. Check your email and password.', save:'Could not sync progress. Your local copy is safe; we will retry.', loading:'Could not load lessons. Please try again.',  database:'The database is temporarily unavailable. Please try again.', generic:'Something went wrong. Please try again.', retry:'Try again', close:'Dismiss', crashed:'This page hit an unexpected error.' },
  ru: { network:'РќРµС‚ РїРѕРґРєР»СЋС‡РµРЅРёСЏ Рє РёРЅС‚РµСЂРЅРµС‚Сѓ. РџСЂРѕРіСЂРµСЃСЃ СЃРѕС…СЂР°РЅС‘РЅ РЅР° СЌС‚РѕРј СѓСЃС‚СЂРѕР№СЃС‚РІРµ.', restored:'РџРѕРґРєР»СЋС‡РµРЅРёРµ Рє РёРЅС‚РµСЂРЅРµС‚Сѓ РІРѕСЃСЃС‚Р°РЅРѕРІР»РµРЅРѕ.', server:'РќР° СЃРµСЂРІРµСЂРµ РїСЂРѕРёР·РѕС€Р»Р° РѕС€РёР±РєР°. РџРѕРїСЂРѕР±СѓР№С‚Рµ РµС‰С‘ СЂР°Р·.', notFound:'РЎС‚СЂР°РЅРёС†Р° РЅРµ РЅР°Р№РґРµРЅР°.', unauthorized:'Р’РѕР№РґРёС‚Рµ РІ Р°РєРєР°СѓРЅС‚, С‡С‚РѕР±С‹ РїСЂРѕРґРѕР»Р¶РёС‚СЊ.', forbidden:'РЈ РІР°СЃ РЅРµС‚ РґРѕСЃС‚СѓРїР° Рє СЌС‚РѕРјСѓ РґРµР№СЃС‚РІРёСЋ.', timeout:'РџСЂРµРІС‹С€РµРЅРѕ РІСЂРµРјСЏ РѕР¶РёРґР°РЅРёСЏ. РџРѕРїСЂРѕР±СѓР№С‚Рµ РµС‰С‘ СЂР°Р·.', registration:'РќРµ СѓРґР°Р»РѕСЃСЊ Р·Р°СЂРµРіРёСЃС‚СЂРёСЂРѕРІР°С‚СЊСЃСЏ. РџСЂРѕРІРµСЂСЊС‚Рµ РґР°РЅРЅС‹Рµ Рё РїРѕРІС‚РѕСЂРёС‚Рµ РїРѕРїС‹С‚РєСѓ.', login:'РќРµ СѓРґР°Р»РѕСЃСЊ РІРѕР№С‚Рё. РџСЂРѕРІРµСЂСЊС‚Рµ РїРѕС‡С‚Сѓ Рё РїР°СЂРѕР»СЊ.', save:'РќРµ СѓРґР°Р»РѕСЃСЊ СЃРёРЅС…СЂРѕРЅРёР·РёСЂРѕРІР°С‚СЊ РїСЂРѕРіСЂРµСЃСЃ. Р›РѕРєР°Р»СЊРЅР°СЏ РєРѕРїРёСЏ СЃРѕС…СЂР°РЅРµРЅР°; РїРѕРІС‚РѕСЂРёРј РїРѕРїС‹С‚РєСѓ.', loading:'РќРµ СѓРґР°Р»РѕСЃСЊ Р·Р°РіСЂСѓР·РёС‚СЊ СѓСЂРѕРєРё. РџРѕРїСЂРѕР±СѓР№С‚Рµ РµС‰С‘ СЂР°Р·.',  database:'Р‘Р°Р·Р° РґР°РЅРЅС‹С… РІСЂРµРјРµРЅРЅРѕ РЅРµРґРѕСЃС‚СѓРїРЅР°. РџРѕРїСЂРѕР±СѓР№С‚Рµ РµС‰С‘ СЂР°Р·.', generic:'РџСЂРѕРёР·РѕС€Р»Р° РѕС€РёР±РєР°. РџРѕРїСЂРѕР±СѓР№С‚Рµ РµС‰С‘ СЂР°Р·.', retry:'РџРѕРІС‚РѕСЂРёС‚СЊ', close:'Р—Р°РєСЂС‹С‚СЊ', crashed:'РџСЂРѕРёР·РѕС€Р»Р° РЅРµРїСЂРµРґРІРёРґРµРЅРЅР°СЏ РѕС€РёР±РєР°.' },
  ky: { network:'РРЅС‚РµСЂРЅРµС‚ Р±Р°Р№Р»Р°РЅС‹С€С‹ Р¶РѕРє. РџСЂРѕРіСЂРµСЃСЃ Р±СѓР» С‚ТЇР·РјУ©РєС‚У© СЃР°РєС‚Р°Р»РґС‹.', restored:'РРЅС‚РµСЂРЅРµС‚ Р±Р°Р№Р»Р°РЅС‹С€С‹ РєР°Р»С‹Р±С‹РЅР° РєРµР»РґРё.', server:'РЎРµСЂРІРµСЂРґРµ РєР°С‚Р° РєРµС‚С‚Рё. РљР°Р№СЂР° Р°СЂР°РєРµС‚ РєС‹Р»С‹ТЈС‹Р·.', notFound:'Р‘Р°СЂР°Рє С‚Р°Р±С‹Р»РіР°РЅ Р¶РѕРє.', unauthorized:'РЈР»Р°РЅС‚СѓСѓ ТЇС‡ТЇРЅ Р°РєРєР°СѓРЅС‚РєР° РєРёСЂРёТЈРёР·.', forbidden:'Р‘СѓР» Р°СЂР°РєРµС‚РєРµ СѓСЂСѓРєСЃР°С‚С‹ТЈС‹Р· Р¶РѕРє.', timeout:'РљТЇС‚ТЇТЇ СѓР±Р°РєС‚С‹СЃС‹ У©С‚С‚ТЇ. РљР°Р№СЂР° Р°СЂР°РєРµС‚ РєС‹Р»С‹ТЈС‹Р·.', registration:'РљР°С‚С‚Р°Р»СѓСѓ РёС€РєРµ Р°С€РєР°РЅ Р¶РѕРє. РњР°Р°Р»С‹РјР°С‚С‚С‹ С‚РµРєС€РµСЂРёРї, РєР°Р№СЂР° Р°СЂР°РєРµС‚ РєС‹Р»С‹ТЈС‹Р·.', login:'РљРёСЂТЇТЇ РёС€РєРµ Р°С€РєР°РЅ Р¶РѕРє. Р­Р»РµРєС‚СЂРѕРЅРґСѓРє РїРѕС‡С‚Р°РЅС‹ Р¶Р°РЅР° СЃС‹СЂСЃУ©Р·РґТЇ С‚РµРєС€РµСЂРёТЈРёР·.', save:'РџСЂРѕРіСЂРµСЃСЃС‚Рё СЃРёРЅС…СЂРѕРЅРґРѕРѕ РјТЇРјРєТЇРЅ Р±РѕР»РіРѕРЅ Р¶РѕРє. Р–РµСЂРіРёР»РёРєС‚ТЇТЇ РєУ©С‡ТЇСЂРјУ© СЃР°РєС‚Р°Р»РґС‹; РєР°Р№СЂР° Р°СЂР°РєРµС‚ РєС‹Р»Р°Р±С‹Р·.', loading:'РЎР°Р±Р°РєС‚Р°СЂРґС‹ Р¶ТЇРєС‚У©У© РјТЇРјРєТЇРЅ Р±РѕР»РіРѕРЅ Р¶РѕРє. РљР°Р№СЂР° Р°СЂР°РєРµС‚ РєС‹Р»С‹ТЈС‹Р·.',  database:'РњР°Р°Р»С‹РјР°С‚ Р±Р°Р·Р°СЃС‹ СѓР±Р°РєС‚С‹Р»СѓСѓ Р¶РµС‚РєРёР»РёРєСЃРёР·. РљР°Р№СЂР° Р°СЂР°РєРµС‚ РєС‹Р»С‹ТЈС‹Р·.', generic:'РљР°С‚Р° РєРµС‚С‚Рё. РљР°Р№СЂР° Р°СЂР°РєРµС‚ РєС‹Р»С‹ТЈС‹Р·.', retry:'РљР°Р№СЂР° Р°СЂР°РєРµС‚', close:'Р–Р°Р±СѓСѓ', crashed:'РљТЇС‚ТЇР»Р±У©РіУ©РЅ РєР°С‚Р° С‡С‹РєС‚С‹.' },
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

