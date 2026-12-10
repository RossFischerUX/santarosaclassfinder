# Design reference

Exported from the Claude design canvas ("Class Finder: search and results layouts", v2 row) and the
"Class Finder" design system on 2026-12-10. The canvas is the source; these are copies so Claude Code
can read them. If a screen and `docs/spec.md` disagree, the spec wins and the difference should be
raised, not silently picked.

## Files

- `tokens.json`: design tokens (colors, type, spacing, radius). Build the CSS custom properties from
  these values exactly. Do not invent or adjust colors; they are already checked for WCAG 2.2 AA.
- `design-system.md`: how the tokens are used, plus wording rules ("Unofficial community project",
  course vs section, and so on).
- `screens/*.png`: what each v2 screen should look like at phone width (390 px, rendered at 2x).
- `screens/*.html`: the same screens as static HTML with inline styles. Use them for exact spacing,
  sizes, colors and copy. They are mockups, not code to copy: rebuild them as React components using
  the tokens, with real semantics (buttons, lists, headings, landmarks).

## Screens

| File | Screen |
| --- | --- |
| `results` | Results with filters applied: header, search box, Filters button, chips, course cards, no-set-times box, footer |
| `filters` | Filter sheet: day and time tiles, Open seats only, Format, Counts for, Campus, Units, More, sticky "Show N" footer |
| `search` | Two-topic search ("psychology, sociology") with match labels |
| `detail` | Course detail: description, prerequisites, GE areas, sections at set times and with no set times |
| `shortlist` | Shortlist: week grid with conflicts, saved sections, registration checklist, share link |
| `noresults` | No results: what didn't match and one-change fixes |
| `rows` | Section row edge cases from the real data (multiple meetings, one-day meetings, linked lab, Staff, short terms) |
| `states` | Loading, error, stale data, empty shortlist, changed saved sections, different term, shared shortlist |

The tall screens have empty space before the footer; that is the artboard height, not a design choice.
On the real site the footer follows the content.
