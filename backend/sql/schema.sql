-- =====================================================
-- SAIL IMS - Full Database Schema (MySQL)
-- All tables, constraints, indexes, and soft-deletes
-- Run this BEFORE seed_data.sql
-- =====================================================

CREATE DATABASE IF NOT EXISTS sail_ims CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE sail_ims;

-- 1. Roles
CREATE TABLE IF NOT EXISTS roles (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(50)  NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Users
CREATE TABLE IF NOT EXISTS users (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    email         VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    first_name    VARCHAR(100) NOT NULL,
    last_name     VARCHAR(100) NOT NULL,
    role_id       INT NOT NULL,
    is_active     BOOLEAN DEFAULT TRUE,
    is_deleted    BOOLEAN DEFAULT FALSE,
    deleted_at    TIMESTAMP NULL DEFAULT NULL,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES roles(id),
    INDEX idx_user_email  (email),
    INDEX idx_user_role   (role_id),
    INDEX idx_user_active (is_active)
);

-- 3. Colleges
CREATE TABLE IF NOT EXISTS colleges (
    id                       INT AUTO_INCREMENT PRIMARY KEY,
    name                     VARCHAR(255) NOT NULL UNIQUE,
    nirf_rank                INT NOT NULL,
    category                 ENUM('IIM','IIT','Top 50 NIRF') NOT NULL,
    placement_officer_name   VARCHAR(150),
    placement_officer_email  VARCHAR(100) UNIQUE,
    is_verified              BOOLEAN DEFAULT FALSE,
    approval_letter_url      VARCHAR(255),
    auth_doc_url             VARCHAR(255),
    is_deleted               BOOLEAN DEFAULT FALSE,
    created_at               TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at               TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 4. Students
CREATE TABLE IF NOT EXISTS students (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    user_id       INT NOT NULL UNIQUE,
    college_id    INT NOT NULL,
    enrollment_no VARCHAR(50) NOT NULL,
    branch        VARCHAR(100) NOT NULL,
    discipline    ENUM('IT','Management') NOT NULL,
    cgpa          DECIMAL(4,2) NOT NULL,
    mobile        VARCHAR(15) NOT NULL,
    is_verified   BOOLEAN DEFAULT FALSE,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id)    REFERENCES users(id),
    FOREIGN KEY (college_id) REFERENCES colleges(id)
);

-- 5. Applications
CREATE TABLE IF NOT EXISTS applications (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    student_id          INT NOT NULL,
    sector              ENUM('IT','Management') NOT NULL,
    statement_of_purpose TEXT NOT NULL,
    status              ENUM('Draft','Submitted','Under Review','Interview Scheduled','Interviewed',
                             'Selected','Rejected','Offer Sent','Offer Accepted','Offer Rejected',
                             'Assigned','Completed') DEFAULT 'Draft',
    project_preference_1_id INT NULL,
    project_preference_2_id INT NULL,
    project_preference_3_id INT NULL,
    offer_letter_url    VARCHAR(255),
    offer_sent_at       TIMESTAMP NULL DEFAULT NULL,
    offer_action_at     TIMESTAMP NULL DEFAULT NULL,
    verified_by_college BOOLEAN DEFAULT FALSE,
    is_deleted          BOOLEAN DEFAULT FALSE,
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id),
    FOREIGN KEY (project_preference_1_id) REFERENCES projects(id),
    FOREIGN KEY (project_preference_2_id) REFERENCES projects(id),
    FOREIGN KEY (project_preference_3_id) REFERENCES projects(id),
    INDEX idx_application_status (status),
    INDEX idx_application_student (student_id)
);

-- 6. Application Documents
CREATE TABLE IF NOT EXISTS application_documents (
    id             INT AUTO_INCREMENT PRIMARY KEY,
    application_id INT NOT NULL,
    document_type  VARCHAR(50) NOT NULL,
    file_path      VARCHAR(255) NOT NULL,
    uploaded_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (application_id) REFERENCES applications(id)
);

-- 7. Interviews
CREATE TABLE IF NOT EXISTS interviews (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    application_id  INT NOT NULL UNIQUE,
    interview_date  DATETIME NOT NULL,
    zoom_link       VARCHAR(500) NOT NULL,
    status          ENUM('Scheduled','Conducted','Cancelled') DEFAULT 'Scheduled',
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (application_id) REFERENCES applications(id)
);

