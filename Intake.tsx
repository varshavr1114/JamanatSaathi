import { useState } from 'react';
import { LuFileText, LuUpload } from 'react-icons/lu';
import { addCase, can } from '../actions';
import { BLANK, PRISONS, FIELD_KEYS, FIELD_LABEL, SAMPLE_DOCS, extracted, manual } from '../data';
import { useStore } from '../store';
import type { Case } from '../types';
import { Card, Head, Notice } from '../ui';
import { FieldInput } from './Record';

const blank = () => ({ prison: BLANK.prison, name: '', gender: 'M' as Case['gender'], custody: '', arrest: '', caseNo: '', ps: '', court: '', offences: [] as string[], firstTime: 'unknown' as Case['firstTime'], caseCount: null as number | null, excludedDays: null as number | null, children: 'unknown' as Case['children'], orders: '', legalIssue: '', statedMax: null as number | null, own: '' });
export function Intake() {
  const { s, run, go, say } = useStore();
  const [f, setF] = useState(blank), [busy, setBusy] = useState(-1), [doc, setDoc] = useState(-1), [files, setFiles] = useState<{ name: string; size: number; url: string }[]>([]);
  const set = (k: string) => (v: any) => setF((x) => ({ ...x, [k]: v })); const ok = can(s, 'edit');
  const sample = (i: number) => { setBusy(i); setTimeout(() => { setF({ ...blank(), ...(SAMPLE_DOCS[i].data as any) }); setDoc(i); setBusy(-1); say('Simulated extraction complete. Every field is still unverified.'); }, 1400); };
  const pick = (l: FileList | null) => setFiles([...(l ?? [])].filter((x) => /^image\/|pdf$/.test(x.type)).map((x) => ({ name: x.name, size: x.size, url: x.type.startsWith('image/') ? URL.createObjectURL(x) : '' })));
  const submit = () => {
    if (!f.name.trim() || !f.custody || !f.offences.length) return say('Enter at least a name, a custody date and one offence. If you typed an offence, press Add.', true);
    if (f.arrest && f.arrest > f.custody) return say('The date of arrest cannot be after the date of custody.', true);
    const src = doc >= 0 ? SAMPLE_DOCS[doc].data : null, fields = src ? extracted(f, 'unverified') : manual();
    if (src) FIELD_KEYS.forEach((k) => { if (JSON.stringify((src as any)[k]) !== JSON.stringify((f as any)[k])) fields[k] = manual()[k]; });
    const { own, ...facts } = f; const id = run((x) => addCase(x, { ...facts, scanned: true, sent: '', fields, assessed: null, stages: {}, outcome: '', draft: null, checks: {}, review: null, reviews: [], history: [], updated: 0, pinned: '', files: files.map(({ name, size }) => ({ name, size })) }, own.trim().toUpperCase()), 'Record created. Verify the fields next.');
    if (id) go(`case-${id}-facts`);
  };
  return (
    <>
      <Head title="Add a prisoner record" sub="Use fictional details only. New records start as unverified." />
      {!ok && <div className="mb-4"><Notice>This role cannot add records. Switch to the superintendent or DLSA role.</Notice></div>}
      <div className="grid items-start gap-4 xl:grid-cols-[1fr_2fr]">
        <div className="grid gap-4">
          <Card title="Sample documents" note="Simulated extraction. No OCR is running."><div className="grid gap-2">{SAMPLE_DOCS.map((d, i) => <button key={d.label} className="btn justify-start!" disabled={!ok || busy >= 0} onClick={() => sample(i)}><LuFileText className="shrink-0" /> {busy === i ? 'Simulating extraction…' : d.label}</button>)}</div>{busy >= 0 && <div className="mt-3 h-2 overflow-hidden rounded bg-[#e6e2d4]"><div className="h-2 w-1/2 animate-pulse bg-teal" /></div>}</Card>
          <Card title="Attach a PDF or image" note="Files stay in this browser and are not read. Do not attach real prison records."><label className={`btn ${ok ? '' : 'pointer-events-none opacity-60'}`}><LuUpload /> Choose files<input id="up" type="file" accept="application/pdf,image/*" multiple className="sr-only" disabled={!ok} onChange={(e) => pick(e.target.files)} /></label>
            {files.length > 0 && <><ul className="mt-3 grid gap-2">{files.map((x) => <li key={x.name} className="flex items-center gap-2 text-[14px]">{x.url ? <img src={x.url} alt="" className="size-12 rounded object-cover" /> : <LuFileText size={26} />} <span className="break-all">{x.name}</span></li>)}</ul><p className="mt-2 text-[14px] text-warn">Attached, not read. Type the details in the form.</p></>}</Card>
          <Notice>Not connected to e-Prisons. A live link needs formal authorisation from the Government and the Prison Department.</Notice>
        </div>
        <Card title="Record details" note={doc >= 0 ? 'Filled by simulated extraction. Correct anything that is wrong.' : 'Manual entry'}>
          <div className="grid gap-4 md:grid-cols-2">
            <label><span>Prisoner ID (fictional)</span><input id="in-id" value={f.own} placeholder="Leave blank to assign one" onChange={(e) => set('own')(e.target.value)} /></label><label><span>Prison</span><select id="in-prison" value={f.prison} onChange={(e) => set('prison')(e.target.value)}>{PRISONS.map((x) => <option key={x}>{x}</option>)}</select></label>
            {(['name', 'custody', 'caseNo', 'ps', 'court', 'firstTime', 'caseCount', 'excludedDays'] as const).map((k) => <label key={k}><span>{FIELD_LABEL[k]}</span><FieldInput id={`in-${k}`} k={k} value={f[k]} onChange={set(k)} /></label>)}
            <label><span>Gender</span><select id="in-gender" value={f.gender} onChange={(e) => set('gender')(e.target.value)}><option value="M">Man</option><option value="F">Woman</option><option value="O">Other</option></select></label>
            <label><span>Date of arrest, if available</span><input id="in-arrest" type="date" max={s.asOf} value={f.arrest} onChange={(e) => set('arrest')(e.target.value)} /></label>
            <label><span>Has young children</span><select id="in-children" value={f.children} onChange={(e) => set('children')(e.target.value)}><option value="unknown">Not verified</option><option value="yes">Yes, verified</option><option value="no">No, verified</option></select></label>
            <label><span>Relevant court orders</span><input id="in-orders" value={f.orders} onChange={(e) => set('orders')(e.target.value)} /></label>
            <label><span>Maximum punishment on the document, in months</span><input id="in-max" type="number" min={1} value={f.statedMax ?? ''} placeholder="Optional cross-check" onChange={(e) => set('statedMax')(e.target.value ? Math.max(1, Math.round(+e.target.value)) : null)} /></label>
            <div className="md:col-span-2"><label htmlFor="in-off"><span>Sections charged and maximum punishment</span></label><FieldInput id="in-off" k="offences" value={f.offences} onChange={set('offences')} /><p className="mt-1 text-[13.5px] text-mute">The calculation takes the maximum punishment from the offence table. If the document says something different, the case goes to a lawyer. A section that is not in the table is sent for legal review.</p></div>
          </div>
          <div className="mt-4 flex gap-2"><button className="btn pri" disabled={!ok} onClick={submit}>Create record</button><button className="btn" onClick={() => { setF(blank()); setDoc(-1); setFiles([]); }}>Clear</button></div>
        </Card>
      </div>
    </>
  );
}
