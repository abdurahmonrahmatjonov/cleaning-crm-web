import { useState } from 'react';
import { Download } from 'lucide-react';
import { apiBlob, todayStr } from '../api';
import { useAuth } from '../auth';
import type { Permission } from '../types';

const PERM = { orders: 'orders.view', expenses: 'expenses.manage', clients: 'clients.view', debtors: 'debtors.view' } as const satisfies Record<string, Permission>;

/** Downloads a CSV (opens in Excel). Hidden unless the user may export these records. */
export default function ExportButton({ kind, from = '', to = '', label = 'Excel' }: { kind: keyof typeof PERM; from?: string; to?: string; label?: string }) {
  const { can } = useAuth();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (!can('reports.view') || !can(PERM[kind])) return null;

  const run = async () => {
    setBusy(true); setErr('');
    try {
      const url = URL.createObjectURL(await apiBlob(`/exports/${kind}?from=${from}&to=${to}`));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${kind}-${todayStr()}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  return (
    <span className="inline-flex flex-col">
      <button type="button" className="btn-ghost" disabled={busy || (!!from && !!to && from > to)} onClick={run}><Download size={16} /> {busy ? 'Yuklanmoqda…' : label}</button>
      {err && <span role="alert" className="mt-1 text-xs text-red-600">{err}</span>}
    </span>
  );
}
