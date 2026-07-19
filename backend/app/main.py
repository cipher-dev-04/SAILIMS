from fastapi import FastAPI, Request, Response
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp, Receive, Scope, Send
from sqlalchemy.exc import SQLAlchemyError
import os
import logging
logger = logging.getLogger("uvicorn.error")
import json
from app.core.rate_limit import rate_limiter
from app.core.security import decode_token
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
    "http://127.0.0.1:3000"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Rate Limiting Middleware ────────────────────────────────────────────────
def add_cors_headers(request: Request, response: Response) -> Response:
    origin = request.headers.get("Origin")
    if origin:
        response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Access-Control-Allow-Credentials"] = "true"
        req_headers = request.headers.get("Access-Control-Request-Headers")
        if req_headers:
            response.headers["Access-Control-Allow-Headers"] = req_headers
        else:
            response.headers["Access-Control-Allow-Headers"] = "*"
        req_method = request.headers.get("Access-Control-Request-Method")
        if req_method:
            response.headers["Access-Control-Allow-Methods"] = req_method
        else:
            response.headers["Access-Control-Allow-Methods"] = "*"
    else:
        response.headers["Access-Control-Allow-Origin"] = "*"
        response.headers["Access-Control-Allow-Headers"] = "*"
        response.headers["Access-Control-Allow-Methods"] = "*"
    return response

class RateLimitMiddleware:
    def __init__(self, app: ASGIApp):
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        request = Request(scope, receive=receive)

        # Skip OPTIONS preflight requests entirely
        if request.method == "OPTIONS":
            await self.app(scope, receive, send)
            return

        path = request.url.path
        if not path.startswith("/api/"):
            await self.app(scope, receive, send)
            return

        if os.environ.get("TESTING") == "True":
            await self.app(scope, receive, send)
            return

        client_ip = request.client.host if request.client else "127.0.0.1"

        # 1. Registration routes (strict auth limits)
        if "/auth/register" in path:
            retry_after, _ = rate_limiter.check_auth_limit(
                ip=client_ip,
                email=None,
                ip_window=settings.AUTH_IP_WINDOW,
                ip_max=settings.AUTH_IP_MAX_REQUESTS,
                base_backoff=settings.AUTH_BASE_BACKOFF,
                max_backoff=settings.AUTH_MAX_BACKOFF
            )
            if retry_after > 0:
                response = Response(
                    content=json.dumps({"detail": f"Too many registration attempts. Please try again in {retry_after} seconds."}),
                    status_code=429,
                    media_type="application/json",
                    headers={"Retry-After": str(retry_after)}
                )
                response = add_cors_headers(request, response)
                await response(scope, receive, send)
                return
            await self.app(scope, receive, send)
            return

        # 2. Login route checked in route endpoint
        if path.endswith("/auth/login"):
            await self.app(scope, receive, send)
            return

        # 3. Check for authenticated user token
        auth_header = request.headers.get("Authorization")
        user_id = None
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]
            try:
                payload = decode_token(token)
                if payload and payload.get("type") == "access":
                    user_id = payload.get("sub")
            except Exception:
                pass

        if user_id:
            # Loose limit for authenticated users
            retry_after = rate_limiter.check_authed_limit(
                user_id=f"user:{user_id}",
                window=settings.AUTHED_WINDOW,
                max_requests=settings.AUTHED_MAX_REQUESTS
            )
            if retry_after > 0:
                response = Response(
                    content=json.dumps({"detail": f"Rate limit exceeded. Please try again in {retry_after} seconds."}),
                    status_code=429,
                    media_type="application/json",
                    headers={"Retry-After": str(retry_after)}
                )
                response = add_cors_headers(request, response)
                await response(scope, receive, send)
                return
        else:
            # Moderate limit for public endpoints or unauthenticated requests
            retry_after = rate_limiter.check_public_limit(
                ip=client_ip,
                window=settings.PUBLIC_WINDOW,
                max_requests=settings.PUBLIC_MAX_REQUESTS
            )
            if retry_after > 0:
                response = Response(
                    content=json.dumps({"detail": f"Rate limit exceeded. Please try again in {retry_after} seconds."}),
                    status_code=429,
                    media_type="application/json",
                    headers={"Retry-After": str(retry_after)}
                )
                response = add_cors_headers(request, response)
                await response(scope, receive, send)
                return

        await self.app(scope, receive, send)

app.add_middleware(RateLimitMiddleware)

from starlette.exceptions import HTTPException as StarletteHTTPException

@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    if exc.status_code == 403 and "Access denied. Your internship application has not yet been approved." in str(exc.detail):
        response = JSONResponse(
            status_code=403,
            content={"message": "Access denied. Your internship application has not yet been approved."}
        )
    else:
        response = JSONResponse(
            status_code=exc.status_code,
            content={"detail": exc.detail}
        )
    return add_cors_headers(request, response)

@app.exception_handler(SQLAlchemyError)
async def sqlalchemy_exception_handler(request: Request, exc: SQLAlchemyError):
    logger.exception(f"Database error occurred on path {request.url.path}: {exc}")
    response = JSONResponse(
        status_code=500,
        content={"detail": "A database error occurred while processing your request. All details have been logged."}
    )
    return add_cors_headers(request, response)

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.exception(f"Unhandled runtime error on path {request.url.path}: {exc}")
    response = JSONResponse(
        status_code=500,
        content={"detail": "An internal server error occurred. All details have been logged."}
    )
    return add_cors_headers(request, response)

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
    
    # Simple self-healing migrations for new columns
    from sqlalchemy import text
    from app.core.database import SessionLocal
    db = SessionLocal()
    try:
        # Check and add project_type column
        try:
            db.execute(text("SELECT project_type FROM projects LIMIT 1"))
        except Exception:
            db.execute(text("ALTER TABLE projects ADD COLUMN project_type VARCHAR(50) NULL"))
            db.commit()
            print("Migration: Added project_type column to projects table.")
            
        # Check and add tech_stack column
        try:
            db.execute(text("SELECT tech_stack FROM projects LIMIT 1"))
        except Exception:
            db.execute(text("ALTER TABLE projects ADD COLUMN tech_stack VARCHAR(500) NULL"))
            db.commit()
            print("Migration: Added tech_stack column to projects table.")
    except Exception as e:
        print("Migration error:", e)
    finally:
        db.close()

    print("Database tables validated/created on startup.")
