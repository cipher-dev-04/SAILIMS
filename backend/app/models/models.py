from sqlalchemy import Column, Integer, String, Boolean, DateTime, Date, ForeignKey, Text, JSON, UniqueConstraint, CheckConstraint, Index, Table
from sqlalchemy import Numeric as Decimal
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base

class Role(Base):
    __tablename__ = "roles"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(50), nullable=False, unique=True)
    description = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    users = relationship("User", back_populates="role")

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    email = Column(String(100), nullable=False, unique=True, index=True)
    password_hash = Column(String(255), nullable=False)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    role_id = Column(Integer, ForeignKey("roles.id"), nullable=False, index=True)
    is_active = Column(Boolean, default=True)
    is_deleted = Column(Boolean, default=False)
    deleted_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    role = relationship("Role", back_populates="users")
    student = relationship("Student", back_populates="user", uselist=False)
    guide = relationship("Guide", back_populates="user", uselist=False)
    interview_scores = relationship("InterviewScore", back_populates="interviewer")
    approved_projects = relationship("Project", back_populates="approver")
    certificates_issued = relationship("Certificate", back_populates="generator")

class College(Base):
    __tablename__ = "colleges"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(255), nullable=False, unique=True)
    nirf_rank = Column(Integer, nullable=False)
    category = Column(String(20), nullable=False) # 'IIM', 'IIT', 'Top 50 NIRF'
    placement_officer_name = Column(String(150), nullable=True)
    placement_officer_email = Column(String(100), nullable=True, unique=True)
    is_verified = Column(Boolean, default=False)
    approval_letter_url = Column(String(255), nullable=True)
    auth_doc_url = Column(String(255), nullable=True)
    is_deleted = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    students = relationship("Student", back_populates="college")

class Student(Base):
    __tablename__ = "students"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True)
    college_id = Column(Integer, ForeignKey("colleges.id"), nullable=False)
    enrollment_no = Column(String(50), nullable=False)
    branch = Column(String(100), nullable=False)
    discipline = Column(String(20), nullable=False) # 'IT', 'Management'
    cgpa = Column(Decimal(4, 2), nullable=False)
    mobile = Column(String(15), nullable=False)
    is_verified = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="student")
    college = relationship("College", back_populates="students")
    applications = relationship("Application", back_populates="student")
    bank_details = relationship("BankDetails", back_populates="student", uselist=False)
    assignments = relationship("Assignment", back_populates="student")

class Application(Base):
    __tablename__ = "applications"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    sector = Column(String(20), nullable=False) # 'IT', 'Management'
    statement_of_purpose = Column(Text, nullable=False)
    status = Column(String(50), default="Draft", index=True) # 'Draft', 'Submitted', 'Under Review', etc.
    project_preference_1_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    project_preference_2_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    project_preference_3_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    offer_letter_url = Column(String(255), nullable=True)
    offer_sent_at = Column(DateTime, nullable=True)
    offer_action_at = Column(DateTime, nullable=True)
    verified_by_college = Column(Boolean, default=False)
    college_shortlisted = Column(Boolean, default=False)
    college_shortlisted_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    college_shortlisted_at = Column(DateTime, nullable=True)
    college_rejection_reason = Column(Text, nullable=True)
    college_review_status = Column(String(50), default="Pending")
    is_deleted = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    student = relationship("Student", back_populates="applications")
    documents = relationship("ApplicationDocument", back_populates="application", cascade="all, delete-orphan")
    interview = relationship("Interview", back_populates="application", uselist=False, cascade="all, delete-orphan")
    assignment = relationship("Assignment", back_populates="application", uselist=False)
    project_preference_1 = relationship("Project", foreign_keys=[project_preference_1_id])
    project_preference_2 = relationship("Project", foreign_keys=[project_preference_2_id])
    project_preference_3 = relationship("Project", foreign_keys=[project_preference_3_id])

