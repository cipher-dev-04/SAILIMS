# SAIL Internship Management System - Testing Strategy

This document details the strategies and tools used to verify the reliability, security, and performance of the SAIL Internship Management System.

## 1. Automated Testing

### 1.1 Test Suite Framework
- The backend uses **pytest** as the test runner along with **httpx** and **FastAPI TestClient** for simulated HTTP operations.
- Test files reside in `backend/tests/` (e.g. `test_api.py`).

### 1.2 Test Database Override Pattern
To avoid corrupting the production MySQL database, test executions automatically spin up an in-memory or file-based **SQLite** instance and override FastAPI's database session generator:

```python
# Create SQLite engine for testing
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Override get_db dependency
def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db
```

### 1.3 Running Backend Tests
Navigate to the `backend` folder and run the virtual environment test cmd:
```bash
# Activate virtual environment
.\venv\Scripts\activate
# Run test suite
pytest -v
```

---

## 2. Manual Verification Scenarios

### 2.1 Security & RBAC Checks
- Log in as a Student and attempt to fetch `/colleges` (should receive `403 Forbidden`).
- Log in as a Selection Committee member and attempt to edit an interview score via PUT request (should receive `403 Forbidden`). Only Super Admin must be permitted.
- Attempt to register a college with NIRF rank `95` under category `Top 50 NIRF` (should fail with `400 Bad Request`).

### 2.2 Student Verification
- Upload an eligible list with emails `studentA@iit.ac.in` and `studentB@iit.ac.in`.
- Attempt to register a student with email `studentC@iit.ac.in` (should fail eligibility validation).
- Attempt to register a student with email `studentA@iit.ac.in` (should pass eligibility validation).

### 2.3 Geofenced Attendance
- Attempt to check in from latitude/longitude coordinates outside the designated plant geofence radius (e.g., > 100 meters deviation). System must reject check-in and log an warning notice.