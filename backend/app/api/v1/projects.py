from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.api import deps
from app.models import models
from app.schemas import schemas
from app.utils.audit import log_action

router = APIRouter()

# ─── Plants/Units lookup — MUST be before /{id} to avoid route collision ───────
@router.get("/plants", response_model=List[schemas.PlantOut])
def list_plants(
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    return db.query(models.Plant).all()

@router.get("/plants/{plant_id}/units", response_model=List[schemas.UnitOut])
def list_plant_units(
    plant_id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    return db.query(models.Unit).filter(models.Unit.plant_id == plant_id).all()

@router.post("", response_model=schemas.ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project_proposal(
    project_in: schemas.ProjectCreate,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Project Guide"]))
):
    # Retrieve guide record
    guide = db.query(models.Guide).filter(models.Guide.user_id == current_user.id).first()
    if not guide:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project Guide profile not found"
        )
        
    # Validate plant exists
    plant = db.query(models.Plant).filter(models.Plant.id == project_in.plant_id).first()
    if not plant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Plant not found"
        )

    # Create project
    project = models.Project(
        title=project_in.title,
        description=project_in.description,
        sector=project_in.sector,
        guide_id=guide.id,
        plant_id=project_in.plant_id,
        status="Pending HRD Approval", # Starts as pending for HRD
        max_interns=project_in.max_interns,
        tech_stack=project_in.tech_stack
    )
    db.add(project)
    db.commit()
    db.refresh(project)

    log_action(
        db,
        action_type="CREATE_PROJECT_PROPOSAL",
        table_name="projects",
        record_id=project.id,
        user_id=current_user.id
    )

    return project

@router.get("", response_model=List[schemas.ProjectOut])
def list_projects(
    status_filter: Optional[str] = None,
    sector_filter: Optional[str] = None,
    plant_id: Optional[int] = None,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    query = db.query(models.Project).filter(models.Project.is_deleted == False)
    
    if current_user.role.name == "Student":
        query = query.filter(models.Project.status == "Approved")
            
    if status_filter:
        query = query.filter(models.Project.status == status_filter)
    if sector_filter:
        query = query.filter(models.Project.sector == sector_filter)
    if plant_id:
        query = query.filter(models.Project.plant_id == plant_id)
        
    projects = query.all()
    return projects

@router.get("/{id}", response_model=schemas.ProjectOut)
def get_project_details(
    id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    project = db.query(models.Project).filter(
        models.Project.id == id,
        models.Project.is_deleted == False
    ).first()
    
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )
    return project


# ─────────────────────────────────────────────────────────────────────
# TIER 1: Plant/Unit HRD approves the project (Pending HRD Approval → Pending PEC Review)
# ─────────────────────────────────────────────────────────────────────
@router.put("/{id}/hrd-review", response_model=schemas.ProjectOut)
def hrd_review_project(
    id: int,
    approval: schemas.ProjectApproval,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Plant/Unit HRD"]))
):
    """
    Plant/Unit HRD reviews a project proposal.
    Only valid when project is in 'Pending HRD Approval' status.
    - 'Approved' → moves to 'Pending PEC Review'
    - 'Rejected' → moves to 'Rejected'
    """
    project = db.query(models.Project).filter(
        models.Project.id == id,
        models.Project.is_deleted == False
    ).first()

    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    if project.status != "Pending HRD Approval":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot review: project is currently '{project.status}'. Expected 'Pending HRD Approval'."
        )

    if approval.status not in ["Approved", "Rejected"]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="status must be 'Approved' or 'Rejected'")

    # Log HRD decision in project_approvals table
    hrd_record = models.ProjectApproval(
        project_id=project.id,
        hrd_user_id=current_user.id,
        remarks=approval.remarks,
        status=approval.status
    )
    db.add(hrd_record)

    old_status = project.status
    project.status = "Pending PEC Review" if approval.status == "Approved" else "Rejected"
    project.approved_by = current_user.id
    project.approved_at = datetime.utcnow()

    db.commit()
    db.refresh(project)

    log_action(
        db, action_type="HRD_REVIEW_PROJECT", table_name="projects",
        record_id=project.id, user_id=current_user.id,
        old_values={"status": old_status},
        new_values={"status": project.status, "remarks": approval.remarks}
    )
    return project


