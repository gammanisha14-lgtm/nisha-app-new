# AI-Powered Data Analytics Advisor Lite

A responsive web application for MBA Entrepreneurship and Innovation built with React, TypeScript, Tailwind CSS, Firebase Authentication (Google Sign-In), and the Gemini API (`@google/genai`).

## Features

1. **Mandatory Google Sign-In (Firebase Authentication)**
   - Protects the dashboard behind Firebase's `onAuthStateChanged` listener.
   - Uses real Google Sign-In (`signInWithPopup`) with user name, avatar, and Sign Out button.
   - No Firestore database is used; uploaded files remain strictly in browser memory.

2. **Dataset Upload & Automatic Profiling (CSV & Excel)**
   - Parses `.csv` via `papaparse` and `.xlsx`/`.xls` via `xlsx`.
   - Displays the first 10 rows, total rows/columns, inferred data types, missing counts & percentages, exact duplicate rows, numeric statistics (min, median, mean, max, IQR outliers), top categorical values, detected data-quality issues, and recommended preprocessing steps.

3. **Real Server-Side Gemini AI Analysis**
   - Calls `gemini-4-hydrogen` securely from `server.ts` (`POST /api/analyze`).
   - Sends only the compact aggregated dataset profile and optional business question (never the entire raw dataset).
   - Generates dataset-specific analytical objectives, candidate target variables (or `null` when none is evident), ranked ML/statistical algorithms (not restricted to a fixed list), advantages/limitations, preprocessing steps, evaluation metrics, statistical techniques, business applications, and a clear disclaimer separating recommendations from experimentally trained model performance.

4. **Downloadable Report**
   - Exports a standalone formatted HTML report with a built-in **Print / Save as PDF** button.

## Environment Variables

Copy `.env.example` to `.env` for local development:

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
```

> Never commit `.env`, API keys, or private CSV/Excel datasets to GitHub.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm start
```

## GitHub & Vercel Deployment Notes

- Recommended GitHub repository name: `ai-powered-data-analytics-advisor-lite`
- If deploying to Vercel or another host:
  1. Set `GEMINI_API_KEY` in the project's Environment Variables panel.
  2. Add your production domain to **Firebase Console → Authentication → Settings → Authorized domains** so Google Sign-In popups succeed on the deployed URL.
  3. Because Gemini calls run through Express (`POST /api/analyze`), ensure your hosting target runs the Node server (`npm start`) or adapts `server.ts` to a serverless API route (e.g., `api/analyze.ts` on Vercel).
