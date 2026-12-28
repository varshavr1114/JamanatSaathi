import * as A from '../src/actions';
import { OFFENCES, RULES } from '../src/data';
import { addMonths, daysBetween, evaluate } from '../src/engine';
import type { EngineInput } from '../src/types';
let n = 0, bad = 0;
const eq = (name: string, a: unknown, b: unknown) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('FAIL', name, 'got', a, 'want', b); } };
const refuses = (name: string, f: () => void) => { n++; try { f(); bad++; console.log('FAIL', name, 'was allowed'); } catch (e) { if (!(e instanceof A.Refused)) throw e; } };
const A0: EngineInput = { custody: '2025-01-10', offences: ['BNS 303(2)'], firstTime: 'yes', caseCount: 1, excludedDays: 20, legalIssue: '', unverified: [], asOf: '2026-03-01' };
const ev = (x: Partial<EngineInput>) => evaluate({ ...A0, ...x }, OFFENCES, RULES[0]);

// Worked cases from the proposal
const a = ev({});
eq('A status', a.status, 'LIKELY');
eq('A working', [a.maxMonths, a.threshold!.months, a.threshold!.base, a.threshold!.adjusted, a.threshold!.daysPast], [36, 12, '2026-01-10', '2026-01-30', 30]);
const b = ev({ caseCount: 2 });
eq('B status', [b.status, b.kind, b.headline], ['REVIEW', 'LEGAL', 'LEGAL REVIEW REQUIRED – AUTOMATED DETERMINATION WITHHELD.']);
eq('B keeps working', b.threshold!.adjusted, '2026-01-30');
const c = ev({ offences: ['BNS 103(1)'] });
eq('C status', [c.status, c.kind, c.threshold], ['NOT', 'EXCLUDED', null]);
// Date arithmetic
eq('month end', [addMonths('2025-08-31', 6), addMonths('2023-08-31', 6), addMonths('2024-02-29', 12), addMonths('2025-12-15', 1)], ['2026-02-28', '2024-02-29', '2025-02-28', '2026-01-15']);
eq('leap days', daysBetween('2024-02-28', '2024-03-01'), 2);
eq('half', [ev({ firstTime: 'no', excludedDays: 0 }).threshold!.adjusted], ['2026-07-10']);
eq('boundary day', [ev({ asOf: '2026-01-29' }).kind, ev({ asOf: '2026-01-30' }).kind], ['NOT_YET', 'ELIGIBLE']);
const odd = [{ ...OFFENCES[0], maxMonths: 20 }];
eq('part month rounds up', (({ months, extraDays }) => [months, extraDays])(evaluate(A0, odd, RULES[0]).threshold!), [6, 20]);
// Withheld results
eq('unmapped stops', [ev({ offences: ['State Excise Act 47(a)'] }).kind, ev({ offences: ['XYZ 1'] }).maxMonths, ev({ offences: ['XYZ 1'] }).threshold], ['UNMAPPED', null, null]);
eq('unverified withheld', [ev({ unverified: ['custody'] }).status, ev({ unverified: ['custody'] }).kind], ['REVIEW', 'FACTS']);
eq('unverified murder not rejected', ev({ offences: ['BNS 103(1)'], unverified: ['offences'] }).status, 'REVIEW');
eq('special law', ev({ offences: ['NDPS 20(b)(ii)(B)'] }).status, 'REVIEW');
eq('variable punishment', ev({ offences: ['BNS 109(1)'] }).status, 'REVIEW');
eq('two offences', ev({ offences: ['BNS 303(2)', 'BNS 115(2)'] }).status, 'REVIEW');
eq('mixed murder and theft', ev({ offences: ['BNS 303(2)', 'BNS 103(1)'] }).status, 'REVIEW');
eq('unknown history', [ev({ firstTime: 'unknown' }).status, ev({ firstTime: 'unknown' }).alternatives.length], ['REVIEW', 2]);
eq('bad dates', [ev({ custody: '2025-02-30' }).status, ev({ custody: '' }).kind, ev({ custody: '2027-01-01' }).kind], ['REVIEW', 'FACTS', 'FACTS']);
eq('legal issue', ev({ legalIssue: 'Is the remand order valid?' }).status, 'REVIEW');
eq('beyond maximum', ev({ asOf: '2028-01-10' }).notes.some((x) => x.startsWith('URGENT')), true);

