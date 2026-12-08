# RSVP

A one-page RSVP site. Guests open the link on their phones, say yes or no, give their party size and a note. The host gets a private page with the totals, the guest list and a CSV download.

| Page | URL | Who uses it |
| --- | --- | --- |
| Invitation | `/` | Guests |
| Guest list | `/host/<HOST_KEY>` | The host. Keep this address private. |

No dependencies to install. Node 18 or newer.

## Set up your event

Everything guests see is in [`event.js`](event.js): title, date and time, venue, dress code, reply deadline, largest party size, total seats, and the label of the note box. Edit it, commit, redeploy. The details in there now are a sample.

## Deploy to Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import **Heyluna2025/jazmines-random-apps**.
2. Under **Root Directory** choose `rsvp`. Leave the framework as *Other*, with no build command.
3. Add the environment variable `HOST_KEY` with a long random value. Your guest list is then at `/host/<that value>`. Without it the guest list page does not exist.
4. **Add storage before you send the invite**: Storage → Create Database → Upstash (Redis), free plan, connect it to the project, then redeploy. Vercel injects `KV_REST_API_URL` and `KV_REST_API_TOKEN` and the app uses Redis on its own. Without it replies sit in one server instance's memory and will be lost; the guest list page shows a yellow warning until Redis is connected.
5. Click **Deploy**, then add a custom domain under Settings → Domains if you want one.

## Run it locally

```bash
cd rsvp
npm start        # http://localhost:3000, guest list at /host/local
npm test
```

Locally, replies are kept in memory and mirrored to `data/replies.json`.

## How it behaves

- One reply per email address. Replying again with the same email replaces the earlier reply, so guests can change their mind. That also means someone who knows a guest's email can change that guest's reply; there are no accounts or passwords.
- Replies close at the end of the `rsvpBy` day, in the event's own time zone.
- With `capacity` set, a "yes" that would go over the seat count is refused with the number of seats left. "No" replies always go through.
- Guests only ever see the head count (turn it off with `showGuestCount`). Names, emails and notes are only on the host page.
- After replying, guests get Add to Calendar links (Google, and an `.ics` file for Apple and Outlook).
- No emails are sent. There is no confirmation message and no reminder.

## Files

```
event.js            The event details        ← edit this
api/index.js        Vercel entry point
vercel.json         Routes and security headers
server/app.js       Routes, validation, capacity, deadline, CSV
server/store.js     Upstash Redis store, or memory + JSON file
server/index.js     Plain Node server for local runs
public/index.html   The invitation and reply form
public/host.html    The guest list
test/smoke.test.js  Acceptance checks, both stores
```
