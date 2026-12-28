import { useEffect, useState } from 'react';
import { LuCheck, LuCopy, LuDownload, LuFileText, LuFlag, LuPencil, LuSend, LuPrinter } from 'react-icons/lu';
import { allFactsVerified, assess, can, canClear, canDraft, check, editCase, finalised, generate, locked, engineInput as inputOf, nextAction, opened, review, reviewValid, scan, send, LOW, saveDraft, setField, view, verifyAll } from '../actions';
import { CHECKS, FIELD_KEYS, FIELD_LABEL, STAGES, show } from '../data';
import { DRAFT_MARK } from '../drafts';
import { useStore } from '../store';
import type { Case, FieldKey, Tri } from '../types';
import { Card, cap, Empty, Head, inHost, nameOf, Notice, saveFile, StageTag, StatusTag, Tag } from '../ui';
import { StageForm } from './Lists';
import { Working } from './Working';

const TABS: [string, string][] = [['facts', 'Facts and extraction'], ['rules', 'Section 479 calculation'], ['draft', 'Application draft'], ['review', 'Review and sign-off'], ['timeline', 'Tracking and history']];

export function Record({ id, tab }: { id: string; tab: string }) {
  const { s, run, go } = useStore(); const c = s.cases.find((x) => x.id === id);
  useEffect(() => { if (c && can(s, 'names')) run((x) => opened(x, id)); }, [id]);
  if (!c) return <Empty>This record does not exist. It may have been removed when the demo data was reset.</Empty>;
  const hidden = !can(s, 'names') && ['facts', 'draft'].includes(tab);
  return (
    <>
      <Head title={`${c.id}: ${nameOf(s, c)}`} sub={`${c.offences.join(', ') || 'No offence'} · ${can(s, 'names') ? c.caseNo || 'No case number' : 'Case number hidden'} · ${c.prison}`}><StatusTag s={s} c={c} /><StageTag s={s} c={c} />{c.worked && <Tag tone="info">Worked case {c.worked}</Tag>}</Head>
      <div className="scroll mb-4 border-b border-line"><div className="flex" role="tablist">{TABS.map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => go(`case-${id}-${k}`)} className={`min-h-11 shrink-0 border-b-3 px-4 font-semibold ${tab === k ? 'border-teal text-navy' : 'border-transparent text-mute hover:text-navy'}`}>{t}</button>)}</div></div>
      {hidden ? <Notice>Names, case papers and drafts are hidden for the UTRC role. This role sees results, stages and totals.</Notice>
        : tab === 'rules' ? <Rules c={c} /> : tab === 'draft' ? <Draft c={c} key={c.id + !!c.draft} /> : tab === 'review' ? <Review c={c} /> : tab === 'timeline' ? <Timeline c={c} /> : !c.scanned ? <Unread c={c} /> : <Facts c={c} key={c.id} />}
    </>
  );
}

export const shown = (c: Case, k: FieldKey) => { const v = c[k]; return k === 'custody' ? show(c.custody) : k === 'firstTime' ? { yes: 'Yes', no: 'No', unknown: 'Unknown' }[c.firstTime] : k === 'offences' ? c.offences.join(', ') : v === null || v === '' ? 'Not recorded' : String(v); };
function Conf({ n }: { n: number | null }) { return n === null ? <Tag>Typed</Tag> : <Tag tone={n >= 90 ? 'ok' : n >= 75 ? 'warn' : 'bad'}>{n}% {n >= 90 ? 'high' : n >= 75 ? 'medium' : 'low'}</Tag>; }

