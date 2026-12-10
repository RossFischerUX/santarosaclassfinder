# Class Finder mark

An original acorn with a week-grid cap, in SRJC Primary Blue (#081F40). It is not based on any SRJC logo and never uses SRJC's oak leaf, seal or mascot, so the site keeps reading as unofficial. Chosen 2026-12-10; the canvas artboard "Brand · Final mark" shows it.

## Files

| File | Use |
| --- | --- |
| `mark-navy.svg` | The mark on white or light surfaces (empty shortlist, About page). |
| `mark-white.svg` | The mark on the navy header and the link preview. |
| `favicon.svg` | Browser favicon: white acorn on a navy tile with a red underline. |
| `favicon-32.png`, `favicon-16.png` | Fallbacks for browsers without SVG favicons. |
| `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png` | Phone home screen and web app manifest. Square on purpose: phones round the corners. |
| `app-icon-square.svg` | Source for the square icons. |
| `og-image.png` | Link preview card, 1200×630 (`og:image`, `twitter:image`). |

## Where it's used

- **Header, every page:** `mark-white.svg` at 28–36 px beside "Class Finder" and "Unofficial community project". The mark is decorative there (`alt=""`); the text is the name.
- **Favicon:** `<link rel="icon" href="/favicon.svg" type="image/svg+xml">` plus the 32 px PNG; `apple-touch-icon` and the manifest icons for phones.
- **Link previews:** `og-image.png`, with `og:title` "Class Finder" and `og:description` "Find SRJC classes that fit your week. Unofficial community project."
- **Empty shortlist:** `mark-navy.svg` at 48 px with "Nothing stashed yet" (the one playful use; the desktop rail can use 32 px).
- **About page:** `mark-navy.svg` at 64 px next to the project story.

## Rules

- The heart stays the save button. The acorn is never a button.
- Only navy on light, or white on navy. No other colors, outlines, shadows or animation.
- Never placed next to SRJC's own logo or Rosco.
- Minimum size 16 px (favicon) and 24 px elsewhere; keep clear space of a quarter of its height around it.
