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

router = APIRouter()

@router.post("/submit", response_model=schemas.MonthlyReportOut, status_code=status.HTTP_201_CREATED)
def upload_monthly_report(
    report_month: str = Form(...), # Format: YYYY-MM
    report_content: Optional[str] = Form(None),
    report_file: UploadFile = File(...),
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Student"]))
):
    student = db.query(models.Student).filter(models.Student.user_id == current_user.id).first()
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student profile not found."
        )

    assignment = db.query(models.Assignment).filter(
        models.Assignment.student_id == student.id,
        models.Assignment.status == "Active"
    ).first()

    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active assignment found to submit reports for."
        )

    # Validate file is a PDF
    ext = os.path.splitext(report_file.filename)[1].lower()
    if ext != ".pdf":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF format is allowed for monthly progress reports."
        )

    # Check if a report for this month was already submitted
    existing_report = db.query(models.MonthlyReport).filter(
        models.MonthlyReport.assignment_id == assignment.id,
        models.MonthlyReport.report_month == report_month
    ).first()

    if existing_report:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Report for month {report_month} has already been submitted."
        )

    # Save PDF locally
    filename = f"report_{assignment.id}_{report_month}_{uuid.uuid4().hex[:8]}.pdf"
    file_path = os.path.join(settings.UPLOAD_DIR, "reports", filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(report_file.file, buffer)

    # Create monthly report record
    report = models.MonthlyReport(
        assignment_id=assignment.id,
        student_id=student.id,
        report_month=report_month,
        report_file_path=file_path,
        report_content=report_content,
        status="Submitted"
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    # Automatically create a payment notification row for this billing month
    # This initializes the stipend request in "Pending HRD Forward" status
    payment_notif = db.query(models.PaymentNotification).filter(
        models.PaymentNotification.assignment_id == assignment.id,
        models.PaymentNotification.report_month == report_month
    ).first()

    if not payment_notif:
        payment_notif = models.PaymentNotification(
            assignment_id=assignment.id,
            student_id=student.id,
            report_month=report_month,
            amount=assignment.stipend_amount,
            status="Pending HRD Forward"
        )
        db.add(payment_notif)
        db.commit()

    log_action(
        db,
        action_type="SUBMIT_MONTHLY_REPORT",
        table_name="monthly_reports",
        record_id=report.id,
        user_id=current_user.id,
        new_values={"report_month": report_month, "file_path": file_path}
    )

    return report

@router.get("/list", response_model=List[schemas.MonthlyReportOut])
def list_reports(
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    query = db.query(models.MonthlyReport)

    if current_user.role.name == "Student":
        student = db.query(models.Student).filter(models.Student.user_id == current_user.id).first()
        if not student:
            return []
        query = query.filter(models.MonthlyReport.student_id == student.id)
        
    elif current_user.role.name == "Project Guide":
        guide = db.query(models.Guide).filter(models.Guide.user_id == current_user.id).first()
        if not guide:
            return []
        # Guide can only view reports for their assignments
        query = query.join(models.Assignment).filter(models.Assignment.guide_id == guide.id)
        
    elif current_user.role.name == "Plant/Unit HRD":
        # HRD can view all or filter by plant
        pass

    return query.all()

@router.post("/{id}/review", response_model=schemas.GuideRemarksOut)
def review_monthly_report(
    id: int,
    remarks_in: schemas.GuideRemarksCreate,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Project Guide"]))
):
    report = db.query(models.MonthlyReport).filter(models.MonthlyReport.id == id).first()
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Monthly report not found."
        )

    guide = db.query(models.Guide).filter(models.Guide.user_id == current_user.id).first()
    if not guide or report.assignment.guide_id != guide.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to review this report as you are not the assigned Guide."
        )

    # Add guide remarks
    remarks_record = models.GuideRemarks(
        assignment_id=report.assignment_id,
        report_id=report.id,
        guide_id=guide.id,
        remarks=remarks_in.remarks,
        rating=remarks_in.rating,
        evaluation_type=remarks_in.evaluation_type
    )
    db.add(remarks_record)

    # Approve report status
    report.status = "Approved"
    report.reviewed_by = current_user.id
    report.reviewed_at = datetime.utcnow()

    # If it is the final evaluation and approved, guide recommends completion
    if remarks_in.evaluation_type == "Final":
        # We can update assignment status or let HRD finalize it.
        pass

    db.commit()
    db.refresh(remarks_record)

    log_action(
        db,
        action_type="REVIEW_MONTHLY_REPORT",
        table_name="guide_remarks",
        record_id=remarks_record.id,
        user_id=current_user.id,
        new_values={"rating": remarks_in.rating, "remarks": remarks_in.remarks}
    )

    return remarks_record

@router.post("/{id}/forward", response_model=schemas.PaymentNotificationOut)
def forward_to_admin(
    id: int, # report_id
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Plant/Unit HRD"]))
):
    report = db.query(models.MonthlyReport).filter(models.MonthlyReport.id == id).first()
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Monthly report not found."
        )

    if report.status != "Approved":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The project guide must approve the report before HRD can verify and forward it."
        )

    # Find the corresponding payment notification
    payment_notif = db.query(models.PaymentNotification).filter(
        models.PaymentNotification.assignment_id == report.assignment_id,
        models.PaymentNotification.report_month == report.report_month
    ).first()

    if not payment_notif:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Stipend record not initialized for this report month."
        )

    if payment_notif.status != "Pending HRD Forward":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Stipend request is already in status: {payment_notif.status}"
        )

    # Verify and forward to Admin MTI/SDTD
    payment_notif.status = "HRD Forwarded"
    payment_notif.forwarded_by_hrd_at = datetime.utcnow()
    db.commit()
    db.refresh(payment_notif)

    log_action(
        db,
        action_type="FORWARD_PAYMENT_TO_ADMIN",
        table_name="payment_notifications",
        record_id=payment_notif.id,
        user_id=current_user.id
    )

    return payment_notif

@router.get("/{id}", response_model=schemas.MonthlyReportOut)
def get_report(
    id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    report = db.query(models.MonthlyReport).filter(models.MonthlyReport.id == id).first()
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found.")
    return report
