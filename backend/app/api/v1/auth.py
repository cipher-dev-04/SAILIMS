from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status, Request
from app.core.rate_limit import rate_limiter
from sqlalchemy.orm import Session
from app.api import deps
from app.core import security
from app.core.config import settings
from app.models import models
from app.schemas import schemas
from app.utils.audit import log_action

router = APIRouter()

@router.post("/register/student", response_model=schemas.UserOut, status_code=status.HTTP_201_CREATED)
def register_student(
    student_in: schemas.StudentCreate,
    db: Session = Depends(deps.get_db)
):
    # Check if email exists
    existing_user = db.query(models.User).filter(models.User.email == student_in.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
        
    # Get Student role
    student_role = db.query(models.Role).filter(models.Role.name == "Student").first()
    if not student_role:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Student role not initialized"
        )
        
    # Verify College exists and category is valid
    college = db.query(models.College).filter(models.College.id == student_in.college_id).first()
    if not college:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="College not found. The Placement Cell must register first."
        )
        
    if not college.is_verified:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="College has not been verified by Admin yet."
        )

    # Create User
    new_user = models.User(
        email=student_in.email,
        password_hash=security.get_password_hash(student_in.password),
        first_name=student_in.first_name,
        last_name=student_in.last_name,
        role_id=student_role.id,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Create Student profile
    new_student = models.Student(
        user_id=new_user.id,
        college_id=student_in.college_id,
        enrollment_no=student_in.enrollment_no,
        branch=student_in.branch,
        discipline=student_in.discipline,
        cgpa=student_in.cgpa,
        mobile=student_in.mobile,
        is_verified=False # Requires admin review / College cell verification
    )
    db.add(new_student)
    db.commit()
    db.refresh(new_student)

    log_action(
        db, 
        action_type="REGISTER_STUDENT", 
        table_name="students", 
        record_id=new_student.id, 
        user_id=new_user.id
    )
    
    return new_user

@router.post("/register/college", response_model=schemas.CollegeOut, status_code=status.HTTP_201_CREATED)
def register_college(
    college_in: schemas.CollegeCreate,
    db: Session = Depends(deps.get_db)
):
    # Check if placement officer email or name is already registered
    existing_college = db.query(models.College).filter(models.College.name == college_in.name).first()
    if existing_college:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="College name already registered"
        )
        
    if college_in.placement_officer_email:
        existing_user = db.query(models.User).filter(models.User.email == college_in.placement_officer_email).first()
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Placement Officer email already registered as user"
            )

    # Business eligibility validation: Must be IIT, IIM, or Top 50 NIRF
    is_eligible = False
    if college_in.category in ["IIT", "IIM"]:
        is_eligible = True
    elif college_in.category == "Top 50 NIRF" and college_in.nirf_rank <= 50:
        is_eligible = True
        
    if not is_eligible:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only IIT, IIM, and Top 50 NIRF ranked colleges are eligible for this program."
        )

    # Get College Placement Cell Role
    college_role = db.query(models.Role).filter(models.Role.name == "College Placement Cell").first()
    if not college_role:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="College Placement Cell role not initialized"
        )

    # Create Placement Officer User
    new_user = models.User(
        email=college_in.placement_officer_email,
        password_hash=security.get_password_hash(college_in.password),
        first_name="Placement Officer",
        last_name=college_in.name[:50], # Abbreviated last name
        role_id=college_role.id,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Create College record
    new_college = models.College(
        name=college_in.name,
        nirf_rank=college_in.nirf_rank,
        category=college_in.category,
        placement_officer_name=college_in.placement_officer_name,
        placement_officer_email=college_in.placement_officer_email,
        is_verified=False # Admin must approve
    )
    db.add(new_college)
    db.commit()
    db.refresh(new_college)

    log_action(
        db, 
        action_type="REGISTER_COLLEGE", 
        table_name="colleges", 
        record_id=new_college.id, 
        user_id=new_user.id
    )

    return new_college

@router.post("/register/guide", response_model=schemas.UserOut, status_code=status.HTTP_201_CREATED)
def register_guide(
    guide_in: schemas.GuideCreate,
    db: Session = Depends(deps.get_db)
):
    # Check email
    existing_user = db.query(models.User).filter(models.User.email == guide_in.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
        
    # Check Employee ID
    existing_guide = db.query(models.Guide).filter(models.Guide.employee_id == guide_in.employee_id).first()
    if existing_guide:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Employee ID already registered"
        )

    # Check Grade eligibility: Must be E7 and above (e.g. E7, E8, E9, F1 etc.)
    grade_str = guide_in.grade.upper().strip()
    try:
        # Expecting string starting with E and digit or higher. E7, E8, E9 are valid.
        is_eligible = False
        if grade_str.startswith("E"):
            grade_num = int(grade_str[1:])
            if grade_num >= 7:
                is_eligible = True
        elif grade_str.startswith("F"): # Higher than E
            is_eligible = True
    except (ValueError, IndexError):
        is_eligible = False

    if not is_eligible:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Project Guide must be of Grade E7 or above."
        )

    # Validate plant exists
    plant = db.query(models.Plant).filter(models.Plant.id == guide_in.plant_id).first()
    if not plant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Specified SAIL Plant not found"
        )

    # Get Guide Role
    guide_role = db.query(models.Role).filter(models.Role.name == "Project Guide").first()
    if not guide_role:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Project Guide role not initialized"
        )

    # Create User
    new_user = models.User(
        email=guide_in.email,
        password_hash=security.get_password_hash(guide_in.password),
        first_name=guide_in.first_name,
        last_name=guide_in.last_name,
        role_id=guide_role.id,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Create Guide Profile
    new_guide = models.Guide(
        user_id=new_user.id,
        employee_id=guide_in.employee_id,
        designation=guide_in.designation,
        grade=grade_str,
        plant_id=guide_in.plant_id,
        department=guide_in.department
    )
    db.add(new_guide)
    db.commit()
    db.refresh(new_guide)

    log_action(
        db, 
        action_type="REGISTER_GUIDE", 
        table_name="guides", 
        record_id=new_guide.id, 
        user_id=new_user.id
    )

    return new_user

@router.post("/register/committee", response_model=schemas.UserOut, status_code=status.HTTP_201_CREATED)
def register_committee(
    committee_in: schemas.UserCreate,
    db: Session = Depends(deps.get_db)
):
    # Check email
    existing_user = db.query(models.User).filter(models.User.email == committee_in.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    # Get Committee Role
    committee_role = db.query(models.Role).filter(models.Role.name == "Selection Committee").first()
    if not committee_role:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Selection Committee role not initialized"
        )

    # Create User
    new_user = models.User(
        email=committee_in.email,
        password_hash=security.get_password_hash(committee_in.password),
        first_name=committee_in.first_name,
        last_name=committee_in.last_name,
        role_id=committee_role.id,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    log_action(
        db, 
        action_type="REGISTER_COMMITTEE", 
        table_name="users", 
        record_id=new_user.id, 
        user_id=new_user.id
    )

    return new_user

@router.post("/login", response_model=schemas.Token)
def login(
    login_in: schemas.UserLogin,
    request: Request,
    db: Session = Depends(deps.get_db)
):
    # Check rate limit (both IP and Account with exponential backoff)
    import os
    is_testing = os.environ.get("TESTING") == "True"
    client_ip = request.client.host if request.client else "127.0.0.1"

    if not is_testing:
        retry_after, _ = rate_limiter.check_auth_limit(
            ip=client_ip,
            email=login_in.email,
            ip_window=settings.AUTH_IP_WINDOW,
            ip_max=settings.AUTH_IP_MAX_REQUESTS,
            base_backoff=settings.AUTH_BASE_BACKOFF,
            max_backoff=settings.AUTH_MAX_BACKOFF
        )
        if retry_after > 0:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Too many login attempts. Please try again in {retry_after} seconds.",
                headers={"Retry-After": str(retry_after)}
            )

    user = db.query(models.User).filter(models.User.email == login_in.email).first()
    if not user or user.is_deleted:
        if not is_testing:
            rate_limiter.record_auth_failure(client_ip, login_in.email)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect email or password"
        )
        
    if not user.is_active:
        if not is_testing:
            rate_limiter.record_auth_failure(client_ip, login_in.email)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User account is inactive"
        )

    if not security.verify_password(login_in.password, user.password_hash):
        if not is_testing:
            rate_limiter.record_auth_failure(client_ip, login_in.email)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect email or password"
        )

    # Success: reset backoff
    if not is_testing:
        rate_limiter.record_auth_success(client_ip, login_in.email)

    access_token = security.create_access_token(subject=user.id, role=user.role.name)
    refresh_token = security.create_refresh_token(subject=user.id, role=user.role.name)

    log_action(
        db, 
        action_type="LOGIN", 
        table_name="users", 
        record_id=user.id, 
        user_id=user.id
    )

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "role": user.role.name,
        "email": user.email,
        "name": f"{user.first_name} {user.last_name}",
        "user_id": user.id
    }