-- 8. Interview Scores
CREATE TABLE IF NOT EXISTS interview_scores (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    interview_id        INT NOT NULL,
    interviewer_id      INT NOT NULL,
    score               DECIMAL(4,2) NOT NULL,
    remarks             TEXT,
    recommended_status  ENUM('Selected','Rejected') NOT NULL,
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (interview_id)   REFERENCES interviews(id),
    FOREIGN KEY (interviewer_id) REFERENCES users(id),
    UNIQUE KEY uq_interview_interviewer (interview_id, interviewer_id),
    CONSTRAINT chk_interview_score CHECK (score >= 0.00 AND score <= 10.00)
);

-- 9. Plants
CREATE TABLE IF NOT EXISTS plants (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    name       VARCHAR(100) NOT NULL UNIQUE,
    location   VARCHAR(255) NOT NULL,
    latitude   DECIMAL(10,8),
    longitude  DECIMAL(11,8),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 10. Units
CREATE TABLE IF NOT EXISTS units (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    plant_id   INT NOT NULL,
    name       VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (plant_id) REFERENCES plants(id),
    UNIQUE KEY uq_plant_unit (plant_id, name)
);

-- 11. Guides
CREATE TABLE IF NOT EXISTS guides (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    user_id     INT NOT NULL UNIQUE,
    employee_id VARCHAR(50) NOT NULL UNIQUE,
    designation VARCHAR(100) NOT NULL,
    grade       VARCHAR(10) NOT NULL,
    plant_id    INT NOT NULL,
    department  VARCHAR(100) NOT NULL,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id)  REFERENCES users(id),
    FOREIGN KEY (plant_id) REFERENCES plants(id)
);

-- 12. Projects
CREATE TABLE IF NOT EXISTS projects (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    title         VARCHAR(255) NOT NULL,
    description   TEXT NOT NULL,
    sector        ENUM('IT','Management') NOT NULL,
    guide_id      INT NOT NULL,
    plant_id      INT NOT NULL,
    status        ENUM('Draft','Pending HRD Approval','Approved','Rejected') DEFAULT 'Pending HRD Approval',
    max_interns   INT NOT NULL DEFAULT 1,
    project_type  VARCHAR(50) NULL,
    tech_stack    VARCHAR(500) NULL,
    approved_by   INT NULL,
    approved_at   TIMESTAMP NULL DEFAULT NULL,
    is_deleted    BOOLEAN DEFAULT FALSE,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (guide_id)    REFERENCES guides(id),
    FOREIGN KEY (plant_id)    REFERENCES plants(id),
    FOREIGN KEY (approved_by) REFERENCES users(id)
);

-- 13. Assignments
CREATE TABLE IF NOT EXISTS assignments (
    id             INT AUTO_INCREMENT PRIMARY KEY,
    application_id INT NOT NULL UNIQUE,
    student_id     INT NOT NULL,
    project_id     INT NOT NULL,
    guide_id       INT NOT NULL,
    plant_id       INT NOT NULL,
    unit_id        INT NOT NULL,
    start_date     DATE NOT NULL,
    end_date       DATE NOT NULL,
    stipend_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    status         ENUM('Active','Completed','Terminated') DEFAULT 'Active',
    created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (application_id) REFERENCES applications(id),
    FOREIGN KEY (student_id)     REFERENCES students(id),
    FOREIGN KEY (project_id)     REFERENCES projects(id),
    FOREIGN KEY (guide_id)       REFERENCES guides(id),
    FOREIGN KEY (plant_id)       REFERENCES plants(id),
    FOREIGN KEY (unit_id)        REFERENCES units(id)
);

-- 14. Attendance
CREATE TABLE IF NOT EXISTS attendance (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    assignment_id INT NOT NULL,
    student_id    INT NOT NULL,
    date          DATE NOT NULL,
    status        ENUM('Present','Absent','Leave') NOT NULL,
    marked_by     INT NOT NULL,
    marked_time   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ip_address    VARCHAR(45),
    latitude      DECIMAL(10,8),
    longitude     DECIMAL(11,8),
    FOREIGN KEY (assignment_id) REFERENCES assignments(id),
    FOREIGN KEY (student_id)    REFERENCES students(id),
    UNIQUE KEY uq_assignment_date (assignment_id, date),
    INDEX idx_attendance_date (date)
);

