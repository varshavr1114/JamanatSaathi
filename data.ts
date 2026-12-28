import type { Case, FieldKey, FieldMeta, Offence, RuleSet, Stage, State, Tri } from './types';

export const DEMO_DATE = '2026-03-01';
export const PEOPLE = {
  sup: { title: 'Jail Superintendent', name: 'S. K. Prasad', unit: 'Sample District Jail' },
  dlsa: { title: 'DLSA Officer / Panel Lawyer', name: 'Adv. N. Kujur', unit: 'Sample District Legal Services Authority' },
  utrc: { title: 'UTRC Administrator', name: 'R. Banerjee', unit: 'Undertrial Review Committee' },
} as const;
export const STAGES: Stage[] = ['IDENTIFIED', 'DRAFTED', 'REVIEWED', 'FILED', 'LISTED', 'DECIDED', 'RELEASED'];
/** Demo service targets, in days, for leaving each stage. Not statutory limits. */
export const TARGET: Partial<Record<Stage, number>> = { IDENTIFIED: 7, DRAFTED: 7, REVIEWED: 3, FILED: 14, LISTED: 21, DECIDED: 2 };

export const FIELD_LABEL: Record<FieldKey, string> = {
  name: 'Prisoner name', custody: 'Date of custody', offences: 'Offence section', caseNo: 'Case number', firstTime: 'First-time offender',
  caseCount: 'Pending cases (including this one)', excludedDays: 'Days of delay caused by the accused', court: 'Court', ps: 'Police station',
};
export const FIELD_KEYS = Object.keys(FIELD_LABEL) as FieldKey[];
/** Facts the engine uses. All must be verified before it gives a result. */
export const CRITICAL: FieldKey[] = ['custody', 'offences', 'firstTime', 'caseCount', 'excludedDays'];

export const CHECKS: [string, string][] = [
  ['facts', 'Facts verified'], ['offence', 'Offence and punishment verified'], ['custody', 'Custody calculation verified'],
  ['cases', 'Other pending cases examined'], ['restrictions', 'Applicable statutory restrictions examined'], ['advocate', 'Advocate approval recorded'],
];

const src = 'Entered by the project team for this demo. Check it against the statute. Not yet verified by a lawyer.';
const o = (code: string, law: Offence['law'], title: string, maxMonths: number | null, deathOrLife: boolean | null, punishment: string, special = false, status: Offence['status'] = 'illustrative'): Offence =>
  ({ code, law, title, maxMonths, deathOrLife, special, punishment, status, source: status === 'unmapped' ? 'No mapping entered.' : src, version: 1 });

export const OFFENCES: Offence[] = [
  o('BNS 303(2)', 'BNS', 'Theft', 36, false, 'Up to 3 years (first conviction)'),
  o('BNS 103(1)', 'BNS', 'Murder', null, true, 'Death or life imprisonment'),
  o('BNS 80(2)', 'BNS', 'Dowry death', null, true, 'Not less than 7 years, up to life imprisonment'),
  o('BNS 109(1)', 'BNS', 'Attempt to murder', 120, null, 'Up to 10 years; life imprisonment possible if hurt is caused'),
  o('BNS 115(2)', 'BNS', 'Voluntarily causing hurt', 12, false, 'Up to 1 year'),
  o('BNS 117(2)', 'BNS', 'Voluntarily causing grievous hurt', 84, false, 'Up to 7 years'),
  o('BNS 309(4)', 'BNS', 'Robbery', 120, false, 'Up to 10 years (14 years for highway robbery at night)'),
  o('BNS 316(2)', 'BNS', 'Criminal breach of trust', 60, false, 'Up to 5 years'),
  o('BNS 318(4)', 'BNS', 'Cheating and dishonestly inducing delivery of property', 84, false, 'Up to 7 years'),
  o('BNS 351(2)', 'BNS', 'Criminal intimidation', 24, false, 'Up to 2 years'),
  o('IPC 379', 'IPC', 'Theft', 36, false, 'Up to 3 years'),
  o('IPC 420', 'IPC', 'Cheating and dishonestly inducing delivery of property', 84, false, 'Up to 7 years'),
  o('IPC 323', 'IPC', 'Voluntarily causing hurt', 12, false, 'Up to 1 year'),
  o('IPC 302', 'IPC', 'Murder', null, true, 'Death or life imprisonment'),
  o('NDPS 20(b)(ii)(B)', 'Special', 'Cannabis, quantity between small and commercial', 120, false, 'Up to 10 years', true),
  o('State Excise Act 47(a)', 'Special', 'Sample State excise offence', null, null, 'Not mapped', true, 'unmapped'),
];

