import { useState } from 'react';
import { LuCopy, LuDownload } from 'react-icons/lu';
import { Bars, Columns } from '../charts';
import { STAGES, show } from '../data';
import { metrics, suppress } from '../metrics';
import { useStore } from '../store';
import { Card, cap, Empty, Head, saveFile, Tag } from '../ui';

export function Audit() {
  const { s, say } = useStore(); const [pub, setPub] = useState(false); const m = metrics(s);
  const one = (n: number) => (pub && n > 0 && n < 5 ? '<5' : String(n));
  const kpi: [string, string][] = [['Records assessed', one(m.assessed)], ['Likely eligible', one(m.likely)], ['Need legal review', one(m.review)], ['Applications drafted', one(m.drafted)], ['Applications filed', one(m.filed)], ['Applications decided', one(m.decided)], ['Recorded as released', one(m.released)],
    ['Average days, identified to filed', m.avgFile === null ? '–' : m.avgFile.toFixed(1)], ['Filed within 7 days', pub && ((m.within7 > 0 && m.within7 < 5) || (m.filed - m.within7 > 0 && m.filed - m.within7 < 5)) ? 'Hidden' : `${m.within7} of ${m.filed}`]];
  const sets: [string, { label: string; value: number }[]][] = [['Pending at each stage', STAGES.map((x, i) => ({ label: cap(x), value: m.at[i] }))], ['Reached each stage', STAGES.map((x, i) => ({ label: cap(x), value: m.reached[i] }))], ['Case ageing at current stage', m.ageBands], ['Gender', m.gender], ['Offence', m.offences]];
  const csv = () => ['JAMANAT-SAATHI monthly audit report,SIMULATED DEMO DATA', `As on,${s.asOf}`, `View,${pub ? 'Public (small numbers hidden)' : 'Internal'}`, '', 'Measure,Value', ...kpi.map(([k, v]) => `"${k}","${v}"`), '', 'Group,Category,Records', ...sets.flatMap(([t, xs]) => suppress(xs, pub).map((x) => `"${t}","${x.label}","${x.value ?? 'hidden'}"`))].join('\r\n');
  return (
    <>
      <Head title="District audit" sub={`Totals only, as on ${show(s.asOf)}. Simulated data.`}>
        <button className={`btn ${pub ? '' : 'pri'}`} aria-pressed={!pub} onClick={() => setPub(false)}>Internal view</button><button className={`btn ${pub ? 'pri' : ''}`} aria-pressed={pub} onClick={() => setPub(true)}>Public view</button>
        <button className="btn teal" onClick={() => saveFile(`audit-report-${s.asOf}.csv`, '\ufeff' + csv(), 'text/csv;charset=utf-8').then(() => say('Report saved.')).catch((e) => say(e.message || 'The download was declined.', true))}><LuDownload /> Export report</button>
        <button className="btn" onClick={() => navigator.clipboard.writeText(csv()).then(() => say('Report copied.')).catch(() => say('Copying was blocked by the browser.', true))}><LuCopy /> Copy</button></Head>
      {pub && <p className="mb-4 rounded-lg bg-warnp px-4 py-3 text-warn">Groups with fewer than 5 records are hidden. If only one group in a chart is small, the next smallest is hidden too, so it cannot be worked out by subtraction.</p>}
      <div className="card mb-4 grid grid-cols-2 overflow-hidden md:grid-cols-3 xl:grid-cols-9">{kpi.map(([k, v]) => <div key={k} className="-mt-px -ml-px border-t border-l border-line p-3"><b className="font-serif text-[24px] text-navy tabular-nums">{v}</b><p className="text-[13.5px] text-mute">{k}</p></div>)}</div>
      <div className="grid gap-4 lg:grid-cols-3"><Card title="Identified each month"><Columns unit="identified" data={suppress(m.trend, pub)} /></Card>{sets.map(([t, xs]) => <Card key={t} title={t}><Bars data={suppress(xs, pub)} /></Card>)}</div>
    </>
  );
}

