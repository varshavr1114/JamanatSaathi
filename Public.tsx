import { useState } from 'react';
import { LuArrowRight, LuBuilding2, LuCirclePlay, LuGavel, LuPlay, LuUserPlus, LuUsers } from 'react-icons/lu';
import { accounts, lookup, signUp, type Account } from '../accounts';
import { OFFENCES, PEOPLE, RULES } from '../data';
import { evaluate } from '../engine';
import { useStore } from '../store';
import { LENGTH, Player } from '../tutorial';
import type { Role } from '../types';
import { DISCLAIMER, Logo, TAGLINE } from '../ui';
import { Working } from './Working';

const ICON = { sup: LuBuilding2, dlsa: LuGavel, utrc: LuUsers };
export const NINE: [string, string, string][] = [
  ['Data intake', 'Prison staff add the record and its documents.', 'People'], ['Document extraction', 'Sections, dates and other cases are read, each with a source and confidence level.', 'AI (simulated here)'], ['Offence lookup', 'The maximum sentence comes from a versioned table. An unmapped offence stops the calculation.', 'Fixed table'],
  ['Section 479 rules', 'One-third or one-half, exclusions and excluded delay, with the working shown.', 'Fixed rules'], ['Triage', 'Sorted by days past the date, women, or verified young children. No risk scores.', 'Fixed rules'], ['Drafting', 'A Section 479(3) application built only from verified facts.', 'Template'],
  ['Human review', 'A lawyer gives reasons, completes the checklist and approves.', 'People'], ['Tracking and audit', 'Every stage is dated, and late cases stand out.', 'People'], ['Learning loop', 'A lawyer turns corrections into tests that new rules must pass.', 'People']];

