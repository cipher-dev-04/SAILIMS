import os
import shutil
import uuid
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from app.api import deps
from app.core.config import settings
from app.models import models
from app.schemas import schemas
from app.utils.audit import log_action
from app.services.pdf_service import generate_offer_letter_pdf

router = APIRouter()

@router.post("", response_model=schemas.ApplicationOut, status_code=status.HTTP_201_CREATED)
def create_application_draft(
    app_in: schemas.ApplicationCreate,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Student"]))
):
    student = db.query(models.Student).filter(models.Student.user_id == current_user.id).first()
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student profile not found. Please complete profile details first."
        )

    # Check if student already has a pending or active application
    existing_app = db.query(models.Application).filter(
        models.Application.student_id == student.id,
        models.Application.status.notin_(["Rejected", "Completed", "Offer Rejected"])
    ).first()

    if existing_app:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"You already have an active application in state: {existing_app.status}"
        )

    # Validate college is verified
    if not student.college.is_verified:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your college placement cell is not verified yet. Application cannot be created."
        )

    # Validate student is verified (e.g. checked NIRF eligibility)
    # Usually, we verify student details or let the student submit first.
    # Let's create the application draft.
    application = models.Application(
        student_id=student.id,
        sector=app_in.sector,
        statement_of_purpose=app_in.statement_of_purpose,
        status="Draft"
    )
    db.add(application)
    db.commit()
    db.refresh(application)

    log_action(
        db,
        action_type="CREATE_APPLICATION_DRAFT",
        table_name="applications",
        record_id=application.id,
        user_id=current_user.id
    )

    return application

@router.post("/{id}/submit", response_model=schemas.ApplicationOut)
def submit_application(
    id: int,
    resume: UploadFile = File(...),
    id_proof: UploadFile = File(...),
    photo: UploadFile = File(...),
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Student"]))
):
    student = db.query(models.Student).filter(models.Student.user_id == current_user.id).first()
    application = db.query(models.Application).filter(
        models.Application.id == id,
        models.Application.student_id == student.id,
        models.Application.is_deleted == False
    ).first()

    if not application:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application draft not found"
        )

    if application.status != "Draft":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Application cannot be submitted because it is in status: {application.status}"
        )

    # Validate file formats
    files_to_upload = {
        "Resume": (resume, "resumes", [".pdf"]),
        "ID_Proof": (id_proof, "identity_proofs", [".pdf", ".jpg", ".jpeg", ".png"]),
        "Photograph": (photo, "photographs", [".jpg", ".jpeg", ".png"])
    }

    for doc_type, (upfile, folder, allowed_exts) in files_to_upload.items():
        ext = os.path.splitext(upfile.filename)[1].lower()
        if ext not in allowed_exts:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid file format for {doc_type}. Allowed: {', '.join(allowed_exts)}"
            )

    # Upload files and save documents
    for doc_type, (upfile, folder, _) in files_to_upload.items():
        filename = f"{uuid.uuid4()}_{upfile.filename}"
        file_path = os.path.join(settings.UPLOAD_DIR, folder, filename)
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(upfile.file, buffer)

        # Create Document record
        doc = models.ApplicationDocument(
            application_id=application.id,
            document_type=doc_type,
            file_path=file_path
        )
        db.add(doc)

    application.status = "Submitted"
    db.commit()
    db.refresh(application)

    log_action(
        db,
        action_type="SUBMIT_APPLICATION",
        table_name="applications",
        record_id=application.id,
        user_id=current_user.id
    )

    return application

@router.get("", response_model=List[schemas.ApplicationOut])
def list_applications(
    status_filter: Optional[str] = None,
    sector_filter: Optional[str] = None,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    # Enforce access boundaries
    if current_user.role.name == "Student":
        student = db.query(models.Student).filter(models.Student.user_id == current_user.id).first()
        if not student:
            return []
        query = db.query(models.Application).filter(
            models.Application.student_id == student.id,
            models.Application.is_deleted == False
        )
    elif current_user.role.name in ["Admin MTI", "Admin SDTD"]:
        query = db.query(models.Application).filter(models.Application.is_deleted == False)
        # Segregation: Admin MTI manages Management sector, SDTD manages IT
        if current_user.role.name == "Admin MTI":
            query = query.filter(models.Application.sector == "Management")
        elif current_user.role.name == "Admin SDTD":
            query = query.filter(models.Application.sector == "IT")
    else:
        # Other roles can view applications if needed, or raise forbidden.
        # HRD/Committee might need to view applications assigned. Let's list all for now.
        query = db.query(models.Application).filter(models.Application.is_deleted == False)

    if status_filter:
        query = query.filter(models.Application.status == status_filter)
    if sector_filter:
        query = query.filter(models.Application.sector == sector_filter)

    return query.all()

@router.get("/{id}", response_model=schemas.ApplicationOut)
def get_application(
    id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    application = db.query(models.Application).filter(
        models.Application.id == id,
        models.Application.is_deleted == False
    ).first()
    
    if not application:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )
        
    # Enforce boundary: student can only view their own
    if current_user.role.name == "Student":
        student = db.query(models.Student).filter(models.Student.user_id == current_user.id).first()
        if not student or application.student_id != student.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to view this application."
            )

    return application

