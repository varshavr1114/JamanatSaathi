import { LuCircleCheck, LuCircleX, LuTriangleAlert } from 'react-icons/lu';
import { FIELD_LABEL, show } from '../data';
import type { EngineInput, FieldKey, Offence, Result, Threshold } from '../types';
import { DISCLAIMER } from '../ui';

const LOOK = { LIKELY: ['bg-ok', LuCircleCheck, 'Green'], REVIEW: ['bg-[#8a5a00]', LuTriangleAlert, 'Amber'], NOT: ['bg-bad', LuCircleX, 'Red'] } as const;
const Row = ({ k, v, em }: { k: string; v: string; em?: boolean }) => <div className={`flex justify-between gap-4 border-b border-[#ece8dc] py-2 last:border-0 ${em ? 'font-semibold text-navy' : ''}`}><span>{k}</span><span className="text-right tabular-nums">{v}</span></div>;

function Steps({ t, max, input }: { t: Threshold; max: number; input: EngineInput }) {
  const [n, d] = t.fraction.split('/').map(Number);
  return <div>
    <Row k="Custody up to the review date" v={`${Math.max(0, Math.round((Date.parse(input.asOf) - Date.parse(input.custody)) / 864e5))} days`} />
    <Row k={`Required period: ${max} × ${n} ÷ ${d}`} v={`${t.months} months${t.extraDays ? ` ${t.extraDays} days` : ''}`} />
    <Row k={`Base threshold: ${show(input.custody)} + ${t.months} months`} v={show(t.base)} />
    <Row k="Excluded delay caused by the accused" v={`+ ${t.excluded} days`} />
    <Row k="Adjusted eligibility date" v={show(t.adjusted)} em />
    <Row k="Review date" v={show(input.asOf)} />
    <Row k={t.daysPast >= 0 ? 'Days past adjusted threshold' : 'Days until adjusted threshold'} v={`${Math.abs(t.daysPast)} days`} em />
  </div>;
}
/** Custody drawn to scale: served period, excluded days and the review date. */
function Line({ t, input }: { t: Threshold; input: EngineInput }) {
  const day = (x: string) => Date.parse(x) / 864e5; const a = day(input.custody), end = Math.max(day(t.adjusted), day(input.asOf)), w = Math.max(1, end - a);
  const p = (x: string) => ((day(x) - a) / w) * 100;
  return <div className="my-4" aria-hidden="true">
    <div className="relative h-7 overflow-hidden rounded bg-[#e6e2d4]">
      <div className="absolute inset-y-0 left-0 bg-teal" style={{ width: `${p(t.base)}%` }} /><div className="absolute inset-y-0 bg-gold" style={{ left: `${p(t.base)}%`, width: `${p(t.adjusted) - p(t.base)}%` }} />
      {t.daysPast > 0 && <div className="absolute inset-y-0 bg-[#8fc3a3]" style={{ left: `${p(t.adjusted)}%`, right: 0 }} />}
      <div className="absolute inset-y-0 w-1 bg-navy" style={{ left: `calc(${p(input.asOf)}% - 4px)` }} />
    </div>
    <div className="mt-1.5 flex flex-wrap gap-x-4 text-[13px] text-mute">{[['bg-teal', 'Required period'], ['bg-gold', 'Excluded days'], ['bg-[#8fc3a3]', 'Past threshold'], ['bg-navy', 'Review date']].map(([c, l]) => <span key={l} className="flex items-center gap-1.5"><i className={`size-3 rounded-sm ${c}`} />{l}</span>)}</div>
  </div>;
}

export function Working({ r, input, table, cleared }: { r: Result; input: EngineInput; table: Offence[]; cleared?: string }) {
  const [bg, Icon, colour] = LOOK[r.status];
  const facts: [string, string, FieldKey][] = [
    ['Date of custody', show(input.custody), 'custody'], ['Offence', input.offences.map((x) => `${x}${table.find((o) => o.code === x) ? ` (${table.find((o) => o.code === x)!.title})` : ''}`).join(', ') || '–', 'offences'],
    ['First-time offender', { yes: 'Yes', no: 'No', unknown: 'Unknown' }[input.firstTime], 'firstTime'], ['Pending cases (including this one)', String(input.caseCount ?? 'Not recorded'), 'caseCount'], ['Delay caused by the accused', input.excludedDays === null ? 'Not recorded' : `${input.excludedDays} days`, 'excludedDays']];
  return (
    <div className="grid gap-4">
      <div className={`rounded-lg p-4 text-white ${bg}`} role="status"><div className="flex items-center gap-3"><Icon size={30} className="shrink-0" /><div><p className="text-[13.5px]">{colour} result, rules v{r.ruleVersion}</p><p className="font-serif text-[20px] leading-tight font-semibold">{r.headline}</p></div></div></div>
      {cleared && <div className="rounded-lg bg-okp p-3 text-[14.5px] text-ok"><b>Legal flag cleared by the reviewing lawyer.</b> {cleared}</div>}
      {r.notes.map((n) => <div key={n} className={`rounded-lg p-3 text-[14.5px] ${n.startsWith('URGENT') ? 'bg-badp font-semibold text-bad' : 'bg-tealp text-teal'}`}>{n}</div>)}
      <div className="grid gap-4 lg:grid-cols-2">
        <div><h3 className="mb-1">Input facts</h3>{facts.map(([k, v, f]) => <div key={k} className="flex justify-between gap-4 border-b border-[#ece8dc] py-2 last:border-0"><span>{k}</span><span className="text-right">{v}<span className={`block text-[13px] ${input.unverified.includes(f) ? 'font-semibold text-warn' : 'text-ok'}`}>{input.unverified.includes(f) ? 'Not verified' : 'Verified'}</span></span></div>)}</div>
        <div><h3 className="mb-1">Working</h3>
          {r.rule && <p className="mb-2 rounded bg-ivory p-2.5 text-[14.5px]">{r.rule}</p>}
          {r.maxMonths !== null && <Row k="Maximum sentence" v={`${r.maxMonths} months`} />}
          {r.threshold && <><Steps t={r.threshold} max={r.maxMonths!} input={input} /><Line t={r.threshold} input={input} /></>}
          {r.alternatives.map((t) => <div key={t.label} className="mt-3"><p className="font-semibold">If {t.label === 'First-time offender' ? 'a first-time offender' : 'not a first-time offender'}</p><Steps t={t} max={r.maxMonths!} input={input} /></div>)}
          {!r.threshold && !r.alternatives.length && <p className="text-mute">No date is calculated for this record.</p>}
          {r.status === 'REVIEW' && (r.threshold || r.alternatives.length > 0) && <p className="text-[14px] text-warn">Working shown for the reviewer only. It is not a result.</p>}
        </div>
        <div><h3 className="mb-1">Reasons</h3><ul className="list-disc pl-5">{r.reasons.map((x) => <li key={x}>{x}</li>)}</ul></div>
        <div><h3 className="mb-1">Flags and unverified facts</h3>{r.flags.length + r.unverified.length === 0 ? <p className="text-mute">None.</p> : <ul className="grid gap-1.5">{r.flags.map((x) => <li key={x} className="rounded bg-warnp px-3 py-1.5 font-semibold text-warn">{x}</li>)}{r.unverified.map((x) => <li key={x} className="rounded bg-[#eceade] px-3 py-1.5">Not verified: {FIELD_LABEL[x as FieldKey]}</li>)}</ul>}</div>
      </div>
      <p className="border-t border-line pt-3 text-[13.5px] text-mute">{DISCLAIMER}</p>
    </div>
  );
}
