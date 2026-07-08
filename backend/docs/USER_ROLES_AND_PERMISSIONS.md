# SAIL Internship Management System - User Roles and Permissions Matrix

This document defines the Role-Based Access Control (RBAC) permissions matrix across the 10 core stakeholder roles.

## 1. Roles Definition

| Role ID | Role Name | Stream Scope | Description | Creation Method |
|---|---|---|---|---|
| 1 | **Super Admin** | Global (All Streams) | System-wide complete access and override permissions. | Pre-seeded / DB Direct |
| 2 | **Admin MTI** | Management | Oversees management colleges, students, and projects. | Created by Super Admin |
| 3 | **Admin SDTD** | Technical | Oversees technical/engineering colleges, students, and projects. | Created by Super Admin |
| 4 | **College Placement Cell** | College-specific | Manages pre-approved student lists, uploads college authorization documents. | Created by Super Admin |
| 5 | **Student** | Student-specific | Registers, completes profile, submits applications, uploads reports, logs attendance. | Self-registers |
| 6 | **Plant HRD** | Plant/Unit-specific | Approves guide project proposals, reviews intern progress, recommends completion. | Created by Super Admin |
| 7 | **Project Guide** | Department-specific | Proposes projects, grades intern progress reports, submits final remarks. | Created by Super Admin |
| 8 | **Selection Committee** | Assigned Interviews | Conducts student interviews, scores them, submits recommendation status. | Created by Super Admin |
| 9 | **Director Personnel** | Global (All Streams) | Reviews final project lists and stipend recommendation sheets for final signature. | Created by Super Admin |
| 10 | **Project Evaluation Committee** | Global / Stream | Multiple members who independently review project proposals before compile. | Created by Super Admin |

---

## 2. Detailed Permissions Matrix

The following matrix represents the system access rules:

| Feature / Action | Super Admin | Admin MTI | Admin SDTD | College Cell | Student | Plant HRD | Project Guide | Selection Comm. | Director Pers. | Eval Comm. |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Create Users (Admin, HR, etc.)** | Yes | No | No | No | No | No | No | No | No | No |
| **Verify / Approve Colleges** | Yes | Yes (Mgmt) | Yes (Tech) | No | No | No | No | No | No | No |
| **Upload College Documents** | Yes | No | No | Yes | No | No | No | No | No | No |
| **Upload Approved Student Lists** | Yes | No | No | Yes | No | No | No | No | No | No |
| **Register & Apply** | No | No | No | No | Yes | No | No | No | No | No |
| **Schedule Interviews** | Yes | Yes (Mgmt) | Yes (Tech) | No | No | No | No | No | No | No |
| **Submit Interview Score** | Yes | No | No | No | No | No | No | Yes | No | No |
| **View Interview Scores** | Yes | Yes | Yes | No | No | Yes | No | No (Own) | Yes | No |
| **Edit Interview Scores** | Yes | No | No | No | No | No | No | No | No | No |
| **Issue Offer Letters** | Yes | Yes (Mgmt) | Yes (Tech) | No | No | No | No | No | No | No |
| **Propose Projects** | Yes | No | No | No | No | No | Yes | No | No | No |
| **Approve Guide Projects (HRD)** | Yes | No | No | No | No | Yes | No | No | No | No |
| **Review Proposed Projects (PEC)**| Yes | No | No | No | No | No | No | No | No | Yes |
| **Approve Project Lists (Director)**| Yes | No | No | No | No | No | No | No | Yes | No |
| **Assign Intern to Project** | Yes | Yes (Mgmt) | Yes (Tech) | No | No | No | No | No | No | No |
| **Mark Daily Attendance** | No | No | No | No | Yes | No | No | No | No | No |
| **View Student Attendance Logs** | Yes | Yes | Yes | Yes (Own) | Yes (Own)| Yes | Yes (Own) | No | Yes | No |
| **Review Monthly Report** | Yes | Yes | Yes | No | No | Yes | Yes | No | Yes | No |
| **Recommend Completion** | Yes | No | No | No | No | Yes | Yes | No | No | No |
| **Disburse Stipend / Approve Pay** | Yes | Yes (Mgmt) | Yes (Tech) | No | No | Yes (Fwd) | No | No | Yes (Appr) | No |
| **Issue Certificates** | Yes | Yes (Mgmt) | Yes (Tech) | No | No | No | No | No | No | No |
| **View Audit Logs** | Yes | No | No | No | No | No | No | No | No | No |

---

## 3. Row-Level Data Isolation Rules
- **Student Data Isolation**: Students can only view their own profile, application, assigned project, attendance, and certificates. They have no visibility into other students' records or interview scores.
- **College Placement Cell Isolation**: Placement Officers can view lists of their registered students, verify college details, and upload their own approval documents. They cannot view details of other colleges or plants.
- **Plant HRD Isolation**: Plant HRD users can only view guides, projects, assignments, and attendance logs associated with their designated Plant. They cannot view or approve proposals for other plants.
- **Project Guide Isolation**: Guides can only view, review, and evaluate the specific interns assigned to their projects, and can only edit project proposals they created.
- **Stream Isolation (MTI vs SDTD)**: Admin MTI can only access colleges, applications, projects, reports, and payments categorised under the "Management" sector. Admin SDTD can only access records under the "Technical" sector.
