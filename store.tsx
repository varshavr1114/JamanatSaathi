import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Refused, seed } from './actions';
import type { State } from './types';

const KEY = 'jamanat-saathi-demo-v2';
function load(): State {
  try { const x = JSON.parse(localStorage.getItem(KEY) ?? ''); if (x.v === 2 && Array.isArray(x.cases)) return x; } catch { /* storage may be unavailable */ }
  return seed();
}
interface Store {
  s: State; run: <T>(f: (s: State) => T, ok?: string) => T | undefined; reset: (role?: State['role'], who?: string) => void;
  toast: { text: string; bad: boolean } | null; say: (text: string, bad?: boolean) => void; route: string; go: (r: string) => void;
}
const Ctx = createContext<Store>(null as never);
export const useStore = () => useContext(Ctx);
const hash = () => location.hash.slice(1) || 'home';

export function Provider({ children }: { children: ReactNode }) {
  const [s, set] = useState<State>(load);
  const [toast, setToast] = useState<Store['toast']>(null);
  const [route, setRoute] = useState(hash);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* demo still works without storage */ } }, [s]);
  useEffect(() => { const f = () => { setRoute(hash()); scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), toast.bad ? 7000 : 3500); return () => clearTimeout(t); }, [toast]);
  const api = useMemo<Store>(() => {
    const say = (text: string, bad = false) => setToast({ text, bad });
    return {
      s, toast, route, say,
      go: (r) => { if (hash() === r) scrollTo(0, 0); else location.hash = r; setRoute(r); },
      reset: (role = null, who = '') => { const x = seed(); x.role = role; x.who = who; set(x); say('Sample data restored.'); },
      run: (f, ok) => {
        const next = structuredClone(s);
        try { const out = f(next); set(next); if (ok) say(ok); return out; }
        catch (e) { if (e instanceof Refused) { say(e.message, true); return undefined; } throw e; }
      },
    };
  }, [s, toast, route]);
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
