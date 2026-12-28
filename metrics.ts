import { ageing, resultFor, stageOf, statusOf } from './actions';
import { STAGES } from './data';
import { daysBetween } from './engine';
import type { Case, State } from './types';

export function metrics(s: State) {
  const by = (f: (c: Case) => unknown) => s.cases.filter(f).length;
  const filed = s.cases.filter((c) => c.stages.FILED && c.stages.IDENTIFIED);
  const gaps = filed.map((c) => daysBetween(c.stages.IDENTIFIED!, c.stages.FILED!));
  const months: { key: string; label: string }[] = [];
  const [y, m] = s.asOf.split('-').map(Number);
  for (let i = 4; i >= 0; i--) { const d = new Date(Date.UTC(y, m - 1 - i, 1)); months.push({ key: d.toISOString().slice(0, 7), label: d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' }) }); }
  const age = s.cases.map((c) => ageing(s, c)).filter(Boolean) as NonNullable<ReturnType<typeof ageing>>[];
  return {
    total: s.cases.length, assessed: by((c) => c.assessed), unassessed: by((c) => !c.assessed),
    likely: by((c) => statusOf(s, c) === 'LIKELY'), review: by((c) => statusOf(s, c) === 'REVIEW'), not: by((c) => statusOf(s, c) === 'NOT'),
    excluded: by((c) => statusOf(s, c) === 'NOT' && resultFor(s, c).kind === 'EXCLUDED'), notYet: by((c) => statusOf(s, c) === 'NOT' && resultFor(s, c).kind === 'NOT_YET'),
    drafted: by((c) => c.stages.DRAFTED), filed: filed.length, awaiting: by((c) => ['FILED', 'LISTED'].includes(stageOf(c) ?? '')),
    toReview: by((c) => stageOf(c) === 'DRAFTED'),
    prisons: [...new Set(s.cases.map((c) => c.prison))].map((p) => { const n = (f: (c: Case) => unknown) => by((c) => c.prison === p && f(c)); return { p, screened: n((c) => c.assessed), likely: n((c) => statusOf(s, c) === 'LIKELY'), review: n((c) => statusOf(s, c) === 'REVIEW'), filed: n((c) => c.stages.FILED), late: n((c) => ageing(s, c)?.late) }; }),
    decided: by((c) => c.stages.DECIDED), released: by((c) => c.stages.RELEASED),
    reached: STAGES.map((x) => by((c) => c.stages[x])), at: STAGES.map((x) => by((c) => stageOf(c) === x)),
    trend: months.map((x) => ({ label: x.label, value: by((c) => c.stages.IDENTIFIED?.startsWith(x.key)) })),
    avgFile: gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : null, within7: gaps.filter((g) => g <= 7).length,
    ageBands: ([['0–7 days', 0, 7], ['8–14 days', 8, 14], ['15–30 days', 15, 30], ['Over 30 days', 31, 9999]] as const).map(([label, a, b]) => ({ label, value: age.filter((x) => x.days >= a && x.days <= b).length })),
    late: s.cases.filter((c) => ageing(s, c)?.late).sort((a, b) => ageing(s, b)!.days - ageing(s, a)!.days),
    gender: ([['Men', 'M'], ['Women', 'F'], ['Other', 'O']] as const).map(([label, g]) => ({ label, value: by((c) => c.gender === g) })).filter((x) => x.value),
    offences: Object.entries(s.cases.flatMap((c) => c.offences).reduce<Record<string, number>>((a, x) => ({ ...a, [x]: (a[x] ?? 0) + 1 }), {})).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value),
  };
}
/** Public view: hide groups under 5. If only one group is hidden, hide the next smallest too, so it cannot be worked out by subtraction. */
export function suppress<T extends { value: number }>(xs: T[], on: boolean): (Omit<T, 'value'> & { value: number | null })[] {
  if (!on) return xs;
  const hide = new Set(xs.filter((x) => x.value > 0 && x.value < 5));
  if (hide.size === 1) { const next = xs.filter((x) => !hide.has(x) && x.value > 0).sort((a, b) => a.value - b.value)[0]; if (next) hide.add(next); }
  return xs.map((x) => ({ ...x, value: hide.has(x) ? null : x.value }));
}
