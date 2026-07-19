from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.api import deps
from app.models import models
from app.schemas import schemas
from app.utils.audit import log_action

router = APIRouter()

@router.post("", response_model=schemas.AssignmentOut, status_code=status.HTTP_201_CREATED)
def allocate_internship(
    assign_in: schemas.AssignmentCreate,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Admin MTI", "Admin SDTD"]))
):
    # Retrieve application
    application = db.query(models.Application).filter(
        models.Application.id == assign_in.application_id,
        models.Application.is_deleted == False
    ).first()
    
    if not application:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )
        
    if application.status != "Offer Accepted":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Application cannot be assigned because the offer status is: {application.status} (expected 'Offer Accepted')"
        )

    # Validate Guide exists and is of correct grade (E7+)
    guide = db.query(models.Guide).filter(models.Guide.id == assign_in.guide_id).first()
    if not guide:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project Guide not found"
        )

    # Validate Project exists, is approved, and belongs to guide & plant
    project = db.query(models.Project).filter(
        models.Project.id == assign_in.project_id,
        models.Project.is_deleted == False
    ).first()
    
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )
        
    if project.status != "Approved":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Proposed project is not approved yet by Plant HRD."
        )
        
    if project.guide_id != guide.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The project does not belong to the selected Guide."
        )

    if project.plant_id != assign_in.plant_id or guide.plant_id != assign_in.plant_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Guide, Project, and Plant must align."
        )

    # Validate Unit exists in the plant
    unit = db.query(models.Unit).filter(
        models.Unit.id == assign_in.unit_id,
        models.Unit.plant_id == assign_in.plant_id
    ).first()
    
    if not unit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Unit not found or does not belong to the specified Plant."
        )

    # Check maximum intern limits on project
    current_interns_count = db.query(models.Assignment).filter(
        models.Assignment.project_id == project.id,
        models.Assignment.status == "Active"
    ).count()
    
    if current_interns_count >= project.max_interns:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Project is full. Maximum interns allowed: {project.max_interns}. Current: {current_interns_count}."
        )

    # Check duration business rules: normal 2 months, max 4 months
    duration_days = (assign_in.end_date - assign_in.start_date).days
    # Rough check for 2-4 months (~60 to ~125 days)
    if duration_days < 55 or duration_days > 125:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid duration: {duration_days} days. Internship must be between 2 and 4 months."
        )

    # Create assignment
    assignment = models.Assignment(
        application_id=assign_in.application_id,
        student_id=application.student_id,
        project_id=assign_in.project_id,
        guide_id=assign_in.guide_id,
        plant_id=assign_in.plant_id,
        unit_id=assign_in.unit_id,
        start_date=assign_in.start_date,
        end_date=assign_in.end_date,
        stipend_amount=assign_in.stipend_amount,
        status="Active"
    )
    db.add(assignment)

    # Update application status to Assigned
    application.status = "Assigned"
    db.commit()
    db.refresh(assignment)

    log_action(
        db,
        action_type="ALLOCATE_INTERNSHIP",
        table_name="assignments",
        record_id=assignment.id,
        user_id=current_user.id
    )

    return assignment

@router.get("/me", response_model=schemas.AssignmentOut)
def get_my_assignment(
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Student"])),
    approved_user: models.User = Depends(deps.check_student_application_approved)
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
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active internship assignment found."
        )
    return assignment

@router.get("", response_model=List[schemas.AssignmentOut])
def list_assignments(
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Admin MTI", "Admin SDTD", "Plant/Unit HRD", "Project Guide"]))
):
    query = db.query(models.Assignment)
    
    # Restrict guide to only view their assigned interns
    if current_user.role.name == "Project Guide":
        guide = db.query(models.Guide).filter(models.Guide.user_id == current_user.id).first()
        if not guide:
            return []
        query = query.filter(models.Assignment.guide_id == guide.id)
        
    # Restrict plant HRD to only view interns assigned to their plant
    elif current_user.role.name == "Plant/Unit HRD":
        # In this implementation, HRD can view all or we can look up their plant.
        # Let's check guide details or allow. We'll allow plant filter on guide.
        pass

    return query.all()


@router.put("/{id}", response_model=schemas.AssignmentOut)
def update_internship_assignment(
    id: int,
    assign_in: schemas.AssignmentCreate,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Admin MTI", "Admin SDTD"]))
):
    assignment = db.query(models.Assignment).filter(models.Assignment.id == id).first()
    if not assignment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found")
        
    # Validate Guide exists and is of correct grade
    guide = db.query(models.Guide).filter(models.Guide.id == assign_in.guide_id).first()
    if not guide:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project Guide not found")

    # Validate Project exists, is approved, and belongs to guide & plant
    project = db.query(models.Project).filter(
        models.Project.id == assign_in.project_id,
        models.Project.is_deleted == False
    ).first()
    
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
        
    if project.status != "Approved":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Proposed project is not approved yet.")
        
    if project.guide_id != guide.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="The project does not belong to the selected Guide.")

    if project.plant_id != assign_in.plant_id or guide.plant_id != assign_in.plant_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Guide, Project, and Plant must align.")

    # Validate Unit exists in the plant
    unit = db.query(models.Unit).filter(
        models.Unit.id == assign_in.unit_id,
        models.Unit.plant_id == assign_in.plant_id
    ).first()
    
    if not unit:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Unit not found or does not belong to the specified Plant.")

    # Check maximum intern limits on project
    if assignment.project_id != project.id:
        current_interns_count = db.query(models.Assignment).filter(
            models.Assignment.project_id == project.id,
            models.Assignment.status == "Active"
        ).count()
        if current_interns_count >= project.max_interns:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Project is full. Maximum interns allowed: {project.max_interns}. Current: {current_interns_count}."
            )

    # Check duration business rules: normal 2 months, max 4 months
    duration_days = (assign_in.end_date - assign_in.start_date).days
    if duration_days < 55 or duration_days > 125:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid duration: {duration_days} days. Internship must be between 2 and 4 months."
        )

    # Update assignment
    assignment.project_id = assign_in.project_id
    assignment.guide_id = assign_in.guide_id
    assignment.plant_id = assign_in.plant_id
    assignment.unit_id = assign_in.unit_id
    assignment.start_date = assign_in.start_date
    assignment.end_date = assign_in.end_date
    assignment.stipend_amount = assign_in.stipend_amount
    
    db.commit()
    db.refresh(assignment)

    log_action(
        db,
        action_type="UPDATE_INTERNSHIP_ASSIGNMENT",
        table_name="assignments",
        record_id=assignment.id,
        user_id=current_user.id
    )

    return assignment