export function FieldInput({ k, value, onChange, id }: { k: FieldKey; value: any; onChange: (v: any) => void; id: string }) {
  const { s } = useStore();
  if (k === 'custody') return <input id={id} type="date" max={s.asOf} value={value} onChange={(e) => onChange(e.target.value)} />;
  if (k === 'firstTime') return <select id={id} value={value} onChange={(e) => onChange(e.target.value as Tri)}><option value="yes">Yes</option><option value="no">No</option><option value="unknown">Unknown</option></select>;
  if (k === 'caseCount' || k === 'excludedDays') return <input id={id} type="number" min={k === 'caseCount' ? 1 : 0} value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : Math.max(k === 'caseCount' ? 1 : 0, Math.round(Number(e.target.value))))} />;
  if (k === 'offences') return <Offences id={id} value={value} onChange={onChange} />;
  return <input id={id} value={value} onChange={(e) => onChange(e.target.value)} />;
}
export function Offences({ value, onChange, id }: { value: string[]; onChange: (v: string[]) => void; id: string }) {
  const { s } = useStore(); const [t, setT] = useState('');
  const add = () => { const x = t.trim().replace(/\s+/g, ' '); const hit = s.offences.find((o) => o.code.toLowerCase() === x.toLowerCase()); if (x && !value.includes(hit?.code ?? x)) onChange([...value, hit?.code ?? x]); setT(''); };
  return <div><div className="flex gap-2"><input id={id} list="off-list" value={t} placeholder="For example BNS 303(2)" onChange={(e) => setT(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} /><button type="button" className="btn" onClick={add}>Add</button></div>
    <datalist id="off-list">{s.offences.map((o) => <option key={o.code} value={o.code}>{o.title}</option>)}</datalist>
    <div className="mt-1.5 flex flex-wrap gap-1.5">{value.map((x) => { const o = s.offences.find((y) => y.code === x); return <button type="button" key={x} className="rounded bg-tealp px-2 py-1 text-[13.5px] text-teal" aria-label={`Remove ${x}`} onClick={() => onChange(value.filter((y) => y !== x))}>{x}: {!o || o.status === 'unmapped' ? 'unmapped, legal review' : o.punishment} ✕</button>; })}</div></div>;
}

function Facts({ c }: { c: Case }) {
  const { s, run } = useStore(); const [sel, setSel] = useState<FieldKey>('custody'), [ed, setEd] = useState<FieldKey | null>(null), [v, setV] = useState<any>(''), [issue, setIssue] = useState(c.legalIssue), [orders, setOrders] = useState(c.orders);
  const ok = can(s, 'verify') && !locked(c), left = FIELD_KEYS.filter((k) => c.fields[k].state !== 'verified').length;
  const docs = [...new Set(FIELD_KEYS.map((k) => c.fields[k].source.split(',')[0]))]; const doc = c.fields[sel].source.split(',')[0];
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[1.95fr_1fr]">
      <Card title="Extracted fields" note={locked(c) ? 'Locked because the application is recorded as filed.' : `${left} of ${FIELD_KEYS.length} fields still need a person to verify them.`} right={<button className="btn sm teal" disabled={!ok || !left} onClick={() => run((x) => verifyAll(x, c.id), 'Clear readings verified. Low-confidence fields need their own check.')}><LuCheck /> Verify the clear ones</button>}>
        <div className="scroll [&_.btn]:px-2 [&_td]:px-2 [&_th]:px-2"><table><thead><tr><th>Field</th><th>Value</th><th>Confidence</th><th>Source</th><th>Status</th><th>Action</th></tr></thead><tbody>
          {FIELD_KEYS.map((k) => { const f = c.fields[k]; return (
            <tr key={k} onClick={() => setSel(k)} className={sel === k ? 'bg-goldp' : f.state !== 'verified' && f.conf !== null && f.conf < LOW ? 'bg-badp' : ''}>
              <td><button className="text-left font-semibold" onClick={() => setSel(k)}>{FIELD_LABEL[k]}</button></td>
              <td className={ed === k ? 'min-w-56' : 'min-w-24'}>{ed === k ? <div className="grid gap-2"><FieldInput id={`edit-${k}`} k={k} value={v} onChange={setV} /><div className="flex gap-2"><button className="btn sm pri" onClick={() => { run((x) => editCase(x, c.id, { [k]: v }), 'Saved. Verify the new value before it is used.'); setEd(null); }}>Save</button><button className="btn sm" onClick={() => setEd(null)}>Cancel</button></div></div> : shown(c, k)}</td>
              <td><Conf n={f.conf} /></td><td className="text-[13.5px]">{f.source}</td>
              <td>{f.state === 'verified' ? <Tag tone="ok">Verified</Tag> : f.state === 'flagged' ? <Tag tone="bad">Flagged</Tag> : <Tag tone="warn">Unverified</Tag>}</td>
              <td><div className="flex gap-1.5">
                <button className="btn sm" disabled={!ok || f.state === 'verified'} aria-label={`Verify ${FIELD_LABEL[k]}`} title="Verify" onClick={() => run((x) => setField(x, c.id, k, 'verified'))}><LuCheck /></button>
                <button className="btn sm" disabled={!ok} aria-label={`Edit ${FIELD_LABEL[k]}`} title="Edit" onClick={() => { setEd(k); setV(c[k]); }}><LuPencil /></button>
                <button className="btn sm" disabled={!ok || f.state === 'flagged'} aria-label={`Flag ${FIELD_LABEL[k]} for review`} title="Flag for review" onClick={() => run((x) => setField(x, c.id, k, 'flagged'))}><LuFlag /></button></div></td>
            </tr>); })}
          <tr><td className="font-semibold">Prisoner ID</td><td>{c.id}</td><td colSpan={3} className="text-[13.5px] text-mute">Assigned in this register</td><td></td></tr><tr><td className="font-semibold">Relevant court orders</td><td colSpan={4}>{c.orders || 'None recorded'}</td><td></td></tr>
        </tbody></table></div>
        <p className="mt-3 text-[13.5px] text-mute">Fields under 75% must be verified one at a time. Confidence values are simulated. No OCR or language model runs in this demo.</p>
      </Card>
      <div className="grid gap-4">
        <Card title="Source document" note="Simulated document. Select a field to highlight its text.">
          <div className="mb-2 flex flex-wrap gap-1.5">{docs.map((d) => <button key={d} className={`btn sm ${d === doc ? 'pri' : ''}`} onClick={() => setSel(FIELD_KEYS.find((k) => c.fields[k].source.startsWith(d))!)}>{d}</button>)}</div>
          <div className="relative overflow-hidden rounded border border-line bg-[#fffdf6] p-5 font-serif text-[15px] leading-8 shadow-inner"><p className="mb-2 border-b border-line pb-1 text-center font-semibold">{doc.toUpperCase()}</p>
            {FIELD_KEYS.filter((k) => c.fields[k].source.startsWith(doc)).map((k) => <p key={k}>{c.fields[k].snippet ? (k === sel ? <mark>{c.fields[k].snippet}</mark> : c.fields[k].snippet) : `${FIELD_LABEL[k]}: ${shown(c, k)} (typed in, no document text)`}</p>)}
            <p className="mt-3 text-center text-[13px] text-mute">Simulated text for demonstration</p></div>
          {c.files.length > 0 && <p className="mt-2 text-[14px]">Attached in this session: {c.files.map((f) => f.name).join(', ')}. The files were not read by the system.</p>}
        </Card>
        <Card title="Other information">
          <div className="grid gap-3"><p>Arrested: {show(c.arrest)}. {c.statedMax ? `Maximum punishment on the document: ${c.statedMax} months. ` : ''} Young children: {{ yes: 'yes', no: 'no', unknown: 'not verified' }[c.children]}.</p>
            <label><span>Relevant court orders</span><textarea id="orders" rows={2} disabled={!ok} value={orders} onChange={(e) => setOrders(e.target.value)} /></label>
            <label><span>Unresolved legal issue</span><textarea id="issue" rows={2} disabled={!ok} value={issue} onChange={(e) => setIssue(e.target.value)} placeholder="Leave blank if none. Any text here sends the case to legal review." /></label>
            <button className="btn" disabled={!ok || (issue === c.legalIssue && orders === c.orders)} onClick={() => run((x) => editCase(x, c.id, { legalIssue: issue, orders }), 'Saved.')}>Save</button></div>
        </Card>
      </div>
    </div>
  );
}

