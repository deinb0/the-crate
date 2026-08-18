# The Crate — recs app, on your phone

This turns the crate into a real installable app: Google Sheets/Apps Script
as the backend (same pattern as your other tools), GitHub Pages hosting the
front end as an installable PWA.

Your OMDb key (`177e7585`) is already baked in as the default in `index.html`
— you can still change it from the in-app key panel any time.

The UI is tailored for a phone screen (tested against a ~360-412px width,
like the Redmi 13C): the long add-form now lives in a slide-up sheet behind
a floating **+** button instead of sitting at the top of the page, genres
and IMDb ratings show as chips/badges on each card, and the share poster
now includes genre + rating too.

## 1. Backend — Apps Script + Sheet

1. Go to [script.google.com](https://script.google.com) → **New project**.
2. Delete the placeholder code, paste in everything from `apps-script/Code.gs`.
3. In the function dropdown at the top, pick **setup**, then click **Run**.
   Approve the permissions it asks for (it's creating a Sheet and a Drive
   folder under your account). Check **View → Logs** to see the Sheet and
   folder URLs it created.
4. **Deploy → New deployment → type: Web app.**
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Click **Deploy**, then copy the **Web app URL** it gives you.

That URL is your backend. Recs, notes, ratings, and links live in the Sheet
it created; any photo you upload from your phone gets saved into the Drive
folder and linked in — search-found posters (OMDb/iTunes) are just linked by
URL, no upload needed.

## 2. Front end — paste the URL in

Open `index.html`, find this near the top of the `<script>` block:

```js
const CONFIG = {
  APPS_SCRIPT_URL: 'PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE',
  OMDB_KEY_DEFAULT: '177e7585'
};
```

Replace `PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE` with the Web app URL from
step 1 (keep the quotes). Without this, the app still works — it just stays
local to whichever device you're using, saved via the browser's storage,
same as before.

## 3. Host it — GitHub Pages

1. Create a new **public** GitHub repo (private repos need a paid plan for
   Pages).
2. Upload all of these into the repo root:
   - `index.html`
   - `manifest.json`
   - `sw.js`
   - `icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-maskable-512.png`
3. **Settings → Pages → Source: Deploy from a branch → main / (root) → Save.**
4. Wait a minute, then your app is live at
   `https://YOUR-USERNAME.github.io/YOUR-REPO-NAME/`.

## 4. Install it on your phone

1. Open that URL in Chrome on your phone.
2. Tap the **⋮** menu → **Add to Home screen** (or you'll see an automatic
   install prompt).
3. It opens full-screen with its own icon, like any other app.

## Notes / limits worth knowing

- **Image exports (JPEG poster / PDF catalog):** works reliably for posters
  found via the in-app search (OMDb, iTunes) since those hosts allow
  cross-origin image reads. Photos you upload get re-hosted on Google Drive's
  thumbnail service, which *usually* allows this too, but isn't guaranteed —
  if an export fails on a card with an uploaded photo, that's why.
- **Multiple people using the same deployed URL** will all read/write the
  same Sheet, since it's one shared backend — this is meant for your own
  phone + laptop, not a shared multi-user app. If you want that later, it'd
  need per-user auth, which is a bigger change.
- The **OMDb free tier** is 1,000 requests/day — plenty for personal use.
- If you ever want to see the raw data, just open the Sheet Apps Script
  created (link's in the logs from `setup`).
