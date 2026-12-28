import { useState } from 'react';
import { LuBookOpen, LuCalculator, LuChartColumn, LuFilePlus2, LuFileSearch, LuFileText, LuFlaskConical, LuGavel, LuGitBranch, LuLayoutDashboard, LuListOrdered, LuLogOut, LuMenu, LuPlay, LuRotateCcw, LuScrollText, LuShieldCheck, LuUserCheck, LuCirclePlay, LuRepeat } from 'react-icons/lu';
import { login, setDate } from './actions';
import { PEOPLE } from './data';
import { Guide, STEPS } from './guide';
import { Audit, Governance, Log } from './pages/Oversight';
import { Intake } from './pages/Intake';
import { OffenceTable, RulesPage, Worked } from './pages/Law';
import { Applications, ExtractionQueue, ReviewQueue, Tracking, Triage } from './pages/Lists';
import { Dashboard } from './pages/Overview';
import { Record } from './pages/Record';
import { useStore } from './store';
import type { Role } from './types';
import { enter as enterAccount, leave, markSeen, type Account } from './accounts';
import { Help, Learning } from './pages/Help';
import { Landing, SignIn } from './pages/Public';
import { Onboarding, Tour } from './tutorial';
import { Logo } from './ui';

const NAV: [string, string, typeof LuGavel][] = [
  ['dashboard', 'Dashboard', LuLayoutDashboard], ['list', 'Triage list', LuListOrdered], ['intake', 'New record', LuFilePlus2], ['extraction', 'Extraction review', LuFileSearch], ['offences', 'Offence table', LuBookOpen], ['rules', 'Rules engine', LuCalculator],
  ['worked', 'Worked cases', LuFlaskConical], ['applications', 'Applications', LuFileText], ['review', 'Review and sign-off', LuUserCheck], ['tracking', 'Tracking', LuGitBranch], ['audit', 'District audit', LuChartColumn], ['learning', 'Learning loop', LuRepeat], ['governance', 'Privacy and governance', LuShieldCheck], ['log', 'Audit log', LuScrollText], ['help', 'How to use', LuCirclePlay]];
const ROLES: Role[] = ['sup', 'dlsa', 'utrc'];
const STRIP = 'Demonstration mode. All records are fictional. This is a student competition prototype, not an official Government, court or DLSA service.';

