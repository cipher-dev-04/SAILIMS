import uuid
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.api import deps
from app.models import models
from app.schemas import schemas
from app.utils.audit import log_action
from app.services.pdf_service import generate_payment_notification_pdf

router = APIRouter()

@router.get("", response_model=List[schemas.PaymentNotificationOut])
def list_payments(
    status_filter: Optional[str] = None,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    query = db.query(models.PaymentNotification)

    # Segregate visibility
    if current_user.role.name == "Student":
        student = db.query(models.Student).filter(models.Student.user_id == current_user.id).first()
        if not student:
            return []
        query = query.filter(models.PaymentNotification.student_id == student.id)
    elif current_user.role.name in ["Admin MTI", "Admin SDTD"]:
        # MTI Admin sees Management, SDTD Admin sees IT
        if current_user.role.name == "Admin MTI":
            query = query.join(models.Assignment).filter(models.Assignment.project.has(sector="Management"))
        elif current_user.role.name == "Admin SDTD":
            query = query.join(models.Assignment).filter(models.Assignment.project.has(models.Project.sector.in_(["Technical", "IT"])))
    elif current_user.role.name == "Plant/Unit HRD":
        # HRD sees their plant payments
        pass

    if status_filter:
        query = query.filter(models.PaymentNotification.status == status_filter)

    return query.all()

@router.post("/{id}/approve", response_model=schemas.PaymentNotificationOut)
def approve_payment(
    id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Admin MTI", "Admin SDTD"]))
):
    payment = db.query(models.PaymentNotification).filter(models.PaymentNotification.id == id).first()
    if not payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment record not found."
        )

    if payment.status != "HRD Forwarded":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Payment request must be forwarded by HRD first. Current status: {payment.status}"
        )

    # Approve
    payment.status = "Admin Approved"
    payment.approved_by_admin_at = datetime.utcnow()
    db.commit()
    db.refresh(payment)

    log_action(
        db,
        action_type="APPROVE_PAYMENT",
        table_name="payment_notifications",
        record_id=payment.id,
        user_id=current_user.id
    )

    return payment

@router.post("/{id}/disburse", response_model=schemas.PaymentNotificationOut)
def disburse_payment(
    id: int,
    disburse_in: schemas.PaymentDisburse,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Admin MTI", "Admin SDTD"]))
):
    payment = db.query(models.PaymentNotification).filter(models.PaymentNotification.id == id).first()
    if not payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment record not found."
        )

    if payment.status != "Admin Approved":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Payment request must be approved by Admin first. Current status: {payment.status}"
        )

    # Get student's banking details to populate PDF advice
    bank_details = db.query(models.BankDetails).filter(models.BankDetails.student_id == payment.student_id).first()
    if not bank_details:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Student bank details are missing. Cannot disburse stipend."
        )

    student_user = payment.assignment.student.user
    student_name = f"{student_user.first_name} {student_user.last_name}"

    # Generate PDF Payment Advice
    pdf_filename = f"payment_advice_{payment.id}_{uuid.uuid4().hex[:8]}.pdf"
    try:
        generate_payment_notification_pdf(
            student_name=student_name,
            bank_name=bank_details.bank_name,
            account_no=bank_details.account_number,
            ifsc=bank_details.ifsc_code,
            month=payment.report_month,
            amount=float(payment.amount),
            output_filename=pdf_filename
        )
    except Exception as e:
         raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate Payment Advice PDF: {str(e)}"
        )

    # Complete disbursement
    payment.status = "Disbursed"
    payment.payment_reference_no = disburse_in.payment_reference_no
    payment.payment_date = datetime.utcnow()
    
    db.commit()
    db.refresh(payment)

    log_action(
        db,
        action_type="DISBURSE_PAYMENT",
        table_name="payment_notifications",
        record_id=payment.id,
        user_id=current_user.id,
        new_values={"ref_no": disburse_in.payment_reference_no}
    )

    return payment

@router.get("/{id}", response_model=schemas.PaymentNotificationOut)
def get_payment(
    id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    payment = db.query(models.PaymentNotification).filter(models.PaymentNotification.id == id).first()
    if not payment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Payment not found.")
    return payment
