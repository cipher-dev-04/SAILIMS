# SAIL Internship Management System - Business Rules & Requirements

## 1. Functional Requirements

### 1.1 Authentication & Authorization
- **Self-Registration**: Only **Students** can self-register on the portal. No other role can self-register.
- **Admin Account Creation**: All other accounts (Super Admin, Admin MTI, Admin SDTD, College Placement Cell, Plant HRD, Project Guide, Selection Committee, Director Personnel, Project Evaluation Committee) must be created by the **Super Admin**.
- **Unified Login**: A single, common login screen handles credentials for all roles. Based on the authenticated user's role, the system redirects them to their respective dashboard.
- **Password Security**: Passwords must be hashed using bcrypt before database storage.
- **Session Management**: Authentication uses JWT Access Tokens (short-lived, 60 minutes) and Refresh Tokens (long-lived, 7 days) stored securely.

### 1.2 College Registration & Management
- **Verification Eligibility**: A college is only eligible for placement cell creation if it belongs to one of the categories:
  - `IIT`
  - `IIM`
  - `Top 50 NIRF` (NIRF Rank <= 50 is strictly enforced via DB/schema validation rules).
- **Verification Workflow**: After a college profile is created by Super Admin (or drafted), the placement cell officer logs in, uploads college documents (Approval Letter and Authorization Document), and submits. Admin MTI (for Management stream) or Admin SDTD (for Technical stream) reviews and verifies the college.
- **Status Checks**: Students can only register if their college is verified.

### 1.3 Student Verification & Registration
- **Eligible Student Upload**: Verified College Placement Cells must upload a pre-approved student list consisting of:
  - `Student Name`
  - `Enrollment Number`
  - `Email`
  - `Program/Semester/Batch`
  - `Sector` (Management / Technical)
- **Automatic Matching Rule**: When a student self-registers, their email address must exactly match an entry in the uploaded `student_verification` table for their college. If no matching email is found, the system rejects the registration/application.

### 1.4 Application Review & Interview Lifecycle
- **Submission Documents**: Students must fill out the application form and upload three mandatory documents: `Resume`, `Identity Proof`, and a `Photograph`.
- **Stream Distribution**:
  - Management stream applications are handled by **Admin MTI**.
  - Technical stream applications are handled by **Admin SDTD**.
- **Interview Scheduling**: Admins schedule interviews and assign them to the **Selection Committee**. An online link (e.g. Zoom) and date/time are generated.
- **Interview Evaluation**:
  - Selection Committee members log in, view student details, and score them on a scale of `0` to `10`.
  - Remarks and recommendation statuses (`Selected` or `Rejected`) are mandatory.
  - **Score Confidentiality**: Interview scores are confidential and only visible to Super Admin, Admin MTI, Admin SDTD, Plant HRD, and Director Personnel.
  - **Score Mutability**: Only the **Super Admin** can edit submitted interview scores.
- **Offer Letters**: Once approved by Admin MTI or Admin SDTD, the system generates a PDF Offer Letter. The student must log in and explicitly `Accept` or `Reject` the offer.

### 1.5 Project Proposals & Approvals
- **Guide Eligibility**: Guides must be SAIL employees of grade **E7 or above** (E7, E8, E9, F1, etc.). This is verified during user creation.
- **Project Creation**: Guides propose projects including details like Title, Description, Objectives, Plant, Unit, Required Skills, Deliverables, and Student Capacity.
- **Three-Tier Approval Workflow**:
  1. **Plant HRD**: Reviews and approves the Guide's project proposal.
  2. **Project Evaluation Committee**: Multiple members independently review the project. Each member's approval/rejection and comments are recorded separately. Once all members approve, a final list is compiled.
  3. **Director Personnel**: Grants final approval to the project list.
- **Intern Assignment**: Once fully approved, the MTI or SDTD Admin assigns selected students to these projects.

### 1.6 Internship Execution
- **Daily Attendance**: Students must log their daily attendance. The system captures IP address, Latitude, and Longitude to ensure they are on-site at the plant/unit.
- **Progress Monitoring**: Students must upload a Monthly Progress Report (PDF) for each month.
- **Guide Evaluation**: The Project Guide reviews the monthly report, gives remarks, and assigns a rating (`A`, `B`, `C`, or `D`).
- **Completion & Disbursal**:
  - Plant HRD reviews guide remarks and student progress, adds HRD remarks, and recommends completion.
  - Plant HRD forwards the completion recommendation to MTI/SDTD Admin.
  - Stipend payments require bank details (IFSC, Account Number, PAN, Cancelled Cheque upload) and verified attendance/progress reports.
  - Upon MTI/SDTD Admin final approval, a completion certificate is generated and the payment status is updated.

---

## 2. Non-Functional Requirements

### 2.1 Security & Protection
- **Role-Based Access Control (RBAC)**: All endpoints are guarded by a backend dependency checking JWT claims and role definitions.
- **SQL Injection Prevention**: Use SQLAlchemy ORM with parametrized query bindings exclusively.
- **Cross-Site Scripting (XSS)**: Sanitize string inputs and use secure response models.
- **Upload Safety**: Secure file uploading by validating MIME types (only PDF, PNG, JPG allowed), sanitizing file names, and storing files in a directory outside the public root.
- **Rate Limiting**: Prevent brute-force attacks on auth routes.
- **Audit Logging**: Write changes to critical tables (Colleges, Applications, Scores, Payments) directly to `audit_logs` including old values and new values in JSON.

### 2.2 Scalability & Extensibility
- **Repository-Service Pattern**: Decouple database queries (Repository) from business logic (Service) and API routing.
- **Storage Layer Abstraction**: Save files locally during development. Build the storage service using an interface so transitioning to AWS S3 requires zero modifications to routers.

### 2.3 Usability & UI/UX
- **Design Aesthetic**: Modern, premium, enterprise-themed styling using TailwindCSS.
- **Responsive Layout**: Fluid UI supporting mobile, tablet, and desktop views.
- **Search & Filter**: Dashboards must support real-time search, filters (plant, status, stream), and pagination for tables.
- **Visual Analytics**: Interactive charts showing metrics like total registrations, status breakdowns, and plant-wise distribution.
- **Dark Mode**: Provide a clean toggle for dark/light themes.