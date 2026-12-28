import { useState } from 'react';
import { LuMap, LuPlay, LuRotateCcw } from 'react-icons/lu';
import { markSeen } from '../accounts';
import { can, learn, runTests, rulesNow } from '../actions';
import { PEOPLE, show } from '../data';
import { ROLE_INFO } from '../roles';
import { useStore } from '../store';
import { Player } from '../tutorial';
import type { Role } from '../types';
import { CaseLink, Card, Empty, Head, Notice, Tag } from '../ui';

export function Help({ tour, guide }: { tour: () => void; guide: () => void }) {
  const { s, say } = useStore(); const [r, setR] = useState<Role>(s.role!);
  return <><Head title="How to use Jamanat-Saathi" sub="Watch the video, repeat the walkthrough or read the steps for your role."><button className="btn teal" onClick={tour}><LuMap /> Dashboard walkthrough</button><button className="btn" onClick={guide}><LuPlay /> Guided demonstration</button></Head>
    <div className="grid items-start gap-4 xl:grid-cols-[1.7fr_1fr]"><Card title="Tutorial video"><Player role={s.role} /></Card>
      <div className="grid gap-4"><Card title="Steps for each role"><div className="mb-3 flex flex-wrap gap-1.5">{(['sup', 'dlsa', 'utrc'] as Role[]).map((x) => <button key={x} aria-pressed={r === x} className={`btn sm ${r === x ? 'pri' : ''}`} onClick={() => setR(x)}>{PEOPLE[x].title}</button>)}</div><p className="mb-2 text-mute">{ROLE_INFO[r].intro}</p><ol className="grid list-decimal gap-2 pl-5">{ROLE_INFO[r].tasks.map((t) => <li key={t}>{t}</li>)}</ol></Card>
        <Card title="Introduction"><p className="mb-3">The welcome and video appear once for each account. You can show them again at the next sign-in.</p><button className="btn" onClick={() => { markSeen(false); say('The introduction will appear the next time this account signs in.'); }}><LuRotateCcw /> Show the introduction again</button></Card></div></div></>;
}

const W = { LIKELY: 'Likely eligible', REVIEW: 'Legal review', NOT: 'Not eligible' };
export function Learning() {
  const { s, run } = useStore(); const ok = can(s, 'law'), tests = runTests(s), bad = tests.filter((t) => t.got !== t.expect).length;
  return <><Head title="Learning loop" sub="Corrections, overrides and court outcomes are collected here. The system never changes its own rules. A lawyer decides what to keep." />
    {!ok && <div className="mb-4"><Notice>You can view this page. Only the DLSA Officer / Panel Lawyer can act on a lesson.</Notice></div>}
    <div className="grid items-start gap-4 xl:grid-cols-2"><Card title="Lessons from cases" note="A lawyer can turn a lesson into a test case, using the facts as they stand now.">{s.lessons.length ? <ul className="grid gap-3">{s.lessons.map((l) => <li key={l.n} className="border-b border-line pb-3 last:border-0"><div className="flex flex-wrap items-center gap-2"><Tag tone="info">{l.kind}</Tag><CaseLink c={s.cases.find((c) => c.id === l.ref)!} tab="timeline" /><span className="text-[13.5px] text-mute">{show(l.date)}</span></div><p className="my-1.5">{s.role === 'utrc' && l.kind === 'Fact corrected' ? 'Detail hidden for this role' : l.text}</p>{l.status === 'new' ? <div className="flex gap-2"><button className="btn sm teal" disabled={!ok} onClick={() => run((x) => learn(x, l.n, true), 'Added to the test set.')}>Add to test set</button><button className="btn sm" disabled={!ok} onClick={() => run((x) => learn(x, l.n, false))}>Dismiss</button></div> : <Tag>{l.status === 'added' ? 'Added to test set' : 'Dismissed'}</Tag>}</li>)}</ul> : <Empty>No lessons yet. Correct a fact, clear a flag or record a court outcome and it will appear here.</Empty>}</Card>
      <Card title="Test set" note={`Checked now against rule set v${rulesNow(s).version} and the current offence table.`}><div className="mb-3"><Notice tone={bad ? 'bad' : 'ok'}>{bad ? `${bad} of ${tests.length} tests no longer give the expected result. Review the last rule or offence change.` : `All ${tests.length} tests give the expected result.`}</Notice></div><div className="scroll"><table><thead><tr><th>Test</th><th>Expected</th><th>Current</th><th>Result</th></tr></thead><tbody>{tests.map((t, i) => <tr key={i}><td>{t.name}<span className="block text-[13px] text-mute">Added by {t.addedBy}</span></td><td>{W[t.expect]}</td><td>{W[t.got]}</td><td><Tag tone={t.got === t.expect ? 'ok' : 'bad'}>{t.got === t.expect ? 'Pass' : 'Check'}</Tag></td></tr>)}</tbody></table></div></Card></div></>;
}
