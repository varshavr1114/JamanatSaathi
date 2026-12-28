import { useState } from 'react';
import { LuPin, LuSearch } from 'react-icons/lu';
import { ageing, canDraft, finalised, pin, resultFor, setStage, stageOf, statusOf, can, reviewValid, nextAction } from '../actions';
import { STAGES, TARGET, show } from '../data';
import { useStore } from '../store';
import type { Case } from '../types';
import { CaseLink, Card, cap, Empty, Head, nameOf, Notice, StageTag, StatusTag, Tag } from '../ui';

const FILTERS: [string, string][] = [['all', 'All records'], ['likely', 'Likely eligible'], ['review', 'Needs legal review'], ['not', 'Not eligible'], ['draft', 'Draft pending'], ['filed', 'Filed'], ['awaiting', 'Awaiting decision'], ['unassessed', 'Not assessed']];
export function Triage({ start }: { start?: string }) {
  const { s, run, go } = useStore();
  const [q, setQ] = useState(''), [sort, setSort] = useState('days'); const f = start && FILTERS.some(([k]) => k === start) ? start : 'all';
  const days = (c: Case) => resultFor(s, c).threshold?.daysPast ?? null;
  const rows = s.cases.filter((c) => {
    const st = statusOf(s, c), sg = stageOf(c);
    const ok = { all: true, likely: st === 'LIKELY', review: st === 'REVIEW', not: st === 'NOT', draft: st === 'LIKELY' && sg === 'IDENTIFIED', filed: !!c.stages.FILED, awaiting: sg === 'FILED' || sg === 'LISTED', unassessed: !st }[f];
    return ok && `${c.id} ${can(s, 'names') ? c.name : ''} ${c.offences.join(' ')} ${c.caseNo}`.toLowerCase().includes(q.trim().toLowerCase());
  }).sort((a, b) => {
    if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
    const open = (c: Case) => (c.stages.DECIDED ? 1 : 0); if (open(a) !== open(b)) return open(a) - open(b);
    if (sort === 'women' && a.gender !== b.gender) return a.gender === 'F' ? -1 : b.gender === 'F' ? 1 : 0;
    if (sort === 'children' && a.children !== b.children) return a.children === 'yes' ? -1 : b.children === 'yes' ? 1 : 0;
    if (sort === 'legal') { const f = (c: Case) => (statusOf(s, c) === 'REVIEW' ? 0 : 1); if (f(a) !== f(b)) return f(a) - f(b); }
    if (sort === 'pending') { const f = (c: Case) => (stageOf(c) && !c.stages.DECIDED ? 0 : 1); if (f(a) !== f(b)) return f(a) - f(b); }
    if (sort === 'custody') return a.custody < b.custody ? -1 : 1;
    if (sort === 'id') return a.id < b.id ? -1 : 1;
    return (days(b) ?? -1e6) - (days(a) ?? -1e6);
  });
  return (
    <>
      <Head title="Triage and priority list" sub="Order follows the sort rule you choose. Decided cases go to the end. The women and young-children sorts follow the Supreme Court directions cited in the proposal. No person is scored for risk, guilt or flight." />
      <Card>
        <div className="mb-3 grid gap-3 md:grid-cols-[1fr_300px]">
          <label><span>Search</span><div className="relative"><LuSearch className="absolute top-3 left-3 text-mute" /><input id="tri-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ID, name, offence or case number" style={{ paddingLeft: 34 }} /></div></label>
          <label><span>Sort by</span><select id="tri-sort" value={sort} onChange={(e) => setSort(e.target.value)}><option value="days">Days past eligibility</option><option value="women">Women first, then days past eligibility</option><option value="children">Verified young children first, then days</option><option value="legal">Awaiting legal verification first</option><option value="pending">Pending applications first</option><option value="custody">Longest custody</option><option value="id">Prisoner ID</option></select></label>
        </div>
        <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Filter">{FILTERS.map(([k, t]) => <button key={k} aria-pressed={f === k} onClick={() => go(k === 'all' ? 'list' : `list-${k}`)} className={`btn sm ${f === k ? 'pri' : ''}`}>{t}</button>)}</div>
        <div className="scroll"><table><thead><tr><th>Prisoner</th><th>Custody since</th><th>Offence</th><th>Result</th><th>Adjusted date</th><th className="text-right!">Days past</th><th>Review</th><th>Application</th><th>Order</th></tr></thead><tbody>
          {rows.map((c) => { const t = resultFor(s, c).threshold, a = c.assessed; return (
            <tr key={c.id} className={c.pinned ? 'bg-goldp' : ''}>
              <td className="min-w-36"><CaseLink c={c} /><div>{nameOf(s, c)}</div><div className="text-[13px] text-mute">{{ M: 'Man', F: 'Woman', O: 'Other' }[c.gender]}{c.children === 'yes' ? ', young child' : ''}</div></td>
              <td className="whitespace-nowrap">{show(c.custody)}</td><td>{c.offences.join(', ')}</td><td className="min-w-40"><StatusTag s={s} c={c} /></td>
              <td className="whitespace-nowrap">{a && t ? show(t.adjusted) : '–'}</td><td className="text-right tabular-nums">{a && t ? (t.daysPast >= 0 ? t.daysPast : `in ${-t.daysPast}`) : '–'}</td>
              <td>{c.review?.decision === 'returned' ? <Tag tone="warn">Returned</Tag> : reviewValid(s, c) ? <Tag tone="ok">Approved</Tag> : <Tag>Pending</Tag>}</td><td><StageTag s={s} c={c} /></td>
              <td><button className="btn sm" disabled={s.role !== 'sup'} title="Move to top (superintendent only)" aria-label={`${c.pinned ? 'Unpin' : 'Pin'} ${c.id}`} onClick={() => run((x) => pin(x, c.id, 'Superintendent decision'))}><LuPin /></button></td>
            </tr>); })}
        </tbody></table></div>
        {!rows.length && <Empty>No records match this search and filter.</Empty>}
        <p className="mt-3 text-[13.5px] text-mute">{rows.length} of {s.cases.length} records. The dates for cases under legal review are working dates only, not a result.</p>
      </Card>
    </>
  );
}