class ApplicationDocument(Base):
    __tablename__ = "application_documents"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    application_id = Column(Integer, ForeignKey("applications.id"), nullable=False)
    document_type = Column(String(50), nullable=False) # 'Resume', 'ID_Proof', 'Photograph', etc.
    file_path = Column(String(255), nullable=False)
    uploaded_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    application = relationship("Application", back_populates="documents")

class Interview(Base):
    __tablename__ = "interviews"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    application_id = Column(Integer, ForeignKey("applications.id"), nullable=False, unique=True)
    interview_date = Column(DateTime, nullable=False)
    zoom_link = Column(String(500), nullable=False)
    status = Column(String(50), default="Scheduled") # 'Scheduled', 'Conducted', 'Cancelled'
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    application = relationship("Application", back_populates="interview")
    scores = relationship("InterviewScore", back_populates="interview")

class InterviewScore(Base):
    __tablename__ = "interview_scores"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    interview_id = Column(Integer, ForeignKey("interviews.id"), nullable=False)
    interviewer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    score = Column(Decimal(4, 2), nullable=False)
    remarks = Column(Text, nullable=True)
    recommended_status = Column(String(20), nullable=False) # 'Selected', 'Rejected'
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    interview = relationship("Interview", back_populates="scores")
    interviewer = relationship("User", back_populates="interview_scores")

    __table_args__ = (
        UniqueConstraint("interview_id", "interviewer_id", name="uq_interview_interviewer"),
        CheckConstraint("score >= 0.00 AND score <= 10.00", name="chk_interview_score"),
    )