-- 15. Monthly Reports
CREATE TABLE IF NOT EXISTS monthly_reports (
    id               INT AUTO_INCREMENT PRIMARY KEY,
    assignment_id    INT NOT NULL,
    student_id       INT NOT NULL,
    report_month     VARCHAR(7) NOT NULL,
    report_file_path VARCHAR(255) NOT NULL,
    report_content   TEXT,
    status           ENUM('Submitted','Approved','Rejected') DEFAULT 'Submitted',
    submitted_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reviewed_by      INT NULL,
    reviewed_at      TIMESTAMP NULL DEFAULT NULL,
    FOREIGN KEY (assignment_id) REFERENCES assignments(id),
    FOREIGN KEY (student_id)    REFERENCES students(id),
    FOREIGN KEY (reviewed_by)   REFERENCES users(id),
    UNIQUE KEY uq_assignment_month (assignment_id, report_month)
);

-- 16. Guide Remarks
CREATE TABLE IF NOT EXISTS guide_remarks (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    assignment_id   INT NOT NULL,
    report_id       INT NULL,
    guide_id        INT NOT NULL,
    remarks         TEXT NOT NULL,
    rating          ENUM('A','B','C','D') NOT NULL,
    evaluation_type ENUM('Monthly','Final') NOT NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (assignment_id) REFERENCES assignments(id),
    FOREIGN KEY (report_id)     REFERENCES monthly_reports(id),
    FOREIGN KEY (guide_id)      REFERENCES guides(id)
);

-- 17. Bank Details
CREATE TABLE IF NOT EXISTS bank_details (
    id                   INT AUTO_INCREMENT PRIMARY KEY,
    student_id           INT NOT NULL UNIQUE,
    account_holder_name  VARCHAR(150) NOT NULL,
    bank_name            VARCHAR(150) NOT NULL,
    account_number       VARCHAR(50) NOT NULL,
    ifsc_code            VARCHAR(20) NOT NULL,
    branch_name          VARCHAR(150) NOT NULL,
    pan_number           VARCHAR(15) NOT NULL,
    cancel_cheque_url    VARCHAR(255) NOT NULL,
    created_at           TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at           TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id)
);

-- 18. Payment Notifications
CREATE TABLE IF NOT EXISTS payment_notifications (
    id                   INT AUTO_INCREMENT PRIMARY KEY,
    assignment_id        INT NOT NULL,
    student_id           INT NOT NULL,
    report_month         VARCHAR(7) NOT NULL,
    amount               DECIMAL(10,2) NOT NULL,
    status               ENUM('Pending HRD Forward','HRD Forwarded','Admin Approved','Disbursed')
                         DEFAULT 'Pending HRD Forward',
    forwarded_by_hrd_at  TIMESTAMP NULL DEFAULT NULL,
    approved_by_admin_at TIMESTAMP NULL DEFAULT NULL,
    payment_reference_no VARCHAR(100),
    payment_date         TIMESTAMP NULL DEFAULT NULL,
    created_at           TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (assignment_id) REFERENCES assignments(id),
    FOREIGN KEY (student_id)    REFERENCES students(id),
    UNIQUE KEY uq_assignment_payment_month (assignment_id, report_month)
);

-- 19. Certificates
CREATE TABLE IF NOT EXISTS certificates (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    assignment_id   INT NOT NULL UNIQUE,
    student_id      INT NOT NULL,
    certificate_no  VARCHAR(100) NOT NULL UNIQUE,
    issue_date      DATE NOT NULL,
    certificate_url VARCHAR(255) NOT NULL,
    generated_by    INT NOT NULL,
    status          ENUM('Draft','Issued') DEFAULT 'Draft',
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (assignment_id) REFERENCES assignments(id),
    FOREIGN KEY (student_id)    REFERENCES students(id),
    FOREIGN KEY (generated_by)  REFERENCES users(id)
);

