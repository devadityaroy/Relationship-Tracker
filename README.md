# The Roys

A shared home and private journal for two. Open **Log a day**, choose today or an earlier date in India time, then select **Happy day** or **Bad day**. Each choice has different prompts, tags and duration options. You can save just the mood and add details later.

Change the date later with **Edit entry**. The calendar, search and sorting use the selected day. Growth and achievements still use save order and time.

Use **Logs → Sync devices** to copy the private link and open it once on each device. Changes sync while connected.

**Logs** shows a monthly calendar in India time. Tap a date to filter the list and tap again to clear it. Both icons appear if a date contains both moods. Combine the mood filter with a search, tags, date range or duration. All selected tags have to match.

## Run locally

Use Node 22.18+ or Node 24. Run `npm ci`, then `npm run dev` and open the localhost URL. For a two-person test, copy **Invite partner** into a private window on the same computer. Normal tabs share browser storage.

The dev and preview servers use PostgreSQL via PGlite in the ignored `.sorries/` directory. Run one local server at a time against this folder. For a separate PostgreSQL server, export `DATABASE_URL_UNPOOLED` in your shell before starting Vite. Local test entries stay local. Run `npm test` for the isolated live-sync and conflict checks. Run `npm run build` for type checking and production assets.

## Deploy on Vercel

1. Import this project as Vite on Vercel, including the root `api` and `server` directories. Use the default build and output settings. Uploading only `dist` omits the sync API.
2. Connect a **Neon Postgres** database from Vercel Marketplace. In the production environment, check that `DATABASE_URL_UNPOOLED` holds the direct, non-pooled PostgreSQL connection string. If absent, add it from Neon's Connect dialog with pooling off. Keep credentials server-side. The role needs permission to create the journal, shared entries, renewal, photograph and progress tables on first use. No migrations to run by hand.
3. Redeploy after connecting storage. Open the production HTTPS URL, choose **Invite partner**, copy the private link and send it directly to your partner. Use the same production domain each time. Both browsers remember this home on that domain.
4. Test with a bad day, confirm five plants leave in both browsers, then delete that card. A visit to the public address from a new browser starts its own home. Use the invitation the first time on each new device.

The server uses a [direct Postgres session](https://neon.com/docs/connect/connection-pooling) for LISTEN / NOTIFY. The [streaming function](https://vercel.com/docs/functions/streaming-functions) ends the stream every 45 seconds and the client automatically reconnects with a fresh snapshot. Each open home uses a database session and function time. This is intended for personal use. Before offering it as a public service, add request quotas and account-based access.

## Keep the link private

Anyone with the invitation can read, change and remove all entries. No sign-in or recovery service is involved. Save the full link privately before clearing browser storage, switching homes or changing devices. The app remembers the most recent home. Losing both the link and all connected browser data loses access to the entries.

The URL fragment carries a random 256-bit key. The browser stores it in local storage, clears the fragment from the address bar, and encrypts each log, want and period record with Web Crypto AES-GCM before sending it. The API receives a derived bearer token and ciphertext. Database metadata includes saved times, IDs and revisions. The shared achievements table keeps a lifetime log count, the start of the current quiet period and the highest completed quiet milestone, even after a card is deleted. Concurrent changes to the same card are version-checked. Deletion removes the row from the active database. Provider backups may persist.

## Our plants

The room starts with 16 distinct plants. Every saved happy entry adds one up to 16. Every bad entry removes up to five, stopping at zero. Multiple entries on a date count individually. Older fight records appear as bad days. The browser replays the encrypted entries in creation order when you edit or delete one. There is no automatic reset.

When a day is saved, she leaves the sofa, tends the plants and comes back. **Skip animation** immediately shows the saved count and returns her to the sofa. Open the plant counter to turn animation on or off or choose **Just watch**. The animated characters use WebGL 2. Browsers without it show a still of the couple and cat with the current plants. Tap the room or press Escape to restore the controls. Tap the floor to call the kitten. The sun or moon control switches between automatic lighting (6 am to 6 pm IST), day and night. Motion follows your device preference until you choose an override.

## Wants and Cycle

Choose **Wants**, then **Add a want**. Tap a card to see the full message, reply, edit, mark it done, reopen it or delete it. **Search wants** matches names, messages, replies, dates and tags. Use **Take 20** to share a break with a countdown. The timer uses device clocks.

Choose **Cycle** to record a start and optional end date. **Save and share** makes the record and resulting estimates visible to anyone with the invite link. Only enter dates you have permission to share. You can edit or delete them in History. Saved dates and wants use the same encrypted sync as the journal and never change the plant count or quiet-time achievements.

The tracker uses a supplied usual length until two starts are available, then takes the median of up to six recent start-to-start intervals. It projects six future starts from the most recent recorded date. Ranges show the effect of repeating the shortest and longest recorded intervals. They are not clinical confidence intervals. Missing entries and variable cycles affect the estimates. Do not rely on them for contraception. See [Office on Women’s Health guidance](https://womenshealth.gov/menstrual-cycle/your-menstrual-cycle) and [NHS guidance](https://www.nhs.uk/contraception/methods-of-contraception/natural-family-planning/).

**Ask for a little care** opens an editable want for your review. It sends nothing until you choose **Share a want**.

## Achievements

Open the trophy to see seven rewards. Save 1, 3, 6 and 12 logs together to earn fairy lights, blue butterflies, floating hearts and a meteor shower. A week, one calendar month and three calendar months without a new log earn honey lanterns, velvet bows and northern lights. Achievements are shared. Each partner chooses which effects to display on their device.

Quiet time starts at first connection for an empty journal. Existing journals start with the remaining logs and gaps in their history. Only new journal entries restart quiet time. Edits and deletions leave it alone. Previous unlocks are permanent. Calendar months use India time and clamp to the last day of shorter months.

## Saved pictures

Previous tree snapshots remain available in **Logs → Saved tree photos**. The server can complete an already scheduled legacy archive. New entries never schedule tree seasons. Leave the archival WebP resources in `public/` and the function include rule in `vercel.json` when deploying.

The interactive room uses separate day and night artwork for phones and desktops, a transparent plant atlas and articulated characters. See [artwork notes](ARTWORK.md).