function Unread({ c }: { c: Case }) {
  const { s, run } = useStore(); const [busy, setBusy] = useState(false); const docs = [...new Set(FIELD_KEYS.map((k) => c.fields[k].source.split(',')[0]))];
  return <Card title="Documents received, not yet read" note="Fictional sample documents for this record."><ul className="mb-4 grid gap-2 md:grid-cols-2">{docs.map((d, i) => <li key={d} className={`flex items-center gap-3 rounded-lg border border-line p-3 ${busy ? 'animate-pulse bg-tealp' : ''}`} style={{ animationDelay: `${i * 0.15}s` }}><LuFileText className="text-teal" size={24} /> {d}</li>)}</ul>
    <button className="btn teal" disabled={busy || !can(s, 'edit')} onClick={() => { setBusy(true); setTimeout(() => { run((x) => scan(x, c.id), 'Simulated reading complete. Every field is unverified.'); setBusy(false); }, 1300); }}>{busy ? 'Reading documents (simulated)…' : 'Read documents (simulated)'}</button><p className="mt-3 text-[13.5px] text-mute">No OCR or AI model runs here. The demo loads prepared results so you can see the review step.</p></Card>;
}
function Rules({ c }: { c: Case }) {
  const { s, run, go } = useStore(); const v = view(s, c);
  return <Card title="Section 479 BNSS rules engine" note="Fixed rules. No AI is used in this step." right={<div className="flex flex-wrap gap-2"><button className="btn teal" disabled={!can(s, 'assess') || locked(c)} onClick={() => run((x) => assess(x, c.id), 'Calculation recorded.')}>{c.assessed ? 'Run again' : 'Run calculation'}</button>{canDraft(s, c) && !c.draft && <button className="btn pri" onClick={() => go(`case-${c.id}-draft`)}>Go to draft</button>}</div>}>
    {c.assessed ? <Working r={v.r} input={inputOf(s, c)} table={s.offences} cleared={v.cleared ? `${c.review!.reasons} (${c.review!.by})` : undefined} /> : <Empty>This record has not been assessed. {allFactsVerified(c) ? 'Run the calculation to see the result.' : 'Verify the facts first. If you run it now, the engine will withhold a result.'}</Empty>}
  </Card>;
}