const A = { custody: '2025-01-10', offences: ['BNS 303(2)'], firstTime: 'yes' as const, caseCount: 1, excludedDays: 20, legalIssue: '', unverified: [], asOf: '2026-03-01' };
export function Landing({ watch }: { watch: boolean }) {
  const { go } = useStore(); const [k, setK] = useState(0);
  const input = [A, { ...A, caseCount: 2 }, { ...A, offences: ['BNS 103(1)'], excludedDays: 0 }][k];
  return (
    <div>
      <header className="bg-navy text-white"><div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-4 px-5 py-4"><Logo size={42} /><b className="mr-auto font-serif text-[20px]">JAMANAT-SAATHI</b><a className="underline-offset-4 hover:underline" href="#watch">Tutorial</a><button className="btn" onClick={() => go('login')}>Sign in</button></div></header>
      <section className="bg-navy text-white"><div className="mx-auto grid max-w-[1240px] items-center gap-10 px-5 pt-8 pb-16 lg:grid-cols-[1.05fr_1fr]">
        <div><h1 className="text-white!" style={{ fontSize: 'clamp(34px,4.6vw,54px)', lineHeight: 1.08 }}>{TAGLINE}</h1><p className="mt-5 max-w-xl text-[19px]">Jamanat-Saathi helps prisons and legal services authorities find undertrial prisoners who may qualify for release under Section 479 of the BNSS, and follow each case until the court decides.</p>
          <div className="mt-7 flex flex-wrap gap-3"><button className="btn" onClick={() => go('login')}>Open the prototype <LuArrowRight /></button><button className="btn border-white! bg-transparent! text-white! hover:bg-white/10!" onClick={() => go('watch')}><LuCirclePlay /> Watch the video ({LENGTH})</button></div>
          <p className="mt-7 max-w-xl text-[14.5px] text-white/85">Student competition prototype with fictional records. It is not an official Government, court or DLSA service and is not connected to e-Prisons.</p></div>
        <div className="card p-5 text-ink"><p className="text-[14px] text-mute">Fictional case, checked on 1 March 2026</p><h2 className="mb-2">Theft, first-time offender, in custody since 10 January 2025</h2>
          {[['One-third of 36 months', '12 months'], ['First threshold', '10 January 2026'], ['Delay caused by the accused', '+ 20 days'], ['Eligibility date', '30 January 2026']].map(([a, b], i) => <div key={a} className={`flex justify-between border-b border-line py-2.5 ${i === 3 ? 'text-[19px] font-semibold text-navy' : ''}`}><span>{a}</span><span className="tabular-nums">{b}</span></div>)}
          <p className="mt-4 rounded-lg bg-ok px-4 py-3 text-white"><b className="block font-serif text-[21px]">30 days past the date</b>Likely eligible, subject to human verification</p></div>
      </div></section>
      <section className="bg-goldp"><div className="mx-auto grid max-w-[1240px] gap-6 px-5 py-10 md:grid-cols-3">{[['72.6%', 'of prisoners in India were undertrials at the end of 2024.', 'NCRB, Prison Statistics India 2024, Executive Summary'], ['487', 'undertrials were recorded by NCRB as eligible under Section 479 in 2024.', 'Prison Statistics India 2024, Table 7.4 (321 + 166)'], ['951', 'had been identified by 26 November 2024, according to the Home Ministry. The two counts differ.', 'PIB release, 2025']].map(([n, t, src]) => <div key={n}><b className="font-serif text-[46px] leading-none text-navy">{n}</b><p className="mt-2">{t}</p><p className="mt-1 text-[13px] text-mute">{src}</p></div>)}</div></section>
      <section className="mx-auto max-w-[1240px] px-5 py-14"><h2 style={{ fontSize: 32 }}>Nine steps, with a person at every decision</h2><ol className="mt-6 grid gap-x-8 md:grid-cols-3">{NINE.map(([t, d, w], i) => <li key={t} className="flex gap-4 border-t border-line py-4"><b className="font-serif text-[26px] leading-none text-gold">{i + 1}</b><div><h3>{t}</h3><p className="mt-0.5">{d}</p><p className="mt-1 text-[13.5px] font-semibold text-teal">{w}</p></div></li>)}</ol></section>
      <section className="bg-[#efebdd]"><div className="mx-auto max-w-[1240px] px-5 py-14"><h2 style={{ fontSize: 32 }}>Try the three worked cases</h2><p className="mt-1 mb-4 text-mute">These run through the working rules engine as you click.</p><div className="mb-4 flex flex-wrap gap-2">{['Case A: one theft case', 'Case B: a second case is pending', 'Case C: murder'].map((t, i) => <button key={t} aria-pressed={k === i} className={`btn ${k === i ? 'pri' : ''}`} onClick={() => setK(i)}>{t}</button>)}</div><div className="card p-5"><Working r={evaluate(input, OFFENCES, RULES[0])} input={input} table={OFFENCES} /></div></div></section>
      <section id="tutorial-section" className="mx-auto max-w-[1000px] px-5 py-14" ref={(e) => { if (watch && e && !e.dataset.done) { e.dataset.done = '1'; setTimeout(() => e.scrollIntoView(), 60); } }}><h2 className="mb-4" style={{ fontSize: 32 }}>See it in use</h2><Player role={null} auto={watch} /></section>
      <section className="bg-navy text-white"><div className="mx-auto grid max-w-[1240px] gap-8 px-5 py-14 md:grid-cols-2"><div><h2 className="text-white!" style={{ fontSize: 30 }}>What it will never do</h2><ul className="mt-4 grid list-disc gap-2 pl-5 text-[17px]">{['Grant or refuse bail', 'Predict guilt, repeat offending or flight risk', 'Guess a maximum sentence', 'File an application in court', 'Use caste, religion or income'].map((x) => <li key={x}>{x}</li>)}</ul></div><div className="self-end"><p className="text-[17px]">{DISCLAIMER}</p><button className="btn mt-5" onClick={() => go('login')}>Open the prototype <LuArrowRight /></button></div></div></section>
      <footer className="px-5 py-6 text-center text-[14px] text-mute">Ayush Kumar and Varsha VR, National University of Study and Research in Law, Ranchi. LEXATRON India 2027.</footer>
    </div>);
}

