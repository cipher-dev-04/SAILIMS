# SAIL Internship Management System - High-Level Design (HLD)

This document describes the high-level system architecture, client-server interaction patterns, storage strategy, and system component boundaries.

## 1. System Architecture

The SAIL Internship Management System is designed around a three-tier web application architecture:

```mermaid
graph TD
    Client[React SPA - Web Frontend]
    Gateway[FastAPI REST API - Gateway/Router]
    Auth[JWT & RBAC Middleware]
    Services[Service layer]
    Repos[Repository Layer]
    DB[(MySQL Database)]
    Storage[Storage Service - Local / AWS S3 abstraction]
    
    Client -->|HTTP REST + Bearer Token| Gateway
    Gateway --> Auth
    Auth --> Services
    Services --> Repos
    Repos --> DB
    Services --> Storage
```

### 1.1 Layers Description
1. **Presentation Tier (React Frontend)**: A component-based single-page application (SPA) bundled with Vite, styled with TailwindCSS, utilizing Axios for API requests, and managing state with React Context API (Auth Context).
2. **Application Tier (FastAPI Backend)**: A modern asynchronous API micro-framework that exposes REST endpoints, parses requests using Pydantic, filters authorization through RBAC middleware, routes business actions to services, and maintains read-write operations via SQLAlchemy session bindings.
3. **Data Tier (MySQL Relational DB & File Storage)**: 
   - A normalized MySQL instance storing roles, users, students, applications, projects, assignments, and audit trails.
   - A storage service module that stores resumes, identity cards, photos, bank cheque copies, and generated certificates.

---

## 2. File Storage Layer Abstraction Design

To ensure the local file storage system can easily transition to AWS S3 later without modifying business logic in routers, the storage layer uses a clean Interface pattern:

```python
from abc import ABC, abstractmethod
from fastapi import UploadFile

class IStorageService(ABC):
    @abstractmethod
    def save_file(self, file: UploadFile, folder: str) -> str:
        """Saves a file to the storage medium and returns the file URI/Path."""
        pass

    @abstractmethod
    def delete_file(self, file_path: str) -> bool:
        """Deletes a file from the storage medium."""
        pass

    @abstractmethod
    def get_file_url(self, file_path: str) -> str:
        """Returns a publicly accessible or signed URL to download the file."""
        pass
```

### 2.1 Implementation Options
- **Local Storage Service (Current)**: Saves uploaded files to folders inside `backend/storage/` (e.g. `resumes/`, `cheques/`, `certificates/`) and serves them statically using FastAPI's `StaticFiles` mounting capability.
- **S3 Storage Service (Future Integration)**: Uses the `boto3` SDK to upload files directly to an AWS S3 bucket, returning standard pre-signed S3 download URLs.

---

## 3. Core Workflows
1. **Registration Verification Workflow**: A student registers -> Backend queries `student_verification` table by email and college -> If matched, profile is created and verified -> Student submits application -> MTI/SDTD Admin verifies documents -> Student moves to interview phase.
2. **Project Evaluation Workflow**: Guide proposes project -> Plant HRD approves -> PEC members review and comment independently -> PEC final list compiled -> Director Personnel reviews and signs off -> MTI/SDTD Admin matches selectees to project.
3. **Attendance & Progress Approval Workflow**: Student marks attendance (system verifies client coordinates against Plant's coordinates) -> Student uploads monthly progress report -> Guide reviews, rates, and signs off -> Plant HRD appends comments and recommends stipend disbursal -> Director signs off -> MTI/SDTD Admin updates payment state.

---

## 4. Key Security Subsystems
- **Password Hashing**: Cryptographic hashing using Passlib with the bcrypt backend.
- **Route Guarding Middleware**: Custom FastAPI dependency injecting user context, validating JWT claims, and matching roles in the database.
- **XSS Protection**: HTML sanitization and standard headers (Helmet equivalents).
- **SQL Injection Prevention**: Prepared statements run implicitly via SQLAlchemy Core compiler.
- **Audit Logging Subsystem**: Custom interceptor logging database changes in JSON format to `audit_logs` table.
