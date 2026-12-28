/** Every change to the shared dataset goes through here, so gates and the audit log cannot be bypassed by a screen. */
import { CHECKS, CRITICAL, FIELD_LABEL, PEOPLE, PRE_APPROVED, STAGES, TARGET, UNASSESSED, initial, show } from './data';
import { buildDraft } from './drafts';
import { daysBetween, evaluate, validDate } from './engine';
import type { Case, FieldKey, Lesson, Offence, Result, Role, RuleSet, Stage, State, Status } from './types';

export const rulesNow = (s: State): RuleSet => s.rules[s.rules.length - 1];
export const find = (s: State, id: string) => s.cases.find((c) => c.id === id)!;

type Act = 'edit' | 'verify' | 'assess' | 'draft' | 'review' | 'file' | 'stage' | 'law' | 'names';
const ALLOW: Record<Act, Role[]> = {
  edit: ['sup', 'dlsa'], verify: ['sup', 'dlsa'], assess: ['sup', 'dlsa'], draft: ['sup', 'dlsa'],
  review: ['dlsa'], file: ['sup'], stage: ['sup', 'dlsa'], law: ['dlsa'], names: ['sup', 'dlsa'],
};
export const can = (s: State, a: Act) => !!s.role && ALLOW[a].includes(s.role);
class Refused extends Error {}
const need = (ok: unknown, why: string) => { if (!ok) throw new Refused(why); };

export function resultFor(s: State, c: Case): Result {
  return evaluate({
    custody: c.custody, offences: c.offences, firstTime: c.firstTime, caseCount: c.caseCount, excludedDays: c.excludedDays,
    legalIssue: c.legalIssue, statedMax: c.statedMax, asOf: s.asOf, unverified: CRITICAL.filter((k) => c.fields[k].state !== 'verified'),
  }, s.offences, rulesNow(s));
}
/** An approval is tied to the exact facts, offence entries and rule version it was given on. */
const signature = (s: State, c: Case) => JSON.stringify([c.custody, c.offences, c.firstTime, c.caseCount, c.excludedDays, c.legalIssue, c.statedMax,
  CRITICAL.map((k) => c.fields[k].state), rulesNow(s).version, c.offences.map((x) => s.offences.find((y) => y.code === x)?.version ?? 0)]);
export const reviewValid = (s: State, c: Case) => !!c.review && c.review.decision !== 'returned' && (!!c.stages.FILED || c.review.signature === signature(s, c));

export interface View { r: Result; status: Status; cleared: boolean }
export function view(s: State, c: Case): View {
  const r = resultFor(s, c);
  const cleared = r.status === 'REVIEW' && c.review?.decision === 'cleared' && reviewValid(s, c);
  return { r, status: cleared ? 'LIKELY' : r.status, cleared };
}
export const statusOf = (s: State, c: Case): Status | null => (c.assessed ? view(s, c).status : null);
export const stageOf = (c: Case): Stage | null => [...STAGES].reverse().find((x) => c.stages[x]) ?? null;
export const locked = (c: Case) => !!c.stages.FILED;
export const allFactsVerified = (c: Case) => CRITICAL.every((k) => c.fields[k].state === 'verified');
export const canClear = (s: State, c: Case) => {
  const r = resultFor(s, c);
  return r.status === 'REVIEW' && r.kind === 'LEGAL' && !!r.threshold && r.threshold.daysPast >= 0 && allFactsVerified(c) && !c.offences.some((x) => s.offences.find((y) => y.code === x)?.deathOrLife !== false);
};
export const canDraft = (s: State, c: Case) => !!c.assessed && !locked(c) && view(s, c).status === 'LIKELY' && allFactsVerified(c);
export const checksDone = (c: Case) => CHECKS.every(([k]) => c.checks[k]);
export const finalised = (s: State, c: Case) => !!c.draft && checksDone(c) && reviewValid(s, c);

export function ageing(s: State, c: Case) {
  const st = stageOf(c);
  if (!st || st === 'RELEASED' || (st === 'DECIDED' && c.outcome !== 'granted')) return null;
  const days = daysBetween(c.stages[st]!, s.asOf), target = TARGET[st]!;
  return { stage: st, days, target, late: days > target };
}

