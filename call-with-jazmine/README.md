# Call with Jazmine

Booking page for short calls with Jazmine, live at **www.aibuilderscamp.ph/callwithjazmine**.

- Guests choose where they are. **Philippines → Messenger call.** **Overseas → Google Meet, Zoom or WhatsApp call.** Both lists can be changed on the admin page.
- Times come from a small daily window (default **7:00–8:00 PM Manila, every day**), cut into **15-minute** slots. Up to 3 windows a day, days off, notice, buffer and a daily cap can all be set on the admin page.
- Before showing a time, the page checks **jazmine@gotoluna.com** and **hey@gotoluna.com** for conflicts. A booking creates an event on jazmine@'s calendar, invites hey@ and the guest, and adds a Google Meet link when Meet was chosen. Google emails the invite.
- One upcoming call per guest email. If two people tap the same time at once, the first booking wins.
- Times are shown in the guest's own time zone, with the Manila time underneath.

| Page | Address |
| --- | --- |
| Booking page | `/callwithjazmine` |
| Settings (password) | `/callwithjazmine/admin` |

## How it's hosted

This folder is its own Vercel project, **`call-with-jazmine`**. The main AI Builders Camp site (Vercel project `ai-builders-camp`) has a project route that sends `/callwithjazmine/*` to `https://call-with-jazmine.vercel.app/callwithjazmine/*`. That's the same pattern `/week3` uses. The main site's code is not touched.

Connected Google accounts and settings are kept in a **private** Vercel Blob store connected to the project.

## One-time setup: Google sign-in key

The page needs a Google OAuth client so it can read and write the two calendars.

1. Go to <https://console.cloud.google.com/>, signed in as `hey@gotoluna.com`. Create a project, for example "Call with Jazmine".
2. **APIs & Services → Library**: enable **Google Calendar API**.
3. **APIs & Services → OAuth consent screen**: choose **Internal** (only gotoluna.com accounts can sign in, so no Google review is needed). Fill in the app name and support email.
4. **APIs & Services → Credentials → Create credentials → OAuth client ID**. Pick **Web application**, then under **Authorized redirect URIs** add:
   `https://www.aibuilderscamp.ph/callwithjazmine/api/oauth/callback`
5. Copy the **Client ID** and **Client secret** into the Vercel project `call-with-jazmine` → Settings → Environment Variables as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` (Production). Then redeploy (Deployments → ⋯ → Redeploy).
6. Open `www.aibuilderscamp.ph/callwithjazmine/admin`, sign in, and click **Connect** for jazmine@ and then for hey@. Approve the calendar permissions on each.
7. On the same page, set your window, paste your **Zoom personal meeting link** (Zoom only shows as an option once it's there) and your **Messenger link** (`https://m.me/...`). Then save.

Until step 6 is done, the booking page says "Booking opens soon" and nobody can book.

## Environment variables

| Variable | What it does |
| --- | --- |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth client (above). |
| `ADMIN_PASSWORD` | Password for `/callwithjazmine/admin`. |
| `PUBLIC_URL` | `https://www.aibuilderscamp.ph`, used for the Google redirect URL. |
| `CALENDAR_EMAILS` | `jazmine@gotoluna.com,hey@gotoluna.com`. The first connected one owns the events. All are invited and checked. |
| `BLOB_READ_WRITE_TOKEN` | Set by Vercel when the Blob store is connected. |
| `BOOK_RATE_LIMIT` | Optional. Booking attempts per IP per 10 minutes (default 15). |

## Run it locally

```bash
cd call-with-jazmine
npm install
npm test          # unit tests + a full booking flow against a fake Google
node dev.js       # http://localhost:3000/callwithjazmine (needs real Google env vars to book)
```

Without `BLOB_READ_WRITE_TOKEN`, data is kept in memory.
