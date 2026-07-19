from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.api import deps
from app.models import models
from app.schemas import schemas
from app.utils.audit import log_action

router = APIRouter()

@router.post("", response_model=schemas.InterviewWithApplicationOut, status_code=status.HTTP_201_CREATED)
def schedule_interview(
    interview_in: schemas.InterviewCreate,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Admin MTI", "Admin SDTD"]))
):
    # Check if application exists
    application = db.query(models.Application).filter(
        models.Application.id == interview_in.application_id,
        models.Application.is_deleted == False
    ).first()
    
    if not application:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )

    # Check if interview already scheduled for this application
    existing_interview = db.query(models.Interview).filter(
        models.Interview.application_id == interview_in.application_id
    ).first()
    
    if existing_interview:
        # Update existing
        existing_interview.interview_date = interview_in.interview_date
        existing_interview.zoom_link = interview_in.zoom_link
        existing_interview.status = "Scheduled"
        interview = existing_interview
    else:
        # Create new
        interview = models.Interview(
            application_id=interview_in.application_id,
            interview_date=interview_in.interview_date,
            zoom_link=interview_in.zoom_link,
            status="Scheduled"
        )
        db.add(interview)

    # Update application status to Interview Scheduled
    application.status = "Interview Scheduled"
    
    db.commit()
    db.refresh(interview)

    log_action(
        db,
        action_type="SCHEDULE_INTERVIEW",
        table_name="interviews",
        record_id=interview.id,
        user_id=current_user.id
    )

    return interview

@router.get("", response_model=List[schemas.InterviewWithApplicationOut])
def list_interviews(
    status_filter: Optional[str] = None,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Admin MTI", "Admin SDTD", "Selection Committee"]))
):
    query = db.query(models.Interview).join(models.Application)
    if current_user.role.name == "Selection Committee":
        query = query.filter(
            models.Application.status.in_(["Verified by Admin", "Interview Scheduled", "Interviewed", "Selected"])
        )
    elif current_user.role.name == "Admin MTI":
        query = query.filter(models.Application.sector == "Management")
    elif current_user.role.name == "Admin SDTD":
        query = query.filter(models.Application.sector.in_(["Technical", "IT"]))
        
    if status_filter:
        query = query.filter(models.Interview.status == status_filter)
    
    return query.all()

@router.get("/{id}", response_model=schemas.InterviewWithApplicationOut)
def get_interview(
    id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    interview = db.query(models.Interview).filter(models.Interview.id == id).first()
    if not interview:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview not found"
        )
    return interview

@router.post("/{id}/score", response_model=schemas.InterviewScoreOut, status_code=status.HTTP_201_CREATED)
def submit_interview_score(
    id: int,
    score_in: schemas.InterviewScoreCreate,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Selection Committee"]))
):
    interview = db.query(models.Interview).filter(models.Interview.id == id).first()
    if not interview:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview not found"
        )

    # Check if this committee member already scored this interview
    existing_score = db.query(models.InterviewScore).filter(
        models.InterviewScore.interview_id == id,
        models.InterviewScore.interviewer_id == current_user.id
    ).first()

    if existing_score:
        # Update
        existing_score.score = score_in.score
        existing_score.remarks = score_in.remarks
        existing_score.recommended_status = score_in.recommended_status
        score_record = existing_score
    else:
        # Create
        score_record = models.InterviewScore(
            interview_id=id,
            interviewer_id=current_user.id,
            score=score_in.score,
            remarks=score_in.remarks,
            recommended_status=score_in.recommended_status
        )
        db.add(score_record)

    # Update interview status to Conducted
    interview.status = "Conducted"
    
    # Update application status to Interviewed
    interview.application.status = "Interviewed"
    
    db.commit()
    db.refresh(score_record)

    log_action(
        db,
        action_type="SUBMIT_INTERVIEW_SCORE",
        table_name="interview_scores",
        record_id=score_record.id,
        user_id=current_user.id
    )

    return score_record

@router.get("/{id}/scores", response_model=List[schemas.InterviewScoreOut])
def get_interview_scores(
    id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Super Admin", "Admin MTI", "Admin SDTD", "Plant/Unit HRD", "Director Personnel"]))
):
    scores = db.query(models.InterviewScore).filter(models.InterviewScore.interview_id == id).all()
    return scores

@router.put("/scores/{score_id}", response_model=schemas.InterviewScoreOut)
def super_admin_edit_score(
    score_id: int,
    score_update: schemas.InterviewScoreCreate,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Super Admin"]))
):
    score_record = db.query(models.InterviewScore).filter(models.InterviewScore.id == score_id).first()
    if not score_record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Score record not found"
        )
    old_val = float(score_record.score)
    score_record.score = score_update.score
    score_record.remarks = score_update.remarks
    score_record.recommended_status = score_update.recommended_status
    db.commit()
    db.refresh(score_record)
    
    log_action(
        db,
        action_type="SUPER_ADMIN_EDIT_SCORE",
        table_name="interview_scores",
        record_id=score_record.id,
        user_id=current_user.id,
        old_values={"score": old_val},
        new_values={"score": float(score_record.score)}
    )
    return score_record

@router.post("/{id}/cancel", response_model=schemas.InterviewWithApplicationOut)
def cancel_interview(
    id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Admin MTI", "Admin SDTD"]))
):
    interview = db.query(models.Interview).filter(models.Interview.id == id).first()
    if not interview:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Interview not found")
    if interview.status == "Cancelled":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Interview is already cancelled")
    interview.status = "Cancelled"
    interview.application.status = "Under Review"
    db.commit()
    db.refresh(interview)
    log_action(db, action_type="CANCEL_INTERVIEW", table_name="interviews", record_id=interview.id, user_id=current_user.id)
    return interview
