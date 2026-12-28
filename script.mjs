// Narration. If film/voice/NN.wav exists, its real length sets the timing; otherwise the word count does.
import { existsSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
const S = [
  ['Welcome', 'file', "This is Ravi's case file. Ravi is a fictional undertrial prisoner."],
  ['Welcome', 'date', 'The law may entitle him to release, but someone has to notice the date.'],
  ['Welcome', 'route', 'Jamanat-Saathi helps you do that. Let us follow his file to the court.', 'Jamaanat Saathi helps you do that. Let us follow his file to the court.'],
  ['Sign in', 'login', 'Sign in with a demo account, or create one, and choose your role. Each role sees different tools.'],
  ['Dashboard', 'dash', 'The dashboard counts every record and every stage. All the figures are demonstration data.'],
  ['Dashboard', 'identify', 'Press “Identify eligible undertrials” to screen all the open records.', 'Press Identify eligible under trials, to screen all the open records.'],
  ['Add a record', 'intake', 'To add a record, type the details, or start from a sample document. Use fictional details only.'],
  ['Check', 'scan', "Now open Ravi's record and press “Read documents”. In this demo, the reading is simulated.", "Now open Ravi's record, and press Read documents. In this demo, the reading is simulated."],
  ['Check', 'conf', 'Each value shows its source and a confidence level. Green is high, amber is medium and red is low.'],
  ['Check', 'low', 'This one is only 72 percent. Compare it with the document, then press the tick to verify it.', 'This one is only seventy two percent. Compare it with the document, then press the tick to verify it.'],
  ['Calculate', 'calc', 'Next, run the Section 479 calculation. Fixed rules do this step, not AI.', 'Next, run the Section four seventy nine calculation. Fixed rules do this step, not A I.'],
  ['Calculate', 'work', 'One-third of three years is twelve months. Twenty excluded days are added. The date is 30 January 2026.', 'One third of three years is twelve months. Twenty excluded days are added. The date is the thirtieth of January, twenty twenty six.'],
  ['Calculate', 'colours', 'Green means likely eligible. Amber needs a lawyer. Red means not eligible under the configured rules.'],
  ['Draft', 'draft', 'When the facts are verified, generate the draft. Read it, correct it, and send it for legal review.'],
  ['Review', 'review', 'The lawyer gives reasons, approves the result and completes six checks.'],
  ['Review', 'copy', 'Only then can the approved copy be downloaded for signature.'],
  ['Track', 'track', 'The superintendent signs it and files it in court, outside this system, then records the date here.'],
  ['Track', 'late', 'Late cases turn red and move to the top. Each card shows who must act next.'],
  ['Audit', 'audit', 'The review committee sees district totals and delays, without names.'],
  ['Help', 'help', 'Need help? Open “How to use” in the menu, and play this video again at any time.', 'Need help? Open How to use, in the menu, and play this video again at any time.'],
  ['Remember', 'msg', 'Jamanat-Saathi assists legal professionals. It does not grant bail, replace legal judgment or automatically file applications.', 'Jamaanat Saathi assists legal professionals. It does not grant bail, replace legal judgment, or automatically file applications.'],
  ['Remember', 'end', 'The court decides. Your work gets the right file there on time.'],
];
let t = 0;
export const lines = S.map(([chapter, id, text, say], i) => {
  const w = `film/voice/${String(i + 1).padStart(2, '0')}.wav`;
  const v = existsSync(w) ? Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', w])) : text.split(/\s+/).length / 2.45;
  const d = Math.round((v + 1.05 + (i > 19 ? 0.5 : 0) + (i === 21 ? 2.2 : 0)) * 10) / 10; const x = { chapter, id, text, say: say ?? text, t: Math.round(t * 10) / 10, d }; t += d; return x;
});
export const total = Math.round(t * 10) / 10;
writeFileSync('src/tutorial.json', JSON.stringify({ total, lines: lines.map(({ say, ...x }) => x) }, null, 1) + '\n');
const c = (x, s) => `00:${String(Math.floor(x / 60)).padStart(2, '0')}:${(x % 60).toFixed(3).padStart(6, '0')}`.replace('.', s);
writeFileSync('film/tutorial.vtt', 'WEBVTT\n\n' + lines.map((l) => `${c(l.t + 0.3, '.')} --> ${c(l.t + l.d - 0.2, '.')}\n${l.text}\n`).join('\n'));
if (process.argv[1]?.endsWith('script.mjs')) console.log(total, 'seconds');
