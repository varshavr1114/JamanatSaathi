import { useEffect, useRef, useState } from 'react';
import { LuCircleCheck, LuPlay, LuSkipForward, LuVolume2, LuX } from 'react-icons/lu';
import { me } from './accounts';
import { PEOPLE } from './data';
import { ROLE_INFO } from './roles';
import script from './tutorial.json';
import type { Role } from './types';
import { Logo, Notice } from './ui';

const chapters = script.lines.filter((l, i, a) => !i || a[i - 1].chapter !== l.chapter);
const endOf = (c: string) => { const l = script.lines.filter((x) => x.chapter === c).pop()!; return l.t + l.d; };
export const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
export const LENGTH = clock(script.total);
const synth = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
const bestVoice = () => { const v = synth?.getVoices() ?? []; for (const l of ['en-IN', 'en-GB', 'en']) { const x = v.filter((y) => y.lang.replace('_', '-').startsWith(l)); if (x.length) return x.find((y) => /natural|neural|google/i.test(y.name)) ?? x[0]; } return null; };

/** The MP4 has its own voice, music and subtitles. "Device voice" mutes them and reads the same lines with the computer's voice. */
export function Player({ role, auto, onEnd }: { role: Role | null; auto?: boolean; onEnd?: () => void }) {
  const vid = useRef<HTMLVideoElement>(null), said = useRef(-1);
  const [now, setNow] = useState(0), [device, setDevice] = useState(false), [has, setHas] = useState(!!bestVoice()), [mine, setMine] = useState(false), [missing, setMissing] = useState(false);
  useEffect(() => {
    if (auto) vid.current?.play().catch(() => { /* the browser wants a click on play first */ });
    const f = () => setHas(!!bestVoice()); synth?.addEventListener?.('voiceschanged', f);
    return () => { synth?.removeEventListener?.('voiceschanged', f); synth?.cancel(); };
  }, []);
  const stop = () => { synth?.cancel(); said.current = -1; };
  const seek = (t: number) => { stop(); const v = vid.current; if (v) { v.currentTime = t + 0.05; v.play().catch(() => {}); } };
  const tick = () => {
    const v = vid.current!, t = v.currentTime; setNow(t);
    const at = [...chapters].reverse().find((c) => t >= c.t)!.chapter;
    if (mine && role && !v.paused && !ROLE_INFO[role].chapters.includes(at) && at !== 'Welcome') { const next = chapters.find((c) => c.t >= endOf(at) - 0.05 && ROLE_INFO[role].chapters.includes(c.chapter)); if (next) return seek(next.t); }
    const i = script.lines.findIndex((l) => t >= l.t && t < l.t + l.d);
    if (!device || i < 0 || i === said.current || v.paused) return;
    said.current = i; synth?.cancel(); const u = new SpeechSynthesisUtterance(script.lines[i].text), w = bestVoice(); if (w) { u.voice = w; u.lang = w.lang; } u.rate = v.playbackRate; synth?.speak(u);
  };
  const at = [...chapters].reverse().find((c) => now >= c.t)?.chapter;
  return (
    <div>
      {missing ? <Notice tone="warn">The video could not be loaded. Keep “tutorial.mp4” in the same folder as this page. The written steps are below.</Notice>
        : <video id="tutorial" ref={vid} className="aspect-video w-full rounded-lg bg-navy" src="tutorial.mp4" controls playsInline preload="auto" muted={device} onTimeUpdate={tick} onPause={stop} onSeeking={stop} onEnded={onEnd} onError={() => setMissing(true)} />}
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Jump to a part">{chapters.map((c) => <button key={c.chapter} disabled={missing} aria-pressed={at === c.chapter} className={`btn sm ${at === c.chapter ? 'pri' : ''}`} onClick={() => seek(c.t)}>{role && ROLE_INFO[role].chapters.includes(c.chapter) && <LuCircleCheck aria-label="For your role" />}{c.chapter} <span className="font-normal tabular-nums">{clock(c.t)}</span></button>)}</div>
      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-[14.5px]">
        {role && <label className="flex! items-center gap-2"><input id="tut-mine" type="checkbox" checked={mine} disabled={missing} onChange={(e) => setMine(e.target.checked)} /><div>Play only the parts for my role</div></label>}
        {has && <label className="flex! items-center gap-2"><input id="tut-device" type="checkbox" checked={device} disabled={missing} onChange={(e) => { stop(); setDevice(e.target.checked); }} /><div className="flex items-center gap-1.5"><LuVolume2 /> Use this computer’s voice instead</div></label>}
        <span className="text-mute">Subtitles are always shown in the video.</span></div>
      <details className="mt-3" open={missing}><summary className="cursor-pointer font-semibold text-teal">Read the steps instead</summary><ol className="mt-2 grid gap-1.5">{chapters.map((c) => <li key={c.chapter}><b>{c.chapter}:</b> {script.lines.filter((l) => l.chapter === c.chapter).map((l) => l.text).join(' ')}</li>)}</ol></details>
    </div>
  );
}

