import os
import shutil
import uuid
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.api import deps
from app.core.config import settings
from app.models import models
from app.schemas import schemas
from app.utils.audit import log_action
from app.services.pdf_service import generate_offer_letter_pdf, generate_application_form_pdf
from app.utils.file_validation import validate_and_save_upload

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
        models.Application.is_deleted == False,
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
    
    # Validate project preferences if provided
    for pref_id in [app_in.project_preference_1_id, app_in.project_preference_2_id, app_in.project_preference_3_id]:
        if pref_id:
            project = db.query(models.Project).filter(
                models.Project.id == pref_id,
                models.Project.status == "Approved",
                models.Project.is_deleted == False
            ).first()
            if not project:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Project with ID {pref_id} is either not approved or not found"
                )
            # Enforce eligibility: removed exclusivity constraint
            pass

    # Let's create the application draft.
    application = models.Application(
        student_id=student.id,
        sector=app_in.sector,
        statement_of_purpose=app_in.statement_of_purpose,
        project_preference_1_id=app_in.project_preference_1_id,
        project_preference_2_id=app_in.project_preference_2_id,
        project_preference_3_id=app_in.project_preference_3_id,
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
    college_id: UploadFile = File(...),
    aadhar_card: UploadFile = File(...),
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

    # Validate and save files using helper
    files_to_upload = {
        "Resume": (resume, "resumes", [".pdf"]),
        "College_ID": (college_id, "college_ids", [".pdf", ".jpg", ".jpeg", ".png"]),
        "Aadhar_Card": (aadhar_card, "aadhar_cards", [".pdf", ".jpg", ".jpeg", ".png"]),
        "Photograph": (photo, "photographs", [".jpg", ".jpeg"])
    }

    # Clean up any existing documents for this application to avoid clutter
    db.query(models.ApplicationDocument).filter(
        models.ApplicationDocument.application_id == application.id
    ).delete()

    for doc_type, (upfile, folder, allowed_exts) in files_to_upload.items():
        try:
            saved_path = validate_and_save_upload(upfile, allowed_exts, folder)
        except HTTPException as e:
            # Customize validation error to match frontend expectations
            raise HTTPException(
                status_code=e.status_code,
                detail=f"Invalid file format for {doc_type}: {e.detail}" if "signature" in str(e.detail) or "extension" in str(e.detail) else e.detail
            )

        doc = models.ApplicationDocument(
            application_id=application.id,
            document_type=doc_type,
            file_path=saved_path
        )
        db.add(doc)

    application.status = "Pending College Review"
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
    elif current_user.role.name == "College Placement Cell":
        college = db.query(models.College).filter(
            models.College.placement_officer_email == current_user.email,
            models.College.is_deleted == False
        ).first()
        if not college:
            return []
        query = db.query(models.Application).join(models.Student).filter(
            models.Student.college_id == college.id,
            models.Application.is_deleted == False
        )
    elif current_user.role.name in ["Admin MTI", "Admin SDTD"]:
        # Only receive applications that have been shortlisted
        query = db.query(models.Application).filter(
            models.Application.is_deleted == False,
            models.Application.college_shortlisted == True
        )
        # Segregation: Admin MTI manages Management sector, SDTD manages Technical/IT
        if current_user.role.name == "Admin MTI":
            query = query.filter(models.Application.sector == "Management")
        elif current_user.role.name == "Admin SDTD":
            query = query.filter(models.Application.sector.in_(["Technical", "IT"]))
    elif current_user.role.name == "Selection Committee":
        # Selection Committee only receives Admin Verified applications
        query = db.query(models.Application).filter(
            models.Application.is_deleted == False,
            models.Application.status.in_([
                "Verified by Admin", "Interview Scheduled", "Interviewed", "Selected", "Rejected"
            ])
        )
    else:
        # Other roles can view applications if needed, or raise forbidden.
        # HRD/Committee might need to view applications assigned. Let's list all for now.
        query = db.query(models.Application).filter(models.Application.is_deleted == False)

    if status_filter:
        if current_user.role.name == "College Placement Cell" and status_filter in ["Pending Review", "Shortlisted", "Rejected", "Forwarded"]:
            if status_filter == "Pending Review":
                query = query.filter(models.Application.status == "Pending College Review")
            elif status_filter == "Shortlisted":
                query = query.filter(models.Application.status == "Shortlisted by College")
            elif status_filter == "Rejected":
                query = query.filter(models.Application.status == "Rejected by College")
            elif status_filter == "Forwarded":
                query = query.filter(models.Application.status.in_([
                    "Forwarded to Admin", "Verified by Admin", "Interview Scheduled", "Interviewed", "Selected", "Rejected"
                ]))
        else:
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
    elif current_user.role.name == "College Placement Cell":
        college = db.query(models.College).filter(
            models.College.placement_officer_email == current_user.email,
            models.College.is_deleted == False
        ).first()
        if not college or application.student.college_id != college.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to view applications from other colleges."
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
    if current_user.role.name == "Admin SDTD" and application.sector not in ["Technical", "IT"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin SDTD can only manage Technical applications."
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


@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_application_draft(
    id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Student"]))
):
    student = db.query(models.Student).filter(models.Student.user_id == current_user.id).first()
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student profile not found."
        )

    application = db.query(models.Application).filter(
        models.Application.id == id,
        models.Application.student_id == student.id,
        models.Application.status.in_(["Draft", "Submitted", "Pending College Review"]),
        models.Application.is_deleted == False
    ).first()

    if not application:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found or cannot be deleted in current status"
        )

    # Perform deletion
    db.delete(application)
    db.commit()

    log_action(
        db,
        action_type="DELETE_APPLICATION_DRAFT",
        table_name="applications",
        record_id=id,
        user_id=current_user.id
    )
    return