// Workflow gates
const s = A.seed(); const id = 'JS-2026-001';
s.cases.filter((x) => x.stages.IDENTIFIED).forEach((x) => { eq(`seed ${x.id} likely`, A.statusOf(s, x), 'LIKELY'); eq(`seed ${x.id} identified after threshold`, x.stages.IDENTIFIED! >= A.resultFor(s, x).threshold!.adjusted, true); });
refuses('no role', () => A.assess(s, id));
A.login(s, 'utrc'); refuses('utrc assess', () => A.assess(s, id)); refuses('utrc edit', () => A.editCase(s, id, { excludedDays: 1 }));
A.login(s, 'sup'); A.assess(s, id);
eq('unverified A', A.statusOf(s, A.find(s, id)), 'REVIEW'); refuses('draft on unverified', () => A.generate(s, id)); refuses('verify before reading', () => A.verifyAll(s, id));
A.scan(s, id); A.verifyAll(s, id); eq('low confidence left out', A.find(s, id).fields.firstTime.state, 'unverified'); A.setField(s, id, 'firstTime', 'verified'); A.assess(s, id);
eq('verified A', [A.statusOf(s, A.find(s, id)), A.find(s, id).stages.IDENTIFIED], ['LIKELY', '2026-03-01']);
A.generate(s, id); eq('draft text', [A.find(s, id).draft!.en.includes('30 January 2026'), A.find(s, id).draft!.en.includes('TO BE VERIFIED')], [true, false]);
refuses('file before approval', () => A.setStage(s, id, 'FILED', s.asOf)); refuses('sup cannot review', () => A.review(s, id, 'approved', 'long enough reasons'));
A.send(s, id); refuses('send twice', () => A.send(s, id));
A.login(s, 'dlsa'); refuses('advocate tick first', () => A.check(s, id, 'advocate', true));
const approve = () => { A.review(s, id, 'approved', 'Checked against the record.'); ['facts', 'offence', 'custody', 'cases', 'restrictions', 'advocate'].forEach((k) => A.check(s, id, k, true)); };
approve(); eq('finalised', [A.finalised(s, A.find(s, id)), A.find(s, id).stages.REVIEWED], [true, '2026-03-01']);
refuses('dlsa cannot file', () => A.setStage(s, id, 'FILED', s.asOf));
A.editCase(s, id, { excludedDays: 90 });
eq('edit cancels approval', [A.finalised(s, A.find(s, id)), A.find(s, id).draft, A.find(s, id).fields.excludedDays.state], [false, null, 'unverified']); eq('reviewed stage removed', A.find(s, id).stages.REVIEWED, undefined);
A.setField(s, id, 'excludedDays', 'verified'); eq('90 days not yet', A.view(s, A.find(s, id)).r.kind, 'NOT_YET');
A.editCase(s, id, { excludedDays: 20 }); A.setField(s, id, 'excludedDays', 'verified'); refuses('needs fresh calculation', () => A.generate(s, id)); A.assess(s, id); A.generate(s, id); A.send(s, id); approve();
A.saveRules(s, { ...RULES[0], note: 'Test version' }); eq('new rules void approval', A.finalised(s, A.find(s, id)), false);
A.review(s, id, 'approved', 'Checked under new rules.'); A.login(s, 'sup'); A.setStage(s, id, 'FILED', s.asOf);
refuses('edit after filing', () => A.editCase(s, id, { excludedDays: 1 })); refuses('skip stage', () => A.setStage(s, id, 'RELEASED', s.asOf));
A.setStage(s, id, 'LISTED', s.asOf); refuses('decision needs outcome', () => A.setStage(s, id, 'DECIDED', s.asOf)); A.setStage(s, id, 'DECIDED', s.asOf, 'refused');
refuses('release after refusal', () => A.setStage(s, id, 'RELEASED', s.asOf));
// Case B: only a lawyer, with reasons, can clear the flag. Case C can never be drafted or cleared.
refuses('B draft blocked', () => A.generate(s, 'JS-2026-002')); A.login(s, 'dlsa'); refuses('reasons needed', () => A.review(s, 'JS-2026-002', 'cleared', 'ok'));
A.review(s, 'JS-2026-002', 'cleared', 'Second case found closed on the record.'); eq('B cleared', A.canDraft(s, A.find(s, 'JS-2026-002')), true);
refuses('C draft', () => A.generate(s, 'JS-2026-003')); refuses('C clear', () => A.review(s, 'JS-2026-003', 'cleared', 'long enough reasons')); refuses('C approve', () => A.review(s, 'JS-2026-003', 'approved', 'long enough reasons'));
// Learning loop, cross-check and record IDs
eq('test set passes', A.runTests(s).every((t) => t.got === t.expect), true); eq('lessons recorded', s.lessons.some((l) => l.kind === 'Court outcome') && s.lessons.some((l) => l.kind === 'Flag cleared'), true);
A.learn(s, s.lessons[0].n, true); eq('test added', s.tests.length, 6);
eq('punishment mismatch flagged', [ev({ statedMax: 60 }).status, ev({ statedMax: 36 }).status], ['REVIEW', 'LIKELY']);
eq('exact wording', [ev({ offences: ['XYZ 1'] }).headline, c.headline], ['OFFENCE NOT MAPPED — LEGAL REVIEW REQUIRED.', 'NOT ELIGIBLE UNDER CONFIGURED SECTION 479 RULES']);
refuses('duplicate ID', () => A.addCase(s, { ...A.find(s, id) }, 'JS-2026-002')); refuses('bad ID', () => A.addCase(s, { ...A.find(s, id) }, 'a b'));
// Placeholders
A.login(s, 'sup'); A.setField(s, 'JS-2026-016', 'court', 'flagged'); A.assess(s, 'JS-2026-016'); A.generate(s, 'JS-2026-016');
eq('placeholder', A.find(s, 'JS-2026-016').draft!.en.includes('[TO BE VERIFIED: COURT]'), true);
console.log(`${n - bad} of ${n} checks passed`); process.exit(bad ? 1 : 0);