function Draft({ c }: { c: Case }) {
  const { s, run, say } = useStore(); const [lang, setLang] = useState<'en' | 'hi'>('en'), [edit, setEdit] = useState(false), [body, setBody] = useState(c.draft?.en ?? '');
  useEffect(() => setBody(c.draft?.[lang] ?? ''), [lang, c.draft?.en, c.draft?.hi]);
  const make = () => run((x) => generate(x, c.id), 'Draft generated from verified fields.');
  if (!c.draft) return <Card title="Section 479(3) application"><p className="mb-3">{view(s, c).status === 'NOT' ? 'No application is prepared for this record, because the current result is not eligible.' : canDraft(s, c) ? 'All facts are verified and the result is likely eligible. The draft will use verified fields only.' : 'A draft can be generated only after every fact is verified, the calculation has been run and any legal flag has been cleared by a lawyer.'}</p><button className="btn teal" disabled={!canDraft(s, c) || !can(s, 'draft')} onClick={make}>Generate Section 479(3) draft</button></Card>;
  const done = finalised(s, c), dirty = body !== c.draft[lang], may = can(s, 'draft') && !locked(c);
  const marked = body.startsWith('DRAFT') || body.startsWith('प्रारूप') ? body : `${DRAFT_MARK}\n\n${body}`;
  const okd = `${marked}\n\nREVIEW COMPLETED IN THE DEMO SYSTEM on ${show(c.stages.REVIEWED ?? '')} by ${c.review?.by ?? ''} (fictional). For signature and filing by the Superintendent.\n`;
  const save = (final: boolean) => saveFile(`${c.id}-section-479-${final ? 'approved' : 'draft'}-${lang}.txt`, final ? okd : marked, 'text/plain;charset=utf-8').then(() => say('Draft saved to your computer.')).catch((e) => say(e.message || 'The download was declined.', true));
  const gaps = (body.match(/\[TO BE VERIFIED[^\]]*\]/g) ?? []).length;
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[1.7fr_1fr]">
      <Card title="Application draft" right={<div className="flex flex-wrap gap-1.5"><button className={`btn sm ${edit ? '' : 'pri'}`} aria-pressed={!edit} disabled={dirty} onClick={() => setEdit(false)}>Preview draft</button><button className={`btn sm ${edit ? 'pri' : ''}`} aria-pressed={edit} disabled={!may} onClick={() => setEdit(true)}><LuPencil /> Edit draft</button>{([['en', 'English'], ['hi', 'हिन्दी']] as const).map(([k, t]) => <button key={k} aria-pressed={lang === k} className={`btn sm ${lang === k ? 'pri' : ''}`} disabled={dirty && lang !== k} onClick={() => setLang(k)}>{t}</button>)}</div>}>
        <p className="mb-2 rounded bg-badp px-3 py-2 text-center font-semibold text-bad">{DRAFT_MARK}</p>
        {lang === 'hi' && <p className="mb-2 rounded bg-warnp px-3 py-2 text-[14.5px] text-warn">Illustrative Hindi template. It is not a certified translation and has not been checked by a lawyer.</p>}
        {gaps > 0 && <p className="mb-2 rounded bg-warnp px-3 py-2 text-[14.5px] text-warn">{gaps} placeholder{gaps > 1 ? 's' : ''} left because the fact is not verified.</p>}
        {edit && may ? <textarea id={`draft-${lang}`} aria-label="Draft text" className="font-serif leading-7!" rows={26} value={body} onChange={(e) => setBody(e.target.value)} /> : <pre id="preview" className="max-h-[720px] overflow-auto rounded border border-line bg-[#fffdf6] p-6 font-serif text-[15px] leading-7 whitespace-pre-wrap">{body}</pre>}
        <div className="mt-3 flex flex-wrap gap-2"><button className="btn pri" disabled={!dirty || !may} onClick={() => run((x) => saveDraft(x, c.id, lang, body), 'Draft saved.')}>Save changes</button><button className="btn" disabled={!dirty} onClick={() => setBody(c.draft![lang])}>Undo changes</button><button className="btn" disabled={!may} onClick={make}>Regenerate from facts</button></div>
        <pre id="print" className="hidden font-serif text-[13px] whitespace-pre-wrap">{done ? okd : marked}</pre>
      </Card>
      <div className="grid gap-4">
        <Card title="Export and filing">
          <p className="mb-3">{done ? 'Lawyer review is complete. The approved copy can be exported for signature.' : 'The approved copy stays locked until the lawyer completes the review.'}</p>
          <button className="btn teal mb-3 w-full" disabled={!may || !!c.sent || dirty} onClick={() => run((x) => send(x, c.id), 'Sent to the DLSA lawyer’s queue.')}><LuSend /> {c.sent ? `Sent for legal review on ${show(c.sent)}` : 'Send for legal review'}</button>
          <div className="flex flex-wrap gap-2"><button className="btn" disabled={dirty} onClick={() => save(false)}><LuDownload /> Download draft</button><button className="btn pri" disabled={!done || dirty} onClick={() => save(true)}><LuDownload /> Download approved copy</button>{!inHost() && <button className="btn" disabled={!done || dirty} onClick={() => print()}><LuPrinter /> Print</button>}<button className="btn" disabled={!done || dirty} onClick={() => navigator.clipboard.writeText(okd).then(() => say('Draft copied.')).catch(() => say('Copying was blocked by the browser.', true))}><LuCopy /> Copy</button></div>
          <div className="mt-4 border-t border-line pt-3"><StageForm c={c} /></div>
        </Card>
        <Checklist c={c} />
      </div>
    </div>
  );
}

