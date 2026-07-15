import os
import shutil
import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
from app.api import deps
from app.core.config import settings
from app.models import models
from app.schemas import schemas
from app.utils.audit import log_action

router = APIRouter()

# NOTE: /me must come before /{id} to avoid FastAPI route collision
@router.get("/me", response_model=schemas.CollegeOut)
def get_my_college(
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["College Placement Cell"]))
):
    college = db.query(models.College).filter(
        models.College.placement_officer_email == current_user.email,
        models.College.is_deleted == False
    ).first()
    if not college:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="College record not found")
    return college

@router.get("/my-students")
def get_my_college_students(
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["College Placement Cell"]))
):
    """Returns all students registered under the placement cell's college."""
    college = db.query(models.College).filter(
        models.College.placement_officer_email == current_user.email,
        models.College.is_deleted == False
    ).first()
    if not college:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="College record not found")

    students = db.query(models.Student).filter(
        models.Student.college_id == college.id
    ).all()

    result = []
    for s in students:
        # Get most recent non-rejected application
        active_app = next(
            (a for a in s.applications if a.status not in ["Rejected", "Completed", "Offer Rejected"]),
            s.applications[0] if s.applications else None
        )
        result.append({
            "id": s.id,
            "enrollment_no": s.enrollment_no,
            "branch": s.branch,
            "discipline": s.discipline,
            "cgpa": float(s.cgpa),
            "mobile": s.mobile,
            "is_verified": s.is_verified,
            "first_name": s.user.first_name,
            "last_name": s.user.last_name,
            "email": s.user.email,
            "application_id": active_app.id if active_app else None,
            "application_status": active_app.status if active_app else "No Application",
            "verified_by_college": active_app.verified_by_college if active_app else False,
            "created_at": s.created_at.isoformat(),
        })
    return result

@router.post("/forward-shortlist", status_code=status.HTTP_200_OK)
def forward_shortlist(
    application_ids: List[int],
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["College Placement Cell"]))
):
    """Mark selected applications as college-verified (shortlisted). Max 15."""
    if len(application_ids) > 15:
        raise HTTPException(status_code=400, detail="Cannot forward more than 15 students.")
    if len(application_ids) == 0:
        raise HTTPException(status_code=400, detail="Select at least 1 student to forward.")

    college = db.query(models.College).filter(
        models.College.placement_officer_email == current_user.email,
        models.College.is_deleted == False
    ).first()
    if not college:
        raise HTTPException(status_code=404, detail="College not found")

    # Reset all previous verifications for this college first
    db.query(models.Application).filter(
        models.Application.student_id.in_(
            db.query(models.Student.id).filter(models.Student.college_id == college.id)
        )
    ).update({"verified_by_college": False}, synchronize_session=False)

    # Mark the chosen ones
    updated = db.query(models.Application).filter(
        models.Application.id.in_(application_ids)
    ).update({"verified_by_college": True}, synchronize_session=False)

    db.commit()
    log_action(db, "FORWARD_SHORTLIST", "applications", college.id, current_user.id,
               new_values={"application_ids": application_ids, "count": updated})
    return {"detail": f"Successfully forwarded {updated} student(s) to SAIL for review."}


# Public search — no auth needed, used by student registration form
@router.get("/search")
def search_colleges(
    q: str = "",
    db: Session = Depends(deps.get_db)
):
    """Public endpoint: search colleges by name for student registration autocomplete."""
    query = db.query(models.College).filter(
        models.College.is_deleted == False,
        models.College.is_verified == True
    )
    if q:
        query = query.filter(models.College.name.ilike(f"%{q}%"))
    colleges = query.limit(8).all()
    return [
        {
            "id": c.id,
            "name": c.name,
            "category": c.category,
            "nirf_rank": c.nirf_rank,
            "is_verified": c.is_verified,
        }
        for c in colleges
    ]

@router.get("", response_model=List[schemas.CollegeOut])
def list_colleges(
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Admin MTI", "Admin SDTD"]))
):
    return db.query(models.College).filter(models.College.is_deleted == False).all()

