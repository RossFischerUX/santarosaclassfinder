# SRJC Class Search: notes for Claude

Unofficial, free class search for Santa Rosa Junior College students. The owner is a UX designer and a
current SRJC student. The product spec is exported to `docs/spec.md` (the live copy is a Claude Doc,
"SRJC class search: product spec"). Treat it as the source of truth for goals, scope and decisions,
especially "Design rules after review (v2)", "Edge cases from the real data" and "Build plan".

Designs are in `design/` (see `design/README.md`): `tokens.json` is the only source for colors, type,
spacing and radius, and `design/screens/` has each v2 screen as a PNG and a static HTML mockup.

Built screens are the source of truth. `design/` is reference for screens not built yet and for the rules
in `design/README.md`. When code and a mockup disagree on something already built, follow the code; if
it's a rule in the README, ask. For screens not built yet, check your UI against the PNGs before calling
a task done.

## Current state

- `scripts/` is the data pipeline: Banner Self-Service public class search -> `data/<term>.json`.
  Build task 1 (data script fixes) is done. Data shape notes for the frontend:
  - Course `id`/`number` use the C prefix (`ENGL C1000`); `oldCode` ("ENGL 1A") for renumbered courses,
    from `scripts/data/renumbered-courses.json`.
  - Course text: `description`, `srjcNotes`, `recommendedPrep`, `prerequisites` (null = show "None").
  - Section: `meetings` (weekly only, used by day/time filters), `oneDayMeetings` (by date), `noSetTime`,
    `timesArranged`, `instructors` (null = show "Staff"), `sectionNotes` (only on the section it came from).
  - `data/terms.json` lists current terms with `termStartDate`/`lastClassDate`. Past terms move to `past`: ended,
    or started while a later term is open (students plan their next term). `--term <code>` still fetches any term.
- Site skeleton (build task 2) is in the repo root: Vite + React + React Router, `src/`. Search in the browser
  with MiniSearch comes in task 3. `npm run dev`, `npm run build`, `npm test` (pipeline + site tests).
  - `tools/site-plugin.mjs` writes `src/styles/tokens.css` from `design/tokens.json` (gitignored, never edit)
    and serves/copies only `data/terms.json` + open term files to `/data/`. `data/details` and `data/raw`
    are never published. `CLASS_FINDER_DATA_DIR=<dir> npm run dev` previews fixture data (stale, broken).
  - All UI text is in `src/strings/en.js`. The UI calls the saved list "Your schedule" at `/schedule`; code and
    storage keys keep the name shortlist (changing the storage key would empty saved lists).
  - Vercel Web Analytics (`src/lib/analytics.js`) sends the path only, never the query or hash. Values from the mockups that aren't tokens yet sit in one
    `--mockup-*` block at the top of `src/styles/app.css`.
  - Vercel project: `santarosaclassfinder` (rossfischeruxs-projects, Pro plan), linked via `.vercel/`. Live at
    www.santarosaclassfinder.com (domain from Namecheap; Namecheap BasicDNS with an A record for @ and a
    CNAME for www, both from Vercel's Domains page; the bare domain redirects to www). santarosaclassfinder.vercel.app
    redirects there too (vercel.json; preview deploys don't). Every push to `main` deploys to production: put large changes (a redesign)
    on a branch with a PR so they get a preview deploy first. The firewall's AI-bots rule (deny) is set in Vercel,
    not in the repo. Don't run `vercel curl --yes` without asking: it creates a protection-bypass token.
- Repo: github.com/RossFischerUX/santarosaclassfinder. A GitHub Action commits fresh `data/` once a day (about 11 PM PT), so `git pull` before starting work.
  - The data job installs no packages and runs `npm run test:pipeline` (scripts/ and tools/ tests only), so those
    tests must not import site packages. Data commits don't trigger CI.
  - Tests must not hard-code live values such as seat counts: they change with every refresh. Use made-up
    sections, or read the count from the data.

## Rules

- Never add registration, login or anything that stores student data. Link to Bear Cub Hub to register.
- The site must read as unofficial: no SRJC logo, and an "unofficial" note on every page.
- Keep requests to Banner slow and few. Do not lower the delay or raise concurrency.
- Plain language in the UI (see the spec's glossary). Mobile-first. WCAG 2.2 AA.
- Build so Spanish can be added later: no text in images, strings kept in one place.
- Run `npm test` after any change to `scripts/`. Add a fixture to `scripts/test/fixtures/` for any new
  Banner edge case.

## Banner facts learned so far (Spring 2027 data)

- Base: `https://reg-prod.santarosajc.elluciancloud.com:8103/StudentRegistrationSsb/ssb/`
- The search is session-based: GET term/termSelection, POST classSearch/resetDataForm (not searchResults/), POST term/search, then page searchResults/searchResults. All checked 200 on 2026-12-09.
- About 2,300 sections and 985 courses a term; the server takes about 10 s per page of 100.
- Instructional methods: 0 face to face, 1 online, 2 hybrid, HF hyflex.
- Online meetings with "Synchronous" in the type have set times (live). Others are self-paced.
- Noncredit classes (0 units) are in Banner: ADED, CSKL, EMLS, LL, APE 7xx, SE, VE, DRD.
- Linked lecture/lab sections exist (CHEM 3B, 12B). Labs show 0 units.
- Attributes carry GE areas (Cal-GETC, sometimes spelled "CalGETC"), IGETC, CSU, AA/AS,
  transferability, C-ID, Zero/Low Textbook Cost and "Taught in Spanish".
- Full course outlines live on the old SRweb portal, not Banner. Not used yet.