function Checklist({ c }: { c: Case }) {
  const { s, run } = useStore(); const ok = can(s, 'review') && !locked(c);
  return <Card title="Mandatory checklist" note={ok ? 'Tick each item after checking it.' : locked(c) ? 'Completed before filing.' : 'Completed by the DLSA lawyer.'}><ul className="grid gap-1">{CHECKS.map(([k, t]) => <li key={k}><label className="flex! min-h-9 items-center gap-3"><input id={`chk-${k}`} type="checkbox" checked={!!c.checks[k]} disabled={!ok} onChange={(e) => run((x) => check(x, c.id, k, e.target.checked))} /><div>{t}</div></label></li>)}</ul></Card>;
}

function Review({ c }: { c: Case }) {
  const { s, run, go } = useStore(); const [why, setWhy] = useState(''); const v = view(s, c), ok = can(s, 'review') && !locked(c), valid = reviewValid(s, c);
  const act = (d: 'approved' | 'cleared' | 'returned', msg: string) => { if (run((x) => { review(x, c.id, d, why); return true; }, msg)) setWhy(''); };
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[1.4fr_1fr]">
      <div className="grid gap-4">
        <Card title="What the reviewer checks" right={<div className="flex flex-wrap gap-2">{can(s, 'names') && <button className="btn sm" onClick={() => go(`case-${c.id}-facts`)}>Correct a fact</button>}<button className="btn sm" onClick={() => go('offences')}>Offence table</button>{c.draft && can(s, 'names') && <button className="btn sm" onClick={() => go(`case-${c.id}-draft`)}>Read draft</button>}</div>}>
          {c.assessed ? <Working r={v.r} input={inputOf(s, c)} table={s.offences} cleared={v.cleared ? c.review!.reasons : undefined} /> : <Empty>The calculation has not been run yet.</Empty>}</Card>
        <Card title="Review history">{c.reviews.length ? <div className="scroll"><table><thead><tr><th>Date</th><th>Reviewer</th><th>Decision</th><th>From</th><th>To</th><th>Reasons</th></tr></thead><tbody>{[...c.reviews].reverse().map((r, i) => <tr key={i}><td className="whitespace-nowrap">{show(r.date)}</td><td>{r.by} (fictional)</td><td>{{ approved: 'Approved', cleared: 'Flag cleared (override)', returned: 'Returned' }[r.decision]}</td><td>{cap(r.previous)}</td><td>{cap(r.updated)}</td><td className="min-w-48">{r.reasons}</td></tr>)}</tbody></table></div> : <Empty>No review has been recorded.</Empty>}</Card>
      </div>
      <div className="grid gap-4">
        <Card title="Record a decision" note={ok ? 'Signed with a fictional demo identity.' : undefined}>
          {!ok && <div className="mb-3"><Notice>{locked(c) ? 'This application is recorded as filed, so the review is closed.' : 'Switch to the DLSA Officer / Panel Lawyer role to record a decision.'}</Notice></div>}
          {valid && <div className="mb-3"><Notice tone="ok">Approval is valid for the current facts, offence entry and rules.</Notice></div>}
          {c.review?.decision === 'returned' && <div className="mb-3"><Notice tone="warn">Returned: {c.review.reasons}</Notice></div>}
          <label><span>Reasons (required)</span><textarea id="why" rows={4} disabled={!ok} value={why} onChange={(e) => setWhy(e.target.value)} placeholder="What you checked and why you reached this decision" /></label>
          <div className="mt-3 grid gap-2">
            <button className="btn teal" disabled={!ok || !c.assessed || v.r.status !== 'LIKELY'} onClick={() => act('approved', 'Approval recorded.')}>Approve result</button>
            <button className="btn" disabled={!ok || !canClear(s, c)} onClick={() => act('cleared', 'Flag cleared. The reasons are on record.')}>Clear legal flag with reasons</button>
            <button className="btn" disabled={!ok} onClick={() => act('returned', 'Returned for information.')}>Return for correction</button>
            <button className="btn" disabled={!ok || why.trim().length < 10} onClick={() => { if (run((x) => { editCase(x, c.id, { legalIssue: why.trim() }); return true; }, 'Legal issue flagged. The result is now withheld.')) setWhy(''); }}>Flag an unresolved legal issue</button></div>
          <p className="mt-3 text-[13.5px] text-mute">An excluded offence, an unmapped offence or a date that has not been reached cannot be overridden here.</p>
        </Card>
        <Checklist c={c} />
      </div>
    </div>
  );
}