export const RULES: RuleSet[] = [{
  version: '1.0', date: '2026-02-01', by: 'Project team', note: 'Initial demo rule set, based on Section 479(1) BNSS. Real rules need approval and upkeep by qualified lawyers.',
  firstNum: 1, firstDen: 3, otherNum: 1, otherDen: 2, excludeDeathLife: true, excludeAccusedDelay: true,
}];

export const OPEN_QUESTIONS: [string, string][] = [
  ['Section 479(2): more than one offence or case', 'The engine flags these cases and gives no result. A lawyer records the position taken, with reasons.'],
  ['Restrictions in special statutes', 'Offences under special laws are always sent for legal review, even where the maximum sentence is mapped.'],
  ['Punishment that varies with the facts', 'If life imprisonment is possible only on some facts, the case is sent for legal review.'],
  ['Counting custody days', 'The demo counts calendar months from the date of custody, then adds excluded days. Lawyers should confirm this convention.'],
  ['Which delay is caused by the accused', 'The number of days is entered by a person from the order sheets. The system does not judge responsibility for delay.'],
];

export const PRISONS = ['Sample District Jail', 'Sample Sub-Jail'];
const PRISON = PRISONS[0], COURT = 'Court of the Chief Judicial Magistrate, Sample District';
const meta = (conf: number | null, source: string, snippet: string, state: FieldMeta['state']): FieldMeta => ({ conf, source, snippet, state });
export const show = (d: string) => { if (!d) return '–'; const [y, m, x] = d.split('-').map(Number); return `${x} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${y}`; };

export function extracted(c: Pick<Case, FieldKey>, state: FieldMeta['state']): Record<FieldKey, FieldMeta> {
  return {
    name: meta(99, 'Remand_Warrant_Demo.pdf, page 1', `Name of the accused: ${c.name}`, state),
    custody: meta(98, 'Remand_Warrant_Demo.pdf, page 1', `Remanded to judicial custody on ${show(c.custody)}`, state),
    offences: meta(97, 'Charge_Sheet_Demo.pdf, page 2', `Offence under section ${c.offences.join(' and ')}`, state),
    caseNo: meta(95, 'Court_Record_Demo.pdf', `Case No. ${c.caseNo}`, state),
    court: meta(96, 'Court_Record_Demo.pdf', c.court, state),
    ps: meta(91, 'Charge_Sheet_Demo.pdf, page 1', `Police station: ${c.ps}`, state),
    firstTime: meta(72, 'Prison_Register_Demo.pdf', `Previous conviction: ${c.firstTime === 'yes' ? 'none recorded' : c.firstTime === 'no' ? 'yes' : 'entry illegible'}`, state),
    caseCount: meta(83, 'Prison_Register_Demo.pdf', `Cases pending against the prisoner: ${c.caseCount ?? 'not stated'}`, state),
    excludedDays: meta(86, 'Order_Sheet_Demo.pdf, page 4', `Adjournments at the request of the accused: ${c.excludedDays ?? 'not stated'} days`, state),
  };
}
export function manual(): Record<FieldKey, FieldMeta> {
  return Object.fromEntries(FIELD_KEYS.map((k) => [k, meta(null, 'Manual entry', '', 'unverified')])) as Record<FieldKey, FieldMeta>;
}

