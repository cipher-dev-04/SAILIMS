# SAIL Internship Management System - Database Schema Documentation

This document serves as the data dictionary, outlining all tables, column definitions, constraints, indexes, and soft-deletion mechanisms in the MySQL database.

## 1. Global Columns
Every business-centric table contains the following columns for auditing and logical deletion:
- `created_at`: TIMESTAMP DEFAULT CURRENT_TIMESTAMP - Time of creation.
- `updated_at`: TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP - Automatically tracks edits.
- `is_deleted`: BOOLEAN DEFAULT FALSE - Tracks logical deletion (soft delete).
- `deleted_at`: TIMESTAMP NULL DEFAULT NULL - Timestamp of logical deletion.

---

## 2. Table Definitions

### 2.1 roles
Defines user access roles in the system.
- `id` (INT, Primary Key, Auto Increment)
- `name` (VARCHAR(50), Unique, Not Null) - e.g. "Student", "Admin MTI", "Project Guide".
- `description` (VARCHAR(255), Null)

### 2.2 permissions
Granular action gates.
- `id` (INT, Primary Key, Auto Increment)
- `name` (VARCHAR(100), Unique, Not Null) - Human readable name.
- `code` (VARCHAR(100), Unique, Not Null) - e.g. "colleges:create", "scores:edit".

### 2.3 role_permissions
Association table mapping roles to permissions.
- `role_id` (INT, Foreign Key referencing `roles.id`, Primary Key)
- `permission_id` (INT, Foreign Key referencing `permissions.id`, Primary Key)

### 2.4 users
Stores registration profile credentials for system roles.
- `id` (INT, Primary Key, Auto Increment)
- `email` (VARCHAR(100), Unique, Not Null, Index)
- `password_hash` (VARCHAR(255), Not Null)
- `first_name` (VARCHAR(100), Not Null)
- `last_name` (VARCHAR(100), Not Null)
- `role_id` (INT, Foreign Key referencing `roles.id`, Index)
- `is_active` (BOOLEAN, Default True)
- `is_deleted` (BOOLEAN, Default False)

### 2.5 colleges
Educational institutions participating in the program.
- `id` (INT, Primary Key, Auto Increment)
- `name` (VARCHAR(255), Unique, Not Null)
- `nirf_rank` (INT, Not Null) - Verified strictly <= 50 if category is "Top 50 NIRF".
- `category` (ENUM('IIT', 'IIM', 'Top 50 NIRF'), Not Null)
- `placement_officer_name` (VARCHAR(150), Null)
- `placement_officer_email` (VARCHAR(100), Unique, Null)
- `is_verified` (BOOLEAN, Default False)
- `approval_letter_url` (VARCHAR(255), Null) - Path to verification letter.
- `auth_doc_url` (VARCHAR(255), Null) - Path to official credentials.

### 2.6 student_verification
Pre-approved email addresses uploaded by college placement cells.
- `id` (INT, Primary Key, Auto Increment)
- `college_id` (INT, Foreign Key referencing `colleges.id`, Not Null)
- `email` (VARCHAR(100), Unique, Not Null)
- `student_name` (VARCHAR(150), Not Null)
- `enrollment_number` (VARCHAR(50), Not Null)
- `program` (VARCHAR(100), Not Null)
- `semester` (VARCHAR(20), Not Null)
- `batch` (VARCHAR(20), Not Null)
- `sector` (ENUM('IT', 'Management'), Not Null)

### 2.7 students
Detailed student profiles, linked to user account.
- `id` (INT, Primary Key, Auto Increment)
- `user_id` (INT, Foreign Key referencing `users.id`, Unique, Not Null)
- `college_id` (INT, Foreign Key referencing `colleges.id`, Not Null)
- `enrollment_no` (VARCHAR(50), Not Null)
- `branch` (VARCHAR(100), Not Null)
- `discipline` (ENUM('IT', 'Management'), Not Null)
- `cgpa` (DECIMAL(4,2), Not Null)
- `mobile` (VARCHAR(15), Not Null)
- `is_verified` (BOOLEAN, Default False)

