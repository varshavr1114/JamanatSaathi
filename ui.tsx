import type { ReactNode } from 'react';
import { LuCircleCheck, LuCircleX, LuTriangleAlert, LuClock } from 'react-icons/lu';
import { ageing, can, resultFor, stageOf, statusOf } from './actions';
import { useStore } from './store';
import type { Case, State, Status } from './types';

export const DISCLAIMER = 'This prototype provides administrative decision support and is not a substitute for legal advice, statutory interpretation or judicial determination.';
export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <rect x="1" y="1" width="46" height="46" rx="9" fill="#1f6f78" />
      <path d="M12 38V22a12 12 0 0 1 24 0v16" fill="none" stroke="#fff" strokeWidth="3" />
      <path d="M8 38.5h32" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <path d="M24 17v18M17 21h14" stroke="#e9cf87" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M13.800 28a3.400 3.400 0 0 0 6.400 0L17 21zM27.800 28a3.400 3.400 0 0 0 6.400 0L31 21z" fill="#e9cf87" />
    </svg>
  );
}
export function Head({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="max-w-3xl"><h1>{title}</h1>{sub && <p className="mt-1 text-mute">{sub}</p>}</div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}
export function Card({ title, note, children, className = '', right, tour }: { tour?: string; title?: string; note?: string; children: ReactNode; className?: string; right?: ReactNode }) {
  return (
    <section data-tour={tour} className={`card min-w-0 p-4 ${className}`}>
      {title && <div className="mb-3 flex flex-wrap items-start justify-between gap-2"><div><h2>{title}</h2>{note && <p className="text-[13.5px] text-mute">{note}</p>}</div>{right}</div>}
      {children}
    </section>
  );
}
const TONE = { ok: 'bg-okp text-ok', warn: 'bg-warnp text-warn', bad: 'bg-badp text-bad', info: 'bg-tealp text-teal', plain: 'bg-[#eceade] text-mute' };
export type Tone = keyof typeof TONE;
export function Tag({ tone = 'plain', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[13px] font-semibold ${TONE[tone]}`}>{children}</span>;
}
const ST: Record<Status, [Tone, string, typeof LuCircleCheck]> = { LIKELY: ['ok', 'Likely eligible', LuCircleCheck], REVIEW: ['warn', 'Needs legal review', LuTriangleAlert], NOT: ['bad', 'Not eligible', LuCircleX] };
export function StatusTag({ s, c }: { s: State; c: Case }) {
  const st = statusOf(s, c);
  if (!st) return <Tag><LuClock /> Not assessed</Tag>;
  const [tone, text, Icon] = ST[st], kind = resultFor(s, c).kind;
  const extra = st === 'NOT' && kind === 'NOT_YET' ? ': date not reached' : st === 'NOT' ? ': excluded offence' : st === 'REVIEW' && kind === 'FACTS' ? ': facts unverified' : '';
  return <Tag tone={tone}><Icon className="shrink-0" /> {text}{extra}</Tag>;
}
export const TAGLINE = 'Bridging the Gap Between Legal Entitlement and Actual Release.';
export const cap = (x: string) => x[0] + x.slice(1).toLowerCase();
export function StageTag({ s, c }: { s: State; c: Case }) {
  const st = stageOf(c), a = ageing(s, c);
  return <span className="inline-flex flex-wrap gap-1"><Tag tone={st ? 'info' : 'plain'}>{st ? cap(st) : 'No application'}</Tag>{a?.late && <Tag tone="bad">{a.days} days, overdue</Tag>}</span>;
}
/** Names are shown only to roles that work on the individual case. */
export const nameOf = (s: State, c: Case) => (can(s, 'names') ? c.name : 'Name hidden for this role');
export function CaseLink({ c, tab = 'facts', children }: { c: Case; tab?: string; children?: ReactNode }) {
  const { go } = useStore();
  return <button className="link" onClick={() => go(`case-${c.id}-${tab}`)}>{children ?? c.id}</button>;
}
export function Empty({ children }: { children: ReactNode }) { return <p className="rounded-lg bg-ivory p-4 text-mute">{children}</p>; }
export function Notice({ tone = 'info', children }: { tone?: Tone; children: ReactNode }) { return <div className={`rounded-lg px-4 py-3 text-[14.5px] ${TONE[tone]}`}>{children}</div>; }

/** Saves through the artifact host when there is one, and with a normal browser download otherwise. */
export async function saveFile(filename: string, data: string, type: string): Promise<string> {
  const host = (window as any).claude;
  if (host?.use) {
    const d = await host.use('downloads');
    if (!d) throw new Error('Downloads are not available in this view.');
    await d.save({ filename, data: new Blob([data], { type }) });
  } else {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = filename;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  return filename;
}
export const inHost = () => !!(window as any).claude?.use;