const G: [string, string, string][] = [
  ['Data minimisation', 'The engine uses five facts. Caste, religion and income are not collected.', 'Review the field list with the Prison Department before the pilot.'],
  ['Role-based access', 'Three demo roles with different actions. The UTRC role cannot see names or drafts.', 'Real accounts, passwords, two-step sign-in and server-side checks. The demo login is not security.'],
  ['Encryption', 'Not implemented.', 'Encryption in storage and in transit.'],
  ['Access logs', 'Opening a record and every change are written to the audit log in this browser.', 'Logs on the server that users cannot alter.'],
  ['State-controlled infrastructure', 'Not implemented. The demo runs in this browser.', 'Hosting on servers approved by the State.'],
  ['No third-party AI', 'The demo makes no AI calls. Extraction is simulated.', 'Models run locally or on redacted text. Identifiable data is not sent to outside AI services.'],
  ['Retention and deletion', '“Reset demo data” clears everything saved in this browser.', 'Fixed retention period and deletion on completion.'],
  ['Aggregate public reporting', 'The public view of the audit page hides groups under 5.', 'Publication approved by the DLSA.'],
  ['Mandatory human verification', 'Drafting, approval and filing are blocked until a person completes each check.', 'The same gates enforced on the server.'],
  ['Auditability of overrides', 'Clearing a legal flag needs written reasons and stores the old and new status.', 'Monthly review of overrides by the UTRC.'],
];
export function Governance() {
  return <><Head title="Privacy and governance" sub="What this demo does, and what a real pilot would still have to build." /><Card><div className="scroll"><table><thead><tr><th className="w-1/4">Safeguard</th><th>In this demo</th><th>Proposed for production</th></tr></thead><tbody>{G.map(([a, b, c]) => <tr key={a}><td className="font-semibold">{a}</td><td>{b.startsWith('Not implemented') ? <><Tag tone="warn">Not implemented</Tag> {b.slice(16)}</> : b}</td><td>{c}</td></tr>)}</tbody></table></div></Card>
    <Card title="Technology and integration" className="mt-4"><div className="grid gap-6 md:grid-cols-2"><div><h3 className="mb-2">Built with</h3><ul className="grid list-disc gap-1 pl-5">{['React and TypeScript for the screens', 'Tailwind CSS for the design', 'A rules engine in plain TypeScript, with automatic tests', 'Charts drawn in HTML, with every value printed', 'Browser storage for records and demo accounts'].map((x) => <li key={x}>{x}</li>)}</ul></div><div><h3 className="mb-2">Needs building before a pilot</h3><ul className="grid list-disc gap-1 pl-5">{['Authorised data access from the Prison Department and e-Prisons', 'OCR and language models on State-controlled servers', 'Real accounts, a server database and encryption', 'An offence table and rules approved by qualified lawyers', 'Certified Hindi and regional-language templates', 'Accuracy testing on about 300 past cases'].map((x) => <li key={x}>{x}</li>)}</ul></div></div></Card>
    <Card title="What the system never does" className="mt-4"><ul className="grid list-disc gap-1 pl-5 md:grid-cols-2">{['Grant or refuse bail', 'Predict guilt, repeat offending or flight risk', 'File an application', 'Guess the maximum sentence for an unmapped offence', 'Settle an open question of law', 'Treat an extracted value as verified'].map((x) => <li key={x}>{x}</li>)}</ul></Card></>;
}
export function Log() {
  const { s } = useStore(); const [q, setQ] = useState(''); const rows = s.log.filter((l) => `${l.by} ${l.action} ${l.ref} ${l.detail}`.toLowerCase().includes(q.trim().toLowerCase()));
  const hide = s.role === 'utrc';
  return <><Head title="Audit log" sub="Actions taken in this browser since the demo data was last reset. Dates are demo review dates; times are from this computer." /><Card><label className="mb-3 block"><span>Search the log</span><input id="log-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Record ID, user or action" /></label>{rows.length ? <div className="scroll"><table><thead><tr><th>No.</th><th>Date and time</th><th>User</th><th>Action</th><th>Record</th><th>Detail</th></tr></thead><tbody>{rows.slice(0, 200).map((l) => <tr key={l.n}><td>{l.n}</td><td className="whitespace-nowrap">{show(l.date)}, {l.clock}</td><td>{l.by}</td><td>{l.action}</td><td className="whitespace-nowrap">{l.ref}</td><td>{hide && l.action === 'Fact edited' ? 'Hidden for this role' : l.detail}</td></tr>)}</tbody></table></div> : <Empty>No matching entries.</Empty>}</Card></>;
}