### 2.8 applications
Applications submitted by students for review.
- `id` (INT, Primary Key, Auto Increment)
- `student_id` (INT, Foreign Key referencing `students.id`, Not Null)
- `sector` (ENUM('IT', 'Management'), Not Null)
- `statement_of_purpose` (TEXT, Not Null)
- `status` (ENUM('Draft', 'Submitted', 'Under Review', 'Interview Scheduled', 'Interviewed', 'Selected', 'Rejected', 'Offer Sent', 'Offer Accepted', 'Offer Rejected', 'Assigned', 'Completed'), Default 'Draft')
- `offer_letter_url` (VARCHAR(255), Null)
- `offer_sent_at` (TIMESTAMP, Null)
- `offer_action_at` (TIMESTAMP, Null)
- `verified_by_college` (BOOLEAN, Default False)

### 2.9 application_documents
Files uploaded during student applications.
- `id` (INT, Primary Key, Auto Increment)
- `application_id` (INT, Foreign Key referencing `applications.id`, Not Null)
- `document_type` (ENUM('Resume', 'ID_Proof', 'Photograph', 'Placement_Letter', 'Authorization_Doc'), Not Null)
- `file_path` (VARCHAR(255), Not Null)
- `uploaded_at` (TIMESTAMP, Default CURRENT_TIMESTAMP)

### 2.10 interviews
Online interview coordination.
- `id` (INT, Primary Key, Auto Increment)
- `application_id` (INT, Foreign Key referencing `applications.id`, Unique, Not Null)
- `interview_date` (DATETIME, Not Null)
- `zoom_link` (VARCHAR(500), Not Null)
- `status` (ENUM('Scheduled', 'Conducted', 'Cancelled'), Default 'Scheduled')

### 2.11 interview_scores
Interviewer scoring sheet.
- `id` (INT, Primary Key, Auto Increment)
- `interview_id` (INT, Foreign Key referencing `interviews.id`, Not Null)
- `interviewer_id` (INT, Foreign Key referencing `users.id`, Not Null)
- `score` (DECIMAL(4,2), Not Null) - Must check: score >= 0.00 AND score <= 10.00
- `remarks` (TEXT, Null)
- `recommended_status` (ENUM('Selected', 'Rejected'), Not Null)
- Unique Key: `uq_interview_interviewer` (interview_id, interviewer_id)

### 2.12 plants
SAIL plants/locations.
- `id` (INT, Primary Key, Auto Increment)
- `name` (VARCHAR(100), Unique, Not Null)
- `location` (VARCHAR(255), Not Null)

### 2.13 units
Plant divisions or departments.
- `id` (INT, Primary Key, Auto Increment)
- `plant_id` (INT, Foreign Key referencing `plants.id`, Not Null)
- `name` (VARCHAR(100), Not Null)
- Unique Key: `uq_plant_unit` (plant_id, name)

### 2.14 guides
Employee details for E7+ internship guides.
- `id` (INT, Primary Key, Auto Increment)
- `user_id` (INT, Foreign Key referencing `users.id`, Unique, Not Null)
- `employee_id` (VARCHAR(50), Unique, Not Null)
- `designation` (VARCHAR(100), Not Null)
- `grade` (VARCHAR(10), Not Null) - Must check: Grade is E7 or above.
- `plant_id` (INT, Foreign Key referencing `plants.id`, Not Null)
- `department` (VARCHAR(100), Not Null)

### 2.15 projects
Internship projects created by Guides.
- `id` (INT, Primary Key, Auto Increment)
- `title` (VARCHAR(255), Not Null)
- `description` (TEXT, Not Null)
- `sector` (ENUM('IT', 'Management'), Not Null)
- `guide_id` (INT, Foreign Key referencing `guides.id`, Not Null)
- `plant_id` (INT, Foreign Key referencing `plants.id`, Not Null)
- `status` (ENUM('Draft', 'Pending HRD Approval', 'Approved', 'Rejected'), Default 'Draft')
- `max_interns` (INT, Default 1)
- `approved_by` (INT, Foreign Key referencing `users.id`, Null)
- `approved_at` (TIMESTAMP, Null)

### 2.16 project_skills
Skills required for a project.
- `id` (INT, Primary Key, Auto Increment)
- `project_id` (INT, Foreign Key referencing `projects.id`, Not Null)
- `skill_name` (VARCHAR(100), Not Null)

