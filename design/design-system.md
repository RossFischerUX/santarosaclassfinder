# Class Finder

The design system for Class Finder, an unofficial community project: a class search for Santa Rosa Junior College.
"Class Finder" is a working name. The site is not affiliated with SRJC and never uses SRJC's logo,
seal or mascot; it borrows SRJC's color palette so it feels familiar to students. Its job is to answer one question fast: *can I take this class, and when?*

This is a first, small system: one light theme, a system font stack, six text styles, six spacing
steps, three radii and the rules for the handful of patterns the site is built from. Components
will be added as the site is built.

## Voice

Plain, calm and specific, the way one student would explain the schedule to another.

- Do: "Online, self-paced". "Mon & Wed, 9:00–10:15 AM". "5 seats left". "Waitlist: 3 people".
- Do: lead with what the student can act on (time, format, seats), then the details.
- Don't: Banner's codes ("Exclusively Online", "PoT 9A", "Classroom/Lab (Face to Face)").
- Don't: exclamation marks, urgency, jokes about registration.
- Official terms appear second, in muted text, when a student needs them to match Bear Cub Hub
  (CRN, "Cal-GETC Area 1A").

## Visual foundations

- **SRJC colors, our own layout.** The palette is drawn from SRJC's published brand colors
  (marcom.santarosa.edu/colors): Primary Blue for text and the header, Primary Red as a small brand
  accent, Secondary 3 blue for actions, and lighter or darker steps of the gray, orange and teal
  for surfaces and tags. Several were darkened to pass contrast. The site still never uses SRJC's
  logo, seal or mascot, and says "Unofficial" in the header, so the familiar colors read as
  "for SRJC students", not "by SRJC".
- **One action color.** Pages sit on `surface`; cards and rows on `surface-raised`. `accent`
  is the only color that means "you can act here": primary buttons, links, selected chips and
  the focus ring. Everything else stays neutral.
- **Red is brand, not status.** `brand-red` appears only in the wordmark and the header rule.
- **Status is always a word, never a color alone.** Badges pair a label with a tone:
  Open (`accent-ink` on `accent-soft`), Waitlist (`waitlist` on `waitlist-soft`),
  Full (`full` on `full-soft`). Full is quiet: it is information, not an error.
- **Helpful tags are teal.** Zero textbook cost, Live online, Taught in Spanish use `info` on
  `info-soft`, so they never compete with status.
- **Type does the hierarchy.** One sans family. `title` for course names, `heading` for a
  section's days and time, `body` for descriptions, `small` for instructor and room, `label`
  for badges and chip text. CRNs use the `crn` mono style so digits line up and are easy to copy.
- **Edges, not shadows.** Cards use a 1px `line` border and `radius-md`. No drop shadows, no
  gradients.
- **Chips are pills; tags are rectangles.** `radius-pill` belongs only to filter chips (things you
  toggle). Badges and tags use `radius-sm` (things you read).
- **Focus is visible.** 3px `accent` outline, 2px offset, on every focusable element; on `ink` surfaces (header, footer, save confirmation) use `focus-on-dark` (white) instead.

## Core patterns

**Section row** (one section of a course), in this fixed order:

1. Days and time as the row's headline, `heading`: "Mon & Wed · 9:00–10:15 AM". For no set time:
   "Online, self-paced". For live online: "Online, live · Mon & Wed · 5:00–6:50 PM".
2. Status badge, right-aligned: Open (with "5 seats left" when 10 or fewer), Waitlist (with the
   number waiting), or Full.
3. One `small` line in `ink-muted`: format and place ("In person · Lindley Center 206, Santa Rosa"),
   instructor, units.
4. Dates only when the class is not full-term: "Starts Feb 8" or "Jan 19 – Mar 21 (9 weeks)".
5. Tags (Zero textbook cost, Taught in Spanish), then the CRN with a copy button.

**Course group:** course code and title (`title`), units, what it counts for (GE area in plain
words, then the code), a one-line description, then its sections. Show three sections and
"Show all 49 sections" rather than an endless list.

**Filter chip:** a pill with a border in `border-strong`; selected = `accent-soft` fill,
`accent-ink` text and a check mark. Active filters always show as removable chips above the
results, with the live result count ("214 classes").

**Empty results:** never a blank page. Say which filter removed the most results and offer to
clear it.

## Words

- A *course* is what a student takes (ITAL 2). A *section* is one offering with its own CRN, days and times. Counts say both: "16 courses · 16 sections".
- The header line is always "Unofficial community project".
- Self-paced online sections "fit your schedule".

## Writing times and days

- 12-hour clock with AM/PM; drop ":00" only in compact chips ("9 AM").
- Days spelled short: Mon, Tue, Wed, Thu, Fri, Sat, Sun. Never Banner's "R" for Thursday.
- Ranges use an en dash: "9:00–10:15 AM".

## Accessibility

- Text contrast is at least 4.5:1 on its surface; every pair above is noted on its token.
- Control borders and focus rings are at least 3:1.
- Targets are at least 44px tall on touch screens.
- Status and tags always include words; color only reinforces them.
- Layouts work at 375px wide and at 200% zoom.

## Not yet in the system

Dark theme, components in code, icons, a logo (there will be no SRJC mark), Spanish strings.
