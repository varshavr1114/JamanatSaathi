# Tutorial video: storyboard, script and prompts

Finished film: `dist/tutorial.mp4`, 2:48 minutes, 1920 x 1080, 30 fps, H.264 and AAC. Subtitles are part of the picture and are also in `film/tutorial.vtt`.

- **Voice:** AI voice “Priya” (Indian English, Azure) through Speko.
- **Music:** original soft plucked notes and pad, made for this film, kept well below the voice.
- **Screens:** photographed from the working site, with an added cursor, zooms and highlights.
- **Opening, calendar, route, reminder and closing scenes:** animated in code.
- **Idea:** one fictional case file travels along a line of steps at the bottom of the screen.

| Time | Length | Part | Voiceover and subtitle | Picture |
|---|---|---|---|---|
| 0:00.0 | 6.3 s | Welcome | This is Ravi's case file. Ravi is a fictional undertrial prisoner. | Shelves of case files. One folder, marked Ravi Kumar, comes forward. |
| 0:06.3 | 6 s | Welcome | The law may entitle him to release, but someone has to notice the date. | The folder moves left. A January 2026 calendar appears and 30 is ringed. |
| 0:12.3 | 5.3 s | Welcome | Jamanat-Saathi helps you do that. Let us follow his file to the court. | Title. The folder travels past five stops to a court building. |
| 0:17.6 | 8.2 s | Sign in | Sign in with a demo account, or create one, and choose your role. Each role sees different tools. | Screen: sign-in page. Highlight “Create an account”, then the three roles. Cursor clicks Jail Superintendent. |
| 0:25.8 | 7.6 s | Dashboard | The dashboard counts every record and every stage. All the figures are demonstration data. | Screen: dashboard. Highlight the totals, then the stage chart. |
| 0:33.4 | 6.1 s | Dashboard | Press “Identify eligible undertrials” to screen all the open records. | Screen: dashboard. Cursor clicks “Identify eligible undertrials”. The totals change. |
| 0:39.5 | 8.2 s | Add a record | To add a record, type the details, or start from a sample document. Use fictional details only. | Screen: new record form. A sample document fills it. |
| 0:47.7 | 9.1 s | Check | Now open Ravi's record and press “Read documents”. In this demo, the reading is simulated. | Screen: Ravi's record. Five sample documents, then the filled table. |
| 0:56.8 | 8.8 s | Check | Each value shows its source and a confidence level. Green is high, amber is medium and red is low. | Screen: extraction table. Highlight the confidence column. |
| 1:05.6 | 8.2 s | Check | This one is only 72 percent. Compare it with the document, then press the tick to verify it. | Screen: the 72% row, the matching text in the document, then the tick. |
| 1:13.8 | 8 s | Calculate | Next, run the Section 479 calculation. Fixed rules do this step, not AI. | Screen: the calculation runs and the green result appears. |
| 1:21.8 | 11 s | Calculate | One-third of three years is twelve months. Twenty excluded days are added. The date is 30 January 2026. | Screen: close view of the working, line by line. |
| 1:32.8 | 9.1 s | Calculate | Green means likely eligible. Amber needs a lawyer. Red means not eligible under the configured rules. | Screen: green, amber and red results from Cases A, B and C. |
| 1:41.9 | 7 s | Draft | When the facts are verified, generate the draft. Read it, correct it, and send it for legal review. | Screen: generate, read, then send for legal review. |
| 1:48.9 | 6.7 s | Review | The lawyer gives reasons, approves the result and completes six checks. | Screen: lawyer's reasons, approval and six ticks. |
| 1:55.6 | 4.6 s | Review | Only then can the approved copy be downloaded for signature. | Screen: “Download approved copy” is now unlocked. |
| 2:00.2 | 8.6 s | Track | The superintendent signs it and files it in court, outside this system, then records the date here. | Screen: filing date recorded. The Filed stage lights up. |
| 2:08.8 | 6.6 s | Track | Late cases turn red and move to the top. Each card shows who must act next. | Screen: tracking board. Late cases, then the next action on a card. |
| 2:15.4 | 5.4 s | Audit | The review committee sees district totals and delays, without names. | Screen: district audit totals and the export button. |
| 2:20.8 | 7.9 s | Help | Need help? Open “How to use” in the menu, and play this video again at any time. | Screen: “How to use” in the menu, then the player. |
| 2:28.7 | 11.3 s | Remember | Jamanat-Saathi assists legal professionals. It does not grant bail, replace legal judgment or automatically file applications. | Cream background. One green tick and three red crosses appear with the words. |
| 2:40.0 | 8.9 s | Remember | The court decides. Your work gets the right file there on time. | The folder reaches the court. Closing title and disclaimer. |

## Prompts for remaking the animated scenes in an AI video tool

Use these only if you want a different look. Keep the site scenes as real screen recordings, because an AI video tool would invent buttons that do not exist.

- **0:00.0, Welcome:** Flat 2D animation of prison record shelves in deep navy, one manila folder slides forward and fills the frame, slow push-in, calm mood, no people, no text.
- **0:06.3, Welcome:** Flat 2D animation, manila folder on the left, teal calendar on the right, one date glows gold and is ringed in red, navy background.
- **0:12.3, Welcome:** Flat 2D animation, a small folder travels along a gold line with five round stops towards a generic white courthouse with columns, navy background, no emblems.
- **2:28.7, Remember:** Plain cream background, one green tick and three red crosses appear one by one beside large serif lines, clean motion graphics.
- **2:40.0, Remember:** Flat 2D animation, manila folder glides into the door of a generic white courthouse, camera eases back to a closing title card, navy and gold.

## Changing the film

1. Edit the lines in `film/script.mjs` and replace the matching file in `film/voice/`.
2. Run `node film/script.mjs`, `node build.mjs`, `node film/capture.mjs`.
3. Run `node film/render.mjs part 0 1`, then `python3 film/mix.py`, and join the picture and sound with ffmpeg.

These scripts need Playwright, Python with NumPy and SciPy, and ffmpeg. Change the Playwright path at the top of `capture.mjs` and `render.mjs` to match your computer.
