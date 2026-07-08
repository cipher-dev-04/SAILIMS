# SAIL Internship Management System - Development Roadmap

This document outlines the milestones and sequential implementation phases for the system.

## Phase 1: Database & Core Foundation (Milestone 1)
- [x] Configure MySQL Database connection using SQLAlchemy (`core/database.py`).
- [x] Implement core DB models for Roles, Users, Colleges, Students (`models/models.py`).
- [ ] Add the missing relational tables: `permissions`, `student_verification`, `project_skills`, `project_approvals`, `committee_reviews`, `director_approvals`, `hrd_remarks`, and `payments`.
- [ ] Run Alembic migrations to map these tables to the active database.

## Phase 2: Authentication & RBAC Middleware (Milestone 2)
- [x] Setup security token generator, parser, and password hasher (`core/security.py`).
- [x] Write generic database dependency (`api/deps.py`).
- [x] Implement the `RoleChecker` route-guard dependency.
- [ ] Create specialized endpoints in `auth.py` for Super Admin to create Admin MTI, Admin SDTD, Guide, Selection Committee, Plant HRD, Director Personnel, and Project Evaluation Committee accounts.
- [ ] Enforce student self-registration verification rule (against uploaded emails in `student_verification`).

## Phase 3: College & Placement Cell Lifecycle (Milestone 3)
- [x] Implement college registration (`auth/register/college`).
- [x] Create college document upload handlers (`colleges/documents`).
- [x] Implement college student list upload endpoint (`colleges/students/submit`).
- [x] Implement admin verification endpoints (`colleges/{id}/verify`).

## Phase 4: Application & Interview Workflow (Milestone 4)
- [x] Implement Student application drafts creation and document uploads (`applications/{id}/submit`).
- [x] Implement interview scheduling endpoints (`interviews`).
- [x] Implement selection committee scoring endpoints (`interviews/{id}/score`).
- [x] Restrict score visibility according to the security matrix.
- [x] Provide score edits logic for Super Admin only.

## Phase 5: Project Proposals & Three-Tier Approvals (Milestone 5)
- [x] Implement guide project draft creations (`projects`).
- [x] Implement Plant HRD project reviews.
- [ ] Implement Project Evaluation Committee (PEC) individual review logs.
- [ ] Implement Director Personnel final approval logs.
- [x] Implement Intern Assignment matchings.

## Phase 6: Internship Execution & Evaluations (Milestone 6)
- [x] Implement geofenced attendance logs (`attendance/check-in`).
- [x] Implement monthly progress report PDF uploads.
- [x] Implement Guide reviews and performance remarks (`guide_remarks`).
- [x] Implement Plant HRD recommendations.

## Phase 7: Disbursals, Certifications, and Notifications (Milestone 7)
- [x] Implement bank detail configuration with cheque uploads.
- [x] Implement HRD payment forwards and Admin payment approvals.
- [x] Set up dynamic ReportLab PDF letter and certificate engines (`services/pdf_service.py`).
- [x] Create in-app system notification dispatcher.