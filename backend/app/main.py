from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.core.config import settings
from app.core.database import Base, engine
from app.api.v1 import (
    auth,
    colleges,
    students,
    applications,
    interviews,
    projects,
    assignments,
    attendance,
    reports,
    payments,
    certificates
)

# Initialize FastAPI app
app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Backend API for managing internships at SAIL plants (IIT/IIM/Top 50 NIRF)",
    version="1.0.0"
)

# CORS Configuration
origins = [
    "http://localhost:5173", # Vite React default
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "*"                      # Allow all for development flexibility
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount local storage folder to allow static file serving (for viewing resumes, cheques, certificates)
if not os.path.exists(settings.UPLOAD_DIR):
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/storage", StaticFiles(directory=settings.UPLOAD_DIR), name="storage")

# Include Routers
app.include_router(auth.router, prefix="/api/v1/auth", tags=["Authentication"])
app.include_router(colleges.router, prefix="/api/v1/colleges", tags=["Colleges & Placement Cells"])
app.include_router(students.router, prefix="/api/v1/students", tags=["Student Profile Management"])
app.include_router(applications.router, prefix="/api/v1/applications", tags=["Application & Document Management"])
app.include_router(interviews.router, prefix="/api/v1/interviews", tags=["Selection & Interviews"])
app.include_router(projects.router, prefix="/api/v1/projects", tags=["Project Proposals"])
app.include_router(assignments.router, prefix="/api/v1/assignments", tags=["Internship Assignments"])
app.include_router(attendance.router, prefix="/api/v1/attendance", tags=["Attendance logs"])
app.include_router(reports.router, prefix="/api/v1/reports", tags=["Monthly Progress Reports"])
app.include_router(payments.router, prefix="/api/v1/payments", tags=["Stipend Payments"])
app.include_router(certificates.router, prefix="/api/v1/certificates", tags=["Certificates Generation"])

@app.get("/")
def read_root():
    return {
        "message": f"Welcome to the {settings.PROJECT_NAME} API Service.",
        "version": "1.0.0",
        "documentation": "/docs"
    }

@app.on_event("startup")
def startup_event():
    # Make sure database tables are created on startup if they don't exist
    Base.metadata.create_all(bind=engine)
    print("Database tables validated/created on startup.")