@router.post("/refresh", response_model=schemas.Token)
def refresh_token(
    refresh_token_str: str,
    db: Session = Depends(deps.get_db)
):
    payload = security.decode_token(refresh_token_str)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token"
        )
        
    token_payload = schemas.TokenPayload(**payload)
    if token_payload.type != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token type, refresh token required"
        )
        
    user_id = token_payload.sub
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User sub not found in token"
        )
        
    user = db.query(models.User).filter(models.User.id == int(user_id)).first()
    if not user or not user.is_active or user.is_deleted:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account is inactive, deleted, or does not exist"
        )

    new_access_token = security.create_access_token(subject=user.id, role=user.role.name)
    new_refresh_token = security.create_refresh_token(subject=user.id, role=user.role.name)

    return {
        "access_token": new_access_token,
        "refresh_token": new_refresh_token,
        "token_type": "bearer",
        "role": user.role.name,
        "email": user.email,
        "name": f"{user.first_name} {user.last_name}",
        "user_id": user.id
    }

@router.get("/me", response_model=schemas.UserOut)
def get_current_user_profile(
    current_user: models.User = Depends(deps.get_current_user)
):
    return current_user

@router.get("/users", response_model=list)
def list_users(
    role_name: str = None,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Super Admin", "Admin MTI", "Admin SDTD"]))
):
    query = db.query(models.User).filter(models.User.is_deleted == False)
    if role_name:
        query = query.join(models.Role).filter(models.Role.name == role_name)
    return [
        {
            "id": u.id,
            "email": u.email,
            "first_name": u.first_name,
            "last_name": u.last_name,
            "role": u.role.name,
            "is_active": u.is_active,
            "created_at": u.created_at.isoformat()
        }
        for u in query.all()
    ]