-- 20. Notifications
CREATE TABLE IF NOT EXISTS notifications (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    user_id    INT NOT NULL,
    title      VARCHAR(250) NOT NULL,
    message    TEXT NOT NULL,
    type       ENUM('Email','In-App') DEFAULT 'In-App',
    is_read    BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX idx_notif_user_read (user_id, is_read)
);

-- 21. Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    user_id     INT NULL,
    action_type VARCHAR(50) NOT NULL,
    table_name  VARCHAR(50) NOT NULL,
    record_id   INT NULL,
    old_values  JSON,
    new_values  JSON,
    ip_address  VARCHAR(45),
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_audit_user  (user_id),
    INDEX idx_audit_table (table_name),
    INDEX idx_audit_time  (created_at)
);

-- 22. Permissions
CREATE TABLE IF NOT EXISTS permissions (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    name       VARCHAR(100) NOT NULL UNIQUE,
    code       VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 23. Role Permissions (Mapping Table)
CREATE TABLE IF NOT EXISTS role_permissions (
    role_id       INT NOT NULL,
    permission_id INT NOT NULL,
    PRIMARY KEY (role_id, permission_id),
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
    FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
);

-- 24. Student Verification (Eligible Student Email List)
CREATE TABLE IF NOT EXISTS student_verification (
    id                INT AUTO_INCREMENT PRIMARY KEY,
    college_id        INT NOT NULL,
    email             VARCHAR(100) NOT NULL UNIQUE,
    student_name      VARCHAR(150) NOT NULL,
    enrollment_number VARCHAR(50) NOT NULL,
    program           VARCHAR(100) NOT NULL,
    semester          VARCHAR(20) NOT NULL,
    batch             VARCHAR(20) NOT NULL,
    sector            ENUM('IT','Management') NOT NULL,
    created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (college_id) REFERENCES colleges(id) ON DELETE CASCADE,
    INDEX idx_student_verification_email (email)
);

-- 25. Project Skills
CREATE TABLE IF NOT EXISTS project_skills (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    skill_name VARCHAR(100) NOT NULL,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- 26. Project Approvals (Plant HRD)
CREATE TABLE IF NOT EXISTS project_approvals (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    project_id  INT NOT NULL,
    hrd_user_id INT NOT NULL,
    remarks     TEXT,
    status      VARCHAR(50) NOT NULL,
    approved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (hrd_user_id) REFERENCES users(id)
);

-- 27. Committee Reviews (Project Evaluation Committee)
CREATE TABLE IF NOT EXISTS committee_reviews (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    project_id  INT NOT NULL,
    reviewer_id INT NOT NULL,
    comments    TEXT NOT NULL,
    status      VARCHAR(50) NOT NULL,
    reviewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewer_id) REFERENCES users(id)
);

-- 28. Director Approvals (Director Personnel)
CREATE TABLE IF NOT EXISTS director_approvals (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    project_id  INT NOT NULL,
    director_id INT NOT NULL,
    comments    TEXT,
    status      VARCHAR(50) NOT NULL,
    approved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (director_id) REFERENCES users(id)
);

-- 29. HRD Remarks (Final Intern evaluation)
CREATE TABLE IF NOT EXISTS hrd_remarks (
    id             INT AUTO_INCREMENT PRIMARY KEY,
    assignment_id  INT NOT NULL,
    hrd_user_id    INT NOT NULL,
    remarks        TEXT NOT NULL,
    recommendation VARCHAR(50) NOT NULL,
    created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE,
    FOREIGN KEY (hrd_user_id) REFERENCES users(id)
);

-- 30. Payments (Actual Stipend Transactions)
CREATE TABLE IF NOT EXISTS payments (
    id                    INT AUTO_INCREMENT PRIMARY KEY,
    assignment_id         INT NOT NULL,
    student_id            INT NOT NULL,
    report_month          VARCHAR(7) NOT NULL,
    amount                DECIMAL(10,2) NOT NULL,
    status                VARCHAR(50) DEFAULT 'Pending',
    transaction_reference VARCHAR(100) UNIQUE,
    paid_at               TIMESTAMP NULL DEFAULT NULL,
    created_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES students(id)
);
