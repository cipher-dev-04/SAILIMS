# BRAIN.md

# SAIL Internship Management System
**Master Project Brain**

Version: 1.0

---

# 1. Project Vision

The Internship Management System is an enterprise web application developed for Steel Authority of India Limited (SAIL) to digitize and automate the complete internship lifecycle for students from eligible institutes.

The system manages:

- Student onboarding
- College verification
- Interview process
- Project creation
- Project approval
- Student assignment
- Attendance
- Progress reports
- Payment notification
- Internship certificate generation

The application should be modular, scalable, secure and production-ready.

---

# 2. Technology Stack

Frontend
- React
- Vite
- React Router
- Axios
- Tailwind CSS

Backend
- FastAPI
- SQLAlchemy
- Alembic
- Pydantic

Database
- MySQL

Authentication
- JWT
- Refresh Token
- Role Based Access Control

Storage
- Local Storage
- Future AWS S3 Support

---

# 3. User Roles

1. Super Admin
2. Admin MTI
3. Admin SDTD
4. College Placement Cell
5. Student
6. Plant HRD
7. Project Guide
8. Selection Committee
9. Director Personnel
10. Project Evaluation Committee

---

# 4. Authentication Rules

Only Student can register.

Every other role is created by Super Admin.

Common Login Page

Student Registration Page

Forgot Password handled by Super Admin.

---

# 5. Website Modules

Authentication

Role Management

College Management

Student Management

Application Management

Interview Management

Project Management

Project Approval

Assignment Management

Attendance

Activity Log

Monthly Reports

Guide Remarks

HRD Remarks

Payment

Certificate

Notifications

Dashboard

Analytics

Audit Logs

Settings

---

# 6. Complete Workflow

Super Admin

↓

Create Colleges

↓

Create Login Credentials

↓

College Placement Cell Login

↓

Upload Student List

↓

Student Registration

↓

Student Verification

↓

Application Form

↓

Application Review

↓

Interview Scheduling

↓

Selection Committee Evaluation

↓

Admin Approval

↓

Offer Letter

↓

Student Acceptance

↓

Guide Creates Project

↓

Plant HRD Review

↓

Project Evaluation Committee

↓

Director Personnel Approval

↓

Admin MTI / Admin SDTD

↓

Student Assignment

↓

Attendance

↓

Activity Logs

↓

Monthly Reports

↓

Guide Remarks

↓

HRD Remarks

↓

Completion

↓

Payment Notification

↓

Certificate Generation

---

# 7. Role Responsibilities

## Super Admin

Manage entire system.

Can access every database.

Create every login except student.

Manage permissions.

Reset passwords.

Manage colleges.

Manage users.

View analytics.

Manage payments.

Manage certificates.

---

## Admin MTI

Management Students

Management Colleges

Management Projects

Management Reports

Management Payments

---

## Admin SDTD

Technical Students

Technical Colleges

Technical Projects

Technical Reports

Technical Payments

---

## College Placement Cell

Login

Upload approved student list

Upload approval letter

Track applications

---

## Student

Register

Apply

Upload documents

Accept offer

View assignments

Attendance

Monthly Reports

Bank Details

Certificate

---

## Plant HRD

Approve guide projects

Assign guide

View attendance

HR remarks

Recommend completion

---

## Guide

Create project

Required Skills

Student Capacity

Progress review

Guide remarks

Final evaluation

---

## Selection Committee

Interview

Score (0–10)

Remarks

Recommendation

---

## Project Evaluation Committee

Review projects

Approve

Reject

Comment

Generate Final Project List

Forward Director Personnel

---

## Director Personnel

Approve Projects

Reject Projects

Forward Approved Projects

Monitor Internship Progress

---

# 8. Website Pages

Landing Page

Student Registration

Login

Forgot Password

Dashboard

Profile

Applications

Projects

Assignments

Attendance

Reports

Payments

Certificates

Notifications

Settings

Admin Dashboard

Guide Dashboard

HR Dashboard

Committee Dashboard

Director Dashboard

Super Admin Dashboard

---

# 9. Folder Structure

frontend/

src/

pages/

components/

layouts/

routes/

services/

hooks/

context/

assets/

backend/

app/

api/

models/

schemas/

repositories/

services/

middleware/

core/

utils/

auth/

db/

main.py

---

# 10. Development Roadmap

Phase 1

Project Setup

Phase 2

Authentication

Phase 3

RBAC

Phase 4

College Module

Phase 5

Student Module

Phase 6

Application Module

Phase 7

Interview Module

Phase 8

Project Module

Phase 9

Project Approval

Phase 10

Assignment Module

Phase 11

Attendance

Phase 12

Reports

Phase 13

Payments

Phase 14

Certificates

Phase 15

