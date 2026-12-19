# DevTrack

DevTrack is a MERN (MongoDB, Express, React, Node.js) workspace for tracking software projects, tasks, deployments and the people who work on them.

- **Live app:** https://dev-track-gamma-weld.vercel.app
- **API:** https://devtrack-igy5.onrender.com (health check: `/api/health`

## Features

- **Accounts:** register and log in with JWT authentication. Every record belongs to its owner, and users never see each other's data.
- **Dashboard:**
  - project, task and deployment statistics
  - task overview by status
  - deployment success rate
  - recent tasks with their assignees
  - an activity feed
- **Projects:** create, edit, delete, search and filter.
- **My Tasks:**
  - CRUD, with inline status changes and due-date tracking (overdue, today, upcoming)
  - filters by project, member, status and priority
  - **Redundant Task Status Update Prevention:** Prevents unnecessary API requests and duplicate activity log entries when a user selects the task's current status again. Task updates and activity logs are created only when the status actually changes.
- **Smart task assignment:**
  - tasks are assigned to members of the project's team using a searchable dropdown that shows the member's avatar and project role
  - the server rejects any assignee who is not on that project's team
  - reassigning or unassigning a task is recorded in the activity feed
- **Deployments:** track versions per environment (Development, Staging, Production) and their status.
- **Team members:** workspace people records, with role, department, skills and status. These records do not have their own logins.
- **Project teams:**
  - each project has its own team, with project roles and a single project manager
  - each member's workload (pending, in-progress and completed tasks) is counted from the real task records
- **Responsive UI:** dark theme for desktop, tablet and mobile.

## Tech stack

| Part     | Stack                                                         |
| -------- | ------------------------------------------------------------- |
| Frontend | React 19, Vite, React Router 7, Axios, Lucide icons           |
| Backend  | Node.js 20+, Express 5, Mongoose 9, JWT, bcrypt, Helmet, CORS |
| Database | MongoDB Atlas                                                 |
| Hosting  | Vercel (frontend), Render (backend)                           |

## Project structure

```
DevTrack/
├── backend/            Express REST API
│   └── src/
│       ├── config/       env + database connection
│       ├── controllers/  route handlers
│       ├── middleware/   auth, validation, errors
│       ├── models/       Mongoose schemas
│       ├── routes/       /api/* routers
│       ├── validators/   request validation
│       └── seed/         optional demo data
└── frontend/           React + Vite single-page app
    └── src/
        ├── auth/         login/register + auth context
        ├── pages/        auth pages
        ├── services/     Axios API client
        └── App.jsx       workspace pages and components
```

## Running locally

Prerequisites: Node.js 20 or later, and a MongoDB Atlas cluster (the free tier works).

```bash
# 1. Backend
cd backend
cp .env.example .env      # then fill in MONGO_URI and JWT_SECRET
npm install
npm run dev               # http://localhost:5000

# 2. Frontend (in a second terminal)
cd frontend
npm install
npm run dev               # http://localhost:5173
```

In development the Vite dev server forwards `/api` to `http://localhost:5000`, so the frontend needs no environment variables.

To create a secure `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Optional demo data: set `SEED_DEMO_EMAIL` and `SEED_DEMO_PASSWORD` in `backend/.env`, then run `npm run seed`.

## Environment variables

### Backend (`backend/.env` locally, Render dashboard in production)

| Variable           | Required          | Description                                                      |
| ------------------ | ----------------- | ---------------------------------------------------------------- |
| `MONGO_URI`      | yes               | Atlas connection string, with `/devtrack` as the database name |
| `JWT_SECRET`     | yes               | At least 32 random characters                                    |
| `JWT_EXPIRES_IN` | no                | Token lifetime (default `7d`)                                  |
| `CLIENT_URL`     | yes in production | Allowed frontend origin(s), comma-separated, no trailing slash   |
| `NODE_ENV`       | yes in production | `production` hides error details and enables proxy trust       |
| `PORT`           | no                | Set automatically by Render (default `5000` locally)           |

### Frontend (Vercel dashboard)

| Variable         | Required          | Description                                                                  |
| ---------------- | ----------------- | ---------------------------------------------------------------------------- |
| `VITE_API_URL` | yes in production | Backend address without `/api`, e.g. `https://devtrack-api.onrender.com` |

`.env` files are git-ignored. Only the `.env.example` templates are committed.

## Deployment

### 1. MongoDB Atlas

