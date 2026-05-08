# Task Manager — MERN Stack Application

A full-stack, production-quality task manager built with MongoDB, Express.js, React, and Node.js.

## Features

- **Authentication** — JWT access + refresh tokens with rotation, per-device sessions
- **Session Management** — view active sessions, revoke individual or all sessions
- **Task CRUD** — create, read, update, delete tasks with full field support
- **Bulk Operations** — bulk create, delete, and status-change tasks
- **Task Sharing** — share tasks with other users, view shared tasks, revoke access
- **Search & Filter** — full-text search, filter by status/priority/tags/date range, pagination
- **User Profile** — update profile info, upload avatar image
- **Security** — bcrypt, rate limiting, Helmet, CORS, input sanitization

## Tech Stack

| Layer | Library | Version |
|---|---|---|
| Runtime | Node.js | ≥ 20 LTS |
| Backend | Express.js | ^5.0 |
| ODM | Mongoose | ^8.8 |
| Frontend | React | ^19.2 |
| Build | Vite | ^8.0 |
| Router | React Router | ^7.15 |
| Server State | TanStack Query | ^5.100 |
| Forms | React Hook Form | ^7.75 |
| Validation | Zod | ^3.25 |
| Styling | Tailwind CSS | ^4.2 |
| State | Zustand | ^5.0 |
| Auth | jsonwebtoken | ^9.0 |
| Hashing | bcryptjs | ^2.4 |
| Upload | multer | ^2.0 |
| Security | Helmet | ^8.0 |

## Prerequisites

- Node.js ≥ 20.x
- MongoDB ≥ 7.x (local or Atlas)
- npm ≥ 10.x

## Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/<your-handle>/task-manager.git
cd task-manager

# 2. Install backend dependencies
cd server && npm install

# 3. Configure environment variables
cp .env.example .env
# Edit .env with your MongoDB URI, JWT secrets, etc.

# 4. Start the backend (dev mode)
npm run dev

# 5. Install frontend dependencies
cd ../client && npm install

# 6. Start the frontend
npm run dev
```

The backend runs at `http://localhost:5000` and the frontend at `http://localhost:5173`.

## Environment Variables

See `server/.env.example` for all required variables:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/taskmanager

# JWT secrets — use long random strings in production
JWT_ACCESS_SECRET=your_access_secret_here_change_in_production
JWT_REFRESH_SECRET=your_refresh_secret_here_change_in_production
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Frontend origin for CORS
CLIENT_ORIGIN=http://localhost:5173

# Cloudinary — leave empty to use local storage
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# File upload
MAX_FILE_SIZE_MB=5
UPLOAD_DIR=uploads
```

## API Overview

Swagger UI is available at `http://localhost:5000/api/docs`.

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | /api/auth/signup | No | Register a new user |
| POST | /api/auth/login | No | Login, receive tokens |
| POST | /api/auth/refresh | No | Refresh access token |
| POST | /api/auth/logout | Yes | Invalidate refresh token |
| GET | /api/users/me | Yes | Get current user profile |
| PATCH | /api/users/me | Yes | Update profile |
| POST | /api/users/me/avatar | Yes | Upload / replace avatar |
| PATCH | /api/users/me/password | Yes | Change password |
| GET | /api/users/search | Yes | Search users by username/email |
| GET | /api/sessions | Yes | List active sessions |
| DELETE | /api/sessions/:id | Yes | Revoke a specific session |
| DELETE | /api/sessions | Yes | Revoke all sessions |
| GET | /api/tasks | Yes | List tasks (paginated, filtered) |
| POST | /api/tasks | Yes | Create a task |
| GET | /api/tasks/:id | Yes | Get single task |
| PATCH | /api/tasks/:id | Yes | Update task fields |
| DELETE | /api/tasks/:id | Yes | Delete task |
| PATCH | /api/tasks/:id/status | Yes | Change task status |
| POST | /api/tasks/bulk/create | Yes | Bulk create tasks |
| DELETE | /api/tasks/bulk/delete | Yes | Bulk delete tasks |
| PATCH | /api/tasks/bulk/status | Yes | Bulk update task statuses |
| POST | /api/tasks/share | Yes | Share task(s) with user(s) |
| DELETE | /api/tasks/:id/share/:userId | Yes | Revoke share for a user |

## Testing

```bash
# Run all backend tests
cd server && npm test

# Run tests with coverage report
npm run test:coverage

# Run frontend tests
cd client && npm test
```

## Test Results

All 41 backend tests pass with **75.5% statement coverage** (>70% requirement met).

```
Test Suites: 3 passed, 3 total
Tests:       41 passed, 41 total
```

Coverage breakdown:
- Auth endpoints: signup, login, refresh, logout
- Task endpoints: CRUD, status transitions, bulk ops, sharing
- User/Session endpoints: profile, avatar upload, session management

## Assumptions & Design Decisions

- **Refresh tokens** are stored as a subdocument array on the User model. Expected session count per user is low (<20), so embedding avoids an extra collection and join.
- **Token rotation** — every `/auth/refresh` call issues a new refresh token and invalidates the old one. Reuse of a revoked token returns 401.
- **Done-lock rule** is enforced at the service layer (controller level for both single and bulk operations). Once a task is `done`, it cannot be set back to `pending` or `in_progress`.
- **Avatar storage** uses local disk (`/uploads/`) by default. Set `CLOUDINARY_*` env vars to switch to Cloudinary.
- **Search** uses MongoDB `$regex` on title and description. For production scale, a text index is also defined on the Task model.
- **Shared task permissions** — shared users can view and update status only. Only the owner can edit title, description, priority, tags, or delete.
- **Rate limiting** on auth endpoints: 20 requests per 15 minutes per IP (1000 in test mode to allow test runs).
