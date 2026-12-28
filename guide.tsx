import { LuChevronLeft, LuChevronRight, LuPlay, LuX } from 'react-icons/lu';
import { assess, assessAll, check, find, finalised, generate, login, review, reviewValid, scan, send, setField, setStage, verifyAll } from './actions';
import { CHECKS } from './data';
import { useStore } from './store';
import type { Role, State } from './types';

const A = 'JS-2026-001', B = 'JS-2026-002', C = 'JS-2026-003';
interface Step { y?: number; title: string; say: string; route: string; role: Role; sec: number; act?: { label: string; done: (s: State) => boolean; run: (s: State) => void } }
const low = (s: State) => find(s, A).fields.firstTime.state === 'verified';
export const STEPS: Step[] = [
  { title: 'The undertrial dashboard', role: 'sup', route: 'dashboard', sec: 35, say: 'We are signed in as the Jail Superintendent. NCRB recorded 487 undertrials as eligible in 2024, while the Home Ministry reported 951. Here every record has a stage. The figures on screen are simulated.', act: { label: 'Identify eligible undertrials', done: (s) => !!find(s, A).assessed, run: (s) => { assessAll(s); } } },
  { title: 'Open Case A', role: 'sup', route: `case-${A}-facts`, sec: 25, say: 'This is Ravi, a fictional prisoner. Five sample documents have arrived. In a pilot, a model on a State server would read them. Here the reading is simulated.', act: { label: 'Read documents (simulated)', done: (s) => find(s, A).scanned, run: (s) => scan(s, A) } },
  { title: 'Check the values', role: 'sup', route: `case-${A}-facts`, sec: 30, say: 'Each value has a source and a confidence level. The clear ones can be verified together, after checking them against the document.', act: { label: 'Verify the clear values', done: (s) => find(s, A).fields.custody.state === 'verified', run: (s) => verifyAll(s, A) } },
  { title: 'A low-confidence value', role: 'sup', route: `case-${A}-facts`, sec: 25, y: 420, say: 'First-time offender status is only 72%, and it decides between one-third and one-half. The system makes a person verify it on its own.', act: { label: 'Verify first-time offender', done: low, run: (s) => setField(s, A, 'firstTime', 'verified') } },
  { title: 'Offence lookup', role: 'sup', route: 'offences', sec: 25, say: 'The maximum sentence comes from this table: BNS, the older IPC and special laws. An offence that is not mapped stops the calculation.' },
  { title: 'Run the calculation', role: 'sup', route: `case-${A}-rules`, sec: 20, say: 'Fixed rules do this, not AI. The same facts always give the same answer.', act: { label: 'Run the calculation', done: (s) => find(s, A).assessed?.status === 'LIKELY', run: (s) => assess(s, A) } },
  { title: 'Read the result', role: 'sup', route: `case-${A}-rules`, sec: 35, y: 330, say: 'One-third of 36 months is 12 months, which gives 10 January 2026. Twenty excluded days move it to 30 January. On 1 March he is 30 days past the date.' },
  { title: 'Generate the draft', role: 'sup', route: `case-${A}-draft`, sec: 30, say: 'The draft uses verified facts only and is marked as a draft. We send it to the lawyer.', act: { label: 'Generate and send for review', done: (s) => !!find(s, A).sent, run: (s) => { if (!find(s, A).draft) generate(s, A); send(s, A); } } },
  { title: 'The lawyer reviews', role: 'dlsa', route: `case-${A}-review`, sec: 40, say: 'Now we are the DLSA lawyer. The lawyer gives reasons and completes six checks. If a fact changes later, this approval is cancelled.', act: { label: 'Approve and complete checklist', done: (s) => finalised(s, find(s, A)), run: (s) => { if (!reviewValid(s, find(s, A))) review(s, A, 'approved', 'Facts, offence entry and calculation checked against the record.'); CHECKS.forEach(([k]) => { if (!find(s, A).checks[k]) check(s, A, k, true); }); } } },
  { title: 'Case B: a second case', role: 'dlsa', route: `case-${B}-rules`, sec: 30, say: 'The same facts, with one more pending case. Section 479(2) needs legal examination, so no result is given. He is not rejected. Only a lawyer can clear the flag, with reasons.' },
  { title: 'Case C: an excluded offence', role: 'dlsa', route: `case-${C}-rules`, sec: 20, say: 'Murder carries death or life imprisonment, so Section 479 does not apply. Other bail provisions are a separate question.' },
  { title: 'Track the filing', role: 'sup', route: 'tracking', sec: 30, say: 'Back to the superintendent, who files the signed copy in court, outside this system, and records the date. This is a demo entry. Each card shows who must act next.', act: { label: 'Record a demo filing date', done: (s) => !!find(s, A).stages.FILED, run: (s) => setStage(s, A, 'FILED', s.asOf) } },
  { title: 'District audit', role: 'utrc', route: 'audit', sec: 35, say: 'The review committee sees totals, delays and filings within seven days, without names. The public view hides small groups. We ask for a six-month pilot in one district jail, beginning with past records.' },
];
export function Guide({ i, set }: { i: number; set: (n: number) => void }) {
  const { s, run, go } = useStore(); const st = STEPS[i]; const done = st.act?.done(s) ?? true;
  const move = (n: number) => { set(n); const x = STEPS[n]; if (s.role !== x.role) run((y) => login(y, x.role)); go(x.route); setTimeout(() => scrollTo(0, x.y ?? 0), 80); };
  const mins = STEPS.slice(0, i + 1).reduce((a, x) => a + x.sec, 0);
  return (
    <aside aria-label="Guided demonstration" className="fixed inset-x-0 bottom-0 z-40 border-t-4 border-gold bg-white px-4 py-3 shadow-[0_-6px_24px_rgb(18_40_75/.18)] lg:left-60">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 basis-96"><h2>Step {i + 1} of {STEPS.length}: {st.title}</h2><p className="mt-0.5 max-w-4xl">{st.say}</p><p className="text-[13px] text-mute">About {st.sec} seconds. Running total {Math.floor(mins / 60)} min {mins % 60} s.</p></div>
        <div className="flex flex-wrap gap-2">
          {st.act && <button className="btn teal" disabled={done} onClick={() => run((x) => { if (x.role !== st.role) login(x, st.role); st.act!.run(x); })}><LuPlay /> {done ? 'Done' : st.act.label}</button>}
          <button className="btn" disabled={!i} onClick={() => move(i - 1)}><LuChevronLeft /> Back</button>
          {i < STEPS.length - 1 ? <button className="btn pri" disabled={!done} onClick={() => move(i + 1)}>Next <LuChevronRight /></button> : <button className="btn pri" onClick={() => set(-1)}>Finish</button>}
          <button className="btn" aria-label="Close guided demonstration" onClick={() => set(-1)}><LuX /></button></div>
      </div>
    </aside>
  );
}
