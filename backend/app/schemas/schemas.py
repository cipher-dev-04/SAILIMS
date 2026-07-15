from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, TYPE_CHECKING
from datetime import datetime, date
from decimal import Decimal

# ─── TOKEN ────────────────────────────────────────────────────────────────────
class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str
    role: str
    email: str
    name: str
    user_id: int

class TokenPayload(BaseModel):
    sub: Optional[str] = None
    role: Optional[str] = None
    type: Optional[str] = None
    exp: Optional[int] = None

# ─── ROLE ─────────────────────────────────────────────────────────────────────
class RoleBase(BaseModel):
    name: str
    description: Optional[str] = None

class RoleOut(RoleBase):
    id: int
    created_at: datetime
    class Config:
        from_attributes = True

# ─── USER ─────────────────────────────────────────────────────────────────────
class UserBase(BaseModel):
    email: EmailStr
    first_name: str
    last_name: str
    role_id: int

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    password: Optional[str] = None
    is_active: Optional[bool] = None

class UserOut(UserBase):
    id: int
    is_active: bool
    role: RoleBase
    created_at: datetime
    class Config:
        from_attributes = True

class UserLogin(BaseModel):
    email: EmailStr
    password: str

# ─── COLLEGE ──────────────────────────────────────────────────────────────────
class CollegeBase(BaseModel):
    name: str
    nirf_rank: int
    category: str
    placement_officer_name: Optional[str] = None
    placement_officer_email: Optional[EmailStr] = None

class CollegeCreate(CollegeBase):
    password: str

class CollegeOut(CollegeBase):
    id: int
    is_verified: bool
    approval_letter_url: Optional[str] = None
    auth_doc_url: Optional[str] = None
    created_at: datetime
    class Config:
        from_attributes = True

# ─── STUDENT ──────────────────────────────────────────────────────────────────
class StudentBase(BaseModel):
    enrollment_no: str
    branch: str
    discipline: str
    cgpa: Decimal
    mobile: str

class StudentCreate(StudentBase):
    email: EmailStr
    password: str
    first_name: str
    last_name: str
    college_id: int

class StudentUpdate(BaseModel):
    branch: Optional[str] = None
    cgpa: Optional[Decimal] = None
    mobile: Optional[str] = None

class StudentOut(StudentBase):
    id: int
    user_id: int
    college_id: int
    is_verified: bool
    user: UserOut
    college: CollegeBase
    created_at: datetime
    class Config:
        from_attributes = True

# ─── APPLICATION ──────────────────────────────────────────────────────────────
class ApplicationBase(BaseModel):
    sector: str
    statement_of_purpose: str

class ApplicationCreate(ApplicationBase):
    pass

class ApplicationOut(ApplicationBase):
    id: int
    student_id: int
    status: str
    offer_letter_url: Optional[str] = None
    offer_sent_at: Optional[datetime] = None
    offer_action_at: Optional[datetime] = None
    verified_by_college: bool
    created_at: datetime
    student: StudentOut
    class Config:
        from_attributes = True

class ApplicationStatusUpdate(BaseModel):
    status: str

class OfferAction(BaseModel):
    action: str

# ─── INTERVIEW ────────────────────────────────────────────────────────────────
class InterviewBase(BaseModel):
    interview_date: datetime
    zoom_link: str

class InterviewCreate(InterviewBase):
    application_id: int

class InterviewOut(InterviewBase):
    id: int
    application_id: int
    status: str
    created_at: datetime
    class Config:
        from_attributes = True

class InterviewScoreCreate(BaseModel):
    score: Decimal = Field(..., ge=0.00, le=10.00)
    remarks: Optional[str] = None
    recommended_status: str

class InterviewScoreOut(BaseModel):
    id: int
    interview_id: int
    interviewer_id: int
    score: Decimal
    remarks: Optional[str] = None
    recommended_status: str
    created_at: datetime
    class Config:
        from_attributes = True

# ─── PLANT & UNIT ─────────────────────────────────────────────────────────────
class UnitBase(BaseModel):
    name: str

class UnitOut(UnitBase):
    id: int
    plant_id: int
    class Config:
        from_attributes = True

class PlantBase(BaseModel):
    name: str
    location: str

class PlantOut(PlantBase):
    id: int
    units: List[UnitOut] = []
    class Config:
        from_attributes = True

# ─── GUIDE ────────────────────────────────────────────────────────────────────
class GuideBase(BaseModel):
    employee_id: str
    designation: str
    grade: str
    plant_id: int
    department: str

class GuideCreate(GuideBase):
    email: EmailStr
    password: str
    first_name: str
    last_name: str

class GuideOut(GuideBase):
    id: int
    user_id: int
    user: UserOut
    plant: PlantBase
    class Config:
        from_attributes = True

# ─── PROJECT ──────────────────────────────────────────────────────────────────
class ProjectBase(BaseModel):
    title: str
    description: str
    sector: str
    max_interns: int

class ProjectCreate(ProjectBase):
    plant_id: int

class ProjectOut(ProjectBase):
    id: int
    guide_id: int
    plant_id: int
    status: str
    approved_by: Optional[int] = None
    approved_at: Optional[datetime] = None
    guide: GuideOut
    plant: PlantBase
    created_at: datetime
    class Config:
        from_attributes = True

