# The Roys 🌱

<p align="center">
  <img src="Media/annotated_image.png" alt="Us" width="100%">
</p>

**A shared home and private journal for two.** Log the good days and the hard ones, share what you need from each other, and watch the plants in your living room respond.

No accounts and no sign-up. You pair two devices with one private link, and entries are encrypted in the browser before they are sent.

## Features

### 🏡 A living room that reflects your days

- The couple wave hello as the camera pulls back to reveal the room. Choose **Room tour** for a 16-second trip past the window, flowers, kitten and sofa. Drag the room, scroll or move the timeline to revisit a moment. Press Escape or **End tour** to leave.
- The room starts full, with **16 plants**.
- A **happy day** brings back one plant. **Neutral** removes one plant. A **bad day** removes up to five. The count never drops below zero.
- She gets up to tend the plants only when the number of pots changes. The plant walk can be skipped. At 16 plants, each happy day increases the visible bonus counter by one. A bad day at zero leaves the shelves empty.
- Every five bonus days unlocks a date. Open the invitation at home, drive to your destination and bring back three photos. After each date the counter goes back to **+0**. Your next five bonus days unlock the next destination. Editing or deleting an earlier journal entry can still change the plants, while days spent on a date stay spent. The first date earns flower crowns and the second earns his watch.
- Tap the journal on the fireplace mantel or the bonus-day count in **Our growth**. He brings it back to the sofa and opens it with her. **Open now** skips the walk. The gallery opens directly when animations are off.
- Choose **Her mood** or **His mood** to share a ten-second reaction with the other device. A tap on the teapot starts a toast for two. Tap the window to sit together with coffee and mausambi juice. The couple also visit the window after a quiet spell.
- Tap her for a wave or him for a blown kiss. Tap the floating heart to alternate between a cuddle and a wave together.
- Tap a plant to inspect the garden. Select another pot to see its name. Tap the floor to call the kitten.
- Pause or resume animations next to **Room tour** or in **Our growth**. The first visit follows your device’s reduced-motion preference. Playing the tour once leaves that preference intact.
- The live character and plant interactions require WebGL 2. On other devices the couple and kitten play a pre-rendered loop, and the plants still reflect the journal.
- Lighting follows India time (day from 6 am to 6 pm), or you can pick day or night.
- **Just watch** hides the controls. There are optional ambient sounds too.

### 📖 Journal

- Log today or any earlier date, as a **Happy day**, **Neutral** or a **Bad day**.
- Each mood has its own prompts, tags and duration options. Only the mood is required, so details can wait.
- A monthly calendar shows which days had which mood.
- Search and filter by mood, text, answer field, date range, duration and tags, then sort newest or oldest first.
- Edit or delete any entry.

### 💌 Wants

- Share small requests such as a hug, some time together or reassurance.
- Reply, mark as done, reopen, edit, delete and search.
- **Take 20** asks for a short break and starts a 20-minute countdown.

### 🗓️ Cycle tracker

- Record period start and optional end dates, with a calendar and history. The calendar marks logged days, predicted period days, predicted starts, the fertile window and estimated ovulation. Tapping a previous day lets you edit that day’s entry.
- Tracks the current cycle day, typical cycle length, next period (including when it is late), and the next six estimated starts with early–late windows.
- Keeps **cycle length** (first day of one period to the first day of the next) separate from **period length** (start to end). Implausible cycle values such as a 5-day period length are rejected or ignored, and impossible gaps are not used.
- Adapts to your cycles like Clue: predictions learn from up to the **last 12 valid cycles**, weighting recent cycles more heavily, while the displayed average, variation and period-length estimate use the **last 6**. It also predicts how many days your period usually lasts.
- Shows cycle insights in **Analysis**: average cycle, variation, regularity (regular to highly variable), a bar chart of recent cycles, and how the prediction was learned. Until two starts are logged, it uses your usual cycle length; if none is set, it shows a clearly labelled 28-day default instead of inventing a cycle.
- Hide any atypical cycle from predictions without deleting it, and turn the fertile-window/ovulation estimate on or off.
- **Ask for a little care** drafts a want for you to review before sharing.

> Estimates are not medical advice. Fertile-window and ovulation dates are rough estimates, not birth control. Do not use them for contraception.

### 📱 Install as an app & notifications

