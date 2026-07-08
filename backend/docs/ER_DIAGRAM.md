# SAIL Internship Management System - ER Diagram

This document contains the entity-relationship design of the database.

```mermaid
erDiagram
    roles {
        int id PK
        string name UK
        string description
    }
    users {
        int id PK
        string email UK
        string password_hash
        string first_name
        string last_name
        int role_id FK
        boolean is_active
        boolean is_deleted
    }
    permissions {
        int id PK
        string name UK
        string code UK
    }
    role_permissions {
        int role_id PK, FK
        int permission_id PK, FK
    }
    colleges {
        int id PK
        string name UK
        int nirf_rank
        string category
        string placement_officer_name
        string placement_officer_email UK
        boolean is_verified
        string approval_letter_url
        string auth_doc_url
        boolean is_deleted
    }
    student_verification {
        int id PK
        int college_id FK
        string email UK
        string student_name
        string enrollment_number
        string program
        string semester
        string batch
        string sector
    }
    students {
        int id PK
        int user_id FK, UK
        int college_id FK
        string enrollment_no
        string branch
        string discipline
        decimal cgpa
        string mobile
        boolean is_verified
    }
    applications {
        int id PK
        int student_id FK
        string sector
        string statement_of_purpose
        string status
        string offer_letter_url
        datetime offer_sent_at
        datetime offer_action_at
        boolean verified_by_college
        boolean is_deleted
    }
    application_documents {
        int id PK
        int application_id FK
        string document_type
        string file_path
    }
    interviews {
        int id PK
        int application_id FK, UK
        datetime interview_date
        string zoom_link
        string status
    }
    interview_scores {
        int id PK
        int interview_id FK
        int interviewer_id FK
        decimal score
        string remarks
        string recommended_status
    }
    plants {
        int id PK
        string name UK
        string location
    }
    units {
        int id PK
        int plant_id FK
        string name
    }
    guides {
        int id PK
        int user_id FK, UK
        string employee_id UK
        string designation
        string grade
        int plant_id FK
        string department
    }
    projects {
        int id PK
        string title
        string description
        string sector
        int guide_id FK
        int plant_id FK
        string status
        int max_interns
        int approved_by FK
        datetime approved_at
        boolean is_deleted
    }
    project_skills {
        int id PK
        int project_id FK
        string skill_name
    }
    project_approvals {
        int id PK
        int project_id FK
        int hrd_user_id FK
        string remarks
        string status
        datetime approved_at
    }
    committee_reviews {
        int id PK
        int project_id FK
        int reviewer_id FK
        string comments
        string status
        datetime reviewed_at
    }
    director_approvals {
        int id PK
        int project_id FK
        int director_id FK
        string comments
        string status
        datetime approved_at
    }
    assignments {
        int id PK
        int application_id FK, UK
        int student_id FK
        int project_id FK
        int guide_id FK
        int plant_id FK
        int unit_id FK
        date start_date
        date end_date
        decimal stipend_amount
        string status
    }
    attendance {
        int id PK
        int assignment_id FK
        int student_id FK
        date date
        string status
        int marked_by FK
        datetime marked_time
        string ip_address
        decimal latitude
        decimal longitude
    }
    monthly_reports {
        int id PK
        int assignment_id FK
        int student_id FK
        string report_month
        string report_file_path
        string report_content
        string status
        datetime submitted_at
        int reviewed_by FK
        datetime reviewed_at
    }
    guide_remarks {
        int id PK
        int assignment_id FK
        int report_id FK
        int guide_id FK
        string remarks
        string rating
        string evaluation_type
    }
    hrd_remarks {
        int id PK
        int assignment_id FK
        int hrd_user_id FK
        string remarks
        string recommendation
        datetime created_at
    }
    bank_details {
        int id PK
        int student_id FK, UK
        string account_holder_name
        string bank_name
        string account_number
        string ifsc_code
        string branch_name
        string pan_number
        string cancel_cheque_url
    }
    payments {
        int id PK
        int assignment_id FK
        int student_id FK
        string report_month
        decimal amount
        string status
        string transaction_reference UK
        datetime paid_at
    }
    payment_notifications {
        int id PK
        int assignment_id FK
        int student_id FK
        string report_month
        decimal amount
        string status
        datetime forwarded_by_hrd_at
        datetime approved_by_admin_at
        string payment_reference_no
        datetime payment_date
    }
    certificates {
        int id PK
        int assignment_id FK, UK
        int student_id FK
        string certificate_no UK
        date issue_date
        string certificate_url
        int generated_by FK
        string status
    }
    notifications {
        int id PK
        int user_id FK
        string title
        string message
        string type
        boolean is_read
    }
    audit_logs {
        int id PK
        int user_id FK
        string action_type
        string table_name
        int record_id
        json old_values
        json new_values
        string ip_address
    }

    roles ||--o{ users : has
    permissions ||--o{ role_permissions : assigns
    roles ||--o{ role_permissions : receives
    colleges ||--o{ students : enrolls
    colleges ||--o{ student_verification : registers
    users ||--o{ students : registers
    students ||--o{ applications : submits
    applications ||--o{ application_documents : contains
    applications ||--o{ interviews : schedules
    interviews ||--o{ interview_scores : scores
    users ||--o{ interview_scores : rates
    plants ||--o{ units : contains
    plants ||--o{ guides : hosts
    users ||--o{ guides : registers
    plants ||--o{ projects : proposes
    guides ||--o{ projects : proposes
    projects ||--o{ project_skills : requires
    projects ||--o{ project_approvals : requires
    users ||--o{ project_approvals : performs
    projects ||--o{ committee_reviews : requires
    users ||--o{ committee_reviews : performs
    projects ||--o{ director_approvals : requires
    users ||--o{ director_approvals : performs
    applications ||--o{ assignments : creates
    students ||--o{ assignments : undertakes
    projects ||--o{ assignments : belongs_to
    guides ||--o{ assignments : supervises
    plants ||--o{ assignments : hosts
    units ||--o{ assignments : hosts
    assignments ||--o{ attendance : has
    assignments ||--o{ monthly_reports : uploads
    assignments ||--o{ guide_remarks : records
    assignments ||--o{ hrd_remarks : records
    monthly_reports ||--o{ guide_remarks : evaluates
    students ||--o{ bank_details : configures
    assignments ||--o{ payments : requests
    assignments ||--o{ payment_notifications : generates
    assignments ||--o{ certificates : completes
    users ||--o{ certificates : generates
    users ||--o{ notifications : receives
    users ||--o{ audit_logs : logs
```