- In **Database Access**, create a user with read/write access to the `devtrack` database.
- In **Network Access**, allow `0.0.0.0/0`. Render's free tier has no fixed outbound IP, and access is still protected by the database user and password.

### 2. Backend on Render (Web Service)

| Setting           | Value           |
| ----------------- | --------------- |
| Root Directory    | `backend`     |
| Runtime           | Node            |
| Build Command     | `npm install` |
| Start Command     | `npm start`   |
| Health Check Path | `/api/health` |

Add the backend environment variables listed above, with `NODE_ENV=production` and `CLIENT_URL=https://<your-app>.vercel.app`.

### 3. Frontend on Vercel

| Setting          | Value             |
| ---------------- | ----------------- |
| Root Directory   | `frontend`      |
| Framework Preset | Vite              |
| Build Command    | `npm run build` |
| Output Directory | `dist`          |

Add `VITE_API_URL=https://<your-api>.onrender.com`, then redeploy whenever it changes, because Vite reads it at build time. `frontend/vercel.json` sends every route to `index.html`, so refreshing a deep link such as `/tasks` works.

### 4. Final check

1. Open `https://<your-api>.onrender.com/api/health`. It should return `{"status":"ok","db":"connected",...}`.
2. Open the Vercel URL, register an account, and create a project, a team member and a task.
3. If the browser reports a CORS error, make sure `CLIENT_URL` on Render exactly matches the Vercel URL (`https://`, no trailing slash).

Render's free tier sleeps after 15 minutes of inactivity, so the first request afterwards can take about 30–60 seconds.

## API overview

All routes except `/api/health` and `/api/auth/register|login` need an `Authorization: Bearer <token>` header.

| Resource      | Endpoints                                                                                                                                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Auth          | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`                                                                                                                                              |
| Projects      | `GET/POST /api/projects`, `GET/PUT/DELETE /api/projects/:id`                                                                                                                                                         |
| Tasks         | `GET/POST /api/tasks`, `GET/PUT/DELETE /api/tasks/:id`, `PATCH /api/tasks/:id/status`                                                                                                                              |
| Deployments   | `GET/POST /api/deployments`, `GET/PUT/DELETE /api/deployments/:id`                                                                                                                                                   |
| Team members  | `GET/POST /api/team-members`, `GET/PUT/DELETE /api/team-members/:id`                                                                                                                                                 |
| Project teams | `GET /api/project-teams`, `GET /api/project-teams/workload`, `GET /api/project-teams/:projectId`, `POST /:projectId/members`, `PATCH/DELETE /:projectId/members/:memberId`, `PUT/DELETE /:projectId/manager` |
| Dashboard     | `GET /api/dashboard/stats`                                                                                                                                                                                             |
| Activity      | `GET /api/activities`                                                                                                                                                                                                  |


## AI-Assisted Development Experience (Code0)

I used the Code0 VS Code extension to review and understand the DevTrack application.

### Activities Performed

1. **Architecture Analysis:** Reviewed the overall MERN architecture, frontend, backend, database and API communication.
2. **Backend API Analysis:** Reviewed REST API endpoints, HTTP methods, controllers, CRUD operations and ownership checks.
3. **Authentication & Authorization Review:** Reviewed registration, login, password hashing, JWT authentication, protected routes and logout.
4. **MongoDB Models Review:** Examined Mongoose models, relationships, references, validation rules, indexes and deletion handling.
5. **Testing & Bug Review:** Reviewed existing testing infrastructure, API validation, error handling and important application workflows.

### How Code0 Helped

Code0 helped me explore the existing codebase, understand implementation details and identify areas requiring further testing.

I reviewed the generated findings to improve my understanding of the application.


## Testing

- The source code was reviewed for API validation, authentication, authorization and error handling using Code0.
- No automated test suite is currently configured in the repository.
- Manual testing of the major application workflows is still required.
- **Task Status Update Validation:** Verified that selecting the same status does not trigger an unnecessary API request or create a duplicate activity log entry. Confirmed that changing the status to a different value works correctly.

## Known Limitations

- Automated tests are not currently included.
- Email verification and password reset functionality are not implemented.
- Logout clears the authentication token on the client side; server-side token revocation is not implemented.
- Render's free tier may introduce a delay when the backend wakes up after inactivity.



## Screenshots

### Dashboard

![DevTrack Dashboard](./screenshot/dashboard.png)
