# Mini Trello App — Backend

## Overview
This is the Express backend for the Mini Trello App. It provides RESTful APIs, real-time updates via Socket.io, authentication (email code & GitHub OAuth), and integrates with Firestore and Nodemailer.

---

## Project Structure

```
backend/
├─ src/
│  ├─ config/           # Firestore, env config
│  ├─ controller/       # Route handlers (auth, board, card, task, github, ...)
│  ├─ middlewares/      # Auth, error handling
│  ├─ routes/           # Express routers (authRoutes, boardRouter, ...)
│  ├─ utils/            # Helper functions (sendEmail, token, socket)
│  └─ server.js         # App entrypoint
├─ package.json
├─ .env                 # Environment variables
└─ README.md            # (this file)
```

---

## How to Run Backend

### 1. Install dependencies
```sh
cd backend
npm install
```

### 2. Configure environment variables
- Copy `.env.example` to `.env` and fill in:
  - `PORT`, `CLIENT_URL`, `JWT_SECRET`, `FIREBASE_*`, `EMAIL_USER`, `EMAIL_PASS`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, etc.

### 3. Start the server
```sh
npm run dev
```
- API: [http://localhost:8000](http://localhost:8000)

---

## Main Features
- JWT authentication (email code, GitHub OAuth)
- Real-time updates with Socket.io
- RESTful API for boards, cards, tasks, invites, GitHub integration
- Firestore as database
- Nodemailer for email verification/invites

---

## API Endpoints

### Authentication
- `POST /auth/request-code` — Send email code
- `POST /auth/verify-code` — Verify code & login
- `GET /auth/github` — Start GitHub OAuth
- `GET /auth/github/callback` — GitHub OAuth callback
- `POST /auth/logout` — Logout

### Board Management
- `POST /boards` — Create board
- `GET /boards` — List boards
- `GET /boards/:id` — Board details
- `PUT /boards/:id` — Update board
- `DELETE /boards/:id` — Delete board
- `POST /boards/:boardId/invite` — Invite member

### Card Management
- `GET /boards/:boardId/cards` — List cards
- `POST /boards/:boardId/cards` — Create card
- `GET /boards/:boardId/cards/:id` — Card details
- `PUT /boards/:boardId/cards/:id` — Update card
- `DELETE /boards/:boardId/cards/:id` — Delete card
- `GET /boards/:boardId/cards/user/:user_id` — Cards by user
- `POST /boards/:boardId/cards/:id/invite/accept` — Accept invite

### Task Management
- `GET /boards/:boardId/cards/:id/tasks` — List tasks
- `POST /boards/:boardId/cards/:id/tasks` — Create task
- `GET /boards/:boardId/cards/:id/tasks/:taskId` — Task details
- `PUT /boards/:boardId/cards/:id/tasks/:taskId` — Update task
- `DELETE /boards/:boardId/cards/:id/tasks/:taskId` — Delete task
- `POST /boards/:boardId/cards/:id/tasks/:taskId/assign` — Assign member
- `GET /boards/:boardId/cards/:id/tasks/:taskId/assign` — List assigned members
- `DELETE /boards/:boardId/cards/:id/tasks/:taskId/assign/:memberId` — Remove assignment

### GitHub Integration
- `GET /repositories/:repositoryId/github-info` — Repo info (branches, PRs, issues, commits)
- `POST /boards/:boardId/cards/:cardId/tasks/:taskId/github-attach` — Attach PR/commit/issue
- `GET /boards/:boardId/cards/:cardId/tasks/:taskId/github-attachments` — List attachments
- `DELETE /boards/:boardId/cards/:cardId/tasks/:taskId/github-attachments/:attachmentId` — Remove attachment

---

## Real-Time Events (Socket.io)
- Join board room: `joinBoard`, `leaveBoard`
- Board/card/task CRUD events auto-broadcast to all users in board room
- Invite notifications via socket or email

---

## Environment Variables Example
```
PORT=8000
CLIENT_URL=http://localhost:5173
JWT_SECRET=your_jwt_secret
FIREBASE_PROJECT_ID=...
FIREBASE_CLIENT_EMAIL=...
FIREBASE_PRIVATE_KEY=...
EMAIL_USER=...
EMAIL_PASS=...
GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
GITHUB_CALLBACK_URL=http://localhost:8000/api/auth/github/callback
```

---

## Screenshots
> 📸 **[TAG:backend-terminal]** — Backend server running
> 📸 **[TAG:api-test]** — API tested with Postman/Insomnia

---

## References
- [Express.js](https://expressjs.com/)
- [Socket.io](https://socket.io/)
- [Firebase Admin](https://firebase.google.com/docs/admin/setup)
- [Nodemailer](https://nodemailer.com/about/)
- [GitHub OAuth](https://docs.github.com/en/developers/apps/building-oauth-apps/authorizing-oauth-apps)

---

## Contact
For any questions, contact the repo owner.
