import { useState } from 'react';
import { can, find, rulesNow, saveOffence, saveRules } from '../actions';
import { CASES, OPEN_QUESTIONS, WORKED, show } from '../data';
import { evaluate } from '../engine';
import { useStore } from '../store';
import type { EngineInput, Offence } from '../types';
import { Card, CaseLink, DISCLAIMER, Empty, Head, Notice, Tag } from '../ui';
import { FieldInput } from './Record';
import { Working } from './Working';

const LABEL = { verified: ['ok', 'Lawyer-verified sample entry'], illustrative: ['info', 'Illustrative demonstration entry'], unmapped: ['warn', 'Unmapped – legal review required'] } as const;
export function OffenceTable() {
  const { s, run } = useStore(); const [q, setQ] = useState(''), [law, setLaw] = useState(''), [e, setE] = useState<Offence | null>(null), [why, setWhy] = useState('');
  const rows = s.offences.filter((o) => (!law || o.law === law) && `${o.code} ${o.title}`.toLowerCase().includes(q.trim().toLowerCase())); const ok = can(s, 'law');
  return (
    <>
      <Head title="Offence and punishment table" sub="A small sample, not a complete list. The rules engine reads maximum sentences only from this table."><button className="btn pri" disabled={!ok} onClick={() => { setE({ code: '', law: 'BNS', title: '', maxMonths: null, deathOrLife: false, special: false, punishment: '', status: 'illustrative', source: '', version: 0 }); setWhy(''); }}>Add offence</button></Head>
      {!ok && <div className="mb-4"><Notice>Only the DLSA Officer / Panel Lawyer can change this table.</Notice></div>}
      {e && <div className="mb-4"><Card title={e.version ? `Edit ${e.code}` : 'New offence'}><div className="grid gap-3 md:grid-cols-3">
        <label><span>Provision</span><input id="o-code" value={e.code} disabled={!!e.version} onChange={(x) => setE({ ...e, code: x.target.value })} /></label><label><span>Description</span><input id="o-title" value={e.title} onChange={(x) => setE({ ...e, title: x.target.value })} /></label>
        <label><span>Law</span><select id="o-law" value={e.law} onChange={(x) => setE({ ...e, law: x.target.value as Offence['law'], special: x.target.value === 'Special' })}><option>BNS</option><option>IPC</option><option>Special</option></select></label>
        <label><span>Maximum sentence, in months</span><input id="o-max" type="number" min={1} value={e.maxMonths ?? ''} onChange={(x) => setE({ ...e, maxMonths: x.target.value ? Math.round(+x.target.value) : null })} /></label>
        <label><span>Death or life imprisonment prescribed</span><select id="o-life" value={String(e.deathOrLife)} onChange={(x) => setE({ ...e, deathOrLife: x.target.value === 'null' ? null : x.target.value === 'true' })}><option value="false">No</option><option value="true">Yes</option><option value="null">Depends on facts</option></select></label>
        <label><span>Punishment in words</span><input id="o-pun" value={e.punishment} onChange={(x) => setE({ ...e, punishment: x.target.value })} /></label>
        <label><span>Verification status</span><select id="o-status" value={e.status} onChange={(x) => setE({ ...e, status: x.target.value as Offence['status'] })}>{Object.entries(LABEL).map(([k, v]) => <option key={k} value={k}>{v[1]}</option>)}</select></label>
        <label className="md:col-span-2"><span>Note for version history</span><input id="o-why" value={why} onChange={(x) => setWhy(x.target.value)} placeholder="Statute checked and reason for the change" /></label></div>
        <p className="mt-3 text-[14px] text-mute">In the demo, “Lawyer-verified” records a simulated sign-off by a fictional user.</p>
        <div className="mt-3 flex gap-2"><button className="btn teal" disabled={!e.code.trim() || !e.title.trim()} onClick={() => { if (run((x) => { saveOffence(x, { ...e, code: e.code.trim() }, why); return true; }, 'Saved as a new version. Affected approvals need fresh review.')) setE(null); }}>Save new version</button><button className="btn" onClick={() => setE(null)}>Cancel</button></div></Card></div>}
      <Card><div className="mb-3 grid gap-3 md:grid-cols-[1fr_220px]"><label><span>Search by section or offence</span><input id="o-q" value={q} onChange={(x) => setQ(x.target.value)} placeholder="303, theft, NDPS…" /></label><label><span>Law</span><select id="o-f" value={law} onChange={(x) => setLaw(x.target.value)}><option value="">All</option><option value="BNS">BNS</option><option value="IPC">IPC</option><option value="Special">Special laws</option></select></label></div>
        <div className="scroll"><table><thead><tr><th>Provision</th><th>Offence</th><th>Maximum punishment</th><th>Death or life</th><th>Verification</th><th>Source and version</th><th></th></tr></thead><tbody>{rows.map((o) => <tr key={o.code}><td className="font-semibold">{o.code}</td><td>{o.title}</td><td>{o.punishment}{o.maxMonths && o.status !== 'unmapped' ? <span className="block text-[13px] text-mute">{o.maxMonths} months used</span> : ''}</td><td>{o.status === 'unmapped' ? '–' : o.deathOrLife === null ? 'Depends on facts' : o.deathOrLife ? 'Yes' : 'No'}</td><td><Tag tone={LABEL[o.status][0]}>{o.status === 'unmapped' ? 'OFFENCE NOT MAPPED — LEGAL REVIEW REQUIRED.' : LABEL[o.status][1]}</Tag></td><td className="min-w-44 text-[13.5px]">v{o.version}. {o.source}</td><td><button className="btn sm" disabled={!ok} onClick={() => { setE({ ...o }); setWhy(''); scrollTo(0, 0); }}>Edit</button></td></tr>)}</tbody></table></div>
        {!rows.length && <Empty><b>OFFENCE NOT MAPPED — LEGAL REVIEW REQUIRED.</b> The engine never guesses a maximum sentence.</Empty>}</Card>
      <Card title="Version history" className="mt-4"><div className="scroll"><table><tbody>{s.offenceLog.map((h, i) => <tr key={i}><td className="whitespace-nowrap">{show(h.date)}</td><td className="font-semibold">{h.code} v{h.version}</td><td>{h.by}</td><td>{h.note}</td></tr>)}</tbody></table></div></Card>
    </>
  );
}

