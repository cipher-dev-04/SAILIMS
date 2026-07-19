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
    first_name: str = Field(..., min_length=1, max_length=50, pattern=r"^[a-zA-Z\s\.\-']+$")
    last_name: str = Field(..., min_length=1, max_length=50, pattern=r"^[a-zA-Z\s\.\-']+$")
    role_id: int = Field(..., ge=1)

class UserCreate(UserBase):
    password: str = Field(..., min_length=8, max_length=100)

class UserUpdate(BaseModel):
    first_name: Optional[str] = Field(None, min_length=1, max_length=50, pattern=r"^[a-zA-Z\s\.\-']+$")
    last_name: Optional[str] = Field(None, min_length=1, max_length=50, pattern=r"^[a-zA-Z\s\.\-']+$")
    email: Optional[EmailStr] = None
    password: Optional[str] = Field(None, min_length=8, max_length=100)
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
    password: str = Field(..., min_length=8, max_length=100)

# ─── COLLEGE ──────────────────────────────────────────────────────────────────
class CollegeBase(BaseModel):
    name: str = Field(..., min_length=3, max_length=150, pattern=r"^[a-zA-Z0-9\s\,\.\-\&\(\)]+$")
    nirf_rank: int = Field(..., ge=1, le=1000)
    category: str = Field(..., pattern=r"^(IIT|IIM|Top 50 NIRF)$")
    placement_officer_name: Optional[str] = Field(None, min_length=2, max_length=100, pattern=r"^[a-zA-Z\s\.\-']+$")
    placement_officer_email: Optional[EmailStr] = None

class CollegeCreate(CollegeBase):
    password: str = Field(..., min_length=8, max_length=100)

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
    enrollment_no: str = Field(..., min_length=3, max_length=50, pattern=r"^[a-zA-Z0-9\-\/]+$")
    branch: str = Field(..., min_length=2, max_length=100, pattern=r"^[a-zA-Z0-9\s\-\(\)\&]+$")
    discipline: str = Field(..., min_length=2, max_length=50, pattern=r"^(Technical|Management|IT)$")
    cgpa: Decimal = Field(..., ge=0.00, le=10.00)
    mobile: str = Field(..., pattern=r"^\+?[0-9\s\-]{9,15}$")

class StudentCreate(StudentBase):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=100)
    first_name: str = Field(..., min_length=1, max_length=50, pattern=r"^[a-zA-Z\s\.\-']+$")
    last_name: str = Field(..., min_length=1, max_length=50, pattern=r"^[a-zA-Z\s\.\-']+$")
    college_id: int = Field(..., ge=1)

class StudentUpdate(BaseModel):
    branch: Optional[str] = Field(None, min_length=2, max_length=100, pattern=r"^[a-zA-Z0-9\s\-\(\)\&]+$")
    cgpa: Optional[Decimal] = Field(None, ge=0.00, le=10.00)
    mobile: Optional[str] = Field(None, pattern=r"^\+?[0-9\s\-]{9,15}$")

class StudentSimpleOut(StudentBase):
    id: int
    user_id: int
    college_id: int
    is_verified: bool
    user: UserOut
    college: CollegeBase
    created_at: datetime
    class Config:
        from_attributes = True

class StudentOut(StudentSimpleOut):
    applications: Optional[List["ApplicationOut"]] = []

class ProjectPreferenceOut(BaseModel):
    id: int
    title: str
    description: str
    sector: str
    tech_stack: Optional[str] = None
    project_type: Optional[str] = None
    class Config:
        from_attributes = True

class ApplicationDocumentOut(BaseModel):
    id: int
    application_id: int
    document_type: str
    file_path: str
    uploaded_at: datetime
    class Config:
        from_attributes = True

class ApplicationBase(BaseModel):
    sector: str = Field(..., pattern=r"^(Technical|Management|IT)$")
    statement_of_purpose: str = Field(..., min_length=20, max_length=5000)

class ApplicationCreate(ApplicationBase):
    project_preference_1_id: Optional[int] = Field(None, ge=1)
    project_preference_2_id: Optional[int] = Field(None, ge=1)
    project_preference_3_id: Optional[int] = Field(None, ge=1)

# ─── INTERVIEW ────────────────────────────────────────────────────────────────
class InterviewBase(BaseModel):
    interview_date: datetime
    zoom_link: str = Field(..., pattern=r"^https?://[a-zA-Z0-9\-\.]+\.[a-zA-Z]{2,}(/\S*)?$")

class InterviewCreate(InterviewBase):
    application_id: int = Field(..., ge=1)

class InterviewOut(InterviewBase):
    id: int
    application_id: int
    status: str
    created_at: datetime
    class Config:
        from_attributes = True

class InterviewWithApplicationOut(InterviewOut):
    application: Optional['ApplicationOut'] = None

class ApplicationOut(ApplicationBase):
    id: int
    student_id: int
    status: str
    offer_letter_url: Optional[str] = None
    offer_sent_at: Optional[datetime] = None
    offer_action_at: Optional[datetime] = None
    verified_by_college: bool
    college_shortlisted: bool
    college_shortlisted_by: Optional[int] = None
    college_shortlisted_at: Optional[datetime] = None
    college_rejection_reason: Optional[str] = None
    college_review_status: str
    created_at: datetime
    student: StudentSimpleOut
    project_preference_1_id: Optional[int] = None
    project_preference_2_id: Optional[int] = None
    project_preference_3_id: Optional[int] = None
    project_preference_1: Optional[ProjectPreferenceOut] = None
    project_preference_2: Optional[ProjectPreferenceOut] = None
    project_preference_3: Optional[ProjectPreferenceOut] = None
    documents: List[ApplicationDocumentOut] = []
    interview: Optional[InterviewOut] = None
    class Config:
        from_attributes = True

