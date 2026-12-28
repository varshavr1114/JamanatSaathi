/**
 * Section 479 BNSS rules engine.
 * Pure and deterministic: the same facts, offence table and rule version always give the same result.
 * No AI, no network call and no randomness. It never decides bail and withholds a result when a fact
 * is unverified or a point needs legal interpretation.
 */
import type { EngineInput, Offence, Result, RuleSet, Threshold } from './types';

const DAY = 86400000;
const parse = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

export function validDate(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(parse(s)) && iso(parse(s)) === s;
}
export const addDays = (s: string, n: number) => iso(parse(s) + n * DAY);
export const daysBetween = (a: string, b: string) => Math.round((parse(b) - parse(a)) / DAY);

/** Calendar months. If the target month is shorter, use its last day (31 Aug + 6 months = 28/29 Feb). */
export function addMonths(s: string, n: number): string {
  const [y, m, d] = s.split('-').map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return iso(Date.UTC(y, m - 1 + n, Math.min(d, last)));
}

export const UNMAPPED = 'OFFENCE NOT MAPPED — LEGAL REVIEW REQUIRED.';
export const RED = 'NOT ELIGIBLE UNDER CONFIGURED SECTION 479 RULES';
export const WITHHELD = 'LEGAL REVIEW REQUIRED – AUTOMATED DETERMINATION WITHHELD.';

function threshold(label: string, num: number, den: number, max: number, excluded: number, input: EngineInput): Threshold {
  const whole = Math.floor((max * num) / den);
  const extraDays = Math.ceil((((max * num) % den) / den) * 30); // part-months rounded up, 30-day month
  const base = addDays(addMonths(input.custody, whole), extraDays);
  const adjusted = addDays(base, excluded);
  return { label, fraction: `${num}/${den}`, months: whole, extraDays, base, excluded, adjusted, daysPast: daysBetween(adjusted, input.asOf) };
}

