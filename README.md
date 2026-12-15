# ele.codes

A hand-coded, zero-framework personal website styled as a **Living UNIX Manual & Lab Notebook** (`ELE(7)`), dressed in baby blue (Paper Light & CRT Dark).

No build steps, no dependencies, no trackers — just portable static HTML, CSS, and ~100 lines of optional progressive JavaScript.

## Layout

```text
ele.codes/
├── index.html                  # ELE(7) — Front page, .plan, experiments & notebook index
├── 404.html                    # ENOENT(2) — Classic UNIX "No manual entry" 404 page
├── css/manpage.css             # Shared baby-blue stylesheet (light/dark + print)
├── js/manpage.js               # Optional theme toggle, CLI flag filter & less-style pager
├── favicon.svg                 # Baby-blue E7 tab icon
├── projects/
│   └── packet-chirp.html       # PACKET-CHIRP(1) — Upcoming acoustic text toy spec
├── notes/
│   └── 001-two-hour-rule.html  # MEMO-001(5) — Starter lab notebook memo
├── _templates/
│   ├── project-template.html   # Blank template for new projects
│   └── note-template.html      # Blank template for new lab notes
├── rss.xml                     # Plain hand-edited RSS feed
└── robots.txt                  # Keeps _templates/ out of search indexes
```

## Preview Locally

Open `index.html` directly in a browser, or run a tiny local server:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000/`.

## How to Edit & Add Content

### 1. Update `.plan`
Edit the `NOW (.plan)` block inside `index.html` (marked with `EDIT .PLAN`).

### 2. Add a Quick Experiment (Tier 1 — 2 minutes)
Open `index.html`, find `ADD A PROJECT`, and duplicate one `<details class="exp-item">` block.
Set `data-status` to one of:
- `running`
- `planned`
- `half-baked`
- `shelved`

### 3. Add a Full Project Manual Page (Tier 2)
```bash
cp _templates/project-template.html projects/my-project.html
```
Fill in the sections (`NAME`, `SYNOPSIS`, `DESCRIPTION`, `LAB LOG`, `BUGS`), then link to `./projects/my-project.html` from `EXPERIMENTS` in `index.html` (and optionally add an `<item>` in `rss.xml`).

### 4. Add a Lab Notebook Memo
```bash
cp _templates/note-template.html notes/002-my-topic.html
```
Fill in the memo metadata and numbered sections, then add a new `<li class="memo-row">` at the top of `LAB NOTEBOOK` in `index.html` (and optionally in `rss.xml`).

### 5. Add Your External Links
Uncomment and fill in your GitHub / email / social links inside `SEE ALSO` in `index.html`.

## Deploying

Every link is relative and every asset is static — upload the directory as-is to GitHub Pages, Cloudflare Pages, Netlify, nginx, Caddy, or any static web host.
