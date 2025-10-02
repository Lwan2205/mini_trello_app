# Mini Trello App (Real-Time Board Management Tool)

## Overview

Mini Trello App is a real-time collaborative board and card management tool for teams. It allows users to create boards, manage cards and tasks, assign members, and track progress with live updates using WebSocket technology. The app supports GitHub OAuth, email code authentication, drag-and-drop task management, and a responsive UI.

---

## Project Structure

```
src/
├─ api/                # Axios client and API helpers
│  └─ client.js
├─ context/            # React context (Auth, etc.)
│  └─ AuthContext.jsx
├─ routes/             # App routes
│  └─ AppRoutes.jsx
├─ components/         # Reusable UI components
│  ├─ Brand.jsx
│  ├─ Topbar.jsx
│  ├─ Page.jsx
│  ├─ InviteDialog.jsx
│  ├─ Column.jsx
│  └─ CardItem.jsx
├─ features/
│  └─ github/
│     └─ GitHubAttach.jsx
├─ pages/              # Main pages/views
│  ├─ HomePage.jsx
│  ├─ AuthPage.jsx
│  ├─ BoardsPage.jsx
│  ├─ BoardPage.jsx
│  ├─ CardTasksPage.jsx
│  └─ SuccessPage.jsx
├─ App.jsx             # App entry, layout, context provider
├─ main.jsx            # ReactDOM render
```

- **Backend:**
  - `backend/` (Express, Firestore, Socket.io, Nodemailer, GitHub OAuth)
  - See `/backend/README.md` for backend setup and API details.

---

## How to Run

### 1. Clone the repository
```sh
git clone <your-repo-url>
cd Mini_Trello_App
```

### 2. Install dependencies
```sh
cd backend
npm install
cd ../trello-frontend
npm install
```

### 3. Configure environment variables
- Copy `.env.example` to `.env` in both `backend/` and `trello-frontend/` and fill in required values (API URLs, Firebase, GitHub OAuth, email credentials, etc).

### 4. Start the backend
```sh
cd backend
npm run dev
```

### 5. Start the frontend
```sh
cd ../trello-frontend
npm run dev
```

- Frontend: [http://localhost:5173](http://localhost:5173)
- Backend: [http://localhost:8000](http://localhost:8000)

---

## Features

- **Authentication:**
  - Email code login (no password)
  - GitHub OAuth login
- **Boards & Cards:**
  - Create, update, delete boards
  - Invite members to boards (email or socket notification)
  - Create, update, delete cards in boards
- **Tasks:**
  - Add, update, delete tasks in cards
  - Assign members to tasks
  - Drag-and-drop tasks between columns (statuses)
  - Real-time updates for all users (Socket.io)
- **GitHub Integration:**
  - Attach PRs, issues, commits to tasks
  - View repository info (branches, PRs, issues, commits)
- **User Management:**
  - View/edit user profile
  - List users, manage account settings
- **Responsive UI:**
  - Mobile-friendly, modern design (Tailwind CSS)
  - Animations, transitions, interactive elements

---

## API Endpoints

- See `/backend/README.md` for full API documentation and request/response examples.
- Main endpoints:
  - `/auth/signup`, `/auth/signin`, `/auth/github`, `/auth/github/callback`
  - `/boards`, `/boards/:id`, `/boards/:id/invite`
  - `/boards/:boardId/cards`, `/boards/:boardId/cards/:id`
  - `/boards/:boardId/cards/:id/tasks`, `/boards/:boardId/cards/:id/tasks/:taskId`
  - `/repositories/:repositoryId/github-info`

---


## Screenshots

### Dashboard with boards and cards
![Dashboard](./trello-frontend/screenshot/dashboard.png)

### Card detail with task lists, drag-and-drop
![Card Details](./trello-frontend/screenshot/card-details.png)

### GitHub integration in task detail
![GitHub Attach](./trello-frontend/screenshot/github-attach.png)

### Email/GitHub login UI
![Auth](./trello-frontend/screenshot/auth.png)


### Invite member dialog
![Invite](./trello-frontend/screenshot/invite.png)

### Member invited successfully
![Invited](./trello-frontend/screenshot/invited.png)

### Email OTP sent
![Mail OTP](./trello-frontend/screenshot/mailotp.png)

### Enter OTP screen
![OTP](./trello-frontend/screenshot/otp.png)

---

## References
- [Trello](https://trello.com/)
- [GitHub REST API Docs](https://docs.github.com/en/rest/quickstart?apiVersion=2022-11-28)
- [Figma Demo Template](https://www.figma.com/file/KIB4yLY4Q2YIIl3VgNFll8/Coding-Challenge-5?type=design&t=2wdZ8Xwmklb9uWtX-6)