@router.patch("/users/{user_id}/toggle-active", response_model=schemas.UserOut)
def toggle_user_active(
    user_id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Super Admin", "Admin MTI", "Admin SDTD"]))
):
    user = db.query(models.User).filter(models.User.id == user_id, models.User.is_deleted == False).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    user.is_active = not user.is_active
    db.commit()
    db.refresh(user)
    log_action(db, action_type="TOGGLE_USER_ACTIVE", table_name="users", record_id=user.id, user_id=current_user.id,
               new_values={"is_active": user.is_active})
    return user

@router.post("/create-user", response_model=schemas.UserOut, status_code=status.HTTP_201_CREATED)
def create_user(
    user_in: schemas.SuperAdminUserCreate,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Super Admin", "Admin MTI", "Admin SDTD"]))
):
    """Universal account creation — Super Admin can create any role, Admins can create HRD."""
    existing = db.query(models.User).filter(models.User.email == user_in.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    role = db.query(models.Role).filter(models.Role.id == user_in.role_id).first()
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")

    # Admin MTI/SDTD can only create permitted accounts
    if current_user.role.name in ["Admin MTI", "Admin SDTD"]:
        if role.name not in ["Plant/Unit HRD", "Selection Committee", "College Placement Cell", "Project Guide"]:
            raise HTTPException(status_code=403, detail="Admins can only create HRD, Committee, College, or Guide accounts.")

    # Validation for Project Guide
    if role.name == "Project Guide":
        if not all([user_in.employee_id, user_in.designation, user_in.grade, user_in.plant_id, user_in.department]):
            raise HTTPException(
                status_code=400,
                detail="Guide profile fields (employee_id, designation, grade, plant_id, department) are mandatory."
            )
        # Verify employee_id unique
        existing_guide = db.query(models.Guide).filter(models.Guide.employee_id == user_in.employee_id).first()
        if existing_guide:
            raise HTTPException(status_code=400, detail="Employee ID already registered")

        # Grade validation: E7+
        grade_str = user_in.grade.upper().strip()
        is_eligible = False
        try:
            if grade_str.startswith("E"):
                grade_num = int(grade_str[1:])
                if grade_num >= 7:
                    is_eligible = True
            elif grade_str.startswith("F"):
                is_eligible = True
        except (ValueError, IndexError):
            is_eligible = False
            
        if not is_eligible:
            raise HTTPException(status_code=400, detail="Project Guide must be of Grade E7 or above.")

    # Validation for College Placement Cell
    if role.name == "College Placement Cell":
        if not all([user_in.college_name, user_in.category, user_in.nirf_rank is not None]):
            raise HTTPException(
                status_code=400,
                detail="College profile fields (college_name, category, nirf_rank) are mandatory."
            )
        # Verify college name unique
        existing_col = db.query(models.College).filter(models.College.name == user_in.college_name).first()
        if existing_col:
            raise HTTPException(status_code=400, detail="College name already registered")

        # Category/rank validation
        is_eligible = False
        if user_in.category in ["IIT", "IIM"]:
            is_eligible = True
        elif user_in.category == "Top 50 NIRF" and user_in.nirf_rank <= 50:
            is_eligible = True
            
        if not is_eligible:
            raise HTTPException(status_code=400, detail="Only IIT, IIM, and Top 50 NIRF ranked colleges are eligible.")

    new_user = models.User(
        email=user_in.email,
        password_hash=security.get_password_hash(user_in.password),
        first_name=user_in.first_name,
        last_name=user_in.last_name,
        role_id=role.id,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Create Guide profile if Guide role
    if role.name == "Project Guide":
        guide_profile = models.Guide(
            user_id=new_user.id,
            employee_id=user_in.employee_id,
            designation=user_in.designation,
            grade=user_in.grade.upper().strip(),
            plant_id=user_in.plant_id,
            department=user_in.department
        )
        db.add(guide_profile)
        db.commit()

    # Create College profile if College Placement Cell role
    if role.name == "College Placement Cell":
        college_profile = models.College(
            name=user_in.college_name,
            category=user_in.category,
            nirf_rank=user_in.nirf_rank,
            placement_officer_name=f"{user_in.first_name} {user_in.last_name}",
            placement_officer_email=user_in.email,
            is_verified=True # Admin created, so verified immediately
        )
        db.add(college_profile)
        db.commit()

    log_action(db, "CREATE_USER", "users", new_user.id, current_user.id,
               new_values={"email": new_user.email, "role": role.name})
    return new_user

@router.post("/register/hrd", response_model=schemas.UserOut, status_code=status.HTTP_201_CREATED)
def register_hrd(
    hrd_in: schemas.UserCreate,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Admin MTI", "Admin SDTD"]))
):
    # Check email
    existing_user = db.query(models.User).filter(models.User.email == hrd_in.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    # Get HRD Role
    hrd_role = db.query(models.Role).filter(models.Role.name == "Plant/Unit HRD").first()
    if not hrd_role:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Plant/Unit HRD role not initialized"
        )

    # Create User
    new_user = models.User(
        email=hrd_in.email,
        password_hash=security.get_password_hash(hrd_in.password),
        first_name=hrd_in.first_name,
        last_name=hrd_in.last_name,
        role_id=hrd_role.id,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    log_action(
        db, 
        action_type="REGISTER_HRD", 
        table_name="users", 
        record_id=new_user.id, 
        user_id=current_user.id
    )

    return new_user


# --- SUPER ADMIN EXCLUSIVE ENDPOINTS ---

@router.post("/admin/users", response_model=schemas.UserOut, status_code=status.HTTP_201_CREATED)
def admin_create_user(
    user_in: schemas.SuperAdminUserCreate,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Super Admin"]))
):
    # Check if email exists
    existing_user = db.query(models.User).filter(models.User.email == user_in.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
        
    # Get role
    role = db.query(models.Role).filter(models.Role.id == user_in.role_id).first()
    if not role:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Role not found"
        )

    # If role is Project Guide, validate designation, employee_id, plant_id, department, grade E7+
    if role.name == "Project Guide":
        if not all([user_in.employee_id, user_in.designation, user_in.grade, user_in.plant_id, user_in.department]):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Guide profile fields (employee_id, designation, grade, plant_id, department) are mandatory."
            )
            
        # Verify employee_id unique
        existing_guide = db.query(models.Guide).filter(models.Guide.employee_id == user_in.employee_id).first()
        if existing_guide:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Employee ID already registered"
            )

        # Grade validation: E7+
        grade_str = user_in.grade.upper().strip()
        is_eligible = False
        try:
            if grade_str.startswith("E"):
                grade_num = int(grade_str[1:])
                if grade_num >= 7:
                    is_eligible = True
            elif grade_str.startswith("F"):
                is_eligible = True
        except (ValueError, IndexError):
            is_eligible = False
            
        if not is_eligible:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Guide must have grade E7 or above."
            )

    # Create User
    new_user = models.User(
        email=user_in.email,
        password_hash=security.get_password_hash(user_in.password),
        first_name=user_in.first_name,
        last_name=user_in.last_name,
        role_id=role.id,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    # Create Guide profile if Guide role
    if role.name == "Project Guide":
        guide_profile = models.Guide(
            user_id=new_user.id,
            employee_id=user_in.employee_id,
            designation=user_in.designation,
            grade=user_in.grade.upper().strip(),
            plant_id=user_in.plant_id,
            department=user_in.department
        )
        db.add(guide_profile)
        db.commit()
        
    log_action(
        db,
        action_type="ADMIN_CREATE_USER",
        table_name="users",
        record_id=new_user.id,
        user_id=current_user.id,
        new_values={"email": new_user.email, "role": role.name}
    )

    return new_user

@router.post("/admin/users/{user_id}/reset-password")
def admin_reset_password(
    user_id: int,
    payload: dict,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Super Admin"]))
):
    user = db.query(models.User).filter(models.User.id == user_id, models.User.is_deleted == False).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    new_password = payload.get("password")
    if not new_password or len(new_password) < 6:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must be at least 6 characters long"
        )
    user.password_hash = security.get_password_hash(new_password)
    db.commit()
    log_action(
        db,
        action_type="ADMIN_RESET_PASSWORD",
        table_name="users",
        record_id=user.id,
        user_id=current_user.id
    )
    return {"detail": "Password reset successful"}