Notifications

Phase 16

Testing

Phase 17

Deployment

---

# 11. Coding Standards

Use Clean Architecture.

Repository Pattern.

Service Layer.

Dependency Injection.

RESTful APIs.

Consistent response format.

Proper logging.

Exception handling.

Validation.

Reusable React components.

Environment variables.

Modular code.

---

# 12. UI Guidelines

Responsive.

Professional.

Corporate Theme.

Minimal Colors.

Dark Mode Ready.

Search.

Pagination.

Filtering.

Cards.

Tables.

Charts.

Notifications.

Breadcrumbs.

---

# 13. Security

JWT

Refresh Tokens

RBAC

Password Hashing

Audit Logs

Rate Limiting

Input Validation

Secure File Upload

SQL Injection Prevention

XSS Protection

CORS

---

# 14. Future Scope

AI Resume Screening

AI Interview Assistance

Email Integration

SMS Notifications

Mobile App

SSO

Digital Signature

Power BI Dashboard

AWS S3 Storage

SAP Integration

---

# 15. AI Instructions

Treat this file as the project's single source of truth.

Before generating any code:

1. Read BRAIN.md completely.
2. Understand all workflows.
3. Follow the architecture defined here.
4. Do not change workflows unless explicitly instructed.
5. Keep backend and frontend modular.
6. Follow enterprise coding standards.
7. Generate code phase-by-phase.
8. Ensure consistency across APIs, database, and UI.
9. Preserve role-based access control for every feature.

---

# 16. Project Implementation Status (Current)

> **Status:** Backend and Frontend Foundation Completed
>
> This section tracks all completed implementation work. Any future development must preserve these changes unless explicitly refactored.

---

# Backend (FastAPI + MySQL)

## Technology Stack

- FastAPI
- SQLAlchemy 2.x
- MySQL (XAMPP)
- Alembic
- JWT Authentication
- Passlib
- Pydantic
- Repository-Service Architecture

---

## Core Fixes

Completed:

- SQLAlchemy Decimal replaced with Numeric (SQLAlchemy 2.x compatibility)
- bcrypt downgraded to 4.0.1 for Passlib compatibility
- DATABASE_URL configured for XAMPP default (empty password)
- Tailwind v4 PostCSS migration completed
- Project follows Clean Architecture

---

## Database Models

Current models implemented:

- User
- Role
- Permission
- College
- Student
- StudentVerification
- Application
- Plant
- Unit
- Assignment
- Project
- ProjectSkill
- ProjectApproval
- CommitteeReview
- DirectorApproval
- HRDRemarks
- Attendance
- AttendanceLog
- MonthlyReport
- Interview
- InterviewScore
- Payment
- Certificate
- Notification
- AuditLog

### Plant Model

Additional fields added:

- latitude
- longitude

Purpose:

- Future Geofenced Attendance
- GPS Validation

---

## Authentication Module

Implemented Features

- JWT Authentication
- Role Based Access Control
- Current User API
- Universal User Creation
- Password Change
- Password Reset
- User Activation Toggle
- Audit Logs
- Login
- Logout
- Refresh Token Ready

Implemented APIs

GET /auth/me

GET /auth/users

PATCH /auth/users/{id}/toggle-active

POST /auth/create-user

POST /auth/change-password

POST /auth/admin/users/{id}/reset-password

GET /auth/audit-logs

---

## College Module

Implemented

- College Search
- College Dashboard
- College Approval
- Student Email Upload

Important Change

Student registration now uses

Free Text + Auto Complete

instead of rigid dropdown.

Implemented APIs

GET /colleges/search

GET /colleges/me

POST /colleges/students/submit

POST /colleges/{id}/reject

---

## Project Module

Implemented

Three Tier Approval Workflow

Guide

↓

Plant HRD

↓

Project Evaluation Committee

↓

Director Personnel

↓

Approved

Implemented APIs

GET /projects/plants

GET /projects/plants/{plant_id}/units

PUT /projects/{id}/hrd-review

PUT /projects/{id}/pec-review

PUT /projects/{id}/director-approval

PUT /projects/{id}/approve

PUT /projects/{id}

Project Guide can edit

- Draft Projects
- Rejected Projects

Plant HRD now has approval permissions.

---

## Student Module

Implemented APIs

GET /students

GET /students/{id}

Admin filters available.

---

## Assignment Module

Implemented

GET /assignments/me

Student can view

- Assigned Plant
- Assigned Unit
- Assigned Guide
- Assigned Project

---

## Attendance Module

Implemented

GET /attendance/summary/{assignment_id}

Supports

- Attendance Summary
- Calendar View
- Future Geofence Validation

---

## Reports Module

Implemented

GET /reports/{id}

---

## Payment Module

Implemented

