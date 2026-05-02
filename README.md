# Timetable Automation System

A full-stack MERN application for intelligent academic timetable generation.

## Tech Stack
- **Backend**: Node.js + Express.js + MongoDB (Mongoose)
- **Frontend**: React + Tailwind CSS + Vite
- **Algorithm**: Constraint-based backtracking with heuristic optimization

## Quick Start

### Prerequisites
- Node.js >= 18
- MongoDB (local or Atlas URI)

### Backend Setup
```bash
cd server
npm install
cp .env.example .env   # fill in your MONGO_URI and JWT_SECRET
npm run dev
```

### Frontend Setup
```bash
cd client
npm install
npm run dev
```

### Default Admin Credentials
- Email: `admin@timetable.com`
- Password: `admin123`

## Folder Structure
```
Timetable/
├── server/          # Express API + scheduling engine
│   ├── models/
│   ├── routes/
│   ├── controllers/
│   ├── services/    # scheduling algorithm
│   └── middleware/
└── client/          # React SPA
    └── src/
        ├── pages/
        ├── components/
        ├── hooks/
        └── api/
```

## API Endpoints
| Method | Route | Description |
|--------|-------|-------------|
| POST | /api/auth/login | Admin login |
| GET/POST | /api/faculty | List / create faculty |
| PUT/DELETE | /api/faculty/:id | Update / delete faculty |
| GET/POST | /api/subjects | List / create subjects |
| GET/POST | /api/classes | List / create classes |
| POST | /api/timetable/generate | Run scheduling algorithm |
| GET | /api/timetable/:classId | Get class timetable |
| GET | /api/timetable/faculty/:facultyId | Get faculty timetable |
| GET | /api/dashboard/stats | Dashboard overview |