type Opt = { state?: FieldMeta['state']; ch?: Tri; worked?: Case['worked']; stages?: string[]; outcome?: Case['outcome']; assessed?: boolean; approved?: boolean; caseNo?: string };
function rec(n: number, name: string, gender: Case['gender'], custody: string, off: string, firstTime: Tri, caseCount: number, excludedDays: number, x: Opt = {}): Case {
  const id = `JS-2026-${String(n).padStart(3, '0')}`;
  const base = { name, custody, offences: off.split('+'), caseNo: x.caseNo ?? `CR-${custody.slice(0, 4)}-${String(100 + n * 7)}`, firstTime, caseCount, excludedDays, court: COURT, ps: ['Sadar', 'Kotwali', 'Station Road'][n % 3] + ' (sample)' };
  const stages: Case['stages'] = {};
  const seq = [...(x.stages ?? [])]; if (seq.length > 2) seq.splice(2, 0, seq[2]); else if (x.approved) seq.push('2026-02-26');
  seq.forEach((d, i) => { stages[STAGES[i]] = d; });
  return {
    id, prison: n % 4 ? PRISON : PRISONS[1], statedMax: null, scanned: x.worked !== 'A', sent: stages.DRAFTED ?? '', gender, arrest: custody, children: x.ch ?? (gender === 'F' ? 'unknown' : 'no'), orders: '', legalIssue: '', worked: x.worked, ...base,
    fields: extracted(base, x.state ?? 'verified'), assessed: null, stages, outcome: x.outcome ?? '', draft: null,
    checks: x.approved ? Object.fromEntries(CHECKS.map(([k]) => [k, true])) : {}, review: null, reviews: [], updated: n, pinned: '', files: [],
    history: [{ date: stages.IDENTIFIED ?? '2026-02-20', text: 'Record created from sample data', by: 'System' },
      ...STAGES.filter((s) => stages[s]).map((s) => ({ date: stages[s]!, text: `Stage recorded: ${s.toLowerCase()}`, by: 'Sample data' }))],
  };
}

export const WORKED = ['JS-2026-001', 'JS-2026-002', 'JS-2026-003'];
/** Records left unassessed on purpose, so "Identify eligible undertrials" has work to do. */
export const UNASSESSED = ['JS-2026-001', 'JS-2026-016', 'JS-2026-023', 'JS-2026-025'];
export const PRE_APPROVED = 'JS-2026-014';