export const me = (s: State) => (s.role ? s.who || PEOPLE[s.role].name : 'System');
const lesson = (s: State, kind: Lesson['kind'], c: Case, text: string) => { s.lessons.unshift({ n: s.lessons.length + 1, date: s.asOf, by: me(s), kind, ref: c.id, text, status: 'new' }); };
/** Who acts next on a case, and what they do. */
export function nextAction(s: State, c: Case): [string, string] {
  const st = stageOf(c), v = statusOf(s, c);
  if (!c.scanned) return ['Jail Superintendent', 'Read the documents'];
  if (st === 'RELEASED') return ['–', 'Closed']; if (st === 'DECIDED') return c.outcome === 'granted' ? ['Jail Superintendent', 'Record the release'] : ['Panel lawyer', 'Advise on next steps'];
  if (st === 'LISTED') return ['Court', 'Decide the application']; if (st === 'FILED') return ['Court', 'List the application']; if (st === 'REVIEWED') return ['Jail Superintendent', 'Sign, file in court and record the date'];
  if (st === 'DRAFTED') return c.sent ? ['Panel lawyer', 'Review the draft'] : ['Jail Superintendent', 'Send the draft for legal review'];
  if (!allFactsVerified(c)) return ['Jail Superintendent', 'Verify the facts']; if (!v) return ['Jail Superintendent', 'Run the calculation'];
  if (v === 'LIKELY') return ['Jail Superintendent', 'Generate the draft']; if (v === 'REVIEW') return ['Panel lawyer', 'Decide the legal question'];
  return resultFor(s, c).kind === 'NOT_YET' ? ['Jail Superintendent', `Reassess on ${show(resultFor(s, c).threshold!.adjusted)}`] : ['–', 'None under Section 479'];
}
export function log(s: State, action: string, ref: string, detail = '') {
  s.log.unshift({ n: s.log.length + 1, date: s.asOf, clock: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }), by: s.role ? `${me(s)} (${PEOPLE[s.role].title})` : 'System', action, ref, detail });
}
function note(s: State, c: Case, action: string, detail = '') {
  c.updated = ++s.tick;
  c.history.push({ date: s.asOf, text: detail ? `${action}: ${detail}` : action, by: me(s) });
  log(s, action, c.id, detail);
}
/** A change of fact cancels the approval, checklist and draft that relied on the old fact. */
function invalidate(s: State, c: Case, why: string) {
  if (!c.review && !c.draft && !Object.keys(c.checks).length) return;
  c.review = null; c.checks = {}; c.draft = null; c.sent = ''; delete c.stages.DRAFTED; delete c.stages.REVIEWED;
  note(s, c, 'Approval and draft cancelled', why);
}
function settle(s: State, c: Case) {
  if (locked(c)) return;
  if (!finalised(s, c)) delete c.stages.REVIEWED; else c.stages.REVIEWED ??= s.asOf;
  const st = statusOf(s, c);
  if (st === 'LIKELY' && !c.stages.IDENTIFIED) c.stages.IDENTIFIED = s.asOf;
  if (st !== 'LIKELY' && !c.stages.DRAFTED) delete c.stages.IDENTIFIED;
  if (c.assessed && st) c.assessed.status = st;
}

export function login(s: State, role: Role | null, who = '') { if (s.role && !role) log(s, 'Signed out', '–'); s.role = role; s.who = who; if (role) log(s, 'Role selected (demo login)', '–', PEOPLE[role].title); }
export function opened(s: State, id: string) { if (s.log[0]?.action !== 'Record opened' || s.log[0].ref !== id) log(s, 'Record opened', id); }