@router.post("/{id}/status", response_model=schemas.ApplicationOut)
def update_application_status(
    id: int,
    status_update: schemas.ApplicationStatusUpdate,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Admin MTI", "Admin SDTD"]))
):
    application = db.query(models.Application).filter(
        models.Application.id == id,
        models.Application.is_deleted == False
    ).first()
    
    if not application:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )

    # Validate roles match sector
    if current_user.role.name == "Admin MTI" and application.sector != "Management":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin MTI can only manage Management applications."
        )
    if current_user.role.name == "Admin SDTD" and application.sector != "IT":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin SDTD can only manage IT applications."
        )

    old_status = application.status
    application.status = status_update.status
    db.commit()
    db.refresh(application)

    log_action(
        db,
        action_type="UPDATE_APPLICATION_STATUS",
        table_name="applications",
        record_id=application.id,
        user_id=current_user.id,
        old_values={"status": old_status},
        new_values={"status": application.status}
    )

    return application

@router.post("/{id}/offer/generate", response_model=schemas.ApplicationOut)
def generate_offer_letter(
    id: int,
    stipend_amount: float = Form(..., ge=0),
    duration_months: int = Form(2, ge=2, le=4), # Normal: 2, Max: 4
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Admin MTI", "Admin SDTD"]))
):
    application = db.query(models.Application).filter(
        models.Application.id == id,
        models.Application.is_deleted == False
    ).first()
    
    if not application:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )

    if application.status not in ["Selected", "Interviewed"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Offer letter can only be generated for Selected or Interviewed candidates."
        )

    student_user = application.student.user
    student_name = f"{student_user.first_name} {student_user.last_name}"
    college_name = application.student.college.name
    discipline = application.sector

    # Generate PDF
    pdf_filename = f"offer_{application.id}_{uuid.uuid4().hex[:8]}.pdf"
    try:
        pdf_path = generate_offer_letter_pdf(
            student_name=student_name,
            college_name=college_name,
            discipline=discipline,
            duration_months=duration_months,
            stipend_amount=stipend_amount,
            output_filename=pdf_filename
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate PDF Offer Letter: {str(e)}"
        )

    # Save details
    application.offer_letter_url = pdf_path
    application.status = "Offer Sent"
    application.offer_sent_at = datetime.utcnow()
    db.commit()
    db.refresh(application)

    log_action(
        db,
        action_type="GENERATE_OFFER_LETTER",
        table_name="applications",
        record_id=application.id,
        user_id=current_user.id,
        new_values={"offer_letter_url": pdf_path, "status": "Offer Sent", "stipend": stipend_amount}
    )

    return application

@router.post("/{id}/offer/action", response_model=schemas.ApplicationOut)
def offer_action(
    id: int,
    action_in: schemas.OfferAction,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Student"]))
):
    student = db.query(models.Student).filter(models.Student.user_id == current_user.id).first()
    application = db.query(models.Application).filter(
        models.Application.id == id,
        models.Application.student_id == student.id,
        models.Application.is_deleted == False
    ).first()

    if not application:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )

    if application.status != "Offer Sent":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No offer letter is currently sent or active for this application."
        )

    if action_in.action.strip().capitalize() == "Accept":
        application.status = "Offer Accepted"
    elif action_in.action.strip().capitalize() == "Reject":
        application.status = "Offer Rejected"
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid action. Must be 'Accept' or 'Reject'."
        )

    application.offer_action_at = datetime.utcnow()
    db.commit()
    db.refresh(application)

    log_action(
        db,
        action_type=f"OFFER_{action_in.action.upper()}",
        table_name="applications",
        record_id=application.id,
        user_id=current_user.id
    )

    return application
