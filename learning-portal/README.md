# Marginalia — Learning Portal

A video learning portal built for the GVCC assignment: students sign in, browse a
video library, watch lessons, drop multiple named bookmarks on a video, jump back
to any bookmark instantly, and resume any video from where they left off.

**Stack:** React + Vite (frontend) · Express + lowdb/JSON (backend REST API) ·
plain CSS (no UI framework).

---

## 1. Project structure

```
learning-portal/
├── backend/                 Express REST API
│   ├── server.js            routes: auth, videos, bookmarks, progress
│   ├── db.js                lowdb setup + seed data (demo user + 4 videos)
│   ├── data/db.json          created automatically on first run
│   └── package.json
└── frontend/                 React (Vite) app
    ├── src/
    │   ├── pages/
    │   │   ├── Login.jsx      sign in / sign up
    │   │   ├── VideoList.jsx  library grid + "continue watching" row
    │   │   └── VideoPlayer.jsx  player, custom scrubber, bookmark panel
    │   ├── components/
    │   │   └── ScreenProtect.jsx  screenshot/recording deterrents
    │   ├── auth.jsx           localStorage-backed auth context
    │   ├── api.js             fetch wrapper for the backend
    │   └── styles.css         design tokens + all styling
    └── package.json
```

---

## 2. Setup & run (local)

You need **Node.js 18+**.

### Backend

```bash
cd backend
npm install
npm start          # http://localhost:4000
```

This creates `backend/data/db.json` on first boot, seeded with:
- a demo account — `demo@student.com` / `demo1234`
- 4 sample lessons (Biology, Physics, CS, History) using small public-domain
  sample videos, so the app works out of the box with no video hosting setup.

### Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev         # http://localhost:5173
```

Open **http://localhost:5173**, sign in with the demo account (or create a new
one), and open any lesson from the library.

> The frontend talks to the API at `http://localhost:4000/api` by default.
> To point it elsewhere, copy `frontend/.env.example` to `frontend/.env` and
> set `VITE_API_URL`.

### Production build

```bash
cd frontend && npm run build   # outputs frontend/dist, serve with any static host
cd backend  && npm start       # run the API behind your host/reverse proxy
```

---

## 3. Feature walkthrough

### Video bookmarks (core requirement)
- On the player page, hit **"🔖 Bookmark this moment"** (optionally type a
  name first) to save the current timestamp. Multiple bookmarks per video are
  supported — each stores `videoId`, `timestamp`, an optional `name`, and is
  scoped to the signed-in `userId`.
- Every bookmark shows up two places at once: as a **ribbon marker on the
  scrub bar** (positioned by `timestamp / duration`) and as a **row in the
  bookmark panel** on the right, sorted by time.
- Clicking a ribbon marker or a bookmark row seeks the `<video>` element's
  `currentTime` to that exact timestamp and resumes playback — e.g. clicking
  the 10:45 bookmark jumps straight there, not to 0:00.
- Bookmarks can be renamed inline (blur/Enter to save) or deleted — bonus
  edit/delete requirement.
- Bookmarks persist through the backend API (`/api/bookmarks`), backed by a
  JSON datastore on disk, so they survive refreshes and restarts.

### Continue watching / resume playback (bonus)
- Playback position is pushed to `PUT /api/progress` every ~4 seconds while
  watching.
- Opening a video again seeks to the last saved position automatically.
- The library page's **"Continue watching"** row and each card's progress
  sliver (thin bar under the thumbnail) are both driven by the same
  `/api/progress` data.

### Authentication (bonus)
- Minimal email/password sign in and sign up against the backend, with the
  session kept in `localStorage`. This is intentionally demo-grade (plaintext
  password match, no hashing/JWT) — enough to scope bookmarks/progress per
  user, not meant as a production auth system.

---

## 4. Screenshot / recording protection — approach & limitations

**Important, and documented as requested by the assignment:** no website can
truly block the operating system's screenshot or screen-recording pipeline —
browsers deliberately don't expose that capability, on any platform. What's
implemented here is the realistic, layered set of deterrents that a web app
*can* do, combined for defense-in-depth (see `src/components/ScreenProtect.jsx`):

1. **Focus/visibility blur** — the instant the browser tab loses focus or
   visibility (`visibilitychange`, `window.blur`), the video is paused and a
   full-frame blurred overlay covers it. This blocks casual screenshots taken
   by switching to another app mid-capture, and stops the video from playing
   silently in a backgrounded tab.
2. **Best-effort key interception** — listens for `PrintScreen` and common
   screenshot/snip shortcuts (e.g. Cmd+Shift+S). The browser cannot be
   stopped from *taking* the capture, but the app immediately blurs the frame
   and pauses, so the shortcut mostly captures a blurred placeholder instead
   of the lesson content, and the event is flagged in the UI.
3. **Right-click / drag / selection disabled** — `contextmenu` and
   `dragstart` are suppressed on the player, and `user-select: none` is
   applied while watching, so the frame can't be right-click-saved or
   dragged out, and text can't be selected off the overlay.
4. **Persistent watermark** — a low-opacity grid of the signed-in student's
   name and email is rendered over the video at all times. This doesn't
   prevent capture, but it makes any screenshot or recording that does slip
   through traceable back to the account that produced it — the standard
   approach used by real streaming/e-learning platforms (Netflix, Coursera,
   etc.) for the same reason: true prevention isn't possible on the web, so
   the goal shifts to deterrence + attribution.
5. **Native download affordances removed** — `controlsList="nodownload"`
   and `disablePictureInPicture` are set on the `<video>` element to remove
   the browser's own "download"/PiP shortcuts.

If this were shipped as a native mobile app (e.g. Flutter/Android), stronger
options would be available — `FLAG_SECURE` on Android reliably blacklists
that view from screenshots and screen recording, and iOS exposes a
screenshot/`UIScreen.capturedDidChangeNotification` you can react to (though,
notably, even iOS cannot prevent screen recording the way Android's
`FLAG_SECURE` can). Those are noted here rather than implemented, since this
submission targets the web.

---

## 5. API reference

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/signup` | create account `{name, email, password}` |
| POST | `/api/auth/login` | `{email, password}` → user |
| GET | `/api/videos` | list all lessons |
| GET | `/api/videos/:id` | single lesson |
| GET | `/api/bookmarks?userId=&videoId=` | list bookmarks |
| POST | `/api/bookmarks` | `{userId, videoId, timestamp, name}` |
| PUT | `/api/bookmarks/:id` | update `{name?, timestamp?}` |
| DELETE | `/api/bookmarks/:id` | remove a bookmark |
| GET | `/api/progress?userId=` | list watch progress |
| PUT | `/api/progress` | `{userId, videoId, position, duration}` |

Bookmark and progress records are keyed by `userId` + `videoId`, so the data
model directly matches the assignment's example (multiple bookmarks per
video, each independently seekable).

---

## 6. Notes on design

The visual identity ("Marginalia") leans into the idea of a bookmark itself —
the ribbon-tab shape used in the wordmark reappears as the scrub-bar markers
and the bookmark-list icons, so the one interactive metaphor (a paper
bookmark ribbon) carries through logo, player, and list. Palette is a deep
pine/ink background with an amber "ribbon" accent and a muted sage secondary;
type pairs a serif display face (Fraunces) for headings with IBM Plex Sans
for UI text and IBM Plex Mono for timestamps/data.

---

## 7. What's not included

- No automated test suite (out of scope for the assignment timeframe).
- Auth is intentionally minimal/demo-grade (see above) — not production
  security.
- Sample lesson videos are short public-domain clips (not real course
  content), swappable via `backend/db.js`.