@router.get("/{id}/download")
def download_application_pdf(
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

    # Check permission: Only the student who owns it, or admins/HR roles can download
    if current_user.role.name == "Student":
        student = db.query(models.Student).filter(models.Student.user_id == current_user.id).first()
        if not student or application.student_id != student.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to download this application."
            )

    student_user = application.student.user
    student_name = f"{student_user.first_name} {student_user.last_name}"
    college_name = application.student.college.name
    college_category = application.student.college.category
    
    # Get project preferences details
    p1_title, p1_desc = "", ""
    if application.project_preference_1:
        p1_title = application.project_preference_1.title
        p1_desc = application.project_preference_1.description
        
    p2_title, p2_desc = "", ""
    if application.project_preference_2:
        p2_title = application.project_preference_2.title
        p2_desc = application.project_preference_2.description

    p3_title, p3_desc = "", ""
    if application.project_preference_3:
        p3_title = application.project_preference_3.title
        p3_desc = application.project_preference_3.description

    # Generate PDF
    pdf_filename = f"application_form_{application.id}_{uuid.uuid4().hex[:8]}.pdf"
    try:
        pdf_path = generate_application_form_pdf(
            application_id=application.id,
            status=application.status,
            student_name=student_name,
            email=student_user.email,
            mobile=application.student.mobile,
            enrollment_no=application.student.enrollment_no,
            college_name=college_name,
            college_category=college_category,
            branch=application.student.branch,
            cgpa=float(application.student.cgpa),
            discipline=application.student.discipline,
            sector=application.sector,
            statement_of_purpose=application.statement_of_purpose,
            pref1_title=p1_title,
            pref1_desc=p1_desc,
            pref2_title=p2_title,
            pref2_desc=p2_desc,
            pref3_title=p3_title,
            pref3_desc=p3_desc,
            output_filename=pdf_filename
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate application PDF: {str(e)}"
        )

    return FileResponse(
        pdf_path,
        media_type="application/pdf",
        filename=f"SAIL_Application_{application.id}.pdf"
    )

