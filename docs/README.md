# Naraito GATE OS

Smart GATE CSE Preparation System — Built by Naraito

## Structure

```
naraito-gate-os/
├── frontend/           # Static frontend (open login.html in browser)
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── desktop.html    # Main OS desktop
│   ├── practice.html   # PYQ Explorer
│   ├── resources.html  # Resource Hub
│   ├── mocktest.html   # Exam Simulator
│   ├── progress.html   # Analytics
│   ├── study-planner.html
│   ├── notes.html
│   ├── leaderboard.html
│   ├── css/styles.css
│   ├── js/             # All JS modules
│   └── data/           # JSON datasets
└── backend/            # Node.js + Express API
    └── server.js
```

## Quick Start (Frontend only)
Open `frontend/login.html` in any browser.

## With Backend
```bash
npm install
cp .env.example .env  # Add your MongoDB URI
node backend/server.js
```

## Default Login
- Username: `naraito`  Password: `naraito_admin`
- Username: `demo`     Password: `demo123`