export function evaluate(input: EngineInput, table: Offence[], rules: RuleSet): Result {
  const r: Result = {
    status: 'REVIEW', kind: 'FACTS', headline: WITHHELD, rule: '', reasons: [], flags: [], notes: [],
    unverified: input.unverified, maxMonths: null, threshold: null, alternatives: [], ruleVersion: rules.version,
  };

  // 1. The calculation cannot start without a usable custody date and an offence.
  if (!validDate(input.custody)) r.reasons.push('The date of custody is missing or is not a valid date.');
  else if (input.custody > input.asOf) r.reasons.push('The date of custody is after the review date.');
  if (!input.offences.length) r.reasons.push('No offence has been recorded.');
  if (input.excludedDays !== null && input.excludedDays < 0) r.reasons.push('Excluded days cannot be negative.');
  if (r.reasons.length) return r;

  // 2. An unmapped offence stops the calculation. The engine never guesses a sentence.
  const found = input.offences.map((c) => table.find((o) => o.code === c));
  const unmapped = input.offences.filter((_, i) => !found[i] || found[i]!.status === 'unmapped');
  if (unmapped.length) {
    r.kind = 'UNMAPPED'; r.headline = UNMAPPED;
    r.flags.push(`Unmapped offence: ${unmapped.join(', ')}`);
    r.reasons.push(`${unmapped.join(', ')} has no maximum punishment in the offence table. The calculation has stopped until a lawyer maps it.`);
    return r;
  }
  const off = found as Offence[];

  // 3. Statutory exclusion: death or life imprisonment is one of the prescribed punishments.
  const severe = off.filter((o) => o.deathOrLife === true);
  if (rules.excludeDeathLife && severe.length === off.length) {
    r.rule = 'Section 479(1): offences for which death or life imprisonment is one of the punishments are outside the provision.';
    if (input.unverified.includes('offences')) {
      r.reasons.push('The recorded offence appears to be excluded, but the offence has not been verified, so no result is given.');
      return r;
    }
    r.status = 'NOT'; r.kind = 'EXCLUDED';
    r.headline = RED;
    r.reasons.push(`${severe.map((o) => `${o.code} (${o.title})`).join(', ')} is punishable with death or life imprisonment, so no one-third or one-half period applies.`);
    r.notes.push('This concerns Section 479 only. Other bail provisions are not assessed here.');
    return r;
  }

  // 4. Threshold. With several offences the longest maximum is used for the working, and a lawyer must confirm it.
  const terms = off.filter((o) => o.maxMonths !== null).map((o) => o.maxMonths as number);
  if (terms.length) {
    const max = Math.max(...terms);
    r.maxMonths = max;
    const excluded = rules.excludeAccusedDelay ? input.excludedDays ?? 0 : 0;
    const first = threshold('First-time offender', rules.firstNum, rules.firstDen, max, excluded, input);
    const other = threshold('Other undertrial', rules.otherNum, rules.otherDen, max, excluded, input);
    if (input.firstTime === 'unknown') r.alternatives = [first, other];
    else r.threshold = input.firstTime === 'yes' ? first : other;
    r.rule = input.firstTime === 'yes'
      ? `Section 479(1), first proviso: a first-time offender qualifies after ${rules.firstNum}/${rules.firstDen} of the maximum sentence.`
      : input.firstTime === 'no'
        ? `Section 479(1): other undertrials qualify after ${rules.otherNum}/${rules.otherDen} of the maximum sentence.`
        : 'Section 479(1): the fraction depends on first-time offender status, which is not known.';
    if (addMonths(input.custody, max) <= input.asOf)
      r.notes.push('URGENT: recorded custody has reached the maximum sentence. The third proviso to Section 479(1) bars detention beyond it. Refer to a lawyer at once.');
  }

  // 5. Points a person must resolve. The engine records them and does not interpret them.
  if (input.caseCount === null) r.flags.push('Number of pending cases not recorded');
  if ((input.caseCount ?? 1) > 1) {
    r.flags.push(`${input.caseCount} pending cases: Section 479(2)`);
    r.reasons.push('More than one case is recorded as pending. Section 479(2) deals with multiple offences and multiple cases, and its application must be examined by a lawyer.');
  }
  if (off.length > 1) {
    r.flags.push(`${off.length} offences charged: Section 479(2)`);
    r.reasons.push('More than one offence is charged. A lawyer must examine Section 479(2) and confirm which maximum sentence applies.');
  }
  if (severe.length && severe.length < off.length) r.flags.push('One of the offences carries death or life imprisonment');
  off.filter((o) => o.deathOrLife === null).forEach((o) => {
    r.flags.push(`${o.code}: maximum punishment depends on the facts`);
    r.reasons.push(`${o.code} may carry life imprisonment depending on the facts alleged. A lawyer must decide which limb applies.`);
  });
  off.filter((o) => o.special).forEach((o) => {
    r.flags.push(`${o.code}: special-statute restrictions`);
    r.reasons.push(`${o.code} is under a special law that may have its own bail restrictions. How they interact with Section 479 needs legal examination.`);
  });
  if (input.firstTime === 'unknown') {
    r.flags.push('First-time offender status unknown');
    r.reasons.push('One-third or one-half cannot be chosen until first-time offender status is confirmed. Both dates are shown for reference.');
  }
  if (input.statedMax && r.maxMonths !== null && input.statedMax !== r.maxMonths) {
    r.flags.push('Maximum punishment on the document differs from the offence table');
    r.reasons.push(`The document states ${input.statedMax} months and the offence table says ${r.maxMonths} months. A lawyer must check which is right.`);
  }
  if (input.excludedDays === null) r.flags.push('Delay attributable to the accused not recorded');
  if (input.legalIssue.trim()) {
    r.flags.push('Unresolved legal issue recorded');
    r.reasons.push(`Legal issue noted by a user: ${input.legalIssue.trim()}`);
  }

  if (r.flags.length) { r.kind = 'LEGAL'; return r; }
  if (input.unverified.length) {
    r.kind = 'FACTS';
    r.reasons.push('One or more facts used in the calculation have not been verified by a person. The working is provisional and no result is given.');
    return r;
  }

  // 6. Every fact is verified and no question is open, so the date comparison can be reported.
  const t = r.threshold!;
  if (t.daysPast >= 0) {
    r.status = 'LIKELY'; r.kind = 'ELIGIBLE';
    r.headline = 'LIKELY ELIGIBLE – SUBJECT TO HUMAN VERIFICATION';
    r.reasons.push(`The adjusted threshold date has passed (${t.daysPast} days ago), one case with one offence is recorded, and the offence does not carry death or life imprisonment.`);
    if (input.firstTime === 'no') r.notes.push('The second proviso to Section 479(1) lets the court order continued detention beyond one-half, for recorded reasons.');
  } else {
    r.status = 'NOT'; r.kind = 'NOT_YET';
    r.headline = `${RED}: DATE NOT YET REACHED`;
    r.reasons.push(`The adjusted threshold date is ${-t.daysPast} days away. Reassess on that date.`);
  }
  return r;
}
