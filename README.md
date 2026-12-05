# Team Availability Tracker (`task5`)

An interactive, real-time Team Availability Dashboard built with **React** and **Node.js / Express + SQLite**.

## Features
- **Interactive Availability Toggles**: Smooth toggle switches with instant optimistic UI updates and automatic rollback if the server request fails.
- **Database Persistence**: Boolean availability states stored in SQLite (`availability.db`) via REST API (`GET /api/users`, `PATCH /api/users/:id/availability`, `POST /api/users`, `PATCH /api/users/bulk-status`).
- **Creative Dashboard UI**: Live availability progress bar, KPI summary cards, search bar, role/status filters, add-member modal, and bulk "Set All Online / Away" actions.

## Folder Structure
```
team-availability-tracker/
├── backend/
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── package.json
│   ├── public/
│   │   └── index.html
│   └── src/
│       ├── index.js
│       ├── App.css
│       └── App.jsx
└── README.md
```

## How to Run

### 1. Start the Backend
```bash
cd backend
npm install
npm start
```
Runs on `http://localhost:5000`.

### 2. Start the Frontend
```bash
cd frontend
npm install
npm start
```
Runs on `http://localhost:3000`.