- Save the page to your Home Screen or install it as an app (PWA). It opens in standalone mode with its own icon.
- Tap **Enable notifications** in the Period tracker or **Sync devices** panel, then **Send test**. You can turn them off again anytime.
- Every subscribed phone gets a notification for every app change: new or edited journal logs, wants added, edited, replied to, completed, reopened or removed, and period entries added, edited, hidden or removed. The notification is delivered by the server before the save finishes, so it works while the app is closed on Vercel’s serverless runtime too.
- On iPhone, notifications need **iOS 16.4+** and the app must be opened from the Home Screen icon. If you open the site in Safari, the app explains this and blocks enabling until it is installed.
- To move an existing setup onto a new Home Screen icon, open **Sync devices → Have a link from another device?** and paste the private link.
- Notification keys (VAPID) are generated automatically and stored in the database, so no extra setup is required. You can also supply your own keys with environment variables.
- Push delivery from a Vercel deployment needs HTTPS (Vercel provides it), the service worker at `/sw.js`, and a direct Postgres connection. If **Send test** reports that delivery failed, check the Vercel function logs for the `Push failed` status code and confirm notifications are allowed for the installed app.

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

The collection also includes 16 botanical illustrations earned at journal milestones, 12 stamps for shared dates and 15 keepsakes for a total of 50 achievements. Rewards are shared and permanent. Each device chooses which effects to show.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, TypeScript, Vite |
| Graphics | Three.js (WebGL 2) with an animated WebP fallback |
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
| `VAPID_PUBLIC_KEY` | Optional | Web Push public key (otherwise generated and stored in Postgres) |
| `VAPID_PRIVATE_KEY` | Optional | Web Push private key (set together with the public key) |
| `VAPID_SUBJECT` | Optional | Contact URL or `mailto:` address sent with push requests; defaults to the Vercel deployment URL, then `mailto:admin@theroys.app` |

Locally `DATABASE_URL_UNPOOLED` is optional. To use your own PostgreSQL server, export it in your shell before `npm run dev`. The deployed function also accepts `POSTGRES_URL_NON_POOLING` or `DATABASE_URL`, as long as the connection is direct.

## Deploy to Vercel

1. Import the repository into Vercel as a **Vite** project, keeping the default build settings. `api/tree.ts` runs as a Node.js function; `server/` and `public/sw.js` are deployed with it.
2. Add a **Neon Postgres** database from the Vercel Marketplace.
3. Check that `DATABASE_URL_UNPOOLED` holds the **direct** connection string. Pooled connections are rejected because live sync relies on `LISTEN`.
4. Redeploy, open the site and send the invite link to your partner.
5. On each phone, install the app / add it to the Home Screen, open it from the icon, then use **Enable notifications → Send test**. Lock the phone after tapping **Send test** to confirm delivery while the app is closed.
6. Optionally set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` in Vercel Project Settings → Environment Variables. If you leave the keys unset, the first request generates a pair and stores it in Postgres; `VAPID_SUBJECT` defaults to your Vercel URL. Redeploy after changing environment variables so the function picks them up.

Tables are created automatically on first use. Deploying only `dist/` will not work, because the sync API lives in `api/` and `server/`. Push delivery runs inside the same function call as the save (it is awaited before the response returns), so it completes even when the browser or serverless instance closes immediately afterwards.

## Privacy and security

**Anyone with the invite link can read, change and delete everything.** Treat it like a password.

- There is no sign-in or recovery. If you lose the link and every connected browser's data, the entries cannot be recovered.
- Save the link somewhere safe before clearing browser data or switching devices.
- Visiting the site without the link on a new device starts a separate, empty home.
- Entry contents are encrypted. Metadata is not: record IDs, timestamps, revisions, the lifetime entry count, quiet-time progress and push subscription endpoints are visible to the database. Notification text only says what kind of item changed, never its contents.
- Deleted rows are removed from the active database, but provider backups may keep them.
- Files in `public/`, including the character artwork, are visible to anyone who visits the site.

This is built for personal use. A public service would need account-based access and request quotas.

## Project structure

```
├── api/tree.ts        # Vercel function, connects to PostgreSQL
├── server/
│   ├── journal.ts     # Sync API: auth, saving, live stream
│   ├── progress.ts    # Entry count and quiet-time tracking
│   ├── push.ts        # Web Push subscriptions and notifications
│   └── album.ts       # Legacy tree photos
├── src/
│   ├── main.tsx       # App shell and navigation
│   ├── store.ts       # Key handling, encryption, sync
│   ├── Journal.tsx    # Entry form, calendar, search
│   ├── Together.tsx   # Wants and cycle tracker
│   ├── periods.ts     # Cycle length and period estimate logic
│   ├── notifications.tsx # Service worker and push permission UI
│   ├── Room.tsx       # Living room and animation loop
│   ├── stage.ts       # Three.js scene
│   ├── routine.ts     # Plant-tending choreography
│   └── rewards.ts     # Achievement rules
├── public/            # Artwork, app manifest, icons and service worker
├── test/              # Tests
├── vercel.json        # Function settings and security headers
└── vite.config.ts     # Build config and local API
```

Artwork details are in [ARTWORK.md](ARTWORK.md).