class ProjectApproval(BaseModel):
    status: str
    remarks: Optional[str] = None

class CommitteeReviewCreate(BaseModel):
    status: str
    comments: str

class DirectorApprovalCreate(BaseModel):
    status: str
    comments: Optional[str] = None

# ─── ASSIGNMENT ───────────────────────────────────────────────────────────────
class AssignmentBase(BaseModel):
    start_date: date
    end_date: date
    stipend_amount: Decimal

class AssignmentCreate(AssignmentBase):
    application_id: int
    project_id: int
    guide_id: int
    plant_id: int
    unit_id: int

class AssignmentOut(AssignmentBase):
    id: int
    application_id: int
    student_id: int
    project_id: int
    guide_id: int
    plant_id: int
    unit_id: int
    status: str
    student: StudentOut
    project: ProjectOut
    guide: GuideOut
    plant: PlantBase
    unit: UnitBase
    created_at: datetime
    class Config:
        from_attributes = True

# ─── ATTENDANCE ───────────────────────────────────────────────────────────────
class AttendanceMark(BaseModel):
    date: date
    status: str
    latitude: Optional[Decimal] = None
    longitude: Optional[Decimal] = None

class AttendanceOut(BaseModel):
    id: int
    assignment_id: int
    student_id: int
    date: date
    status: str
    marked_by: int
    marked_time: datetime
    ip_address: Optional[str] = None
    latitude: Optional[Decimal] = None
    longitude: Optional[Decimal] = None
    class Config:
        from_attributes = True

class AttendanceOverride(BaseModel):
    status: str

# ─── MONTHLY REPORT ───────────────────────────────────────────────────────────
class MonthlyReportOut(BaseModel):
    id: int
    assignment_id: int
    student_id: int
    report_month: str
    report_file_path: str
    report_content: Optional[str] = None
    status: str
    submitted_at: datetime
    reviewed_by: Optional[int] = None
    reviewed_at: Optional[datetime] = None
    class Config:
        from_attributes = True

# ─── GUIDE REMARKS ────────────────────────────────────────────────────────────
class GuideRemarksCreate(BaseModel):
    remarks: str
    rating: str
    evaluation_type: str
    report_id: Optional[int] = None

class GuideRemarksOut(BaseModel):
    id: int
    assignment_id: int
    report_id: Optional[int] = None
    guide_id: int
    remarks: str
    rating: str
    evaluation_type: str
    created_at: datetime
    class Config:
        from_attributes = True

# ─── BANK DETAILS ─────────────────────────────────────────────────────────────
class BankDetailsBase(BaseModel):
    account_holder_name: str
    bank_name: str
    account_number: str
    ifsc_code: str
    branch_name: str
    pan_number: str

class BankDetailsCreate(BankDetailsBase):
    pass

class BankDetailsOut(BankDetailsBase):
    id: int
    student_id: int
    cancel_cheque_url: str
    created_at: datetime
    class Config:
        from_attributes = True

# ─── PAYMENT ──────────────────────────────────────────────────────────────────
class PaymentNotificationOut(BaseModel):
    id: int
    assignment_id: int
    student_id: int
    report_month: str
    amount: Decimal
    status: str
    forwarded_by_hrd_at: Optional[datetime] = None
    approved_by_admin_at: Optional[datetime] = None
    payment_reference_no: Optional[str] = None
    payment_date: Optional[datetime] = None
    created_at: datetime
    class Config:
        from_attributes = True

class PaymentDisburse(BaseModel):
    payment_reference_no: str

# ─── CERTIFICATE ──────────────────────────────────────────────────────────────
class CertificateOut(BaseModel):
    id: int
    assignment_id: int
    student_id: int
    certificate_no: str
    issue_date: date
    certificate_url: str
    generated_by: int
    status: str
    created_at: datetime
    class Config:
        from_attributes = True

class CertificateGenerate(BaseModel):
    assignment_id: int

# ─── AUDIT LOG ────────────────────────────────────────────────────────────────
class AuditLogOut(BaseModel):
    id: int
    user_id: Optional[int] = None
    action_type: str
    table_name: str
    record_id: Optional[int] = None
    old_values: Optional[dict] = None
    new_values: Optional[dict] = None
    ip_address: Optional[str] = None
    created_at: datetime
    class Config:
        from_attributes = True

# ─── SUPER ADMIN ──────────────────────────────────────────────────────────────
class SuperAdminUserCreate(BaseModel):
    email: EmailStr
    password: str
    first_name: str
    last_name: str
    role_id: int
    employee_id: Optional[str] = None
    designation: Optional[str] = None
    grade: Optional[str] = None
    plant_id: Optional[int] = None
    department: Optional[str] = None
    college_name: Optional[str] = None
    category: Optional[str] = None
    nirf_rank: Optional[int] = None

# ─── STUDENT VERIFICATION ─────────────────────────────────────────────────────
class StudentVerificationCreate(BaseModel):
    student_name: str
    enrollment_number: str
    email: EmailStr
    program: str
    semester: str
    batch: str
    sector: str

# ─── HRD REMARKS ──────────────────────────────────────────────────────────────
class HRDRemarksCreate(BaseModel):
    remarks: str
    recommendation: str
