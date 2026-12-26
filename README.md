# TaskFlow — Task & Productivity Manager

A realistic full-stack task manager built with **React + Vite**, **Node.js + Express**, and **MongoDB + Mongoose**.

## Features

- Account registration and login using hashed passwords and JWT authentication
- User-specific tasks (users can only access their own tasks)
- Create, edit, complete/reopen, and delete tasks
- Priority levels: Low, Medium, High
- Status, category, due date, and optional task description
- Search, status filtering, priority filtering, and sorting
- Dashboard counts for total, pending, completed, and overdue tasks
- Client-side and server-side validation
- Centralized API error handling and friendly error messages
- Responsive layout for desktop, tablet, and mobile
- Demo data is not hard-coded: create an account and add your own tasks

## Technology

| Layer | Technology |
|---|---|
| Frontend | React, Vite, React Router, Axios |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Authentication | bcryptjs, JSON Web Tokens |

## Requirements

- Node.js 18 or newer
- npm
- MongoDB running locally, or a MongoDB Atlas connection string

## Setup

### 1. Configure the backend

Open a terminal in this project folder:

```bash
cd server
copy .env.example .env
```

On macOS/Linux, use `cp .env.example .env` instead of `copy`.

Edit `server/.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/taskflow
JWT_SECRET=replace_this_with_a_long_random_secret
CLIENT_URL=http://localhost:5173
```

For MongoDB Atlas, replace `MONGO_URI` with your Atlas connection string. Keep `.env` private; never commit it.

### 2. Install dependencies

From the project root:

```bash
npm install
npm install --prefix server
npm install --prefix client
```

### 3. Run the application

Make sure MongoDB is running, then from the project root:

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:5000/api
- Health check: http://localhost:5000/api/health

You can also run the server and client in separate terminals using `npm run server` and `npm run client`.

## API overview

All task endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Sign in |
| GET | `/api/tasks` | List current user's tasks |
| POST | `/api/tasks` | Create task |
| GET | `/api/tasks/:id` | Get one task |
| PUT | `/api/tasks/:id` | Update task |
| PATCH | `/api/tasks/:id/complete` | Toggle completion |
| DELETE | `/api/tasks/:id` | Delete task |
| GET | `/api/tasks/stats/summary` | Dashboard statistics |

## Suggested project demonstration

1. Register a new account.
2. Add a task such as "Submit DBMS assignment", choose High priority, category College, and a due date.
3. Add a personal task and a work/learning task.
4. Search for a task and filter by priority or status.
5. Mark a task complete, then reopen it.
6. Edit a task and delete another.
7. Sign out and register a second account to demonstrate that tasks are private to each user.

## Notes

- The backend validates all task fields; the frontend also checks required fields for a better user experience.
- Passwords are hashed with bcrypt before being stored.
- JWT secrets and database credentials belong in `server/.env`, not in source code.
- This is a learning/project starter. Before public production deployment, add rate limiting, email verification, password reset, HTTPS, security monitoring, and automated tests.