export function RulesPage() {
  const { s, run } = useStore(); const cur = rulesNow(s), ok = can(s, 'law');
  const [x, setX] = useState<EngineInput>({ custody: '2025-01-10', offences: ['BNS 303(2)'], firstTime: 'yes', caseCount: 1, excludedDays: 20, legalIssue: '', unverified: [], asOf: s.asOf }), [r, setR] = useState({ ...cur, note: '' });
  const num = (k: 'firstNum' | 'firstDen' | 'otherNum' | 'otherDen', l: string) => <label><span>{l}</span><input id={`r-${k}`} type="number" min={1} disabled={!ok} value={r[k]} onChange={(e) => setR({ ...r, [k]: Math.round(+e.target.value) })} /></label>;
  const input = { ...x, asOf: s.asOf };
  return (
    <>
      <Head title="Section 479 rules engine" sub={`Rule set v${cur.version}, dated ${show(cur.date)}. The same facts always give the same result.`} />
      <Card title="Try the calculation" note="Change any fact. Nothing here is saved to a record, and the facts are treated as verified.">
        <div className="mb-4 grid gap-3 md:grid-cols-4">{(['custody', 'firstTime', 'caseCount', 'excludedDays'] as const).map((k) => <label key={k}><span>{{ custody: 'Date of custody', firstTime: 'First-time offender', caseCount: 'Pending cases', excludedDays: 'Excluded days' }[k]}</span><FieldInput id={`t-${k}`} k={k} value={x[k]} onChange={(v) => setX({ ...x, [k]: v })} /></label>)}<div className="md:col-span-4"><label htmlFor="t-off"><span>Offence</span></label><FieldInput id="t-off" k="offences" value={x.offences} onChange={(v) => setX({ ...x, offences: v })} /></div></div>
        <Working r={evaluate(input, s.offences, cur)} input={input} table={s.offences} />
      </Card>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <Card title="Publish a new rule version" note={ok ? 'Existing approvals that relied on the old version must be given again.' : 'Only the DLSA lawyer can do this.'}>
          <div className="grid grid-cols-2 gap-3">{num('firstNum', 'First-time: numerator')}{num('firstDen', 'First-time: denominator')}{num('otherNum', 'Other: numerator')}{num('otherDen', 'Other: denominator')}
            {([['excludeDeathLife', 'Exclude offences carrying death or life imprisonment'], ['excludeAccusedDelay', 'Exclude delay caused by the accused']] as const).map(([k, l]) => <label key={k} className="col-span-2 flex! items-center gap-3"><input id={`r-${k}`} type="checkbox" disabled={!ok} checked={r[k]} onChange={(e) => setR({ ...r, [k]: e.target.checked })} /><div>{l}</div></label>)}
            <label className="col-span-2 flex! items-center gap-3"><input id="r-multi" type="checkbox" checked disabled readOnly /><div>Send multiple cases or offences to legal review (cannot be switched off)</div></label>
            <label className="col-span-2"><span>Reason for the change</span><input id="r-note" disabled={!ok} value={r.note} onChange={(e) => setR({ ...r, note: e.target.value })} placeholder="Judgment or amendment relied on" /></label></div>
          <button className="btn teal mt-3" disabled={!ok} onClick={() => { if (run((y) => { saveRules(y, r); return true; }, 'New rule version published in the demo.')) setR({ ...r, note: '' }); }}>Publish version</button>
        </Card>
        <div className="grid gap-4"><Card title="Open legal questions" note="The engine does not settle these."><dl className="grid gap-3">{OPEN_QUESTIONS.map(([q, a]) => <div key={q}><dt className="font-semibold">{q}</dt><dd className="text-mute">{a}</dd></div>)}</dl></Card>
          <Card title="Rule versions"><ul className="grid gap-2">{[...s.rules].reverse().map((v) => <li key={v.version}><b>v{v.version}</b>, {show(v.date)}, {v.by}. First-time {v.firstNum}/{v.firstDen}, other {v.otherNum}/{v.otherDen}. {v.note}</li>)}</ul></Card></div>
      </div>
    </>
  );
}

