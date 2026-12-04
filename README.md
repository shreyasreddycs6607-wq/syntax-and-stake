# Civic Issue Reporter

Citizens report potholes, broken streetlights and overflowing bins, upvote existing reports and follow each
issue from Reported to Fixed. One officer dashboard handles the rest.

    pip install -r requirements.txt
    uvicorn app.main:app --port 8123     # citizen page /   officer dashboard /officer
    python test_smoke.py                 # end-to-end check (SQLite)

## Features
- **Report** type, severity, location (text and/or GPS) and an optional photo/video (jpg/png/webp/gif/mp4/webm, 8 MB).
- **AI classification**: leave type/severity blank and the text is classified; low confidence flags the issue "needs review".
- **Duplicate detection**: similar open reports of the same type merge into the existing one as an upvote.
- **Upvotes**: one per voter per issue; the list is sorted by votes.
- **Departments and SLA**: each type routes to a department with an SLA clock; overdue issues auto-escalate
  (scheduler every 5 min, plus on each dashboard load). Officers can also escalate manually and reassign (resets SLA).
- **Notifications**: department, reporter and officer events are stored and shown in the dashboard feed.
- **Officer dashboard** (`/officer`): stats, issues sorted by urgency, filters, status/department controls, escalate, notification feed.

## Hackathon extras
- **The Bouncer:** a client-side quiz gate (Groot) before the site, remembered for the browser session. It is a game, not authentication; the officer token still protects the officer routes.
- **Roast My Form:** Civi roasts invalid input on the report form and officer sign-in (empty, too short/long, bad email/phone, bad file type/size).
- The report form has an optional **Contact** (email or 10-digit phone) that only officers can see.

## Deploy on Render
New → Blueprint → pick this repo (uses `render.yaml`). Open the service's Environment tab to read the generated `OFFICER_TOKEN`
(the officer dashboard password). Free tier uses SQLite, so reports and uploads reset on each redeploy or restart;
set `DATABASE_URL` to a Render Postgres for persistence (uploads still need a disk).

## Config
- `OFFICER_TOKEN`: dashboard password sent as `X-Officer-Token` (default `officer-dev`; change it for any real use).
- `DATABASE_URL`: default is local SQLite. Use Postgres with pgvector for production, e.g.
  `postgresql://postgres:postgres@localhost:5432/civic` (the app runs `CREATE EXTENSION vector` itself).
  Run one locally: `docker run -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=civic -p 5432:5432 -d pgvector/pgvector:pg16`.

## Notes
- The front end follows the Stitch design (Tailwind from a CDN plus Google Fonts), so the browser needs internet access to style the pages.
- The AI is local and rule-based (`app/ai.py`), with no API key; swap `classify` and `embed` for an LLM/embedding API for better accuracy.
- Notifications are logged, not sent (`services.notify`); plug in SMS/WhatsApp/email there.

## API
Public: `POST /issues`, `GET /issues`, `GET /issues/{id}`, `POST /issues/{id}/upvote`, `POST /issues/{id}/media`.
Officer (token): `GET /officer/dashboard`, `PATCH /officer/issues/{id}` {status, department_id, note},
`POST /officer/issues/{id}/escalate`.
