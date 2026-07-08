# SAIL Internship Management System - Folder Structure

The project is structured to enforce modularity, Clean Architecture separation of concerns, and clean React routing.

```
SAILIMS/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── v1/                  # REST Endpoint Handlers (Routers)
│   │   │   │   ├── auth.py          # Student self-registration, user creation, logins
│   │   │   │   ├── colleges.py      # College verification, student lists upload
│   │   │   │   ├── students.py      # Student profile edits, bank credentials
│   │   │   │   ├── applications.py  # Application submissions, documents upload
│   │   │   │   ├── interviews.py    # Interview schedules, grading, recommendations
│   │   │   │   ├── projects.py      # Project creations, plant HRD reviews
│   │   │   │   ├── assignments.py  # Guide matches, dates configure
│   │   │   │   ├── attendance.py   # Lat/Long geofenced check-in, reports
│   │   │   │   ├── reports.py      # Student monthly PDF progress reports
│   │   │   │   ├── payments.py     # Stipend workflow, forwards, disbursements
│   │   │   │   └── certificates.py # Dynamic ReportLab PDF certificates
│   │   │   └── deps.py              # Auth middleware, role-check dependencies
│   │   ├── core/
│   │   │   ├── config.py            # Pydantic global settings, environment load
│   │   │   ├── database.py          # SQLAlchemy connection pools, DB session
│   │   │   └── security.py          # Bcrypt hashing, JWT encoders/decoders
│   │   ├── models/
│   │   │   └── models.py            # SQLAlchemy database entities (Tables)
│   │   ├── schemas/
│   │   │   └── schemas.py           # Pydantic schemas (Data Transfer Objects)
│   │   ├── services/
│   │   │   ├── pdf_service.py       # PDF renderer service (ReportLab templates)
│   │   │   └── storage_service.py   # File Storage Interface & Local/S3 services
│   │   └── utils/
│   │       └── audit.py             # JSON-based audit log intercepts
│   ├── docs/                        # Complete technical design documents
│   ├── sql/
│   │   ├── schema.sql               # Normalized MySQL tables init script
│   │   └── seed_data.sql            # Master roles, plants, units seed script
│   ├── storage/                     # Local storage directory (Development uploads)
│   │   ├── resumes/
│   │   ├── id_proofs/
│   │   ├── photos/
│   │   ├── cheques/
│   │   └── certificates/
│   └── tests/
│       └── test_api.py              # Pytest backend validation suites
│
├── frontend/
│   ├── public/                      # Static browser resources
│   ├── src/
│   │   ├── assets/                  # Images, branding files, default photos
│   │   ├── components/
│   │   │   ├── Layout.jsx           # Global wrapper (Header, Sidebar, Footer, DarkMode)
│   │   │   └── PrivateRoute.jsx     # Route guarding based on JWT role matching
│   │   ├── context/
│   │   │   └── AuthContext.jsx      # Global Authentication State manager
│   │   ├── pages/
│   │   │   ├── admin/               # MTI & SDTD stream admin panels
│   │   │   ├── committee/           # Selection Committee interview score sheets
│   │   │   ├── guide/               # Guide project proposer and intern reviews
│   │   │   ├── hrd/                 # Plant HRD projects and payment forwards
│   │   │   ├── student/             # Student application, bank, attendance tabs
│   │   │   ├── Dashboard.jsx        # Role-based dashboard analytics homepage
│   │   │   ├── LandingPage.jsx      # Clean public overview landing gate
│   │   │   ├── Login.jsx            # Unified login credential interface
│   │   │   ├── RegisterStudent.jsx  # Student-only self-registration form
│   │   │   ├── RegisterCollege.jsx  # College document uploads page
│   │   │   └── Unauthorized.jsx     # 403 Forbidden redirect warning page
│   │   └── services/
│   │       └── api.js               # Centralized Axios instance with JWT interceptors
│   ├── index.html
│   ├── tailwind.config.js
│   └── package.json
```