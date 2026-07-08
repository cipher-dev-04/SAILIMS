# SAIL Internship Management System - API Specification

This document provides details on the REST API endpoints, payload models, and role protection rules.

## 1. Global API Standards

- **Base URL**: `/api/v1`
- **Response Content Type**: `application/json`
- **Auth Header**: Bearer token schema:
  `Authorization: Bearer <JWT_ACCESS_TOKEN>`

### 1.1 Standard JSON Formats
#### Success Response Schema:
```json
{
  "status": "success",
  "data": {}
}
```
#### Error Response Schema:
```json
{
  "status": "error",
  "detail": "Detailed explanation of the failure (e.g. Ineligible NIRF ranking)"
}
```

---

## 2. API Endpoints Reference

### 2.1 Authentication & Registration (`/auth`)

#### `POST /auth/register/student`
Self-registration for students.
- **Request Body**:
  ```json
  {
    "email": "student@iitd.ac.in",
    "password": "SecurePassword123",
    "first_name": "Rohan",
    "last_name": "Sharma",
    "college_id": 1,
    "enrollment_no": "2024CS1023",
    "branch": "Computer Science",
    "discipline": "IT",
    "cgpa": 8.75,
    "mobile": "9876543210"
  }
  ```
- **Response (201 Created)**: Returns the created user object.
- **Validation**: Email domain check and matches the uploaded student eligibility sheet.

#### `POST /auth/register/college`
Created by Super Admin to initialize a College Placement Cell.
- **Request Body**:
  ```json
  {
    "name": "IIT Delhi",
    "nirf_rank": 2,
    "category": "IIT",
    "placement_officer_name": "Dr. Dev",
    "placement_officer_email": "placement@iitd.ac.in",
    "password": "OfficerSecretPassword123"
  }
  ```
- **Response (201 Created)**: Returns the college and officer profile details.
- **Validation**: Strict category NIRF ranking eligibility (Top 50 limit).

#### `POST /auth/login`
Unified login for all stakeholders.
- **Request Body (Form URL Encoded)**:
  `username=user@sail.co.in&password=hashed_secret`
- **Response (200 OK)**:
  ```json
  {
    "access_token": "eyJhbGciOi...",
    "refresh_token": "eyJhbGciOi...",
    "token_type": "bearer",
    "role": "Admin MTI"
  }
  ```

#### `POST /auth/refresh`
Obtain a new access token using a refresh token.
- **Request Body**: `{"refresh_token": "eyJhbGciOi..."}`
- **Response (200 OK)**: `{"access_token": "eyJhbGciOi...", "token_type": "bearer"}`

---

### 2.2 College & Placement Cell (`/colleges`)

#### `POST /colleges/documents`
Upload verification files (Approval Letter, Auth Doc) for the college placement cell.
- **Request Headers**: JWT Bearer token (`College Placement Cell` role required).
- **Request Content Type**: `multipart/form-data`
- **Fields**: `approval_letter` (File), `auth_doc` (File).

#### `POST /colleges/students/submit`
Upload list of pre-approved students from the Placement Cell.
- **Request Headers**: JWT Bearer token (`College Placement Cell` role required).
- **Request Body**:
  ```json
  {
    "student_emails": ["student1@iitd.ac.in", "student2@iitd.ac.in"]
  }
  ```
- **Response (200 OK)**: `{"detail": "Successfully submitted 2 eligible student email addresses."}`

#### `PUT /colleges/{id}/verify`
MTI or SDTD Admin approval to verify college.
- **Request Headers**: JWT Bearer token (`Admin MTI` or `Admin SDTD` required).
- **Response (200 OK)**: College record with `is_verified=true`.

---

### 2.3 Applications (`/applications`)

#### `POST /applications`
Student creates a draft application.
- **Request Headers**: JWT Bearer token (`Student` role required).
- **Request Body**: `{"sector": "IT", "statement_of_purpose": "Detailed SOP content..."}`
- **Response (201 Created)**: Draft application status.

