import { useEffect, useState, type FormEvent } from 'react';
import { Send } from 'lucide-react';
import { api } from '../api';
import { ErrorBox, Field } from '../components/ui';

export function PasswordForm() {
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr(''); setDone(false);
    if (next !== again) return setErr('Yangi parollar bir xil emas');
    if (next === cur) return setErr('Yangi parol eskisidan farq qilishi kerak');
    setBusy(true);
    try {
      await api('/auth/password', { method: 'POST', body: { currentPassword: cur, newPassword: next } });
      setCur(''); setNext(''); setAgain(''); setDone(true);
    } catch (x) {
      const m = (x as Error).message;
      setErr(m === 'Current password is wrong' ? "Joriy parol noto'g'ri" : m.startsWith('Too many') ? "Urinishlar ko'p, keyinroq qayta urinib ko'ring" : m);
    } finally { setBusy(false); }
  };
  const input = (value: string, set: (v: string) => void, label: string, fresh: boolean) => (
    <Field label={label}><input className="input" type="password" aria-label={label} required minLength={fresh ? 8 : 1} maxLength={100} autoComplete={fresh ? 'new-password' : 'current-password'} value={value} onChange={(e) => set(e.target.value)} /></Field>
  );
  return (
    <form onSubmit={submit} className="max-w-sm space-y-3">
      <ErrorBox msg={err} />
      {done && <div role="status" className="rounded-md bg-green-100 px-3 py-2 text-sm text-green-800">Parol o'zgartirildi</div>}
      {input(cur, setCur, 'Joriy parol', false)}
      {input(next, setNext, 'Yangi parol (kamida 8 belgi)', true)}
      {input(again, setAgain, 'Yangi parol (takror)', true)}
      <button className="btn-primary" disabled={busy}>{busy ? 'Saqlanmoqda…' : "Parolni o'zgartirish"}</button>
    </form>
  );
}

export function TelegramPanel() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api<{ enabled: boolean }>('/telegram').then((r) => setEnabled(r.enabled)).catch((x) => setErr((x as Error).message)); }, []);
  const test = async () => {
    setBusy(true); setErr(''); setMsg('');
    try { await api('/telegram/test', { method: 'POST' }); setMsg('Sinov xabari yuborildi'); }
    catch { setErr("Xabar yuborilmadi. Bot tokeni va chat ID to'g'riligini tekshiring"); }
    finally { setBusy(false); }
  };
  return (
    <div className="space-y-3 text-sm">
      <ErrorBox msg={err} />
      {enabled === false && <p className="text-gray-600">Ulanmagan. Serverda <code>TELEGRAM_BOT_TOKEN</code> va <code>TELEGRAM_CHAT_ID</code> ni sozlang.</p>}
      {enabled && <div className="flex flex-wrap items-center gap-3"><span className="font-medium">Ulangan</span><button type="button" className="btn-ghost" disabled={busy} onClick={test}><Send size={16} /> {busy ? 'Yuborilmoqda…' : 'Sinov xabari'}</button>{msg && <span role="status" className="text-gray-600">{msg}</span>}</div>}
    </div>
  );
}
