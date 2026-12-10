# Overnight build log

Build tasks 3–9 from `docs/spec.md`, done one at a time by subagents on the `build-overnight` branch
(worktree `../srjc-class-search-build`), starting 2026-12-10 2:00 AM PT. Nothing here is merged to `main`.

Each task adds a section: what was built, decisions made where the spec or screens were unclear,
deviations from the designs, and open questions for Ross.

## Ground rules

- Spec wins over screens (design/README.md). Conflicts are decided by the spec and logged here.
- Tokens only from design/tokens.json; UI text only in src/strings/en.js.
- No changes to scripts/ or data/.