function Queue({ rows, tab, act, none }: { rows: Case[]; tab: string; act: string; none: string }) {
  const { s, go } = useStore();
  if (!rows.length) return <Empty>{none}</Empty>;
  return <div className="scroll"><table><thead><tr><th>Record</th><th>Name</th><th>Offence</th><th>Result</th><th>Why it is here</th><th></th></tr></thead><tbody>{rows.map((c) => (
    <tr key={c.id}><td><CaseLink c={c} tab={tab} /></td><td>{nameOf(s, c)}</td><td>{c.offences.join(', ')}</td><td><StatusTag s={s} c={c} /></td><td className="max-w-80">{resultFor(s, c).flags.join('; ') || (c.draft ? `Checklist ${Object.values(c.checks).filter(Boolean).length} of 6` : resultFor(s, c).reasons[0])}</td><td><button className="btn sm" onClick={() => go(`case-${c.id}-${tab}`)}>{act}</button></td></tr>))}</tbody></table></div>;
}
export function ExtractionQueue() {
  const { s } = useStore(); const rows = s.cases.filter((c) => Object.values(c.fields).some((f) => f.state !== 'verified'));
  return <><Head title="Extraction review" sub="Values read from documents stay unverified until a person checks them against the source." /><Card title={`${rows.length} records with unverified fields`}><Queue rows={rows} tab="facts" act="Check fields" none="Every field on every record has been verified." /></Card></>;
}
export function ReviewQueue() {
  const { s } = useStore(); const flags = s.cases.filter((c) => statusOf(s, c) === 'REVIEW'), drafts = s.cases.filter((c) => c.draft && !c.stages.FILED && !finalised(s, c));
  return <><Head title="Review and sign-off" sub="A DLSA lawyer decides every legal question and approves every draft." />{!can(s, 'review') && <div className="mb-4"><Notice>You can view this queue. Switch to the DLSA Officer / Panel Lawyer role to record decisions.</Notice></div>}
    <div className="grid gap-4"><Card title="Legal flags and unverified facts"><Queue rows={flags} tab="review" act="Review" none="No flagged records." /></Card><Card title="Drafts awaiting approval"><Queue rows={drafts} tab="review" act="Check draft" none="No drafts are waiting." /></Card></div></>;
}
export function Applications() {
  const { s } = useStore(); const open = s.cases.filter((c) => !c.stages.FILED);
  return <><Head title="Section 479(3) applications" sub="The system prepares drafts. It never submits anything to a court." /><div className="grid gap-4">
    <Card title="Ready to draft"><Queue rows={open.filter((c) => canDraft(s, c) && !c.draft)} tab="draft" act="Draft" none="No verified, likely eligible records are waiting for a draft." /></Card>
    <Card title="Drafts under review"><Queue rows={open.filter((c) => c.draft && !finalised(s, c))} tab="draft" act="Open draft" none="No drafts under review." /></Card>
    <Card title="Approved, waiting for the superintendent"><Queue rows={open.filter((c) => finalised(s, c))} tab="draft" act="Open draft" none="No approved drafts are waiting." /></Card></div></>;
}