# ─────────────────────────────────────────────────────────────────────
# TIER 2: Project Evaluation Committee reviews (Pending PEC Review → Pending Director Approval)
# ─────────────────────────────────────────────────────────────────────
@router.put("/{id}/pec-review", response_model=schemas.ProjectOut)
def pec_review_project(
    id: int,
    review: schemas.CommitteeReviewCreate,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Project Evaluation Committee"]))
):
    """
    Project Evaluation Committee reviews a project after HRD approval.
    Only valid when project is in 'Pending PEC Review' status.
    - 'Approved' → moves to 'Pending Director Approval'
    - 'Rejected' → moves to 'Rejected'
    """
    project = db.query(models.Project).filter(
        models.Project.id == id,
        models.Project.is_deleted == False
    ).first()

    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    if project.status != "Pending PEC Review":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot review: project is currently '{project.status}'. Expected 'Pending PEC Review'."
        )

    if review.status not in ["Approved", "Rejected"]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="status must be 'Approved' or 'Rejected'")

    # Log PEC decision in committee_reviews table
    committee_record = models.CommitteeReview(
        project_id=project.id,
        reviewer_id=current_user.id,
        comments=review.comments,
        status=review.status
    )
    db.add(committee_record)

    old_status = project.status
    project.status = "Pending Director Approval" if review.status == "Approved" else "Rejected"

    db.commit()
    db.refresh(project)

    log_action(
        db, action_type="PEC_REVIEW_PROJECT", table_name="projects",
        record_id=project.id, user_id=current_user.id,
        old_values={"status": old_status},
        new_values={"status": project.status, "comments": review.comments}
    )
    return project


# ─────────────────────────────────────────────────────────────────────
# TIER 3: Director Personnel gives final approval (Pending Director Approval → Approved)
# ─────────────────────────────────────────────────────────────────────
@router.put("/{id}/director-approval", response_model=schemas.ProjectOut)
def director_approve_project(
    id: int,
    approval: schemas.DirectorApprovalCreate,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Director Personnel"]))
):
    """
    Director Personnel gives final approval to a project.
    Only valid when project is in 'Pending Director Approval' status.
    - 'Approved' → moves to 'Approved' (ready for MTI/SDTD assignment)
    - 'Rejected' → moves to 'Rejected'
    """
    project = db.query(models.Project).filter(
        models.Project.id == id,
        models.Project.is_deleted == False
    ).first()

    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    if project.status != "Pending Director Approval":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot approve: project is currently '{project.status}'. Expected 'Pending Director Approval'."
        )

    if approval.status not in ["Approved", "Rejected"]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="status must be 'Approved' or 'Rejected'")

    # Log Director decision in director_approvals table
    director_record = models.DirectorApproval(
        project_id=project.id,
        director_id=current_user.id,
        comments=approval.comments,
        status=approval.status
    )
    db.add(director_record)

    old_status = project.status
    project.status = "Approved" if approval.status == "Approved" else "Rejected"
    if approval.status == "Approved":
        project.project_type = approval.project_type or "Stipendiary"
    project.approved_by = current_user.id
    project.approved_at = datetime.utcnow()

    db.commit()
    db.refresh(project)

    log_action(
        db, action_type="DIRECTOR_APPROVE_PROJECT", table_name="projects",
        record_id=project.id, user_id=current_user.id,
        old_values={"status": old_status},
        new_values={"status": project.status, "comments": approval.comments}
    )
    return project


# ─────────────────────────────────────────────────────────────────────
# Legacy combined-role approve endpoint (kept for backward compat — Admin MTI/SDTD use only)
# ─────────────────────────────────────────────────────────────────────
@router.put("/{id}/approve", response_model=schemas.ProjectOut)
def approve_project(
    id: int,
    approval: schemas.ProjectApproval,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Admin MTI", "Admin SDTD", "Plant/Unit HRD"]))
):
    project = db.query(models.Project).filter(
        models.Project.id == id,
        models.Project.is_deleted == False
    ).first()

    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    if approval.status not in ["Approved", "Rejected"]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid status.")

    old_status = project.status
    project.status = approval.status
    project.approved_by = current_user.id
    project.approved_at = datetime.utcnow()
    db.commit()
    db.refresh(project)

    log_action(
        db, action_type="ADMIN_REVIEW_PROJECT", table_name="projects",
        record_id=project.id, user_id=current_user.id,
        old_values={"status": old_status},
        new_values={"status": project.status, "remarks": approval.remarks}
    )
    return project



@router.put("/{id}", response_model=schemas.ProjectOut)
def update_project(
    id: int,
    project_in: schemas.ProjectCreate,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Project Guide"]))
):
    guide = db.query(models.Guide).filter(models.Guide.user_id == current_user.id).first()
    project = db.query(models.Project).filter(
        models.Project.id == id,
        models.Project.guide_id == guide.id,
        models.Project.is_deleted == False
    ).first()
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found or not owned by you")
    if project.status not in ["Draft", "Rejected"]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only Draft or Rejected projects can be edited")
    
    plant = db.query(models.Plant).filter(models.Plant.id == project_in.plant_id).first()
    if not plant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Plant not found"
        )

    project.title = project_in.title
    project.description = project_in.description
    project.sector = project_in.sector
    project.plant_id = project_in.plant_id
    project.max_interns = project_in.max_interns
    project.tech_stack = project_in.tech_stack
    project.status = "Pending HRD Approval"
    db.commit()
    db.refresh(project)
    return project