class ApplicationStatusUpdate(BaseModel):
    status: str = Field(..., pattern=r"^(Draft|Submitted|Pending College Review|Shortlisted by College|Rejected by College|Forwarded to Admin|Verified by Admin|Approved|Under Review|Interview Scheduled|Interviewed|Selected|Offer Sent|Offer Accepted|Offer Rejected|Assigned|Completed|Rejected)$")

class OfferAction(BaseModel):
    action: str = Field(..., pattern=r"^(Accept|Reject)$")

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
    employee_id: str = Field(..., min_length=3, max_length=20, pattern=r"^[a-zA-Z0-9]+$")
    designation: str = Field(..., min_length=2, max_length=100, pattern=r"^[a-zA-Z\s\-]+$")
    grade: str = Field(..., min_length=1, max_length=10, pattern=r"^[E|M|C|F][0-9]+$")
    plant_id: int = Field(..., ge=1)
    department: str = Field(..., min_length=2, max_length=100, pattern=r"^[a-zA-Z\s\-\&]+$")

class GuideCreate(GuideBase):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=100)
    first_name: str = Field(..., min_length=1, max_length=50, pattern=r"^[a-zA-Z\s\.\-']+$")
    last_name: str = Field(..., min_length=1, max_length=50, pattern=r"^[a-zA-Z\s\.\-']+$")

class GuideOut(GuideBase):
    id: int
    user_id: int
    user: UserOut
    plant: PlantBase
    class Config:
        from_attributes = True

# ─── PROJECT ──────────────────────────────────────────────────────────────────
class ProjectBase(BaseModel):
    title: str = Field(..., min_length=3, max_length=150, pattern=r"^[a-zA-Z0-9\s\,\.\-\&\:\'\(\)]+$")
    description: str = Field(..., min_length=10, max_length=2000)
    sector: str = Field(..., pattern=r"^(Technical|Management|IT)$")
    max_interns: int = Field(..., ge=1, le=100)
    tech_stack: Optional[str] = Field(None, max_length=500)

class ProjectCreate(ProjectBase):
    plant_id: int = Field(..., ge=1)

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
    project_type: Optional[str] = None
    class Config:
        from_attributes = True

class ProjectApproval(BaseModel):
    status: str = Field(..., pattern=r"^(Approved|Rejected)$")
    remarks: Optional[str] = Field(None, max_length=1000)

class CommitteeReviewCreate(BaseModel):
    status: str = Field(..., pattern=r"^(Approved|Rejected)$")
    comments: str = Field(..., min_length=10, max_length=1000)

class DirectorApprovalCreate(BaseModel):
    status: str = Field(..., pattern=r"^(Approved|Rejected)$")
    comments: Optional[str] = Field(None, max_length=1000)
    project_type: Optional[str] = Field(None, pattern=r"^(Stipendiary|Honorary)$")

# ─── ASSIGNMENT ───────────────────────────────────────────────────────────────
class AssignmentBase(BaseModel):
    start_date: date
    end_date: date
    stipend_amount: Decimal = Field(..., ge=0.00, le=100000.00)

class AssignmentCreate(AssignmentBase):
    application_id: int = Field(..., ge=1)
    project_id: int = Field(..., ge=1)
    guide_id: int = Field(..., ge=1)
    plant_id: int = Field(..., ge=1)
    unit_id: int = Field(..., ge=1)

class AssignmentOut(AssignmentBase):
    id: int
    application_id: int
    student_id: int
    project_id: int
    guide_id: int
    plant_id: int
    unit_id: int
    status: str
    student: StudentSimpleOut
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
    status: str = Field(..., pattern=r"^(Present|Absent)$")
    latitude: Optional[Decimal] = Field(None, ge=-90.0, le=90.0)
    longitude: Optional[Decimal] = Field(None, ge=-180.0, le=180.0)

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
    status: str = Field(..., pattern=r"^(Present|Absent)$")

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
    remarks: str = Field(..., min_length=1, max_length=1000)
    rating: str = Field(..., pattern=r"^(Excellent|Good|Satisfactory|Unsatisfactory)$")
    evaluation_type: str = Field(..., pattern=r"^(Midterm|Final)$")
    report_id: Optional[int] = Field(None, ge=1)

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
    account_holder_name: str = Field(..., min_length=3, max_length=100, pattern=r"^[a-zA-Z\s\-\']+$")
    bank_name: str = Field(..., min_length=3, max_length=100, pattern=r"^[a-zA-Z\s\-\&\']+$")
    account_number: str = Field(..., min_length=9, max_length=18, pattern=r"^[0-9]+$")
    ifsc_code: str = Field(..., pattern=r"^[A-Z]{4}0[A-Z0-9]{6}$")
    branch_name: str = Field(..., min_length=3, max_length=100, pattern=r"^[a-zA-Z0-9\s\,\.\-\(\)]+$")
    pan_number: str = Field(..., pattern=r"^[A-Z]{5}[0-9]{4}[A-Z]{1}$")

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
    payment_reference_no: str = Field(..., min_length=5, max_length=50, pattern=r"^[a-zA-Z0-9\-]+$")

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

StudentOut.model_rebuild()
ApplicationOut.model_rebuild()
InterviewOut.model_rebuild()
InterviewWithApplicationOut.model_rebuild()
