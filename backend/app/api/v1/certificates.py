import os
import uuid
from typing import List, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.api import deps
from app.models import models
from app.schemas import schemas
from app.utils.audit import log_action
from app.services.pdf_service import generate_certificate_pdf

router = APIRouter()

@router.post("/generate", response_model=schemas.CertificateOut, status_code=status.HTTP_201_CREATED)
def generate_completion_certificate(
    cert_in: schemas.CertificateGenerate,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Admin MTI", "Admin SDTD"]))
):
    assignment_id = cert_in.assignment_id
    # Retrieve assignment
    assignment = db.query(models.Assignment).filter(models.Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assignment not found."
        )

    # Check if certificate already exists
    existing_cert = db.query(models.Certificate).filter(models.Certificate.assignment_id == assignment_id).first()
    if existing_cert:
        return existing_cert

    student_user = assignment.student.user
    student_name = f"{student_user.first_name} {student_user.last_name}"
    college_name = assignment.student.college.name
    project_title = assignment.project.title
    
    guide_user = assignment.guide.user
    guide_name = f"{guide_user.first_name} {guide_user.last_name}"
    plant_name = assignment.plant.name

    # Generate a unique certificate number
    # Format: SAIL/IMS/{PLANT_CODE}/{YEAR}/{ASSIGNMENT_ID}
    plant_code = "".join([w[0] for w in plant_name.split() if w.isalnum()]).upper()
    year_str = date.today().strftime("%Y")
    cert_no = f"SAIL/IMS/{plant_code}/{year_str}/{assignment.id:04d}"

    # Generate PDF
    pdf_filename = f"cert_{assignment.id}_{uuid.uuid4().hex[:8]}.pdf"
    try:
        pdf_path = generate_certificate_pdf(
            student_name=student_name,
            college_name=college_name,
            project_title=project_title,
            guide_name=guide_name,
            plant_name=plant_name,
            start_date=assignment.start_date,
            end_date=assignment.end_date,
            certificate_no=cert_no,
            output_filename=pdf_filename
        )
    except Exception as e:
         raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate Certificate PDF: {str(e)}"
        )

    # Save details
    certificate = models.Certificate(
        assignment_id=assignment.id,
        student_id=assignment.student_id,
        certificate_no=cert_no,
        issue_date=date.today(),
        certificate_url=pdf_path,
        generated_by=current_user.id,
        status="Draft"
    )
    db.add(certificate)
    
    # Mark internship assignment as Completed
    assignment.status = "Completed"
    assignment.application.status = "Completed"
    
    db.commit()
    db.refresh(certificate)

    log_action(
        db,
        action_type="GENERATE_CERTIFICATE",
        table_name="certificates",
        record_id=certificate.id,
        user_id=current_user.id,
        new_values={"certificate_no": cert_no, "file_path": pdf_path}
    )

    return certificate

@router.post("/{id}/issue", response_model=schemas.CertificateOut)
def issue_certificate(
    id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Admin MTI", "Admin SDTD"]))
):
    cert = db.query(models.Certificate).filter(models.Certificate.id == id).first()
    if not cert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Certificate not found."
        )

    cert.status = "Issued"
    db.commit()
    db.refresh(cert)

    log_action(
        db,
        action_type="ISSUE_CERTIFICATE",
        table_name="certificates",
        record_id=cert.id,
        user_id=current_user.id
    )

    return cert

@router.get("", response_model=List[schemas.CertificateOut])
def list_certificates(
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    query = db.query(models.Certificate)
    
    if current_user.role.name == "Student":
        student = db.query(models.Student).filter(models.Student.user_id == current_user.id).first()
        if not student:
            return []
        query = query.filter(models.Certificate.student_id == student.id)
    elif current_user.role.name in ["Admin MTI", "Admin SDTD"]:
        # Segregate by sector
        if current_user.role.name == "Admin MTI":
            query = query.join(models.Assignment).filter(models.Assignment.project.has(sector="Management"))
        elif current_user.role.name == "Admin SDTD":
            query = query.join(models.Assignment).filter(models.Assignment.project.has(models.Project.sector.in_(["Technical", "IT"])))

    return query.all()

@router.get("/{id}/download")
def download_certificate(
    id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    cert = db.query(models.Certificate).filter(models.Certificate.id == id).first()
    if not cert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Certificate not found."
        )

    # Restrict students to only download issued certificates of their own
    if current_user.role.name == "Student":
        student = db.query(models.Student).filter(models.Student.user_id == current_user.id).first()
        if not student or cert.student_id != student.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to download this certificate."
            )
        if cert.status != "Issued":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Your certificate has not been formally issued by Admin yet."
            )

    if not os.path.exists(cert.certificate_url):
         raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Certificate file not found on disk. Please contact administrator."
        )

    filename = f"Certificate_{cert.certificate_no.replace('/', '_')}.pdf"
    return FileResponse(
        path=cert.certificate_url,
        media_type="application/pdf",
        filename=filename
    )