export function StageForm({ c }: { c: Case }) {
  const { s, run } = useStore(); const cur = stageOf(c); const next = cur ? STAGES[STAGES.indexOf(cur) + 1] : null;
  const [d, setD] = useState(s.asOf), [out, setOut] = useState<Case['outcome']>(''), [sure, setSure] = useState(false);
  if (!cur) return <p className="text-mute">Tracking starts when the record is identified as likely eligible.</p>;
  if (cur === 'IDENTIFIED' || cur === 'DRAFTED') return <p className="text-mute">Next: {nextAction(s, c)[1].toLowerCase()} ({nextAction(s, c)[0]}).</p>;
  if (!next || (cur === 'DECIDED' && c.outcome !== 'granted')) return <p className="text-mute">No further stage to record.</p>;
  const filing = next === 'FILED', allowed = can(s, filing ? 'file' : 'stage'), ready = !filing || finalised(s, c);
  return (
    <div className="grid gap-3">
      <p className="font-semibold">Next stage: {cap(next)}</p>
      {filing && !ready && <Notice tone="warn">Waiting for the completed checklist and lawyer approval.</Notice>}
      {!allowed && <Notice>{filing ? 'Only the Jail Superintendent can confirm filing.' : 'Your role can view stages but not update them.'}</Notice>}
      <label><span>Date recorded</span><input id="stage-date" type="date" value={d} max={s.asOf} min={c.stages[cur]} onChange={(e) => setD(e.target.value)} /></label>
      {next === 'DECIDED' && <label><span>Outcome in the court order</span><select id="stage-out" value={out} onChange={(e) => setOut(e.target.value as Case['outcome'])}><option value="">Select</option><option value="granted">Release granted</option><option value="refused">Not granted</option><option value="other">Other direction</option></select></label>}
      {filing && <label className="flex! gap-2"><input id="stage-sure" type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} /><div className="text-[14.5px]">I confirm that the signed application was filed in court by the prison, outside this system. (Demo confirmation.)</div></label>}
      <button className="btn pri" disabled={!allowed || !ready || (filing && !sure) || (next === 'DECIDED' && !out)} onClick={() => { run((x) => setStage(x, c.id, next, d, out), `${c.id}: ${cap(next)} recorded in the demo.`); setSure(false); }}>{filing ? 'Record filing' : `Record as ${next.toLowerCase()}`}</button>
    </div>
  );
}

export function Tracking() {
  const { s } = useStore(); const late = s.cases.filter((c) => ageing(s, c)?.late).length;
  return (
    <>
      <Head title="Case tracking" sub="Each record sits at its latest stage. Open one to see its history or record the next stage." />
      {late > 0 && <div className="mb-4"><Notice tone="bad"><b>{late} cases are past their service target.</b> They are listed first in each column.</Notice></div>}
      <div className="scroll pb-2"><div className="grid min-w-[1180px] grid-cols-7 gap-3">{STAGES.map((st, i) => { const rows = s.cases.filter((c) => stageOf(c) === st).sort((a, b) => (ageing(s, b)?.days ?? 0) - (ageing(s, a)?.days ?? 0)); return (
        <section key={st} className="rounded-lg bg-[#efebdd] p-2">
          <div className="mb-2 px-1"><h2 className="flex justify-between">{cap(st)} <span className="tabular-nums">{rows.length}</span></h2><p className="text-[13px] text-mute">{s.cases.filter((c) => c.stages[st]).length} reached this stage{TARGET[st] ? `. Target ${TARGET[st]} days` : ''}</p></div>
          <div className="grid gap-2">{rows.map((c) => { const a = ageing(s, c); return <div key={c.id} className={`card p-3 text-[14px] ${a?.late ? 'border-bad!' : ''}`}><CaseLink c={c} tab="timeline" /><div>{nameOf(s, c)}</div><div className="text-mute">Since {show(c.stages[st]!)}</div>{a && <Tag tone={a.late ? 'bad' : 'plain'}>{a.days} days pending</Tag>}<div className="mt-1 border-t border-line pt-1 text-[13px]">{nextAction(s, c)[0] === '–' ? 'No further action' : <><b>{nextAction(s, c)[0]}:</b> {nextAction(s, c)[1].toLowerCase()}</>}</div>{c.outcome && <div className="mt-1">Order: {{ granted: 'release granted', refused: 'not granted', other: 'other direction' }[c.outcome]}</div>}</div>; })}{!rows.length && <p className="p-2 text-[14px] text-mute">None</p>}</div>
        </section>); })}</div></div>
      <p className="mt-3 text-[13.5px] text-mute">Service targets are demo settings, not statutory time limits. Outcomes shown are invented sample data.</p>
    </>
  );
}
