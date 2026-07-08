# SAIL Internship Management System - Project Overview

## Vision
The Steel Authority of India Limited (SAIL) Internship Management System (SAIL-IMS) is an enterprise-grade digital platform designed to automate and streamline the complete lifecycle of student internships across various SAIL plants and units. The platform acts as a unified portal, replacing paper-intensive manual workflows with a secure, audit-logged, and role-based automated system. It ensures that internships are only offered to eligible students from premier institutes (IIT, IIM, Top 50 NIRF) while maintaining a strict evaluation workflow before disbursing stipends and issuing official completion certificates.

## Objectives
- **Automated Eligibility Verification**: Validate student applicants against verified lists uploaded directly by approved college placement cells.
- **Unified Portal Access**: Provide a single entrance with role-based dashboard views for all 10 stakeholders in the internship lifecycle.
- **Rigor in Project Selection**: Enforce workflow approvals where guides propose projects, plant HRD verifies them, the Project Evaluation Committee reviews them, and the Director of Personnel grants final approval.
- **Stipend Disbursal Integrity**: Automate monthly stipend calculations based on biometric-like geo-restricted attendance logs and approved progress reports.
- **Secure and Digitized Documentation**: Generate tamper-proof PDF offer letters, selection letters, attendance summaries, monthly sheets, and digital certificates dynamically.
- **Audit Trails**: Capture every state transition, score change, approval action, and payment update in a read-only audit log.

## Scope of Application
The system covers all SAIL plants (including Bhilai, Bokaro, Rourkela, Durgapur, and the Corporate Office) and spans two major functional disciplines:
1. **Management (Admin MTI)**: Catering to management students (IIMs and top NIRF management institutes).
2. **Technical (Admin SDTD)**: Catering to technical/engineering students (IITs and top NIRF engineering institutes).

## Core Stakeholders (System Roles)
1. **Super Admin**: Complete administrative control, user creation, college configuration, global settings, audit logs, and permission editing.
2. **Admin MTI (Management Training Institute)**: Manages and approves management stream colleges, applications, projects, reports, and payments.
3. **Admin SDTD (Steel Development & Training Division)**: Manages and approves technical stream colleges, applications, projects, reports, and payments.
4. **College Placement Cell**: Uploads lists of approved/eligible students, uploads college credentials, and verifies their registered applicants.
5. **Student**: Self-registers, applies, uploads documents (Resume, ID, Photo), logs daily attendance, submits monthly progress reports, submits bank details, and downloads letters/certificates.
6. **Plant HRD**: Approves guide-proposed projects, monitors student attendance and reports, recommendations for completion, and processes stipend requests.
7. **Project Guide (E7+ grade)**: Proposes projects, manages assigned interns, verifies attendance, and submits monthly/final performance remarks.
8. **Selection Committee**: Conducts online/offline interviews, evaluates students on a 0-10 scale, and submits selection remarks.
9. **Project Evaluation Committee**: Multiple members who independently review proposed projects, write mandatory comments, and compile approved lists.
10. **Director Personnel**: Reviews and gives final approvals/rejections with mandatory comments on project sheets and stipend recommendations.

## Tech Stack Summary
- **Frontend**: React (with Vite for bundling), React Router for routing, Axios for API client, and TailwindCSS for responsive styling.
- **Backend**: FastAPI (Python), SQLAlchemy ORM for database mapping, Pydantic for validation, and Alembic for migrations.
- **Database**: MySQL (highly normalized relational design with soft-deletes, constraints, and indexes).
- **Authentication**: JWT Access and Refresh Tokens with Role-Based Access Control (RBAC) middleware.
- **Document Generation**: ReportLab PDF library for dynamically rendering certificates and letters.