export const CASES = (): Case[] => [
  rec(1, 'Ravi Kumar', 'M', '2025-01-10', 'BNS 303(2)', 'yes', 1, 20, { worked: 'A', state: 'unverified', caseNo: 'CR-2025-001' }),
  rec(2, 'Manoj Das', 'M', '2025-01-10', 'BNS 303(2)', 'yes', 2, 20, { worked: 'B', caseNo: 'CR-2025-002' }),
  rec(3, 'Sanjay Rawat', 'M', '2025-01-10', 'BNS 103(1)', 'yes', 1, 0, { worked: 'C', caseNo: 'CR-2025-003' }),
  rec(4, 'Sunita Oraon', 'F', '2024-11-18', 'BNS 303(2)', 'yes', 1, 0, { stages: ['2025-11-20', '2025-11-24', '2025-11-26', '2025-12-08', '2025-12-15', '2025-12-16'], outcome: 'granted' }),
  rec(5, 'Rakesh Mahto', 'M', '2023-07-05', 'IPC 420', 'yes', 1, 0, { stages: ['2025-11-10', '2025-11-17', '2025-11-24', '2025-12-10', '2026-01-08', '2026-01-09'], outcome: 'granted' }),
  rec(6, 'Imran Ansari', 'M', '2024-12-02', 'BNS 303(2)', 'yes', 1, 4, { stages: ['2025-12-09', '2025-12-12', '2025-12-15', '2026-01-19', '2026-02-26'], outcome: 'granted' }),
  rec(7, 'Deepak Munda', 'M', '2024-05-14', 'IPC 379', 'no', 1, 10, { stages: ['2025-11-27', '2025-12-03', '2025-12-10', '2026-01-05', '2026-01-28'], outcome: 'refused' }),
  rec(8, 'Phulmani Tudu', 'F', '2025-08-20', 'BNS 115(2)', 'yes', 1, 0, { ch: 'yes', stages: ['2025-12-22', '2025-12-24', '2025-12-28', '2026-01-20'] }),
  rec(9, 'Santosh Yadav', 'M', '2025-01-06', 'BNS 351(2)', 'no', 1, 0, { stages: ['2026-01-08', '2026-01-15', '2026-01-22', '2026-02-19'] }),
  rec(10, 'Bablu Kerketta', 'M', '2025-01-15', 'BNS 303(2)', 'yes', 1, 3, { stages: ['2026-01-19', '2026-01-28', '2026-02-20'] }),
  rec(11, 'Geeta Devi', 'F', '2023-09-11', 'IPC 420', 'yes', 1, 0, { ch: 'no', stages: ['2026-01-13', '2026-01-27', '2026-02-03'] }),
  rec(12, 'Mohan Lohra', 'M', '2024-07-08', 'BNS 316(2)', 'yes', 1, 15),
  rec(13, 'Javed Khan', 'M', '2025-01-28', 'BNS 303(2)', 'yes', 1, 0, { stages: ['2026-02-02', '2026-02-05'] }),
  rec(14, 'Rina Kumari', 'F', '2025-09-30', 'BNS 115(2)', 'yes', 1, 0, { ch: 'yes', stages: ['2026-02-16', '2026-02-24'], approved: true }),
  rec(15, 'Suraj Hembrom', 'M', '2025-06-10', 'BNS 351(2)', 'yes', 1, 0, { stages: ['2026-02-12'] }),
  rec(16, 'Anil Toppo', 'M', '2025-02-10', 'BNS 303(2)', 'yes', 1, 6),
  rec(17, 'Kishore Singh', 'M', '2025-03-04', 'NDPS 20(b)(ii)(B)', 'yes', 1, 0),
  rec(18, 'Pooja Soren', 'F', '2025-01-22', 'BNS 303(2)', 'unknown', 1, 0),
  rec(19, 'Mahesh Gope', 'M', '2025-05-16', 'State Excise Act 47(a)', 'yes', 1, 0),
  rec(20, 'Arjun Bedia', 'M', '2025-02-01', 'BNS 303(2)+BNS 115(2)', 'yes', 1, 0),
  rec(21, 'Vikram Rana', 'M', '2025-02-03', 'BNS 309(4)', 'no', 1, 0),
  rec(22, 'Salma Khatoon', 'F', '2024-10-09', 'BNS 80(2)', 'yes', 1, 0, { ch: 'no' }),
  rec(23, 'Dinesh Kumhar', 'M', '2025-07-19', 'BNS 303(2)', 'yes', 1, 0),
  rec(24, 'Budhan Murmu', 'M', '2024-09-23', 'BNS 109(1)', 'yes', 1, 0),
  rec(25, 'Lakshmi Bhuiyan', 'F', '2025-03-12', 'BNS 303(2)', 'yes', 1, 0, { ch: 'yes' }),
];

export const SAMPLE_DOCS: { label: string; data: Partial<Case> }[] = [
  { label: 'Sample remand papers 1 (theft)', data: { name: 'Gopal Ram', gender: 'M', custody: '2025-01-31', arrest: '2025-01-30', caseNo: 'CR-2025-311', ps: 'Kotwali (sample)', court: COURT, offences: ['BNS 303(2)'], firstTime: 'yes', caseCount: 1, excludedDays: 8, children: 'no' } },
  { label: 'Sample remand papers 2 (hurt, woman prisoner)', data: { name: 'Asha Kachhap', gender: 'F', custody: '2025-10-06', arrest: '2025-10-05', caseNo: 'CR-2025-487', ps: 'Sadar (sample)', court: COURT, offences: ['BNS 115(2)'], firstTime: 'yes', caseCount: 1, excludedDays: 0, children: 'yes' } },
];
export const BLANK = { prison: PRISON, court: '' };

export const initial = (): State => ({
  v: 2, who: '', lessons: [], tests: [], role: null, asOf: DEMO_DATE, cases: CASES(), offences: OFFENCES.map((x) => ({ ...x })), rules: RULES.map((x) => ({ ...x })), log: [], tick: 100,
  offenceLog: [{ code: 'All entries', version: 1, date: '2026-02-01', by: 'Project team', note: 'Sample table created with 15 mapped entries and 1 unmapped entry.' }],
});
