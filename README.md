<p align="center">
  <img src="Media/annotated_image.png" alt="Earth Orbit" width="100%">
</p>

# The Roys 🌱

![The Roys home screen](docs/screenshot.png)

**A shared home and private journal for two.** Log the good days and the hard ones, share what you need from each other, and watch the plants in your living room respond.

No accounts and no sign-up. You pair two devices with one private link, and entries are encrypted in the browser before they are sent.

## Features

### 🏡 A living room that reflects your days

- The room starts full, with **16 plants**.
- A **happy day** brings back one plant. A **bad day** removes up to five.
- When a day is saved, she gets up from the sofa, tends the plants and sits back down. You can skip the animation.
- Tap the floor to call the kitten.
- Lighting follows India time (day from 6 am to 6 pm), or you can pick day or night.
- **Just watch** hides the controls. There are optional ambient sounds too.

### 📖 Journal

- Log today or any earlier date, as a **Happy day** or a **Bad day**.
- Each mood has its own prompts, tags and duration options. Only the mood is required, so details can wait.
- A monthly calendar shows which days had which mood.
- Search and filter by mood, text, answer field, date range, duration and tags, then sort newest or oldest first.
- Edit or delete any entry.

### 💌 Wants

- Share small requests such as a hug, some time together or reassurance.
- Reply, mark as done, reopen, edit, delete and search.
- **Take 20** asks for a short break and starts a 20-minute countdown.

### 🗓️ Cycle tracker

- Record period start and optional end dates, with a calendar and history.
- Estimates the next six starts from the median of up to six recent cycles. Until two starts are logged, it uses the usual length you enter.
- **Ask for a little care** drafts a want for you to review before sharing.

> Estimates are not medical advice. Do not use them for contraception.

### 🏆 Achievements

| Unlock by | Reward |
| --- | --- |
| Saving 1 entry | Fairy lights |
| Saving 3 entries | Blue butterflies |
| Saving 6 entries | Floating hearts |
| Saving 12 entries | Meteor shower |
| 7 days without a new entry | Honey lanterns |
| 1 month without a new entry | Velvet bows |
| 3 months without a new entry | Northern lights |

Rewards are shared and permanent. Each device chooses which effects to show.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, TypeScript, Vite |
| Graphics | Three.js (WebGL 2), with a still image fallback |
| Encryption | Web Crypto API (AES-GCM, SHA-256) |
| Backend | Node serverless function on Vercel |
| Database | PostgreSQL (Neon in production, PGlite locally) |
| Images | sharp (legacy tree photos) |
| Tests | Node's built-in test runner |

## How it works

```
Browser A ──encrypt──▶  /api/tree  ──▶  PostgreSQL
                            │                │
Browser B ◀──live stream────┘◀──LISTEN/NOTIFY┘
```

1. On first visit, the browser generates a random 256-bit key and keeps it in local storage.
2. The invite link carries that key in the URL fragment (after `#`), which browsers do not send to the server.
3. Journal entries, wants and period dates are encrypted with AES-GCM. The API receives only ciphertext and a token derived from the key.
4. Open tabs receive updates as a stream of JSON lines. The stream restarts every 45 seconds, reconnects automatically and pauses while the tab is hidden.
5. Each record has a version number, so a stale edit cannot overwrite a newer one.

The plant count is not stored. Each browser works it out by replaying the journal in the order entries were saved.

## Getting started

### Requirements

- Node.js 22.18+ or 24
- npm

### Run locally

```bash
git clone https://github.com/devadityaroy/Relationship-Tracker.git
cd Relationship-Tracker
npm ci
npm run dev
```

Open the localhost URL that Vite prints. No database setup is needed: data is stored in a local PGlite database in `.sorries/`. Run only one local server against that folder at a time.

**To try it as a couple on one computer,** copy the invite link and open it in a private window. Normal tabs share the same browser storage.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server with the API |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the test suite |

### Environment variables

| Variable | Needed | Description |
| --- | --- | --- |
| `DATABASE_URL_UNPOOLED` | In production | Direct (non-pooled) PostgreSQL connection string |

Locally this is optional. To use your own PostgreSQL server, export it in your shell before `npm run dev`. The deployed function also accepts `POSTGRES_URL_NON_POOLING` or `DATABASE_URL`, as long as the connection is direct.

## Deploy to Vercel

1. Import the repository into Vercel as a **Vite** project, keeping the default build settings.
2. Add a **Neon Postgres** database from the Vercel Marketplace.
3. Check that `DATABASE_URL_UNPOOLED` holds the **direct** connection string. Pooled connections are rejected because live sync relies on `LISTEN`.
4. Redeploy, open the site and send the invite link to your partner.

Tables are created automatically on first use. Deploying only `dist/` will not work, because the sync API lives in `api/` and `server/`.

## Privacy and security

**Anyone with the invite link can read, change and delete everything.** Treat it like a password.

- There is no sign-in or recovery. If you lose the link and every connected browser's data, the entries cannot be recovered.
- Save the link somewhere safe before clearing browser data or switching devices.
- Visiting the site without the link on a new device starts a separate, empty home.
- Entry contents are encrypted. Metadata is not: record IDs, timestamps, revisions, the lifetime entry count and quiet-time progress are visible to the database.
- Deleted rows are removed from the active database, but provider backups may keep them.
- Files in `public/`, including the character artwork, are visible to anyone who visits the site.

This is built for personal use. A public service would need account-based access and request quotas.

## Project structure

```
├── api/tree.ts        # Vercel function, connects to PostgreSQL
├── server/
│   ├── journal.ts     # Sync API: auth, saving, live stream
│   ├── progress.ts    # Entry count and quiet-time tracking
│   └── album.ts       # Legacy tree photos
├── src/
│   ├── main.tsx       # App shell and navigation
│   ├── store.ts       # Key handling, encryption, sync
│   ├── Journal.tsx    # Entry form, calendar, search
│   ├── Together.tsx   # Wants and cycle tracker
│   ├── Room.tsx       # Living room and animation loop
│   ├── stage.ts       # Three.js scene
│   ├── routine.ts     # Plant-tending choreography
│   └── rewards.ts     # Achievement rules
├── public/            # Artwork
├── test/              # Tests
├── vercel.json        # Function settings and security headers
└── vite.config.ts     # Build config and local API
```

Artwork details are in [ARTWORK.md](ARTWORK.md).
