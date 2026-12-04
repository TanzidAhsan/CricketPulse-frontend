# CricketPulse

A responsive cricket scores and statistics dashboard. The React prototype runs with sample data by default, so it can be previewed and deployed to Netlify without a database. An optional Express/MongoDB API is included for persistence.

## Run the prototype

```sh
npm install
npm run dev
```

The demo includes match status filters and scorecards, searchable teams and players, team rankings, season insights, and an admin studio for adding fixtures and editing scores. Demo admin changes are kept in the current page session.

## Deploy the prototype to Netlify

The repository includes `netlify.toml` with the Vite build command, `dist` publish directory, and SPA fallback. Connect the project in Netlify or run `npm run build` and deploy the generated `dist` directory. No environment variables or database are needed for the sample-data prototype.

## Optional MongoDB backend

1. Install the backend dependencies: `cd backend` then `npm install`.
2. Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI` and a long random `ADMIN_API_KEY`.
3. Start the server with `npm run dev`. The API listens on port 4000 by default.
4. Set `VITE_API_URL` in the frontend environment to the backend origin (for local development, set `VITE_API_URL=http://localhost:4000/api`) and configure the backend `CLIENT_ORIGIN` to the frontend origin.

The API defines Users, Matches, Teams, and Players collections. Match reads are public; match create/update routes require the `x-admin-key` header. The admin studio keeps that key in session storage for the current browser session. Use HTTPS and a proper authenticated admin account flow before operating a public production service.

## MongoDB Compass

MongoDB Compass is a desktop database viewer, not a database server. Connect it to the same URI as `MONGODB_URI` (the default local URI is `mongodb://127.0.0.1:27017/cricketpulse`). A local MongoDB server must be installed and running separately, or use a hosted MongoDB connection string.