@router.get("/{id}", response_model=schemas.CollegeOut)
def get_college(
    id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Admin MTI", "Admin SDTD"]))
):
    college = db.query(models.College).filter(models.College.id == id, models.College.is_deleted == False).first()
    if not college:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="College not found")
    return college

@router.put("/{id}/verify", response_model=schemas.CollegeOut)
def verify_college(
    id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Admin MTI", "Admin SDTD"]))
):
    college = db.query(models.College).filter(models.College.id == id, models.College.is_deleted == False).first()
    if not college:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="College not found")
    college.is_verified = True
    db.commit()
    db.refresh(college)
    # activate placement officer
    officer = db.query(models.User).filter(models.User.email == college.placement_officer_email).first()
    if officer:
        officer.is_active = True
        db.commit()
    log_action(db, "VERIFY_COLLEGE", "colleges", college.id, current_user.id)
    return college

@router.post("/{id}/reject", response_model=schemas.CollegeOut)
def reject_college(
    id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Admin MTI", "Admin SDTD"]))
):
    college = db.query(models.College).filter(models.College.id == id, models.College.is_deleted == False).first()
    if not college:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="College not found")
    college.is_verified = False
    college.is_deleted = True
    db.commit()
    db.refresh(college)
    log_action(db, "REJECT_COLLEGE", "colleges", college.id, current_user.id)
    return college

@router.post("/documents", response_model=schemas.CollegeOut)
def upload_college_documents(
    approval_letter: UploadFile = File(None),
    auth_doc: UploadFile = File(None),
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["College Placement Cell"]))
):
    college = db.query(models.College).filter(
        models.College.placement_officer_email == current_user.email,
        models.College.is_deleted == False
    ).first()
    if not college:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="College not found")

    for f in [approval_letter, auth_doc]:
        if f:
            ext = os.path.splitext(f.filename)[1].lower()
            if ext not in [".pdf", ".jpg", ".jpeg", ".png"]:
                raise HTTPException(status_code=400, detail=f"Invalid format for {f.filename}")

    if approval_letter and approval_letter.filename:
        fn = f"{uuid.uuid4()}_{approval_letter.filename}"
        fp = os.path.join(settings.UPLOAD_DIR, "approval_letters", fn)
        with open(fp, "wb") as buf:
            shutil.copyfileobj(approval_letter.file, buf)
        college.approval_letter_url = fp

    if auth_doc and auth_doc.filename:
        fn = f"{uuid.uuid4()}_{auth_doc.filename}"
        fp = os.path.join(settings.UPLOAD_DIR, "auth_docs", fn)
        with open(fp, "wb") as buf:
            shutil.copyfileobj(auth_doc.file, buf)
        college.auth_doc_url = fp

    db.commit()
    db.refresh(college)
    log_action(db, "UPLOAD_COLLEGE_DOCUMENTS", "colleges", college.id, current_user.id)
    return college

@router.post("/students/submit", status_code=status.HTTP_200_OK)
def submit_eligible_students(
    student_emails: List[str],   # plain list of email strings
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["College Placement Cell"]))
):
    college = db.query(models.College).filter(
        models.College.placement_officer_email == current_user.email,
        models.College.is_deleted == False
    ).first()
    if not college:
        raise HTTPException(status_code=404, detail="College not found")
    if not college.is_verified:
        raise HTTPException(status_code=400, detail="College must be verified before submitting students.")

    for email in student_emails:
        email = email.strip().lower()
        existing = db.query(models.StudentVerification).filter(
            models.StudentVerification.email == email
        ).first()
        if not existing:
            db.add(models.StudentVerification(
                college_id=college.id,
                email=email,
                student_name="",
                enrollment_number="",
                program="",
                semester="",
                batch="",
                sector="IT"
            ))
    db.commit()
    log_action(db, "SUBMIT_STUDENT_LIST", "student_verification", college.id, current_user.id,
               new_values={"count": len(student_emails)})
    return {"detail": f"Authorized {len(student_emails)} student email(s)."}