const WAIT = 8;
/** First login of an account: welcome, then the video, then the offer of a walkthrough. */
export function Onboarding({ role, done, tour }: { role: Role; done: () => void; tour: () => void }) {
  const [stage, setStage] = useState<'welcome' | 'video' | 'after'>('welcome'), [left, setLeft] = useState(WAIT); const info = ROLE_INFO[role];
  useEffect(() => { if (stage !== 'welcome') return; if (left <= 0) { setStage('video'); return; } const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [left, stage]);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && done(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-navy p-4 md:p-8" role="dialog" aria-modal="true" aria-labelledby="onb">
      <div className="mx-auto max-w-5xl">
        <div className="mb-5 flex items-center justify-between gap-3 text-white"><div className="flex items-center gap-3"><Logo size={42} /><b className="font-serif text-[20px]">JAMANAT-SAATHI</b></div><button className="btn" onClick={done}><LuSkipForward /> Skip introduction</button></div>
        <div className="card p-5 md:p-8">
          {stage === 'welcome' && <div className="grid gap-8 md:grid-cols-[1.1fr_1fr]"><div><h1 id="onb" style={{ fontSize: 34 }}>Welcome, {me()?.name ?? PEOPLE[role].name}</h1><p className="mt-3 text-[18px]">Jamanat-Saathi helps a prison find undertrial prisoners who may qualify for release under Section 479, and follow each case until the court decides.</p><p className="mt-3 text-[18px]">It does not grant bail. A lawyer checks every draft, and the court decides.</p>
            <p className="mt-6 text-mute" role="status">Please watch the {LENGTH} minute video first. It opens in {left} seconds.</p><button className="btn teal mt-3" autoFocus onClick={() => setStage('video')}><LuPlay /> Play the video now</button></div>
            <div className="rounded-lg bg-ivory p-5"><h2>Your role: {PEOPLE[role].title}</h2><p className="mt-1 mb-3 text-mute">{info.intro}</p><ol className="grid list-decimal gap-2 pl-5">{info.tasks.map((t) => <li key={t}>{t}</li>)}</ol></div></div>}
          {stage === 'video' && <><h1 id="onb" className="mb-3">How to use Jamanat-Saathi</h1><Player role={role} auto onEnd={() => setStage('after')} /><div className="mt-4 flex justify-end border-t border-line pt-4"><button className="btn" onClick={() => setStage('after')}>Skip video</button></div></>}
          {stage === 'after' && <div className="mx-auto max-w-xl py-8 text-center"><h1 id="onb" style={{ fontSize: 32 }}>Shall we look around?</h1><p className="mt-3 mb-6 text-[17px]">A short walkthrough points out the {info.tour.length} parts of the site you will use most as {PEOPLE[role].title}.</p><div className="flex flex-wrap justify-center gap-3"><button className="btn teal" autoFocus onClick={tour}><LuPlay /> Start the walkthrough</button><button className="btn" onClick={done}>Go to the dashboard</button><button className="btn" onClick={() => setStage('video')}>Watch again</button></div></div>}
        </div>
        <p className="mt-4 text-center text-[14px] text-white/80">Demonstration only. Records are fictional. You can replay this from “How to use” in the menu.</p>
      </div>
    </div>
  );
}

export function Tour({ role, end }: { role: Role; end: () => void }) {
  const steps = ROLE_INFO[role].tour; const [i, setI] = useState(0), [r, setR] = useState<DOMRect | null>(null);
  useEffect(() => {
    const find = () => [...document.querySelectorAll<HTMLElement>(`[data-tour="${steps[i][0]}"]`)].find((e) => e.offsetParent !== null || e.getClientRects().length);
    find()?.scrollIntoView({ block: 'center' }); const f = () => setR(find()?.getBoundingClientRect() ?? null); f(); const t = setTimeout(f, 120);
    addEventListener('resize', f); addEventListener('scroll', f, true); return () => { clearTimeout(t); removeEventListener('resize', f); removeEventListener('scroll', f, true); };
  }, [i]);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && end(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const W = Math.min(360, innerWidth - 32); let x = (innerWidth - W) / 2, y = innerHeight / 2 - 90;
  if (r) { if (r.right + W + 28 < innerWidth) { x = r.right + 16; y = r.top; } else { x = Math.min(Math.max(16, r.left), innerWidth - W - 16); y = r.bottom + 230 < innerHeight ? r.bottom + 14 : r.top - 215; } }
  y = Math.min(Math.max(12, y), innerHeight - 225);
  return <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-labelledby="tour-h">
    {r ? <div className="absolute rounded-lg border-3 border-gold transition-all duration-300" style={{ left: r.left - 6, top: r.top - 6, width: r.width + 12, height: r.height + 12, boxShadow: '0 0 0 9999px rgb(18 40 75 / .68)' }} /> : <div className="absolute inset-0 bg-navy/70" />}
    <div className="card absolute p-4 shadow-xl" style={{ left: x, top: y, width: W }}><p className="text-[13.5px] text-mute">{i + 1} of {steps.length}</p><h2 id="tour-h">{steps[i][1]}</h2><p className="mt-1 mb-4">{steps[i][2]}</p><div className="flex justify-between gap-2"><button className="btn sm" onClick={end}><LuX /> End</button><div className="flex gap-2"><button className="btn sm" disabled={!i} onClick={() => setI(i - 1)}>Back</button><button className="btn sm teal" autoFocus onClick={() => (i < steps.length - 1 ? setI(i + 1) : end())}>{i < steps.length - 1 ? 'Next' : 'Finish'}</button></div></div></div>
  </div>;
}
