# Musawenkosi Ncwane — Portfolio

A personal portfolio site presented as an interactive 3D open book. Pages turn
over a center spine like a real book, with a Three.js animated cover and a
clean white "paper" theme for the interior chapters.

Live locally at `index.html` — no build step, no dependencies to install.

## Features

- **Open-book navigation** — each "sheet" has a front/back face and flips
  over the spine via a 3D CSS transform. Navigate with the corner buttons on
  each page, the fixed prev/next arrows, the top nav dots, or the left/right
  arrow keys.
- **Animated 3D cover** — a Three.js scene (a wireframe icosphere lattice
  around a small glowing core, plus a calm particle field) rendered behind
  the cover text. It tilts toward the cursor in addition to its own slow
  auto-spin, so it reads as interactive rather than a static loop.
- **Content sections** — About, Experience, Education, Services, Skills,
  Certifications, Portfolio, Contact and a closing page, each its own book page.
- **Working CV download** — "Download CV" buttons on the cover and About page
  link to the PDF in `assets/`.
- **Certificate viewer (view-only)** — clicking a certification opens a modal
  showing a rendered image of that certificate (`assets/certs/preview/`, not
  the source PDF) plus an "about this certification" blurb and a Back button.
  Using an image instead of an embedded PDF means there's no native PDF
  toolbar/download button; right-click is also disabled on it as an extra
  deterrent. The source PDFs live in `assets/certs/` for reference but aren't
  linked anywhere in the UI.
- **Gameplay video viewer (view-only)** — the "2D Side-Scroller Game" card on
  the Portfolio page opens a modal that plays `assets/videos/` with the
  native player's download button hidden (`controlsList="nodownload"`) and
  right-click disabled, plus a Back button.
- **Responsive** — the book scales down and the nav collapses into a slide-in
  menu on small screens.

## Tech stack

- HTML5 / CSS3 (custom properties, 3D transforms, no framework)
- Vanilla JavaScript (no build tools)
- [Three.js r128](https://threejs.org/) (cover animation only, loaded via CDN)
- [Boxicons](https://boxicons.com/) for icons
- [Google Fonts — Poppins](https://fonts.google.com/specimen/Poppins)

## File structure

```
index.html            All page markup — the book's sheets/pages live here
css/style.css         Theme, layout and the page-flip 3D mechanics
js/script.js          Book navigation, typing effect, filters, contact form
js/three-bg.js        Three.js animation for the cover
assets/               Resume PDF, certs/ (source PDFs) and certs/preview/ (rendered images shown in the viewer)
```

## Running locally

Just open `index.html` in a browser, or serve it so relative paths and the
CDN scripts behave the same as in production:

```bash
python -m http.server 8080
# then open http://localhost:8080/index.html
```

## Customizing content

All copy lives directly in `index.html`, grouped by `<!-- SHEET n: ... -->`
comments — each sheet is one `<div class="sheet">` with a `.front` page and a
`.back` page. To change what's shown:

- **Cover** — edit the text inside `.cover-face .cover-content`, and the
  `phrases` array in `js/script.js` for the rotating "I am skilled in ___" text.
- **About** — `sheet[data-sheet="0"] .page.back`. Bio paragraphs use the
  `.bio-text` class (justified alignment).
- **Education / Experience** — `sheet[data-sheet="1"]`, using the `.timeline`
  component.
- **Services / Certifications** — `sheet[data-sheet="2"]`. Each `.cert-item`
  card carries `data-title`/`data-img`/`data-about`, which `script.js` reads
  to populate the `#certModal` viewer on click. To add a cert: drop its PDF
  in `assets/certs/`, render page 1 to a PNG in `assets/certs/preview/`
  (`pip install pymupdf`, then `fitz.open(path)[0].get_pixmap(matrix=fitz.Matrix(2.5,2.5)).save(out)`),
  and add a card with those three attributes.
- **Skills / Portfolio** — `sheet[data-sheet="3"]`. Skills are plain tag pills
  grouped under `.skill-group`, not percentage bars — there's no honest way to
  quantify "80% JavaScript", so this avoids making up numbers. Portfolio cards
  filter by matching each `.filter-btn`'s `data-filter` to a card's `data-category`.
- **Contact / Closing** — `sheet[data-sheet="4"]`. The back face is the book's
  closing message; `.page-base` is the static "inside back cover" revealed
  once every sheet is flipped.

To add another chapter, duplicate a `<div class="sheet" data-sheet="n">`
block with the next index, add a matching nav dot in the header
(`data-state="n"`), and the flip/z-index logic in `script.js` (driven by
`document.querySelectorAll('.sheet')`) picks it up automatically.

## Customizing the look

- Colors live in `:root` at the top of `css/style.css`. The cover keeps the
  dark `--bg`/`--accent` theme; interior pages override `--page-bg`,
  `--text`, `--accent`, etc. to a white/blue "paper" palette inside the
  `.page:not(.cover-face)` rule, so the cover and pages can be restyled
  independently.
- Book size is controlled by the `.book` rule's `width`/`height`
  (`min(...)` so it never exceeds the viewport).