# --- NEW WORKFLOW ENDPOINTS FOR COLLEGE PLACEMENT CELL ---
from pydantic import BaseModel

class CollegeRejectRequest(BaseModel):
    reason: str

@router.post("/{id}/college-shortlist", response_model=schemas.ApplicationOut)
def college_shortlist_application(
    id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["College Placement Cell"]))
):
    application = db.query(models.Application).filter(
        models.Application.id == id,
        models.Application.is_deleted == False
    ).first()
    
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
        
    college = db.query(models.College).filter(
        models.College.placement_officer_email == current_user.email,
        models.College.is_deleted == False
    ).first()
    
    if not college or application.student.college_id != college.id:
        raise HTTPException(status_code=403, detail="You do not have permission to shortlist applications from other colleges.")
        
    # Count how many have already been shortlisted for this college
    shortlisted_count = db.query(models.Application).join(models.Student).filter(
        models.Student.college_id == college.id,
        models.Application.college_shortlisted == True,
        models.Application.is_deleted == False
    ).count()
    
    if shortlisted_count >= 15:
        raise HTTPException(status_code=400, detail="Maximum limit of 15 shortlisted students has been reached.")
        
    application.college_shortlisted = True
    application.college_review_status = "Shortlisted"
    application.college_shortlisted_by = current_user.id
    application.college_shortlisted_at = datetime.utcnow()
    application.status = "Shortlisted by College"
    
    db.commit()
    db.refresh(application)
    
    log_action(
        db,
        action_type="COLLEGE_SHORTLIST_APPLICATION",
        table_name="applications",
        record_id=application.id,
        user_id=current_user.id
    )
    return application

@router.post("/{id}/college-reject", response_model=schemas.ApplicationOut)
def college_reject_application(
    id: int,
    reject_in: CollegeRejectRequest,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["College Placement Cell"]))
):
    if not reject_in.reason or not reject_in.reason.strip():
        raise HTTPException(status_code=400, detail="Rejection reason is mandatory.")

    application = db.query(models.Application).filter(
        models.Application.id == id,
        models.Application.is_deleted == False
    ).first()
    
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
        
    college = db.query(models.College).filter(
        models.College.placement_officer_email == current_user.email,
        models.College.is_deleted == False
    ).first()
    
    if not college or application.student.college_id != college.id:
        raise HTTPException(status_code=403, detail="You do not have permission to reject applications from other colleges.")
        
    application.college_shortlisted = False
    application.college_review_status = "Rejected"
    application.college_rejection_reason = reject_in.reason.strip()
    application.college_shortlisted_by = current_user.id
    application.college_shortlisted_at = datetime.utcnow()
    application.status = "Rejected by College"
    
    db.commit()
    db.refresh(application)
    
    log_action(
        db,
        action_type="COLLEGE_REJECT_APPLICATION",
        table_name="applications",
        record_id=application.id,
        user_id=current_user.id,
        new_values={"reason": reject_in.reason}
    )
    return application

@router.post("/{id}/college-forward", response_model=schemas.ApplicationOut)
def college_forward_application(
    id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["College Placement Cell"]))
):
    application = db.query(models.Application).filter(
        models.Application.id == id,
        models.Application.is_deleted == False
    ).first()
    
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
        
    college = db.query(models.College).filter(
        models.College.placement_officer_email == current_user.email,
        models.College.is_deleted == False
    ).first()
    
    if not college or application.student.college_id != college.id:
        raise HTTPException(status_code=403, detail="You do not have permission to forward applications from other colleges.")
        
    if not application.college_shortlisted:
        raise HTTPException(status_code=400, detail="Only shortlisted applications can be forwarded to SAIL Admin.")
        
    application.status = "Forwarded to Admin"
    db.commit()
    db.refresh(application)
    
    log_action(
        db,
        action_type="COLLEGE_FORWARD_APPLICATION",
        table_name="applications",
        record_id=application.id,
        user_id=current_user.id
    )
    return application

