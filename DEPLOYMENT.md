# Deployment

## Continuous integration

The GitHub Actions workflow at `.github/workflows/ci.yml` runs for pushes to
`main` or `master` and pull requests targeting those branches. It runs backend
Jest tests and checks the frontend with ESLint and a production build. To enable
the Snyk dependency scans, add a `SNYK_TOKEN` repository secret in GitHub; the
scan is skipped when that secret is not configured.

These checks do not deploy the application. Render and Vercel deployment
configuration is described below.

## Backend on Render

This repository includes a Render Blueprint in `render.yaml`. Create a Blueprint
from the repository and provide these values when prompted:

- `MONGO_URI`: the production MongoDB connection string.
- `JWT_SECRET`: a long, random secret used to sign authentication tokens.
- `FRONTEND_ORIGIN`: the exact production frontend origin, such as
  `https://mern-stack-frontend-tau.vercel.app` (no trailing slash).

The Blueprint uses the `backend` directory, installs from `package-lock.json`,
starts the service with `npm start`, and sets `NODE_ENV=production`. Render
provides `PORT` automatically. Configure AI and Cloudinary credentials in the
Render environment only if those integrations are used.

## Frontend on Vercel

Create a Vercel project with the repository's `frontend` directory as its root.
Use `npm run build` as the build command and `dist` as the output directory.
Set this environment variable for the Production environment:

- `VITE_API_URL`: the Render service URL followed by `/api`, for example
  `/api`. The Vercel rewrite proxies these requests to Render, keeping
  cookie-authenticated API and Socket.IO requests same-origin in the browser.
  Socket.IO uses the Vercel origin and is proxied through `/socket.io`.
  `VITE_API_URL` is set in `frontend/.env.production`.

The `frontend/vercel.json` rewrite lets React Router serve nested routes on
direct navigation and page refresh.

## Authentication and domains

In production, the backend sets its authentication cookie with `Secure` and
`SameSite=None` so credentialed requests can work between Vercel and Render.
The backend CORS allowlist is controlled by `FRONTEND_ORIGIN`; keep it set to
the exact frontend origin.

Some browsers restrict third-party cookies when the frontend and API are on
unrelated domains. For the most reliable cookie behavior, use custom frontend
and API domains under the same registrable domain (for example,
`app.example.com` and `api.example.com`) and update both environment variables.

## Local environment files

Use `backend/.env.example` and `frontend/.env.example` as references for local
development. Never commit real credentials; set production values in the
respective hosting provider's environment settings.