export function setDate(s: State, d: string) {
  need(validDate(d) && d >= '2026-03-01', 'The review date must be 1 March 2026 or later.');
  s.asOf = d; s.cases.forEach((c) => settle(s, c)); log(s, 'Review date changed', '–', show(d));
}
export function addCase(s: State, c: Omit<Case, 'id'>, own = '') {
  need(can(s, 'edit'), 'This role cannot add records.');
  let n = s.cases.length; do n++; while (s.cases.some((x) => x.id === `JS-2026-${String(n).padStart(3, '0')}`));
  need(!own || /^[A-Z0-9-]{3,20}$/.test(own), 'A prisoner ID can use capital letters, numbers and hyphens (3 to 20 characters).');
  need(!own || !s.cases.some((x) => x.id === own), 'That prisoner ID is already in use.');
  const x: Case = { ...c, id: own || `JS-2026-${String(n).padStart(3, '0')}` };
  s.cases.push(x); note(s, x, 'Record created', x.fields.custody.source === 'Manual entry' ? 'Manual entry' : 'Simulated extraction');
  return x.id;
}
const text = (v: unknown) => (Array.isArray(v) ? v.join(', ') : v === null || v === '' ? 'blank' : String(v));
export function editCase(s: State, id: string, patch: Partial<Case>) {
  const c = find(s, id);
  need(can(s, 'edit'), 'This role cannot edit records.');
  need(!locked(c), 'This application is recorded as filed, so its facts are locked.');
  let hit = false;
  for (const [k, v] of Object.entries(patch) as [keyof Case, never][]) {
    if (JSON.stringify(c[k]) === JSON.stringify(v)) continue;
    const old = c[k]; (c[k] as unknown) = v;
    if (k in FIELD_LABEL) { c.fields[k as FieldKey].state = 'unverified'; c.fields[k as FieldKey].conf = null; c.fields[k as FieldKey].source = `Corrected by ${me(s)}`; if (CRITICAL.includes(k as FieldKey)) c.assessed = null; }
    if (k in FIELD_LABEL) lesson(s, 'Fact corrected', c, `${FIELD_LABEL[k as FieldKey]} changed from ${text(old)} to ${text(v)}`);
    if (k in FIELD_LABEL || k === 'legalIssue' || k === 'statedMax') hit = true;
    note(s, c, 'Fact edited', `${FIELD_LABEL[k as FieldKey] ?? k}: ${text(old)} to ${text(v)}`);
  }
  if (hit) invalidate(s, c, 'a fact was changed');
  settle(s, c);
}
export function setField(s: State, id: string, k: FieldKey, st: 'verified' | 'flagged' | 'unverified') {
  const c = find(s, id);
  need(can(s, 'verify') && !locked(c), 'This field cannot be changed.'); need(c.scanned, 'Read the documents first.');
  if (st === 'verified') need(text(c[k]) !== 'blank' && !(k === 'offences' && !c.offences.length), 'Enter a value before verifying it.');
  c.fields[k].state = st; if (CRITICAL.includes(k)) c.assessed = null; // a changed fact needs a fresh calculation
  note(s, c, st === 'verified' ? 'Field verified' : st === 'flagged' ? 'Field flagged for review' : 'Verification withdrawn', FIELD_LABEL[k]);
  if (st !== 'verified') invalidate(s, c, `${FIELD_LABEL[k]} is no longer verified`);
  settle(s, c);
}
/** Simulated reading of the attached sample documents. */
export function scan(s: State, id: string) { const c = find(s, id); need(can(s, 'edit'), 'This role cannot read documents.'); c.scanned = true; note(s, c, 'Documents read (simulated extraction)', '9 fields, all unverified'); }
export const LOW = 75;
/** Low-confidence values are left out on purpose. A person must verify each of them singly. */
export function verifyAll(s: State, id: string) {
  (Object.keys(FIELD_LABEL) as FieldKey[]).filter((k) => find(s, id).fields[k].state !== 'verified' && (find(s, id).fields[k].conf ?? 100) >= LOW).forEach((k) => setField(s, id, k, 'verified'));
}
export function assess(s: State, id: string) {
  const c = find(s, id); need(can(s, 'assess'), 'This role cannot run an assessment.');
  c.assessed = { date: s.asOf, status: view(s, c).status }; settle(s, c);
  note(s, c, 'Eligibility calculated', `${view(s, c).r.headline} (rules v${rulesNow(s).version})`);
}
export function assessAll(s: State) {
  need(can(s, 'assess'), 'This role cannot run an assessment.');
  const before = s.cases.filter((c) => statusOf(s, c) === 'LIKELY').map((c) => c.id);
  s.cases.filter((c) => !locked(c)).forEach((c) => { const fresh = !c.assessed; c.assessed = { date: s.asOf, status: view(s, c).status }; settle(s, c); if (fresh) note(s, c, 'Eligibility calculated', view(s, c).r.headline); });
  log(s, 'Identification run', 'All open records', `Rules v${rulesNow(s).version}`);
  return s.cases.filter((c) => statusOf(s, c) === 'LIKELY' && !before.includes(c.id)).map((c) => c.id);
}
export function generate(s: State, id: string) {
  const c = find(s, id); need(can(s, 'draft'), 'This role cannot prepare drafts.');
  need(canDraft(s, c), 'A draft needs verified facts and a likely eligible result.');
  c.draft = buildDraft(c, view(s, c).r, s.offences); c.stages.DRAFTED = c.stages.DRAFTED ?? s.asOf; c.checks = {}; c.sent = ''; settle(s, c);
  note(s, c, 'Draft generated', 'Section 479(3) application');
}
export function send(s: State, id: string) {
  const c = find(s, id); need(can(s, 'draft') && c.draft && !locked(c), 'There is no open draft to send.'); need(!c.sent, 'This draft has already been sent.');
  c.sent = s.asOf; note(s, c, 'Draft sent for legal review', 'Moved to the DLSA lawyer’s queue in this demo');
}
export function saveDraft(s: State, id: string, lang: 'en' | 'hi', body: string) {
  const c = find(s, id); need(can(s, 'draft') && c.draft && !locked(c), 'This draft cannot be edited.');
  if (c.draft![lang] === body) return;
  c.draft![lang] = body; c.draft!.edited = true;
  if (c.checks.advocate) c.checks.advocate = false;
  settle(s, c);
  note(s, c, 'Draft edited', `${lang === 'en' ? 'English' : 'Hindi'} text. Advocate approval must be given again.`);
}
export function check(s: State, id: string, k: string, on: boolean) {
  const c = find(s, id); need(can(s, 'review') && !locked(c), 'Only the DLSA lawyer can complete this checklist.');
  if (on && k === 'facts') need(allFactsVerified(c), 'Some facts are still unverified.');
  if (on && k === 'advocate') need(c.draft && c.sent && reviewValid(s, c) && CHECKS.every(([x]) => x === 'advocate' || c.checks[x]), 'The draft must be sent for review, the result approved and the other five checks completed first.');
  c.checks[k] = on; if (!on && k !== 'advocate') c.checks.advocate = false;
  note(s, c, on ? 'Checklist item completed' : 'Checklist item reopened', CHECKS.find(([x]) => x === k)![1]);
  const was = !!c.stages.REVIEWED; settle(s, c); if (!was && c.stages.REVIEWED) note(s, c, 'Stage recorded: reviewed', 'Lawyer approval and checklist complete');
}
export function review(s: State, id: string, decision: 'approved' | 'cleared' | 'returned', reasons: string) {
  const c = find(s, id); need(can(s, 'review') && !locked(c), 'Only the DLSA lawyer can record a review.');
  const v = view(s, c); need(reasons.trim().length >= 10, 'Write the reasons for this decision (at least 10 characters).');
  if (decision === 'approved') need(c.assessed && v.r.status === 'LIKELY', 'Only a likely eligible result can be approved.');
  if (decision === 'cleared') need(canClear(s, c), 'This record cannot be cleared: the threshold must have passed, all facts must be verified and every offence must be mapped.');
  const was = c.assessed ? v.status : 'NOT ASSESSED';
  const rv = { decision, by: me(s), date: s.asOf, reasons: reasons.trim(), previous: String(was), updated: '', signature: signature(s, c) };
  if (decision === 'returned') { c.checks = {}; c.draft = null; c.sent = ''; delete c.stages.DRAFTED; delete c.stages.REVIEWED; }
  if (decision !== 'approved') lesson(s, decision === 'cleared' ? 'Flag cleared' : 'Returned', c, reasons.trim());
  c.review = rv; if (!c.assessed) c.assessed = { date: s.asOf, status: v.status };
  settle(s, c);
  rv.updated = decision === 'returned' ? 'RETURNED FOR INFORMATION' : view(s, c).status; c.reviews.push({ ...rv });
  note(s, c, { approved: 'Result approved', cleared: 'Legal flag cleared with reasons', returned: 'Returned for information' }[decision], rv.reasons);
}
export function setStage(s: State, id: string, st: Stage, date: string, outcome: Case['outcome'] = '') {
  const c = find(s, id), i = STAGES.indexOf(st), prev = STAGES[i - 1];
  need(can(s, st === 'FILED' ? 'file' : 'stage'), st === 'FILED' ? 'Only the superintendent can confirm filing.' : 'This role cannot update stages.');
  need(i >= 3 && prev && c.stages[prev] && !c.stages[st], 'Stages must be recorded in order.');
  need(validDate(date) && date >= c.stages[prev]! && date <= s.asOf, `The date must be between ${show(c.stages[prev]!)} and ${show(s.asOf)}.`);
  if (st === 'FILED') need(finalised(s, c), 'The checklist and lawyer approval must be complete first.');
  if (st === 'DECIDED') { need(outcome, 'Select the outcome recorded in the court order.'); c.outcome = outcome; lesson(s, 'Court outcome', c, `Outcome recorded: ${{ granted: 'release granted', refused: 'not granted', other: 'other direction' }[outcome as 'granted']}`); }
  if (st === 'RELEASED') need(c.outcome === 'granted', 'Release can be recorded only after an order granting release.');
  c.stages[st] = date;
  note(s, c, `Stage recorded: ${st.toLowerCase()}`, `${show(date)}. Demo entry only; nothing was sent to any court.`);
}
export function pin(s: State, id: string, reason: string) {
  const c = find(s, id); need(s.role === 'sup', 'Only the superintendent can reorder the list.');
  c.pinned = c.pinned ? '' : reason; note(s, c, c.pinned ? 'Moved to top of list' : 'Returned to normal order', reason);
}
export function saveOffence(s: State, x: Offence, why: string) {
  need(can(s, 'law'), 'Only the DLSA lawyer can change the offence table.');
  need(why.trim().length >= 5, 'Write a note for the version history.');
  need(x.status === 'unmapped' || x.deathOrLife === true || (x.maxMonths && x.maxMonths > 0), 'Enter the maximum sentence in months.');
  const old = s.offences.find((y) => y.code === x.code); const v = (old?.version ?? 0) + 1;
  const row = { ...x, version: v, source: `Entered by ${me(s)} (fictional) on ${show(s.asOf)}` };
  if (old) Object.assign(old, row); else s.offences.push(row);
  s.offenceLog.unshift({ code: x.code, version: v, date: s.asOf, by: me(s), note: why.trim() });
  log(s, 'Offence table changed', x.code, `Version ${v}. ${why.trim()}`); s.cases.forEach((c) => settle(s, c));
}
export function saveRules(s: State, x: Omit<RuleSet, 'version' | 'date' | 'by'>) {
  need(can(s, 'law'), 'Only the DLSA lawyer can change the rules.');
  need(x.note.trim().length >= 5, 'Write the reason for the new version.');
  need([x.firstNum, x.firstDen, x.otherNum, x.otherDen].every((n) => Number.isInteger(n) && n > 0) && x.firstNum <= x.firstDen && x.otherNum <= x.otherDen, 'Fractions must be whole numbers no greater than 1.');
  s.rules.push({ ...x, version: `1.${s.rules.length}`, date: s.asOf, by: me(s) });
  log(s, 'Rule set changed', `v1.${s.rules.length - 1}`, x.note); s.cases.forEach((c) => settle(s, c));
}

