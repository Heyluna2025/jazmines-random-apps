# jazmine-2027

Private 2027 goals and dreamboard, meant for `jazminedeluna.com/2027`. One static `index.html`.

- **Password gate:** the password is not in the code. The page holds only a PBKDF2-SHA256 verifier (600k iterations); the same derivation produces the AES-GCM key that encrypts everything saved.
- **Tracking:** each goal is either done/not done or a number target (target, unit, due date). Log progress with notes; number goals show an On track / Behind label based on how far into 2027 (or the due date) you are. Recent progress shows the last 8 entries.
- **Storage:** encrypted in the browser's localStorage, so it lives **per device**. Use *Download backup* / *Restore backup* to move it between devices. Photos are resized to 1000px JPEG; expect room for roughly 30–40 photos.
- **Changing the password:** generate a new salt and verifier (see the `SALT`/`VERIFIER` constants) and update them. Old saved data and backups will no longer open.
- **Deploy:** Vercel project rooted at this folder; `vercel.json` rewrites `/2027` to `index.html` and sends `noindex`.