### 2.17 project_approvals
Plant HRD approvals for projects.
- `id` (INT, Primary Key, Auto Increment)
- `project_id` (INT, Foreign Key referencing `projects.id`, Not Null)
- `hrd_user_id` (INT, Foreign Key referencing `users.id`, Not Null)
- `remarks` (TEXT, Null)
- `status` (ENUM('Approved', 'Rejected'), Not Null)
- `approved_at` (TIMESTAMP, Default CURRENT_TIMESTAMP)

### 2.18 committee_reviews
Independent evaluation logs by PEC members.
- `id` (INT, Primary Key, Auto Increment)
- `project_id` (INT, Foreign Key referencing `projects.id`, Not Null)
- `reviewer_id` (INT, Foreign Key referencing `users.id`, Not Null)
- `comments` (TEXT, Not Null)
- `status` (ENUM('Approved', 'Rejected'), Not Null)
- `reviewed_at` (TIMESTAMP, Default CURRENT_TIMESTAMP)

### 2.19 director_approvals
Final approval step for projects by Director Personnel.
- `id` (INT, Primary Key, Auto Increment)
- `project_id` (INT, Foreign Key referencing `projects.id`, Not Null)
- `director_id` (INT, Foreign Key referencing `users.id`, Not Null)
- `comments` (TEXT, Null)
- `status` (ENUM('Approved', 'Rejected'), Not Null)
- `approved_at` (TIMESTAMP, Default CURRENT_TIMESTAMP)

### 2.20 assignments
Active internships matching students to projects and guides.
- `id` (INT, Primary Key, Auto Increment)
- `application_id` (INT, Foreign Key referencing `applications.id`, Unique, Not Null)
- `student_id` (INT, Foreign Key referencing `students.id`, Not Null)
- `project_id` (INT, Foreign Key referencing `projects.id`, Not Null)
- `guide_id` (INT, Foreign Key referencing `guides.id`, Not Null)
- `plant_id` (INT, Foreign Key referencing `plants.id`, Not Null)
- `unit_id` (INT, Foreign Key referencing `units.id`, Not Null)
- `start_date` (DATE, Not Null)
- `end_date` (DATE, Not Null)
- `stipend_amount` (DECIMAL(10,2), Default 0.00)
- `status` (ENUM('Active', 'Completed', 'Terminated'), Default 'Active')

### 2.21 attendance
Intern daily attendance logs.
- `id` (INT, Primary Key, Auto Increment)
- `assignment_id` (INT, Foreign Key referencing `assignments.id`, Not Null)
- `student_id` (INT, Foreign Key referencing `students.id`, Not Null)
- `date` (DATE, Not Null)
- `status` (ENUM('Present', 'Absent', 'Leave'), Not Null)
- `marked_by` (INT, Not Null) - User ID who marked.
- `marked_time` (TIMESTAMP, Default CURRENT_TIMESTAMP)
- `ip_address` (VARCHAR(45), Null)
- `latitude` (DECIMAL(10,8), Null)
- `longitude` (DECIMAL(11,8), Null)
- Unique Key: `uq_assignment_date` (assignment_id, date)

### 2.22 monthly_reports
Monthly report uploads by students.
- `id` (INT, Primary Key, Auto Increment)
- `assignment_id` (INT, Foreign Key referencing `assignments.id`, Not Null)
- `student_id` (INT, Foreign Key referencing `students.id`, Not Null)
- `report_month` (VARCHAR(7), Not Null) - e.g. "2026-07"
- `report_file_path` (VARCHAR(255), Not Null)
- `report_content` (TEXT, Null)
- `status` (ENUM('Submitted', 'Approved', 'Rejected'), Default 'Submitted')
- `reviewed_by` (INT, Foreign Key referencing `users.id`, Null)
- `reviewed_at` (TIMESTAMP, Null)
- Unique Key: `uq_assignment_month` (assignment_id, report_month)

### 2.23 guide_remarks
Weekly/monthly grading and feedback by the Guide.
- `id` (INT, Primary Key, Auto Increment)
- `assignment_id` (INT, Foreign Key referencing `assignments.id`, Not Null)
- `report_id` (INT, Foreign Key referencing `monthly_reports.id`, Null)
- `guide_id` (INT, Foreign Key referencing `guides.id`, Not Null)
- `remarks` (TEXT, Not Null)
- `rating` (ENUM('A', 'B', 'C', 'D'), Not Null)
- `evaluation_type` (ENUM('Monthly', 'Final'), Not Null)

