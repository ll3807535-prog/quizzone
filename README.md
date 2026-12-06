# QuizZone — Solo & Live Classroom Multiplayer

A responsive QuizZone web app featuring both **Solo Practice Mode** and a **Real-Time Live Multiplayer Virtual Classroom** powered by Firebase Realtime Database.

## Features
- **Solo Quiz Mode**: Classic single-player quizzes across 4 categories with configurable timer, streak bonuses, explanations, and local best score tracking.
- **Host a Live Quiz**: Pick a built-in quiz pack or build custom questions, configure question timer, and generate a secure unique **6-digit game code**.
- **Join with Code**: Students validate room codes, enter sanitized unique nicknames, and claim 1 of **24 unique animated cartoon SVG avatars** (atomic Firebase transaction prevents duplicates and enforces the **50-student room limit**).
- **Virtual Classroom Lobby**: 2D/3D-perspective classroom stage with chalkboard code display, `X / 50` capacity counter, waiting animation, and animated student characters seated at desks.
- **Synchronized Live Quiz**: Server-offset-aligned countdown timer, real-time answer progress, post-question answer distribution bar chart, per-question leaderboard updates, and an animated **Top-3 Celebration Podium** with confetti and medals.

## Firebase Realtime Database Setup
1. Create a Firebase project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable **Realtime Database** and deploy or apply the rules in `database.rules.json`.
3. Copy your Web App `firebaseConfig` (must include `apiKey`, `projectId`, and `databaseURL`).
4. Configure it in **any** of these ways:
   - **Render Environment Variables** (recommended for public deployment): set `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_DATABASE_URL`, `FIREBASE_PROJECT_ID`, `FIREBASE_STORAGE_BUCKET`, `FIREBASE_MESSAGING_SENDER_ID`, `FIREBASE_APP_ID` (or `FIREBASE_CONFIG_JSON`).
   - **Static Config**: edit `DEFAULT_FIREBASE_CONFIG` in `js/firebase-config.js`.
   - **In-App Modal**: click **Firebase Setup** in the top navigation bar.
5. In Firebase Console → **Authentication → Settings → Authorized domains**, add your Render domain (e.g. `quizzone.onrender.com`) if you later enable Auth.

## Run Locally
```bash
npm start
```
Open `http://localhost:8080` in multiple browser windows or `http://<your-lan-ip>:8080` on devices on the same Wi-Fi.

## Deploy on Render (via GitHub)
- **Runtime**: Node
- **Build Command**: `npm install --omit=dev`
- **Start Command**: `npm start`
- **Health Check Path**: `/healthz`
- `server.js` automatically binds to `0.0.0.0` on `process.env.PORT`.