#### `POST /applications/{id}/submit`
Student submits application, uploading mandatory files.
- **Request Headers**: JWT Bearer token (`Student` role required).
- **Request Content Type**: `multipart/form-data`
- **Fields**: `resume` (File), `id_proof` (File), `photo` (File).
- **Response (200 OK)**: Application with status updated to `Submitted`.

#### `PUT /applications/{id}/review`
Admin reviews student applications (e.g. schedules interview or rejects).
- **Request Headers**: JWT Bearer token (`Admin MTI` or `Admin SDTD` required).
- **Request Body**: `{"status": "Under Review" / "Rejected"}`

---

### 2.4 Selection & Interviews (`/interviews`)

#### `POST /interviews`
MTI or SDTD Admin schedules an interview.
- **Request Headers**: JWT Bearer token (`Admin MTI` or `Admin SDTD` required).
- **Request Body**:
  ```json
  {
    "application_id": 1,
    "interview_date": "2026-07-15T10:00:00",
    "zoom_link": "https://zoom.us/j/12345678"
  }
  ```

#### `POST /interviews/{id}/score`
Interviewer submits scores.
- **Request Headers**: JWT Bearer token (`Selection Committee` role required).
- **Request Body**:
  ```json
  {
    "score": 8.50,
    "remarks": "Excellent programming knowledge",
    "recommended_status": "Selected"
  }
  ```
- **Validation**: Score range `0.00` to `10.00` strictly checked.

---

### 2.5 Projects (`/projects`)

#### `POST /projects`
Project Guide proposes an internship project.
- **Request Headers**: JWT Bearer token (`Project Guide` required).
- **Request Body**:
  ```json
  {
    "title": "Cloud Migration for SAIL Systems",
    "description": "Porting internal legacy databases to SQL-based cloud instances.",
    "sector": "IT",
    "plant_id": 1,
    "max_interns": 2,
    "skills": ["Python", "SQL", "Cloud Concepts"],
    "deliverables": "Technical migration checklist and documentation"
  }
  ```

#### `PUT /projects/{id}/hrd-approval`
Plant HRD reviews project proposal.
- **Request Headers**: JWT Bearer token (`Plant/Unit HRD` required).
- **Request Body**: `{"approved": true/false, "remarks": "Looks good"}`

---

### 2.6 Assignments (`/assignments`)

#### `POST /assignments`
Admin matches a selected student to an approved project, guide, and unit.
- **Request Headers**: JWT Bearer token (`Admin MTI` or `Admin SDTD` required).
- **Request Body**:
  ```json
  {
    "application_id": 1,
    "project_id": 1,
    "unit_id": 1,
    "start_date": "2026-08-01",
    "end_date": "2026-10-31",
    "stipend_amount": 10000.00
  }
  ```

---

### 2.7 Attendance & Reports (`/attendance`, `/reports`)

#### `POST /attendance/check-in`
Student checks in daily.
- **Request Headers**: JWT Bearer token (`Student` role required).
- **Request Body**:
  ```json
  {
    "latitude": 21.192300,
    "longitude": 81.385600
  }
  ```
- **Validation**: Coordinates validated against the assigned plant location (allowance geofence).

#### `POST /reports/upload`
Student uploads monthly progress report.
- **Request Headers**: JWT Bearer token (`Student` role required).
- **Request Content Type**: `multipart/form-data`
- **Fields**: `report_file` (File), `report_month` ("2026-07"), `report_content` (String).

---

### 2.8 Payments & Certificates (`/payments`, `/certificates`)

#### `PUT /payments/{id}/forward`
Plant HRD forwards payment status.
- **Request Headers**: JWT Bearer token (`Plant/Unit HRD` required).
- **Request Body**: `{"remarks": "Attendance check complete"}`

#### `POST /certificates/generate`
Admin generates completion certificate.
- **Request Headers**: JWT Bearer token (`Admin MTI` or `Admin SDTD` required).
- **Request Body**: `{"assignment_id": 1}`
- **Response (200 OK)**: Returns the generated PDF URL and serial number.
