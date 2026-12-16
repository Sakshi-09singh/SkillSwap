# SkillSwap backend

## Configuration

Use `.env.example` as a reference and configure `backend/.env` with:

- A reachable `MONGODB_URI`.
- A unique, random `JWT_ACCESS_SECRET` (do not use the example placeholder).
- `CLIENT_URL` for the frontend origin.
- `SMTP_HOST`, `SMTP_PORT`, and `SMTP_FROM`, plus `SMTP_USER` and `SMTP_PASS` when your mail server requires authentication.
- `SMTP_SECURE=true` when the SMTP connection uses TLS from the start.

## Run locally

Run `npm run dev` from this folder. The server waits for MongoDB before listening on `PORT` (5000 by default).

## Features and routes

- `POST /api/auth/register` and `POST /api/auth/login` create a short-lived access JWT and rotating refresh token in HttpOnly cookies. Refresh tokens are stored hashed in MongoDB and never returned in API responses.
- `POST /api/auth/refresh` rotates a valid refresh token and issues a new access JWT. Reuse of a rotated token revokes its token family.
- `GET /api/auth/me` returns the signed-in user.
- `POST /api/auth/logout` clears the session cookie.
- `POST /api/auth/forgot-password` sends a one-hour reset link when the email belongs to an account.
- `POST /api/auth/reset-password/:token` accepts a new password and invalidates existing sessions.
- Mutating browser requests are checked against the configured `CLIENT_URL` origin.
- `GET/PATCH /api/profile` edits your bio, location, background, availability, and preferences.
- `POST /api/profile/avatar` stores a JPG, PNG, or WebP profile picture in local `uploads/` storage (5 MB maximum).
- `/api/skills` browses the catalog and adds/removes teaching and learning skills.
- `/api/users` discovers public profiles; `/api/matches` returns rule-based reciprocal matches and compatibility.
- `/api/exchanges` sends, accepts, declines, and cancels exchange requests.
- `/api/sessions` schedules, reschedules, cancels, and completes sessions; upcoming reminders appear in notifications.
- `/api/conversations` and `/api/conversations/:id/messages` provide one-to-one messages and unread counts. Socket.IO sends authenticated real-time message events; the frontend retains periodic refresh as a fallback.
- `/api/reviews` lets participants review completed sessions; `/api/reviews/received` lists reviews for your profile.
- `/api/notifications` lists and marks activity read; `/api/reports` stores reports for moderation. Account notification preferences control which activity notifications are created.
- `/api/admin/*` provides member search/suspension, report moderation, and platform analytics for authenticated administrators.
- `/api/account/change-password` changes credentials; `DELETE /api/account` permanently deletes the account and related records.

Local avatar files are not cloud-backed; use persistent disk storage when deploying this configuration.

To grant administrator access to an existing account from the backend folder, run `npm run admin:promote -- user@example.com`. This operator-only command uses the configured database connection; public registration and profile APIs cannot assign roles.
