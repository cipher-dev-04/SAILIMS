import os
import shutil
import uuid
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from app.api import deps
from app.core.config import settings
from app.models import models
from app.schemas import schemas
from app.utils.audit import log_action

router = APIRouter()

@router.get("/me", response_model=schemas.StudentOut)
def get_my_profile(
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Student"]))
):
    student = db.query(models.Student).filter(models.Student.user_id == current_user.id).first()
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student profile not found"
        )
    return student

@router.put("/me", response_model=schemas.StudentOut)
def update_my_profile(
    student_update: schemas.StudentUpdate,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Student"]))
):
    student = db.query(models.Student).filter(models.Student.user_id == current_user.id).first()
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student profile not found"
        )

    old_values = {"branch": student.branch, "cgpa": float(student.cgpa), "mobile": student.mobile}
    
    if student_update.branch is not None:
        student.branch = student_update.branch
    if student_update.cgpa is not None:
        student.cgpa = student_update.cgpa
    if student_update.mobile is not None:
        student.mobile = student_update.mobile
        
    db.commit()
    db.refresh(student)

    log_action(
        db,
        action_type="UPDATE_STUDENT_PROFILE",
        table_name="students",
        record_id=student.id,
        user_id=current_user.id,
        old_values=old_values,
        new_values={"branch": student.branch, "cgpa": float(student.cgpa), "mobile": student.mobile}
    )

    return student

@router.post("/bank-details", response_model=schemas.BankDetailsOut)
def save_bank_details(
    account_holder_name: str = Form(...),
    bank_name: str = Form(...),
    account_number: str = Form(...),
    ifsc_code: str = Form(...),
    branch_name: str = Form(...),
    pan_number: str = Form(...),
    cancelled_cheque: UploadFile = File(...),
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Student"]))
):
    student = db.query(models.Student).filter(models.Student.user_id == current_user.id).first()
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student profile not found"
        )

    # Validate file format
    ext = os.path.splitext(cancelled_cheque.filename)[1].lower()
    if ext not in [".jpg", ".jpeg", ".png", ".pdf"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF and image files (JPG, PNG) are allowed for cancelled cheque upload."
        )

    # Save file
    filename = f"{uuid.uuid4()}_{cancelled_cheque.filename}"
    file_path = os.path.join(settings.UPLOAD_DIR, "cheques", filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(cancelled_cheque.file, buffer)

    # Check if bank details already exist
    bank_details = db.query(models.BankDetails).filter(models.BankDetails.student_id == student.id).first()
    if bank_details:
        # Update
        bank_details.account_holder_name = account_holder_name
        bank_details.bank_name = bank_name
        bank_details.account_number = account_number
        bank_details.ifsc_code = ifsc_code
        bank_details.branch_name = branch_name
        bank_details.pan_number = pan_number
        bank_details.cancel_cheque_url = file_path
    else:
        # Create
        bank_details = models.BankDetails(
            student_id=student.id,
            account_holder_name=account_holder_name,
            bank_name=bank_name,
            account_number=account_number,
            ifsc_code=ifsc_code,
            branch_name=branch_name,
            pan_number=pan_number,
            cancel_cheque_url=file_path
        )
        db.add(bank_details)

    db.commit()
    db.refresh(bank_details)

    log_action(
        db,
        action_type="SAVE_BANK_DETAILS",
        table_name="bank_details",
        record_id=bank_details.id,
        user_id=current_user.id
    )

    return bank_details

@router.get("/bank-details", response_model=schemas.BankDetailsOut)
def get_bank_details(
    student_id: Optional[int] = None,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Student", "Admin MTI", "Admin SDTD", "Plant/Unit HRD"]))
):
    if current_user.role.name == "Student":
        student = db.query(models.Student).filter(models.Student.user_id == current_user.id).first()
        if not student:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Student profile not found"
            )
        target_student_id = student.id
    else:
        if not student_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="student_id query parameter is required for non-student roles."
            )
        target_student_id = student_id

    bank_details = db.query(models.BankDetails).filter(models.BankDetails.student_id == target_student_id).first()
    if not bank_details:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bank details not found for this student"
        )
    return bank_details

@router.get("", response_model=list)
def list_students(
    college_id: Optional[int] = None,
    is_verified: Optional[bool] = None,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Admin MTI", "Admin SDTD", "Plant/Unit HRD"]))
):
    query = db.query(models.Student)
    if college_id:
        query = query.filter(models.Student.college_id == college_id)
    if is_verified is not None:
        query = query.filter(models.Student.is_verified == is_verified)
    return [
        {
            "id": s.id,
            "user_id": s.user_id,
            "enrollment_no": s.enrollment_no,
            "branch": s.branch,
            "discipline": s.discipline,
            "cgpa": float(s.cgpa),
            "mobile": s.mobile,
            "is_verified": s.is_verified,
            "college": {"id": s.college.id, "name": s.college.name, "category": s.college.category},
            "user": {"first_name": s.user.first_name, "last_name": s.user.last_name, "email": s.user.email},
            "created_at": s.created_at.isoformat()
        }
        for s in query.all()
    ]

@router.get("/{id}", response_model=schemas.StudentOut)
def get_student(
    id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Admin MTI", "Admin SDTD", "Plant/Unit HRD", "Project Guide"]))
):
    student = db.query(models.Student).filter(models.Student.id == id).first()
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")
    return student