export const engineInput = (s: State, c: Case) => ({ custody: c.custody, offences: c.offences, firstTime: c.firstTime, caseCount: c.caseCount, excludedDays: c.excludedDays, legalIssue: c.legalIssue, statedMax: c.statedMax, asOf: s.asOf, unverified: CRITICAL.filter((k) => c.fields[k].state !== 'verified') });
/** Learning loop. Nothing here changes a rule: a lawyer turns a lesson into a test that later rule versions must pass. */
export function learn(s: State, n: number, add: boolean) {
  need(can(s, 'law'), 'Only the DLSA lawyer can act on lessons.'); const l = s.lessons.find((x) => x.n === n)!, c = find(s, l.ref);
  if (add) s.tests.push({ name: `${c.id}: ${l.kind.toLowerCase()} (${show(l.date)})`, input: engineInput(s, c), expect: resultFor(s, c).status, addedBy: me(s) });
  l.status = add ? 'added' : 'dismissed'; log(s, add ? 'Test case added' : 'Lesson dismissed', l.ref, l.text);
}
export const runTests = (s: State) => s.tests.map((t) => ({ ...t, got: evaluate(t.input, s.offences, rulesNow(s)).status }));

/** Sample data with its starting assessments, drafts and one completed approval. */
export function seed(): State {
  const s = initial();
  s.cases.forEach((c) => {
    if (!UNASSESSED.includes(c.id)) c.assessed = { date: c.stages.IDENTIFIED ?? '2026-02-27', status: view(s, c).status };
    if (c.stages.DRAFTED) c.draft = buildDraft(c, resultFor(s, c), s.offences);
    if (c.id === PRE_APPROVED || c.stages.FILED) {
      c.review = { decision: 'approved', by: PEOPLE.dlsa.name, date: c.stages.DRAFTED!, reasons: 'Facts, offence entry and calculation checked against the sample record.', previous: 'LIKELY', updated: 'LIKELY', signature: signature(s, c) };
      c.reviews = [{ ...c.review }]; c.checks = Object.fromEntries(CHECKS.map(([k]) => [k, true]));
    }
  });
  const at = (n: number) => ({ ...engineInput(s, s.cases[n]), unverified: [] });
  s.tests = [['Worked case A', 0, 'LIKELY'], ['Worked case B', 1, 'REVIEW'], ['Worked case C', 2, 'NOT'], ['Unmapped offence', 18, 'REVIEW'], ['Date not reached', 22, 'NOT']].map(([name, i, expect]) => ({ name: name as string, input: at(i as number), expect: expect as Status, addedBy: 'Project team' }));
  log(s, 'Sample data loaded', '25 records', 'All persons and cases are fictional');
  return s;
}
export { Refused };
