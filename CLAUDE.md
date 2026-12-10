# SRJC Class Search: notes for Claude

Unofficial, free class search for Santa Rosa Junior College students. The owner is a UX designer and a
current SRJC student. The product spec lives in a Claude Doc ("SRJC class search: product spec"); ask
for its link if you need it. Treat it as the source of truth for goals, scope and decisions.

## Current state

- `scripts/` is the data pipeline: Banner Self-Service public class search -> `data/<term>.json`.
- No frontend yet. Planned: static site (Astro or Vite + React), search in the browser, hosted on Vercel.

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
