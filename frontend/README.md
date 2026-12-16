# SkillSwap frontend

The React app provides registration and login, a personalized dashboard, profile and skill management, people discovery, reciprocal matches, exchange requests, chat, learning sessions, reviews, notifications, and account settings. Sessions use short-lived access and rotating refresh tokens in HttpOnly cookies. Chat uses authenticated Socket.IO events with periodic refresh as a fallback.

## Run locally

1. Make sure the backend is running and `backend/.env` has a reachable MongoDB URI and a random `JWT_ACCESS_SECRET`.
2. Set `VITE_API_URL` in `frontend/.env` if the API is not at `http://localhost:5000/api`. See `.env.example`.
3. Run `npm run dev` from this folder.

The API sends password-reset links using the SMTP settings in `backend/.env`. Configure those before using the forgot-password form.

## Verify the modules

After signing in, use the dashboard navigation to visit Profile, My skills, Discover, Requests, Chat, Sessions, Reviews, Notifications, and Settings. Matching and exchange scheduling need at least two accounts with complementary skills.

Administrators can use the Admin page after an operator grants their existing account the `admin` role through the backend `admin:promote` command.
