# SAIL Internship Management System (SIMS)

<p align="center">
  <img src="https://upload.wikimedia.org/wikipedia/en/thumb/a/a5/Steel_Authority_of_India_Logo.svg/240px-Steel_Authority_of_India_Logo.svg.png" alt="SAIL Logo" width="120"/>
</p>

<p align="center">
  <b>Steel Authority of India Limited — Internship Management System</b><br/>
  A production-ready platform to manage internships from application to certificate generation.
</p>

---

## 🏗️ Tech Stack

| Layer     | Technology                              |
|-----------|-----------------------------------------|
| Frontend  | React 18, Vite, Tailwind CSS            |
| Backend   | FastAPI (Python 3.11+), SQLAlchemy      |
| Database  | MySQL 8.x                               |
| Auth      | JWT (access + refresh tokens), bcrypt   |
| PDF Gen   | ReportLab                               |
| File Store | Local filesystem (configurable)        |

---

## 📁 Project Structure

```
SAILIMS/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── deps.py               # Auth dependencies & RoleChecker
│   │   │   └── v1/
│   │   │       ├── auth.py           # Login, register, token refresh
│   │   │       ├── colleges.py       # College verification
│   │   │       ├── students.py       # Student profile & bank details
│   │   │       ├── applications.py   # Application lifecycle
│   │   │       ├── interviews.py     # Scheduling & scoring
│   │   │       ├── projects.py       # Project proposals
│   │   │       ├── assignments.py    # Internship assignments
│   │   │       ├── attendance.py     # Daily attendance
│   │   │       ├── reports.py        # Monthly progress reports
│   │   │       ├── payments.py       # Stipend payment flow
│   │   │       └── certificates.py  # Certificate generation
│   │   ├── core/
│   │   │   ├── config.py             # Settings (from .env)
│   │   │   ├── database.py           # SQLAlchemy engine & session
│   │   │   └── security.py           # JWT & password hashing
│   │   ├── models/models.py          # 21 SQLAlchemy ORM models
│   │   ├── schemas/schemas.py        # Pydantic request/response schemas
│   │   ├── services/pdf_service.py   # ReportLab PDF generation
│   │   ├── utils/audit.py            # Audit log helper
│   │   ├── db_init.py                # DB seed script (roles, admin user)
│   │   └── main.py                   # FastAPI app entry point
│   ├── sql/
│   │   ├── schema.sql                # Raw SQL schema (21 tables)
│   │   └── seed_data.sql             # Reference/seed data
│   ├── tests/
│   ├── .env                          # Environment variables
│   └── requirements.txt
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Layout.jsx            # Sidebar + topbar shell
    │   │   └── PrivateRoute.jsx      # Auth guard HOC
    │   ├── context/AuthContext.jsx   # Global auth state
    │   ├── pages/
    │   │   ├── LandingPage.jsx       # Public landing page
    │   │   ├── Login.jsx             # Login form
    │   │   ├── RegisterStudent.jsx   # Student registration
    │   │   ├── RegisterCollege.jsx   # College registration
    │   │   ├── RegisterGuide.jsx     # Guide registration
    │   │   ├── RegisterCommittee.jsx # Committee registration
    │   │   ├── Dashboard.jsx         # Role-based unified dashboard
    │   │   └── Unauthorized.jsx      # 403 page
    │   ├── services/api.js           # Axios API service layer
    │   ├── App.jsx                   # Router + routes
    │   └── main.jsx                  # Vite entry point
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    └── package.json
```

---

## 👥 User Roles

| Role                    | Scope                                                     |
|-------------------------|-----------------------------------------------------------|
| **Admin MTI**           | Manages Management-sector applications, offers, payments  |
| **Admin SDTD**          | Manages IT-sector applications, offers, payments          |
| **College Placement Cell** | Registers college, verifies student applications       |
| **Student**             | Applies, accepts offer, marks attendance, submits reports |
| **Project Guide**       | Proposes projects, marks attendance, adds remarks         |
| **Plant/Unit HRD**      | Approves projects, forwards stipend notifications         |
| **Selection Committee** | Conducts interviews, submits scores                       |

---

## 🔄 Application Lifecycle

```
Draft → Submitted → Under Review → Interview Scheduled → Interviewed
→ Selected → Offer Sent → Offer Accepted → Assigned → Completed
```

---

## ⚙️ Setup Instructions

### Prerequisites
- Python 3.11+
- Node.js 18+
- MySQL 8.x running locally

---

### 1. Database Setup

```sql
-- In MySQL CLI or Workbench:
CREATE DATABASE sail_ims CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Then run the schema SQL:
```bash
mysql -u root -p sail_ims < backend/sql/schema.sql
```

---

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate (Windows)
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy .env and configure
# Edit .env with your MySQL credentials

# Seed database (creates roles + default admin users)
python -m app.db_init

# Start the API server
uvicorn app.main:app --reload --port 8000
```

**Default Admin Credentials** (created by `db_init.py`):
| Role       | Email                    | Password      |
|------------|--------------------------|---------------|
| Admin MTI  | `admin.mti@sail.co.in`   | `AdminMTI@123`  |
| Admin SDTD | `admin.sdtd@sail.co.in`  | `AdminSDTD@123` |

📖 **API Docs**: http://localhost:8000/docs

---

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start the dev server
npm run dev
```

🌐 **Frontend**: http://localhost:5173

---

## 🔐 Environment Variables (`backend/.env`)

```env
PROJECT_NAME=SAIL Internship Management System
DATABASE_URL=mysql+pymysql://root:password@localhost:3306/sail_ims
SECRET_KEY=your-very-long-secret-key-here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
REFRESH_TOKEN_EXPIRE_DAYS=7
UPLOAD_DIR=./storage
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
```

---

## 📋 Key API Endpoints

| Method | Endpoint                               | Description                  |
|--------|----------------------------------------|------------------------------|
| POST   | `/api/v1/auth/login`                   | User login (OAuth2 form)     |
| POST   | `/api/v1/auth/register/student`        | Register student             |
| POST   | `/api/v1/auth/register/college`        | Register college             |
| GET    | `/api/v1/applications`                 | List applications (role-filtered) |
| POST   | `/api/v1/applications`                 | Create application draft     |
| POST   | `/api/v1/applications/{id}/submit`     | Submit with documents        |
| POST   | `/api/v1/applications/{id}/offer/generate` | Generate PDF offer letter |
| POST   | `/api/v1/interviews`                   | Schedule interview           |
| POST   | `/api/v1/interviews/{id}/score`        | Submit interview score       |
| POST   | `/api/v1/assignments`                  | Create assignment            |
| POST   | `/api/v1/attendance`                   | Mark daily attendance        |
| POST   | `/api/v1/reports`                      | Submit monthly report        |
| POST   | `/api/v1/payments/{id}/forward`        | HRD forwards stipend         |
| POST   | `/api/v1/certificates`                 | Generate internship certificate |

---

## 📜 License
Internal use only — Steel Authority of India Limited (SAIL)

---

<p align="center">Built for SAIL by the SIMS Development Team</p>