class Plant(Base):
    __tablename__ = "plants"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False, unique=True)
    location = Column(String(255), nullable=False)
    latitude = Column(Decimal(10, 8), nullable=True)
    longitude = Column(Decimal(11, 8), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    units = relationship("Unit", back_populates="plant")
    guides = relationship("Guide", back_populates="plant")
    projects = relationship("Project", back_populates="plant")
    assignments = relationship("Assignment", back_populates="plant")

class Unit(Base):
    __tablename__ = "units"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    plant_id = Column(Integer, ForeignKey("plants.id"), nullable=False)
    name = Column(String(100), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    plant = relationship("Plant", back_populates="units")
    assignments = relationship("Assignment", back_populates="unit")

    __table_args__ = (
        UniqueConstraint("plant_id", "name", name="uq_plant_unit"),
    )

class Guide(Base):
    __tablename__ = "guides"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True)
    employee_id = Column(String(50), nullable=False, unique=True)
    designation = Column(String(100), nullable=False)
    grade = Column(String(10), nullable=False) # Grade E7 or above
    plant_id = Column(Integer, ForeignKey("plants.id"), nullable=False)
    department = Column(String(100), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="guide")
    plant = relationship("Plant", back_populates="guides")
    projects = relationship("Project", back_populates="guide")
    assignments = relationship("Assignment", back_populates="guide")

class Project(Base):
    __tablename__ = "projects"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    sector = Column(String(20), nullable=False) # 'IT', 'Management'
    guide_id = Column(Integer, ForeignKey("guides.id"), nullable=False)
    plant_id = Column(Integer, ForeignKey("plants.id"), nullable=False)
    status = Column(String(50), default="Draft") # 'Draft', 'Pending HRD Approval', 'Approved', 'Rejected'
    max_interns = Column(Integer, default=1)
    project_type = Column(String(50), nullable=True) # 'Stipendiary', 'Honorary'
    tech_stack = Column(String(500), nullable=True)
    approved_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    approved_at = Column(DateTime, nullable=True)
    is_deleted = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    guide = relationship("Guide", back_populates="projects")
    plant = relationship("Plant", back_populates="projects")
    approver = relationship("User", back_populates="approved_projects")
    assignments = relationship("Assignment", back_populates="project")

class Assignment(Base):
    __tablename__ = "assignments"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    application_id = Column(Integer, ForeignKey("applications.id"), nullable=False, unique=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    guide_id = Column(Integer, ForeignKey("guides.id"), nullable=False)
    plant_id = Column(Integer, ForeignKey("plants.id"), nullable=False)
    unit_id = Column(Integer, ForeignKey("units.id"), nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    stipend_amount = Column(Decimal(10, 2), default=0.00)
    status = Column(String(50), default="Active") # 'Active', 'Completed', 'Terminated'
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    application = relationship("Application", back_populates="assignment")
    student = relationship("Student", back_populates="assignments")
    project = relationship("Project", back_populates="assignments")
    guide = relationship("Guide", back_populates="assignments")
    plant = relationship("Plant", back_populates="assignments")
    unit = relationship("Unit", back_populates="assignments")
    attendance_records = relationship("Attendance", back_populates="assignment")
    monthly_reports = relationship("MonthlyReport", back_populates="assignment")
    payment_notifications = relationship("PaymentNotification", back_populates="assignment")
    certificate = relationship("Certificate", back_populates="assignment", uselist=False)

class Attendance(Base):
    __tablename__ = "attendance"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    assignment_id = Column(Integer, ForeignKey("assignments.id"), nullable=False)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    date = Column(Date, nullable=False)
    status = Column(String(20), nullable=False) # 'Present', 'Absent', 'Leave'
    marked_by = Column(Integer, nullable=False) # user_id of student, guide or HR
    marked_time = Column(DateTime, default=datetime.utcnow)
    ip_address = Column(String(45), nullable=True)
    latitude = Column(Decimal(10, 8), nullable=True)
    longitude = Column(Decimal(11, 8), nullable=True)

    # Relationships
    assignment = relationship("Assignment", back_populates="attendance_records")

    __table_args__ = (
        UniqueConstraint("assignment_id", "date", name="uq_assignment_date"),
    )

class MonthlyReport(Base):
    __tablename__ = "monthly_reports"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    assignment_id = Column(Integer, ForeignKey("assignments.id"), nullable=False)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    report_month = Column(String(7), nullable=False) # Format: YYYY-MM
    report_file_path = Column(String(255), nullable=False)
    report_content = Column(Text, nullable=True)
    status = Column(String(50), default="Submitted") # 'Submitted', 'Approved', 'Rejected'
    submitted_at = Column(DateTime, default=datetime.utcnow)
    reviewed_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    reviewed_at = Column(DateTime, nullable=True)

    # Relationships
    assignment = relationship("Assignment", back_populates="monthly_reports")
    remarks = relationship("GuideRemarks", back_populates="monthly_report")

    __table_args__ = (
        UniqueConstraint("assignment_id", "report_month", name="uq_assignment_month"),
    )

class GuideRemarks(Base):
    __tablename__ = "guide_remarks"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    assignment_id = Column(Integer, ForeignKey("assignments.id"), nullable=False)
    report_id = Column(Integer, ForeignKey("monthly_reports.id"), nullable=True)
    guide_id = Column(Integer, ForeignKey("guides.id"), nullable=False)
    remarks = Column(Text, nullable=False)
    rating = Column(String(5), nullable=False) # 'A', 'B', 'C', 'D'
    evaluation_type = Column(String(20), nullable=False) # 'Monthly', 'Final'
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    monthly_report = relationship("MonthlyReport", back_populates="remarks")

class BankDetails(Base):
    __tablename__ = "bank_details"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False, unique=True)
    account_holder_name = Column(String(150), nullable=False)
    bank_name = Column(String(150), nullable=False)
    account_number = Column(String(50), nullable=False)
    ifsc_code = Column(String(20), nullable=False)
    branch_name = Column(String(150), nullable=False)
    pan_number = Column(String(15), nullable=False)
    cancel_cheque_url = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    student = relationship("Student", back_populates="bank_details")

class PaymentNotification(Base):
    __tablename__ = "payment_notifications"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    assignment_id = Column(Integer, ForeignKey("assignments.id"), nullable=False)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    report_month = Column(String(7), nullable=False)
    amount = Column(Decimal(10, 2), nullable=False)
    status = Column(String(50), default="Pending HRD Forward") # 'Pending HRD Forward', 'HRD Forwarded', 'Admin Approved', 'Disbursed'
    forwarded_by_hrd_at = Column(DateTime, nullable=True)
    approved_by_admin_at = Column(DateTime, nullable=True)
    payment_reference_no = Column(String(100), nullable=True)
    payment_date = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    assignment = relationship("Assignment", back_populates="payment_notifications")

    __table_args__ = (
        UniqueConstraint("assignment_id", "report_month", name="uq_assignment_payment_month"),
    )

class Certificate(Base):
    __tablename__ = "certificates"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    assignment_id = Column(Integer, ForeignKey("assignments.id"), nullable=False, unique=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    certificate_no = Column(String(100), nullable=False, unique=True)
    issue_date = Column(Date, nullable=False)
    certificate_url = Column(String(255), nullable=False)
    generated_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    status = Column(String(50), default="Draft") # 'Draft', 'Issued'
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    assignment = relationship("Assignment", back_populates="certificate")
    generator = relationship("User", back_populates="certificates_issued")

class Notification(Base):
    __tablename__ = "notifications"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(250), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(20), default="In-App") # 'Email', 'In-App'
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class AuditLog(Base):
    __tablename__ = "audit_logs"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action_type = Column(String(50), nullable=False)
    table_name = Column(String(50), nullable=False)
    record_id = Column(Integer, nullable=True)
    old_values = Column(JSON, nullable=True)
    new_values = Column(JSON, nullable=True)
    ip_address = Column(String(45), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


# --- NEWLY ADDED MODELS FOR SAILS IMS ---

role_permissions = Table(
    "role_permissions",
    Base.metadata,
    Column("role_id", Integer, ForeignKey("roles.id"), primary_key=True),
    Column("permission_id", Integer, ForeignKey("permissions.id"), primary_key=True)
)

class Permission(Base):
    __tablename__ = "permissions"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False, unique=True)
    code = Column(String(100), nullable=False, unique=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class StudentVerification(Base):
    __tablename__ = "student_verification"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    college_id = Column(Integer, ForeignKey("colleges.id"), nullable=False)
    email = Column(String(100), nullable=False, unique=True, index=True)
    student_name = Column(String(150), nullable=False)
    enrollment_number = Column(String(50), nullable=False)
    program = Column(String(100), nullable=False)
    semester = Column(String(20), nullable=False)
    batch = Column(String(20), nullable=False)
    sector = Column(String(20), nullable=False) # 'IT', 'Management'
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class ProjectSkill(Base):
    __tablename__ = "project_skills"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    skill_name = Column(String(100), nullable=False)

class ProjectApproval(Base):
    __tablename__ = "project_approvals"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    hrd_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    remarks = Column(Text, nullable=True)
    status = Column(String(50), nullable=False) # 'Approved', 'Rejected'
    approved_at = Column(DateTime, default=datetime.utcnow)

class CommitteeReview(Base):
    __tablename__ = "committee_reviews"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    reviewer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    comments = Column(Text, nullable=False)
    status = Column(String(50), nullable=False) # 'Approved', 'Rejected'
    reviewed_at = Column(DateTime, default=datetime.utcnow)

class DirectorApproval(Base):
    __tablename__ = "director_approvals"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    director_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    comments = Column(Text, nullable=True)
    status = Column(String(50), nullable=False) # 'Approved', 'Rejected'
    approved_at = Column(DateTime, default=datetime.utcnow)

class HRDRemarks(Base):
    __tablename__ = "hrd_remarks"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    assignment_id = Column(Integer, ForeignKey("assignments.id"), nullable=False)
    hrd_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    remarks = Column(Text, nullable=False)
    recommendation = Column(String(50), nullable=False) # 'Recommended', 'Rejected'
    created_at = Column(DateTime, default=datetime.utcnow)

class Payment(Base):
    __tablename__ = "payments"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    assignment_id = Column(Integer, ForeignKey("assignments.id"), nullable=False)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    report_month = Column(String(7), nullable=False)
    amount = Column(Decimal(10, 2), nullable=False)
    status = Column(String(50), default="Pending") # 'Pending', 'Success', 'Failed'
    transaction_reference = Column(String(100), unique=True, nullable=True)
    paid_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
