import { LuFilePlus2, LuListChecks, LuFlaskConical, LuCirclePlay } from 'react-icons/lu';
import { ageing, assessAll, can, find, resultFor, statusOf } from '../actions';
import { Bars, Columns } from '../charts';
import { STAGES, WORKED, show } from '../data';
import { metrics } from '../metrics';
import { useStore } from '../store';
import { CaseLink, Card, cap, Empty, Head, nameOf, Notice, StageTag, StatusTag } from '../ui';

export function Dashboard({ film }: { film: () => void }) {
  const { s, run, go, say } = useStore(); const m = metrics(s);
  const identify = () => { const got = run((x) => assessAll(x)); if (got) say(got.length ? `Newly identified as likely eligible: ${got.join(', ')}.` : 'All records reassessed. No new likely eligible cases.'); };
  const kpi: [string, number, string][] = [
    [`Screened, of ${m.total} records`, m.assessed, 'list'], ['Likely eligible', m.likely, 'list-likely'], ['Need legal review', m.review, 'list-review'],
    ['Not eligible under configured rules', m.not, 'list-not'], ['Drafts awaiting review', m.toReview, 'applications'], ['Applications filed', m.filed, 'tracking'], ['Awaiting court decision', m.awaiting, 'list-awaiting'], ['Resulting in release', m.released, 'tracking']];
  const reviewQ = s.cases.filter((c) => statusOf(s, c) === 'REVIEW');
  const soon = s.cases.filter((c) => { const r = resultFor(s, c); return r.kind === 'NOT_YET' && r.threshold!.daysPast >= -30; });
  return (
    <>
      <Head title="Undertrial eligibility overview" sub={`Sample District, as on ${show(s.asOf)}. All figures are simulated and are calculated from the sample records.`}>
        <button data-tour="identify" className="btn teal" onClick={identify} disabled={!can(s, 'assess')}><LuListChecks /> Identify eligible undertrials</button>
        <button data-tour="add" className="btn pri" onClick={() => go('intake')} disabled={!can(s, 'edit')}><LuFilePlus2 /> Add new prisoner record</button>
        <button className="btn" onClick={film}><LuCirclePlay /> Watch tutorial</button>
      </Head>
      {m.unassessed > 0 && <div className="mb-4"><Notice tone="warn"><b>{m.unassessed === 1 ? '1 record has' : `${m.unassessed} records have`} not been assessed.</b> Use “Identify eligible undertrials” to run the rules engine.</Notice></div>}
      <div data-tour="kpi" className="card mb-4 grid grid-cols-2 overflow-hidden md:grid-cols-4">
        {kpi.map(([label, v, to]) => (
          <button key={label} onClick={() => go(to)} className="-mt-px -ml-px border-t border-l border-line p-4 text-left hover:bg-ivory">
            <span className="block font-serif text-[34px] leading-none font-semibold text-navy tabular-nums">{v}</span><span className="mt-1 block text-[14px] text-mute">{label}</span>
          </button>))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Eligibility result" note="Assessed records">
          <Bars data={[{ label: 'Likely eligible', value: m.likely, color: '#1e7145' }, { label: 'Needs legal review', value: m.review, color: '#c98a12' }, { label: 'Date not reached', value: m.notYet, color: '#c4666a' }, { label: 'Excluded offence', value: m.excluded, color: '#a3282e' }]} />
        </Card>
        <Card tour="stages" title="Application stages" note="Records that have reached each stage"><Bars data={STAGES.map((x, i) => ({ label: cap(x), value: m.reached[i] }))} onPick={() => go('tracking')} /></Card>
        <Card title="Identified each month" note="Date of first identification"><Columns data={m.trend} unit="identified" /></Card>
        <Card title="Worked cases" note="The three cases in the proposal" right={<button className="btn sm" onClick={() => go('worked')}><LuFlaskConical /> Demo mode</button>}>
          <ul className="grid gap-2">{WORKED.map((id) => { const c = find(s, id); return <li key={id} className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2 last:border-0"><CaseLink c={c} tab={c.worked === 'A' ? 'facts' : 'rules'}>Case {c.worked}: {c.offences.join(', ')}</CaseLink><StatusTag s={s} c={c} /></li>; })}</ul>
        </Card>
        <Card tour="ageing" title="Ageing alerts" note="Past the demo service target for the stage">
          {m.late.length ? <ul className="grid gap-2">{m.late.slice(0, 6).map((c) => <li key={c.id} className="flex flex-wrap justify-between gap-2"><CaseLink c={c} tab="timeline" /><StageTag s={s} c={c} /></li>)}</ul> : <Empty>No overdue cases.</Empty>}
          {soon.length > 0 && <p className="mt-3 border-t border-line pt-2 text-[14px] text-mute">Threshold within 30 days: {soon.map((c, i) => <span key={c.id}>{i > 0 && ', '}<CaseLink c={c} tab="rules" /></span>)}</p>}
        </Card>
        <Card tour="reviewq" title="Awaiting legal review" note={`${reviewQ.length} records`} right={<button className="btn sm" onClick={() => go('review')}>Open queue</button>}>
          <ul className="grid gap-2">{reviewQ.slice(0, 5).map((c) => <li key={c.id} className="text-[14px]"><CaseLink c={c} tab="rules" /> <span className="text-mute">{resultFor(s, c).flags[0] ?? 'Facts not yet verified'}</span></li>)}</ul>
        </Card>
        <Card tour="district" title="District summary" note="Totals for each prison in the sample district" className="lg:col-span-3"><div className="scroll"><table><thead><tr><th>Prison</th>{['Screened', 'Likely eligible', 'Need review', 'Filed', 'Overdue'].map((h) => <th key={h} className="text-right!">{h}</th>)}</tr></thead><tbody>{m.prisons.map((x) => <tr key={x.p} className="tabular-nums"><td className="font-semibold">{x.p}</td>{[x.screened, x.likely, x.review, x.filed, x.late].map((n, i) => <td key={i} className="text-right">{n}</td>)}</tr>)}</tbody></table></div></Card>
        <Card title="Recently updated" className="lg:col-span-3">
          <div className="scroll"><table><thead><tr><th>Record</th><th>Name</th><th>Last action</th><th>Result</th><th>Application</th></tr></thead><tbody>
            {[...s.cases].sort((a, b) => b.updated - a.updated).slice(0, 5).map((c) => <tr key={c.id}><td><CaseLink c={c} /></td><td>{nameOf(s, c)}</td><td className="max-w-96">{c.history[c.history.length - 1].text}</td><td><StatusTag s={s} c={c} /></td><td><StageTag s={s} c={c} /></td></tr>)}
          </tbody></table></div>
        </Card>
      </div>
    </>
  );
}
