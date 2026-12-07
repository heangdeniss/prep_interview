# PrepDeck — Static Interview Prep Workspace

A zero-dependency, frontend-only web app for managing interview introductions, company research, readiness checklists, and Q&A flashcards. Open `index.html` directly in any browser or host it for free on GitHub Pages.

## Features

- **Company & Role Switcher:** Pre-loaded with **Chip Mong Bank — Data Analyst (Young Banker Program)** and supports adding, editing, or deleting multiple target roles.
- **Self-Introduction & Teleprompter Mode:** Live word count, speaking duration estimate (~130 WPM), practice stopwatch, inline auto-saving script editor, and fullscreen distraction-free teleprompter with adjustable font size and pace-matched auto-scroll.
- **Structured Role & Company Prep:** Dedicated editable Markdown cards (*Role Responsibilities*, *What the Company / Product Does*, *Why This Company?*, *Custom Notes & Technical Questions*) with clickable Markdown checklists plus an *Interview Readiness Checklist*.
- **Q&A Drill Mode:** Toggle between interactive 3D flip cards (`Space` to flip, `←`/`→` to navigate) and a collapsible Q&A list, with shuffle, mastery tracking, and one-click *Sync from Prep*.
- **Global Quick Search:** Press `/` to filter and highlight matches across notes, checklists, and flashcards in real time.
- **Offline Persistence & Portability:** Auto-saves to `localStorage`, with **Export JSON**, **Import JSON**, **Reset to Default**, and a **Dark Slate / Light** theme toggle.

## Local Use

Double-click `index.html` (or open it in any browser). No build step, server, or external CDN is required.

## Deploy to GitHub Pages (3 Steps)

1. **Create a GitHub repository** (for example, `interview-prep`) and leave it empty without initializing a README.
2. **Push these files to GitHub** from this folder:
   ```bash
   git init
   git add index.html styles.css app.js README.md
   git commit -m "Initial interview prep app"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
3. **Enable GitHub Pages:** Open your repository on GitHub → **Settings** → **Pages** → under **Build and deployment**, set **Source** to **Deploy from a branch**, select **`main`** and **`/ (root)`**, and click **Save**. Your live site will appear at `https://<your-username>.github.io/<your-repo>/` within a minute.
# prep_interview
# prep_interview
