export type Role = 'sup' | 'dlsa' | 'utrc';
export type Tri = 'yes' | 'no' | 'unknown';
export type Status = 'LIKELY' | 'REVIEW' | 'NOT';
export type Stage = 'IDENTIFIED' | 'DRAFTED' | 'REVIEWED' | 'FILED' | 'LISTED' | 'DECIDED' | 'RELEASED';
export type FieldKey = 'name' | 'custody' | 'offences' | 'caseNo' | 'firstTime' | 'caseCount' | 'excludedDays' | 'court' | 'ps';

export interface Offence {
  code: string; law: 'BNS' | 'IPC' | 'Special'; title: string;
  maxMonths: number | null;
  /** true: death or life is a prescribed punishment. null: depends on facts, so a lawyer must decide. */
  deathOrLife: boolean | null;
  special: boolean; punishment: string;
  status: 'verified' | 'illustrative' | 'unmapped';
  source: string; version: number;
}
export interface OffenceChange { code: string; version: number; date: string; by: string; note: string }

export interface RuleSet {
  version: string; date: string; by: string; note: string;
  firstNum: number; firstDen: number; otherNum: number; otherDen: number;
  excludeDeathLife: boolean; excludeAccusedDelay: boolean;
}

export interface EngineInput {
  custody: string; offences: string[]; firstTime: Tri; caseCount: number | null; excludedDays: number | null;
  legalIssue: string; unverified: string[]; asOf: string;
  /** Maximum punishment printed on a document. Used only as a cross-check, never in the calculation. */
  statedMax?: number | null;
}
export interface Threshold {
  label: string; fraction: string; months: number; extraDays: number; base: string; excluded: number;
  adjusted: string; daysPast: number;
}
export interface Result {
  status: Status;
  kind: 'ELIGIBLE' | 'EXCLUDED' | 'NOT_YET' | 'FACTS' | 'LEGAL' | 'UNMAPPED';
  headline: string; rule: string; reasons: string[]; flags: string[]; unverified: string[]; notes: string[];
  maxMonths: number | null; threshold: Threshold | null; alternatives: Threshold[]; ruleVersion: string;
}

export interface FieldMeta { conf: number | null; source: string; snippet: string; state: 'unverified' | 'verified' | 'flagged' }
export interface Review {
  decision: 'approved' | 'cleared' | 'returned'; by: string; date: string; reasons: string;
  previous: string; updated: string; signature: string;
}
export interface Case {
  id: string; prison: string; name: string; gender: 'M' | 'F' | 'O'; custody: string; arrest: string; caseNo: string;
  ps: string; court: string; offences: string[]; firstTime: Tri; caseCount: number | null; excludedDays: number | null;
  children: Tri; orders: string; statedMax: number | null; scanned: boolean; sent: string; legalIssue: string; worked?: 'A' | 'B' | 'C';
  fields: Record<FieldKey, FieldMeta>;
  assessed: { date: string; status: Status } | null;
  stages: Partial<Record<Stage, string>>; outcome: '' | 'granted' | 'refused' | 'other';
  draft: { en: string; hi: string; edited: boolean } | null;
  checks: Record<string, boolean>; review: Review | null; reviews: Review[];
  history: { date: string; text: string; by: string }[]; updated: number; pinned: string;
  files: { name: string; size: number }[];
}
export interface LogEntry { n: number; date: string; clock: string; by: string; action: string; ref: string; detail: string }
/** A correction, override or outcome that a lawyer may turn into a permanent test case. */
export interface Lesson { n: number; date: string; by: string; kind: 'Fact corrected' | 'Flag cleared' | 'Returned' | 'Court outcome'; ref: string; text: string; status: 'new' | 'added' | 'dismissed' }
export interface TestCase { name: string; input: EngineInput; expect: Status; addedBy: string }
export interface State {
  who: string; lessons: Lesson[]; tests: TestCase[];
  v: number; role: Role | null; asOf: string; cases: Case[]; offences: Offence[]; offenceLog: OffenceChange[];
  rules: RuleSet[]; log: LogEntry[]; tick: number;
}
