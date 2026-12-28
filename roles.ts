import type { Role } from './types';
/** What each role does, which video chapters matter most to it, and its dashboard walkthrough. */
export const ROLE_INFO: Record<Role, { intro: string; tasks: string[]; chapters: string[]; tour: [string, string, string][] }> = {
  sup: {
    intro: 'You keep the undertrial register, check the facts and confirm filing.',
    tasks: ['Add a prisoner record or read its documents', 'Verify each fact against the source', 'Run the Section 479 calculation', 'Generate the draft and send it to the lawyer', 'File the signed copy in court and record the date'],
    chapters: ['Sign in', 'Dashboard', 'Add a record', 'Check', 'Calculate', 'Draft', 'Track', 'Help', 'Remember'],
    tour: [['kpi', 'Your register at a glance', 'These totals come from the sample records. Click any of them to open the list behind it.'], ['identify', 'Screen every open record', 'This runs the fixed rules on all the records that have not been filed.'], ['add', 'Add a prisoner', 'Type the details or start from a sample document. A new record starts as unverified.'], ['ageing', 'Cases that are late', 'Records past their target time appear here, with the longest delay first.'], ['nav-applications', 'Drafts', 'Prepare a draft here and send it for legal review.'], ['nav-help', 'Help', 'Watch the video again or repeat this walkthrough at any time.']],
  },
  dlsa: {
    intro: 'You decide the legal questions and approve every draft.',
    tasks: ['Open the cases sent for legal review', 'Check or correct the extracted facts', 'Read the calculation and its reasons', 'Approve, return or clear a flag, with written reasons', 'Keep the offence table and rules up to date'],
    chapters: ['Sign in', 'Dashboard', 'Check', 'Calculate', 'Review', 'Help', 'Remember'],
    tour: [['reviewq', 'Your review queue', 'Each record shows why the engine withheld a result.'], ['nav-review', 'Review and sign-off', 'Record your decision and complete the checklist here. Reasons are always required.'], ['nav-offences', 'Offence table', 'The engine uses only these maximum sentences. You can add or correct an entry, and each change becomes a new version.'], ['nav-rules', 'Rules engine', 'Try facts without saving them, read the open legal questions or publish a new rule version.'], ['nav-learning', 'Learning loop', 'Turn a correction into a test that later rule versions must pass.'], ['nav-help', 'Help', 'Watch the video again or repeat this walkthrough at any time.']],
  },
  utrc: {
    intro: 'You watch progress across the district. Names and drafts are hidden from you.',
    tasks: ['Read the district totals', 'Find the stages where cases are waiting', 'Compare monthly results', 'Export the audit report', 'Check the audit log'],
    chapters: ['Sign in', 'Dashboard', 'Track', 'Audit', 'Help', 'Remember'],
    tour: [['kpi', 'District totals', 'Every figure is counted from the sample records.'], ['stages', 'Where cases stop', 'A big drop between two bars shows where applications are held up.'], ['district', 'Compare prisons', 'See screening, filing and overdue cases for each prison.'], ['nav-tracking', 'Tracking', 'See which stage each case has reached, how long it has waited and who must act.'], ['nav-audit', 'District audit', 'Monthly figures, a public view that hides small groups, and the report export.'], ['nav-help', 'Help', 'Watch the video again or repeat this walkthrough at any time.']],
  },
};