### 2.24 hrd_remarks
Plant HRD final grading and sign-off.
- `id` (INT, Primary Key, Auto Increment)
- `assignment_id` (INT, Foreign Key referencing `assignments.id`, Not Null)
- `hrd_user_id` (INT, Foreign Key referencing `users.id`, Not Null)
- `remarks` (TEXT, Not Null)
- `recommendation` (ENUM('Recommended', 'Rejected'), Not Null)

### 2.25 bank_details
Disbursal details for selected students.
- `id` (INT, Primary Key, Auto Increment)
- `student_id` (INT, Foreign Key referencing `students.id`, Unique, Not Null)
- `account_holder_name` (VARCHAR(150), Not Null)
- `bank_name` (VARCHAR(150), Not Null)
- `account_number` (VARCHAR(50), Not Null)
- `ifsc_code` (VARCHAR(20), Not Null)
- `branch_name` (VARCHAR(150), Not Null)
- `pan_number` (VARCHAR(15), Not Null)
- `cancel_cheque_url` (VARCHAR(255), Not Null)

### 2.26 payments
Recorded stipend transactions.
- `id` (INT, Primary Key, Auto Increment)
- `assignment_id` (INT, Foreign Key referencing `assignments.id`, Not Null)
- `student_id` (INT, Foreign Key referencing `students.id`, Not Null)
- `report_month` (VARCHAR(7), Not Null)
- `amount` (DECIMAL(10,2), Not Null)
- `status` (ENUM('Pending', 'Success', 'Failed'), Default 'Pending')
- `transaction_reference` (VARCHAR(100), Unique, Null)
- `paid_at` (TIMESTAMP, Null)

### 2.27 payment_notifications
HRD-to-Admin workflow payment records.
- `id` (INT, Primary Key, Auto Increment)
- `assignment_id` (INT, Foreign Key referencing `assignments.id`, Not Null)
- `student_id` (INT, Foreign Key referencing `students.id`, Not Null)
- `report_month` (VARCHAR(7), Not Null)
- `amount` (DECIMAL(10,2), Not Null)
- `status` (ENUM('Pending HRD Forward', 'HRD Forwarded', 'Admin Approved', 'Disbursed'), Default 'Pending HRD Forward')
- `forwarded_by_hrd_at` (TIMESTAMP, Null)
- `approved_by_admin_at` (TIMESTAMP, Null)
- `payment_reference_no` (VARCHAR(100), Null)
- `payment_date` (TIMESTAMP, Null)
- Unique Key: `uq_assignment_payment_month` (assignment_id, report_month)

### 2.28 certificates
Issued graduation credentials.
- `id` (INT, Primary Key, Auto Increment)
- `assignment_id` (INT, Foreign Key referencing `assignments.id`, Unique, Not Null)
- `student_id` (INT, Foreign Key referencing `students.id`, Not Null)
- `certificate_no` (VARCHAR(100), Unique, Not Null)
- `issue_date` (DATE, Not Null)
- `certificate_url` (VARCHAR(255), Not Null)
- `generated_by` (INT, Foreign Key referencing `users.id`, Not Null)
- `status` (ENUM('Draft', 'Issued'), Default 'Draft')

### 2.29 notifications
System reminders and email alerts.
- `id` (INT, Primary Key, Auto Increment)
- `user_id` (INT, Foreign Key referencing `users.id`, Not Null)
- `title` (VARCHAR(250), Not Null)
- `message` (TEXT, Not Null)
- `type` (ENUM('Email', 'In-App'), Default 'In-App')
- `is_read` (BOOLEAN, Default False)

### 2.30 audit_logs
Detailed read-only logging tables.
- `id` (INT, Primary Key, Auto Increment)
- `user_id` (INT, Foreign Key referencing `users.id`, Null, Index)
- `action_type` (VARCHAR(50), Not Null)
- `table_name` (VARCHAR(50), Not Null, Index)
- `record_id` (INT, Null)
- `old_values` (JSON, Null)
- `new_values` (JSON, Null)
- `ip_address` (VARCHAR(45), Null)