export function SignIn({ mode, enter, start }: { mode: 'login' | 'signup'; enter: (a: Account) => void; start: () => void }) {
  const { go } = useStore(); const [user, setUser] = useState(''), [name, setName] = useState(''), [role, setRole] = useState<Role>('sup'), [err, setErr] = useState('');
  return (
    <main className="grid min-h-screen lg:grid-cols-[1fr_1.15fr]">
      <div className="flex flex-col justify-between gap-8 bg-navy p-7 text-white lg:p-12"><button className="flex items-center gap-3 text-left" onClick={() => go('home')}><Logo size={46} /><span>Back to home</span></button><div><h1 className="text-white!" style={{ fontSize: 'clamp(34px,4vw,48px)' }}>JAMANAT-SAATHI</h1><p className="mt-3 max-w-md font-serif text-[21px] leading-snug text-[#e9cf87]">{TAGLINE}</p></div><p className="max-w-md text-[14px] text-white/85">Demonstration accounts are stored only in this browser. There are no passwords, so this is not real security. Do not enter a real password or prisoner details.</p></div>
      <div className="flex flex-col justify-center p-6 lg:p-12"><div className="mx-auto w-full max-w-xl">
        <div className="mb-5 flex gap-2" role="tablist">{([['login', 'Sign in'], ['signup', 'Create an account']] as const).map(([k, t]) => <button key={k} role="tab" aria-selected={mode === k} className={`btn ${mode === k ? 'pri' : ''}`} onClick={() => { setErr(''); go(k); }}>{t}</button>)}</div>
        {err && <p role="alert" className="mb-4 rounded-lg bg-badp px-4 py-3 text-bad">{err}</p>}
        {mode === 'login' ? <>
          <h2 className="mb-3" style={{ fontSize: 24 }}>Use a demonstration account</h2>
          <div className="grid gap-2.5">{accounts().filter((a) => a.demo).map((a) => { const I = ICON[a.role]; return <button key={a.user} className="card flex items-center gap-4 p-3.5 text-left hover:border-teal" onClick={() => enter(a)}><span className="rounded-lg bg-tealp p-2.5 text-teal"><I size={24} /></span><span className="flex-1"><b className="text-[17px] text-navy">{PEOPLE[a.role].title}</b><span className="block text-mute">{a.name} (fictional), username {a.user}</span></span><LuArrowRight className="text-teal" /></button>; })}</div>
          <form className="mt-5 flex items-end gap-2 border-t border-line pt-5" onSubmit={(e) => { e.preventDefault(); const a = lookup(user); if (a) enter(a); else setErr('No account with that username in this browser. Create one, or use a demonstration account.'); }}><label className="flex-1"><span>Or enter your username</span><input id="li-user" value={user} onChange={(e) => setUser(e.target.value)} autoComplete="off" /></label><button className="btn pri">Sign in</button></form>
        </> : <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); const a = signUp(name, user, role); if (typeof a === 'string') setErr(a); else enter(a); }}>
          <h2 style={{ fontSize: 24 }}>Create a demonstration account</h2>
          <label><span>Name (use a fictional one)</span><input id="su-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" /></label><label><span>Username</span><input id="su-user" value={user} onChange={(e) => setUser(e.target.value)} autoComplete="off" placeholder="For example anita.demo" /></label>
          <label><span>Role</span><select id="su-role" value={role} onChange={(e) => setRole(e.target.value as Role)}>{(['sup', 'dlsa', 'utrc'] as Role[]).map((r) => <option key={r} value={r}>{PEOPLE[r].title}</option>)}</select></label><button className="btn pri"><LuUserPlus /> Create account</button></form>}
        <div className="mt-6 border-t border-line pt-5"><button className="btn teal w-full" onClick={start}><LuPlay /> Start guided demonstration</button><p className="mt-2 text-center text-[14px] text-mute">For presenting to an audience. Uses fresh sample data and skips the introduction.</p></div>
      </div></div>
    </main>);
}