GET /payments/{id}

---

## Certificate Module

Implemented

Certificate generation uses JSON request body.

Schema

CertificateGenerate

---

## Interview Module

Implemented

POST /interviews/{id}/cancel

---

## Database Initialization

Automatically seeds

10 Roles

Demo Accounts

Plants

Units

Permissions

All credentials are loaded from

.env

---

# Default Seeded Roles

1. Super Admin

2. Admin MTI

3. Admin SDTD

4. College Placement Cell

5. Student

6. Plant HRD

7. Project Guide

8. Selection Committee

9. Director Personnel

10. Project Evaluation Committee

---

# Default Seeded Accounts

Super Admin

Admin MTI

Admin SDTD

Director Personnel

Project Evaluation Committee

Selection Committee

Plant HRD (Bhilai)

Project Guide

Credentials stored in

.env

---

# Frontend (React + Vite + Tailwind v4)

## Infrastructure

Completed

Tailwind v4 Migration

PostCSS Migration

Theme Colors

Responsive Layout

Role Based Sidebar

JWT Login

Axios API Layer

---

## Authentication UI

Changes

Single Login Page

No Role Selector

Role automatically detected after login.

Only Students can register.

Forgot Password modal implemented.

Password visibility toggle added.

---

## Student Registration

Updated

College Dropdown removed.

Now using

Autocomplete Search

powered by

GET /colleges/search

Implemented

Password Toggle

Forgot Password

Live Validation

---

## Application Routing

25+ Routes implemented.

### Admin

- Colleges
- Applications
- Interviews
- Projects
- Assignments
- Payments
- Certificates
- HRD Accounts
- Users
- Audit Logs

### Student

- Apply
- Bank Details
- Attendance
- Reports

### College

- Documents
- Students

### Guide

- Projects
- Interns
- Reviews

### HRD

- Projects
- Payments

### Committee

- Interviews

### Director

- Projects

### PEC

- Projects

### Super Admin

- Dashboard
- User Management
- Audit Logs

---

## Dashboard

Implemented

Role based dashboard rendering.

Statistics

Charts

Quick Actions

Role Navigation

---

## Student Application

Three Step Wizard

Step 1

Application Details

Sector

SOP Questions

Step 2

Document Upload

Resume

Identity Proof

Photo

Step 3

Review

Warning Banner

Final Submit

Student can continue editing draft before final submission.

---

## Student Attendance

Implemented

Calendar View

Present

Leave

Summary Statistics

Assignment Status

Attendance History

Future GPS support ready.

---

# Current Approval Workflow

Student

↓

Application

↓

Admin Review

↓

Interview

↓

Selection Committee

↓

Offer Letter

↓

Student Acceptance

↓

Project Assignment

↓

Guide Monitoring

↓

Attendance

↓

Monthly Report

↓

Guide Remarks

↓

HRD Remarks

↓

Completion

↓

Payment Notification

↓

Certificate

---

# Current Project Approval Workflow

Project Guide

↓

Plant HRD Review

↓

Project Evaluation Committee

↓

Director Personnel

↓

Approved

↓

Available for Student Assignment

---

# Implemented Frontend Pages

## Admin

- Dashboard
- Colleges
- Applications
- Interviews
- Projects
- Assignments
- Payments
- Certificates
- HRD Accounts

## Student

- Registration
- Login
- Application
- Bank Details
- Attendance
- Reports

## College

- Documents
- Student List

## Guide

- Projects
- Interns
- Reviews

## HRD

- Projects
- Payments

## Selection Committee

- Interviews

## Director Personnel

- Projects

## Project Evaluation Committee

- Projects

## Super Admin

- Dashboard
- User Management
- Audit Logs

---

# Current Project Status

## Backend

✅ Authentication

✅ Authorization

✅ RBAC

✅ Database Models

✅ CRUD APIs

✅ Project Workflow

✅ Attendance APIs

✅ Payment APIs

✅ Certificate APIs

---

## Frontend

✅ Authentication

✅ Student Registration

✅ Role Dashboards

✅ Sidebar

✅ Attendance UI

✅ Project UI

✅ Interview UI

✅ Payment UI

✅ Certificate UI

---

# Pending Features

- Email Service
- PDF Generation Templates
- Notification Service
- WebSocket Notifications
- GPS Geofence Attendance Validation
- AWS S3 Storage
- AI Resume Screening
- AI Interview Assistance
- Analytics Dashboard
- Mobile Responsive Improvements
- Unit & Integration Tests
- Production Deployment
- Docker Support
- CI/CD Pipeline

---

# Development Rule

Every future implementation must follow this implementation status.

Do not remove existing APIs, database schema, workflows, or role permissions unless explicitly instructed.

This section represents the current baseline of the project.