const TELL = [['Likely eligible', 'One theft case and a first-time offender. One-third of 36 months is 12 months, and 20 excluded days move the date to 30 January 2026.'], ['Needs legal review', 'Same facts, with a second pending case. The engine withholds a result so that a lawyer can examine Section 479(2).'], ['Not eligible under configured rules', 'Murder carries death or life imprisonment, so Section 479(1) does not apply and no draft is prepared.']];
export function Worked() {
  const { s } = useStore(); const [i, setI] = useState(-1); const base = CASES();
  const c = i >= 0 ? base[i] : null, input = c && { custody: c.custody, offences: c.offences, firstTime: c.firstTime, caseCount: c.caseCount, excludedDays: c.excludedDays, legalIssue: '', unverified: [], asOf: '2026-03-01' };
  return (
    <>
      <Head title="Three worked cases" sub="Fixed facts from the proposal, run live through the current rules on a review date of 1 March 2026. Facts are treated as verified." ><button className="btn teal" onClick={() => setI(i >= 2 ? 0 : i + 1)}>{i < 0 ? 'Run Case A' : i < 2 ? `Run Case ${'ABC'[i + 1]}` : 'Run again from Case A'}</button></Head>
      <div className="mb-4 grid gap-3 md:grid-cols-3">{TELL.map(([, d], k) => <button key={k} onClick={() => setI(k)} aria-pressed={i === k} className={`card p-4 text-left ${i === k ? 'border-teal! ring-2 ring-teal' : ''}`}><h2>Case {'ABC'[k]}: {base[k].offences[0]}</h2><p className="mt-1 text-[14.5px] text-mute">{d}</p></button>)}</div>
      {c && input ? <Card title={`Case ${c.worked}`} right={<span>Live record: <CaseLink c={find(s, WORKED[i])} tab="rules" /></span>}><Working r={evaluate(input, s.offences, rulesNow(s))} input={input} table={s.offences} /></Card> : <Empty>Press “Run Case A” to start.</Empty>}
      {!c && <p className="mt-3 text-[13.5px] text-mute">{DISCLAIMER}</p>}
    </>
  );
}
