# Hoot – Target Log

Photograph paper targets, let Officer Hoot find and score the holes, and see how your shooting develops.
Everything runs and stays on your own device.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the app while working on it |
| `npm run build` | Build the finished app into `dist/` |
| `npm run preview` | Show the finished app at http://localhost:4173 |
| `npm test` | Check scoring, hole detection and statistics |
| `npm run scoring-test` | Score the photos in this folder, check pictures go to `test-output/` |
| `npm run icons` | Recreate the app icons from `public/icon.svg` |

## Where to find what

| Folder | Content |
|---|---|
| `src/scoring` | From photo to score. Start with `analyse.ts`, it lists the steps |
| `src/scoring/targets.ts` | Ring sizes of all disciplines. A new discipline is a new entry here, plus its name in `src/language` |
| `src/scan` | Runs the scoring in the background of the app |
| `src/data` | Database on the device, backup, CSV export, example data |
| `src/stats` | Averages, group centre, lost points, filters, chart settings |
| `src/owl` | Officer Hoot: drawing and what he says |
| `src/coach` | Optional: Hoot as coach. Patterns, causes, exercises, focus and called shots |
| `src/school` | Hoot's shooting school: lessons with sources (`lessons.ts`), words (`texts`), drawings (`pictures.tsx`) |
| `src/language` | All texts, one file per language. The app follows the phone, the settings can change it |
| `src/screens` | One file per screen |
| `src/components` | Building blocks used by the screens |

## Hoot as coach, and how to remove him

Everything about causes, exercises, focus and called shots is in `src/coach`. Start with `knowledge.ts`: it lists
which picture has which causes and exercises, with sources. The words are in `src/coach/texts`, one file per language.
Every shooter can switch the coach off in the settings.

To take it out of the code for good:

1. Delete `src/coach` and `tests/coach.test.ts`.
2. Delete every line in `src` that is marked with `coach` (search for `// coach` and `{/* coach */}`).
3. Run `npm test` and `npm run build`. Stored trainings stay valid, the extra fields are ignored.

## The way of a photo

1. `straighten.ts` finds the black circle, then the ring lines, and removes the camera angle.
2. `findHoles.ts` marks everything that does not look like paper or print, and separates double holes.
3. Every hole becomes a position in mm from the centre. Only these positions are stored.
4. `score.ts` turns positions into rings. `stats.ts` turns them into everything else.