export function App() {
  const { s, run, reset, route, go, toast } = useStore(); const [step, setStep] = useState(-1), [menu, setMenu] = useState(false), [ask, setAsk] = useState<'' | 'reset' | 'guide'>(''), [intro, setIntro] = useState(false), [tour, setTour] = useState(false);
  const start = () => { reset('sup'); setAsk(''); setIntro(false); setTour(false); setStep(0); go('dashboard'); };
  const walk = () => { setIntro(false); setStep(-1); go('dashboard'); setTimeout(() => setTour(true), 150); };
  const enter = (a: Account) => { enterAccount(a.user); run((x) => login(x, a.role, a.name)); go('dashboard'); if (!a.seen) { markSeen(); setIntro(true); } };
  const T = toast && <div role="status" className={`fixed top-1 left-1/2 z-50 w-max max-w-[92vw] -translate-x-1/2 rounded-lg px-4 py-2 text-white shadow-lg ${toast.bad ? 'bg-bad' : 'bg-ok'}`}>{toast.text}</div>;
  if (!s.role) return <>{T}{route === 'login' || route === 'signup' ? <SignIn key={route} mode={route} enter={enter} start={start} /> : <Landing watch={route === 'watch'} />}</>;
  const cm = route.match(/^case-(.+)-([a-z]+)$/), [page, ...rest] = route.split('-');
  const body = cm ? <Record id={cm[1]} tab={cm[2]} /> : { list: <Triage start={rest.join('-')} />, intake: <Intake />, extraction: <ExtractionQueue />, offences: <OffenceTable />, rules: <RulesPage />, worked: <Worked />, applications: <Applications />, review: <ReviewQueue />, tracking: <Tracking />, audit: <Audit />, governance: <Governance />, log: <Log />, learning: <Learning />, help: <Help tour={walk} guide={() => setAsk('guide')} /> }[page] ?? <Dashboard film={() => go('help')} />;
  const active = cm ? { facts: 'extraction', draft: 'applications', review: 'review', timeline: 'tracking', rules: 'rules' }[cm[2]] : NAV.some(([k]) => k === page) ? page : 'dashboard';
  return (
    <div className="min-h-screen lg:pl-60">
      {T}{intro && <Onboarding role={s.role} done={() => setIntro(false)} tour={walk} />}{tour && <Tour role={s.role} end={() => setTour(false)} />}
      <nav aria-label="Modules" className={`fixed inset-y-0 left-0 z-50 w-60 flex-col overflow-y-auto bg-navy text-white lg:flex ${menu ? 'flex' : 'hidden'}`}>
        <div className="flex items-center gap-2.5 p-4"><Logo size={38} /><div><b className="font-serif text-[17px]">JAMANAT-SAATHI</b><p className="text-[13px] leading-tight text-white/80">Undertrial Eligibility & Legal Aid Management</p></div></div>
        <ul className="flex-1 px-2">{NAV.map(([k, t, Icon]) => <li key={k}><button data-tour={`nav-${k}`} aria-current={active === k ? 'page' : undefined} onClick={() => { go(k); setMenu(false); }} className={`flex min-h-9 w-full items-center gap-3 rounded-md px-3 text-left text-[15px] ${active === k ? 'bg-white font-semibold text-navy' : 'hover:bg-white/10'}`}><Icon className="shrink-0" /> {t}</button></li>)}</ul>
        <div className="grid gap-1 border-t border-white/20 p-2"><button className="flex min-h-10 items-center gap-3 rounded-md px-3 hover:bg-white/10" onClick={() => setAsk('reset')}><LuRotateCcw /> Reset demo data</button><button className="flex min-h-10 items-center gap-3 rounded-md px-3 hover:bg-white/10" onClick={() => { setStep(-1); setTour(false); leave(); run((x) => login(x, null)); go('home'); }}><LuLogOut /> Sign out</button></div>
      </nav>
      {menu && <button aria-label="Close menu" className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setMenu(false)} />}
      <p className="bg-goldp px-5 py-1.5 text-center text-[13.5px]">{STRIP}</p>
      <header className="flex flex-wrap items-center gap-3 border-b border-line bg-white px-5 py-2.5">
        <button className="btn sm lg:hidden!" aria-label="Open menu" onClick={() => setMenu(true)}><LuMenu /></button>
        <div className="mr-auto"><b className="text-navy">{s.who || PEOPLE[s.role].name}</b><p className="text-[13.5px] text-mute">{PEOPLE[s.role].unit} (fictional)</p></div>
        <label className="flex! items-center gap-2 text-[14px]"><div className="whitespace-nowrap">Review date</div><input id="asof" type="date" min="2026-03-01" value={s.asOf} onChange={(e) => e.target.value && run((x) => setDate(x, e.target.value))} /></label>
        <label className="flex! items-center gap-2 text-[14px]"><div>Role</div><select id="role" value={s.role} onChange={(e) => run((x) => login(x, e.target.value as Role))}>{ROLES.map((r) => <option key={r} value={r}>{PEOPLE[r].title}</option>)}</select></label>
        <button className="btn teal" onClick={() => setAsk('guide')}><LuPlay /> Start guided demonstration</button>
      </header>
      <main className={`mx-auto max-w-[1360px] p-5 ${step >= 0 ? 'pb-64' : 'pb-12'}`}>{body}</main>
      {step >= 0 && <Guide i={step} set={setStep} />}
      {ask && <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4" role="dialog" aria-modal="true" aria-labelledby="dlg"><div className="card max-w-md p-6"><h2 id="dlg">{ask === 'reset' ? 'Reset demo data?' : `Start the guided demonstration?`}</h2><p className="my-3">Records, drafts and changes made in this browser will be replaced with the original sample data.{ask === 'guide' && ` There are ${STEPS.length} steps.`}</p><div className="flex justify-end gap-2"><button className="btn" autoFocus onClick={() => setAsk('')}>Cancel</button><button className="btn pri" onClick={() => { if (ask === 'guide') start(); else { reset(s.role, s.who); setStep(-1); setAsk(''); go('dashboard'); } }}>{ask === 'guide' ? 'Start' : 'Reset data'}</button></div></div></div>}
    </div>
  );
}
