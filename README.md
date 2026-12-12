# SRJC Class Search (unofficial)

A free, student-made way to find Santa Rosa Junior College classes. Not affiliated with SRJC.
Register for classes in Bear Cub Hub.

This repo holds the **data pipeline** (a script that copies SRJC's public class schedule from Banner
Self-Service and writes clean JSON) and the **site** (a Vite + React app in `src/` that loads that JSON
in the browser).

## Site

```sh
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/, with data/terms.json and open term files copied to dist/data/
npm test           # pipeline tests + site tests (no network)
```

Design tokens come from `design/tokens.json`; the build writes `src/styles/tokens.css` from it.
UI text lives in `src/strings/en.js`. Hosted on Vercel; each push (including the data bot's) rebuilds.

## Requirements

Node 22 or newer. The data scripts need no packages; the site needs `npm install`.

## Run it

```sh
npm test                               # quick tests, no network
npm run fetch -- --term 202730         # one term (Spring 2027): about 4–6 minutes
npm run fetch                          # every term still open for registration
npm run fetch -- --details             # also course descriptions + prerequisites
```

The Banner server is slow (about 10 seconds per page of 100 sections), and the script waits
0.4 s between requests on purpose. The first `--details` run makes two requests per course
(about 1,000 courses a term), so expect it to take a while. Results are cached in
`data/details/`, so later runs only fetch new courses.

Options: `--out <dir>` (default `data`), `--delay <ms>` (default 400), `--raw` (also save Banner's
raw rows to `data/raw/`, which git ignores).

## Output

- `data/terms.json`: index of terms with counts and last-fetched time
- `data/<term>.json`: one term, one record per course with its sections nested
- `data/details/<term>.json`: cached descriptions and prerequisites

Shape of a course (abridged):

```json
{
  "id": "AJ 21", "subject": "AJ", "subjectName": "Administration of Justice", "number": "21",
  "title": "Introduction to Administration of Justice",
  "units": { "min": 3, "max": 3 }, "noncredit": false,
  "description": "…", "prerequisites": null,
  "ge": ["Cal-GETC Area 4", "…"], "transfer": ["CSU", "UC"], "cid": ["AJ 110"],
  "formats": ["in-person", "online"], "openSections": 3,
  "sections": [{
    "crn": "31684", "section": "01", "format": "in-person", "campus": "Santa Rosa Campus",
    "instructors": ["Anderson, Joseph"],
    "meetings": [{ "days": ["T", "R"], "start": "10:30", "end": "11:45",
                   "startDate": "2027-01-19", "endDate": "2027-05-19",
                   "building": "Kunde Hall", "room": "203", "type": "Class",
                   "live": null, "byArrangement": false }],
    "noSetTime": false, "onlineTiming": null, "units": { "min": 3, "max": 3 },
    "startDate": "2027-01-19", "endDate": "2027-05-19", "partOfTerm": "1",
    "status": "open", "seats": { "capacity": 35, "enrolled": 30, "available": 5, "waitCapacity": 22, "waitCount": 0 },
    "linked": null, "textbookCost": "zero", "spanish": false, "notes": []
  }]
}
```

Field notes:

- `format`: `in-person`, `online`, `hybrid`, `hyflex` or `other`.
- `onlineTiming` (for any online part): `live` (set times, e.g. Zoom), `self-paced`, `mixed`, or null.
- `noSetTime`: true when no meeting has both days and a start time (self-paced online, hours by arrangement).
- `status`: `open`, `waitlist` or `full`. Seat counts are only as fresh as the last fetch.
- Days use `M T W R F S U` (R = Thursday, U = Sunday).
- `linked`: Banner's link ID for lecture/lab pairs (e.g. CHEM 12B: lecture A1 with lab B1).
- `noncredit`: the course carries 0 units (Adult Ed, ESL, Lifelong Learning, etc.).

## Automatic updates

`.github/workflows/fetch-data.yml` runs the tests and the fetch once a day (overnight, Pacific time) on GitHub Actions and
commits `data/` when it changes. Push the repo to GitHub, then run it once by hand from the Actions
tab to confirm.

## Being a good neighbor

The script fetches slowly, retries gently and sends a clear user agent. Keep it to a few runs a day.
