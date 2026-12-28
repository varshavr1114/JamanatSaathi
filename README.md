# Jamanat-Saathi prototype

Interactive demonstration of an undertrial eligibility and legal aid system under Section 479 of the Bharatiya Nagarik Suraksha Sanhita, 2023. Entry for LEXATRON India 2027 by Ayush Kumar and Varsha VR, NUSRL Ranchi.

All records are fictional. This is not an official Government, court or DLSA service, and it does not give legal advice.

## Run it

Open `dist/index.html` in Chrome or Edge. Nothing needs to be installed and it works without internet (fonts fall back to system fonts). Keep `tutorial.mp4` in the same folder.

To put it online with GitHub Pages, upload both files in `dist` (`index.html` and `tutorial.mp4`) to a public repository and turn on Pages in the repository settings.

## Accounts and the first login

Use a demonstration account (`jail.demo`, `lawyer.demo`, `utrc.demo`) or create one. Accounts are kept in the browser and have no passwords.

The first time an account signs in, it sees a welcome page, then the video, then the offer of a walkthrough for its role. It happens once per account. To show it again, open **How to use** and choose **Show the introduction again**. To make every account new again, clear the site data in the browser or use a private window.

**Start guided demonstration** skips the introduction, so it does not interrupt a presentation.

## Change it

Needs Node.js 20 or later.

    npm install
    npm test
    npm run build

`npm run build` writes a new `dist/index.html`.

## Files

| Path | Contents |
|---|---|
| `src/engine.ts` | Section 479 rules engine and date arithmetic. No AI. |
| `src/data.ts` | 25 fictional records, sample offence table, rule set v1.0, open legal questions |
| `src/actions.ts` | Role limits, approval gates, stage order and audit log |
| `src/drafts.ts` | English and illustrative Hindi application templates |
| `src/metrics.ts` | Dashboard totals and small-number suppression |
| `src/accounts.ts`, `src/tutorial.tsx`, `src/roles.ts` | Demo accounts, first-login introduction, video player, role walkthroughs |
| `src/guide.tsx` | 13-step guided demonstration |
| `src/pages/` | Screens |
| `tests/run.ts` | Checks on the engine and workflow |
| `docs/DEMO_GUIDE.md` | Script and likely questions for the judges |
| `docs/VIDEO_STORYBOARD.md` | Storyboard, voiceover script and scene prompts |
| `film/` | Scripts, voice files and subtitles used to make the video |

## What is real and what is simulated

| Works | Simulated or not built |
|---|---|
| Section 479 calculation and withheld results | OCR and AI extraction, including confidence values |
| Offence lookup and rule versions | Login. The roles are not security. |
| Draft from verified fields, approval gates | Hindi text, which no lawyer or translator has checked |
| Tracking, totals, audit log, export | Filing, court outcomes and releases |
| Learning loop: a lawyer turns corrections into tests | Automatic learning. The system never changes its own rules. |
| First-login introduction, video and walkthroughs | Accounts are kept only in one browser |
| Saving in the browser | Server, database, encryption, link to e-Prisons |

## Check before relying on it

- No lawyer has verified the offence table. Every mapped entry is marked "Illustrative demonstration entry".
- The engine counts calendar months from the custody date, then adds excluded days. Part-months are rounded up on a 30-day month. A lawyer should confirm this.
- More than one case, more than one offence, special laws and unknown first-time status always go to legal review.
- Service targets in tracking (for example 7 days to draft) are demo settings.