function Timeline({ c }: { c: Case }) {
  const { s } = useStore();
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
      <Card title="Stages" note={`Next: ${nextAction(s, c)[1]}. Responsible: ${nextAction(s, c)[0]}.`}><ol className="grid grid-cols-2 gap-3 md:grid-cols-7">{STAGES.map((x) => <li key={x} className={`rounded-lg border-2 p-3 ${c.stages[x] ? 'border-teal bg-tealp' : 'border-line'}`}><p className="font-semibold">{cap(x)}</p><p className="text-[13.5px] text-mute">{c.stages[x] ? show(c.stages[x]!) : 'Not yet'}</p></li>)}</ol>
        <h2 className="mt-5 mb-2">Case history</h2><ol className="border-l-2 border-line pl-4">{[...c.history].reverse().filter((h) => can(s, 'names') || !h.text.startsWith('Fact edited')).map((h, i) => <li key={i} className="relative pb-3"><i className="absolute top-2 -left-[22px] size-2.5 rounded-full bg-gold" /><p>{h.text}</p><p className="text-[13.5px] text-mute">{show(h.date)}, {h.by}</p></li>)}</ol></Card>
      <Card title="Update stage" note="Demo entry. It does not contact a court or prison system."><StageForm c={c} key={JSON.stringify(c.stages)} /></Card>
    </div>
  );
}
export { inputOf };