@router.get("/admin/audit-logs", response_model=list)
def get_super_admin_audit_logs(
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Super Admin"]))
):
    logs = db.query(models.AuditLog).order_by(models.AuditLog.created_at.desc()).limit(100).all()
    return [
        {
            "id": l.id,
            "user_id": l.user_id,
            "action_type": l.action_type,
            "table_name": l.table_name,
            "record_id": l.record_id,
            "old_values": l.old_values,
            "new_values": l.new_values,
            "ip_address": l.ip_address,
            "created_at": l.created_at.isoformat()
        }
        for l in logs
    ]


@router.get("/audit-logs")
def get_audit_logs(
    limit: int = 200,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Super Admin"]))
):
    logs = db.query(models.AuditLog).order_by(models.AuditLog.created_at.desc()).limit(limit).all()
    return [
        {
            "id": l.id,
            "user_id": l.user_id,
            "action_type": l.action_type,
            "table_name": l.table_name,
            "record_id": l.record_id,
            "old_values": l.old_values,
            "new_values": l.new_values,
            "ip_address": l.ip_address,
            "created_at": l.created_at.isoformat()
        }
        for l in logs
    ]

@router.post("/change-password")
def change_password(
    payload: dict,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    old_password = payload.get("old_password", "")
    new_password = payload.get("new_password", "")
    if not security.verify_password(old_password, current_user.password_hash):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect.")
    if len(new_password) < 8:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="New password must be at least 8 characters.")
    current_user.password_hash = security.get_password_hash(new_password)
    db.commit()
    log_action(db, "CHANGE_PASSWORD", "users", current_user.id, current_user.id)
    return {"detail": "Password changed successfully."}
