import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from './api';
import { useAuth } from './auth';

const OverdueCtx = createContext<{ count: number; refresh: () => void }>({ count: 0, refresh: () => {} });
export const useOverdue = () => useContext(OverdueCtx);

/** Number of overdue orders for the menu badge: refreshed on navigation, after changes, and every minute while visible. */
export function OverdueProvider({ children }: { children: ReactNode }) {
  const { can } = useAuth();
  const allowed = can('orders.view');
  const { pathname } = useLocation();
  const [count, setCount] = useState(0);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!allowed) return;
    let alive = true;
    const load = () => {
      if (document.hidden) return;
      api<{ count: number }>('/orders/overdue/count').then((r) => { if (alive) setCount(r.count); }).catch(() => { /* keep the last count */ });
    };
    load();
    const t = setInterval(load, 60_000);
    return () => { alive = false; clearInterval(t); };
  }, [allowed, pathname, tick]);

  return <OverdueCtx.Provider value={{ count, refresh: () => setTick((t) => t + 1) }}>{children}</OverdueCtx.Provider>;
}
