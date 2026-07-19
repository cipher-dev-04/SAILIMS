from typing import List, Optional
from datetime import date
from math import radians, sin, cos, sqrt, atan2
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from app.api import deps
from app.models import models
from app.schemas import schemas
from app.utils.audit import log_action


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """
    Returns the great-circle distance in kilometres between two geographic
    co-ordinates using the Haversine formula.
    """
    R = 6371.0  # Earth radius in km
    dlat = radians(lat2 - lat1)
    dlon = radians(lon2 - lon1)
    a = sin(dlat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon / 2) ** 2
    return R * 2 * atan2(sqrt(a), sqrt(1 - a))

GEOFENCE_RADIUS_KM = 2.0  # Maximum allowed distance from plant premises

router = APIRouter()

@router.post("/mark", response_model=schemas.AttendanceOut, status_code=status.HTTP_201_CREATED)
def mark_attendance(
    request: Request,
    att_in: schemas.AttendanceMark,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Student"])),
    approved_user: models.User = Depends(deps.check_student_application_approved)
):
    student = db.query(models.Student).filter(models.Student.user_id == current_user.id).first()
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student profile not found"
        )
        
    assignment = db.query(models.Assignment).filter(
        models.Assignment.student_id == student.id,
        models.Assignment.status == "Active"
    ).first()
    
    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You do not have an active internship assignment to mark attendance for."
        )

    # Check if attendance already marked for this date
    existing_att = db.query(models.Attendance).filter(
        models.Attendance.assignment_id == assignment.id,
        models.Attendance.date == att_in.date
    ).first()
    
    if existing_att:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Attendance already marked for date: {att_in.date}"
        )

    # ── GEOFENCING: validate student is within plant premises ──────────
    # Coordinates are optional to support legacy/manual entries, but if
    # provided they MUST be within GEOFENCE_RADIUS_KM of the plant.
    if att_in.latitude is not None and att_in.longitude is not None:
        plant = db.query(models.Plant).filter(
            models.Plant.id == assignment.plant_id
        ).first()

        if plant and plant.latitude is not None and plant.longitude is not None:
            distance_km = _haversine_km(
                float(att_in.latitude), float(att_in.longitude),
                float(plant.latitude), float(plant.longitude)
            )
            if distance_km > GEOFENCE_RADIUS_KM:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=(
                        f"Check-in rejected: you are {distance_km:.2f} km away from "
                        f"{plant.name}. Must be within {GEOFENCE_RADIUS_KM} km."
                    )
                )
    # ────────────────────────────────────────────────────────────────────

    # Resolve IP address
    ip_address = request.client.host if request.client else "127.0.0.1"

    # Save attendance record
    attendance = models.Attendance(
        assignment_id=assignment.id,
        student_id=student.id,
        date=att_in.date,
        status=att_in.status,
        marked_by=current_user.id,
        ip_address=ip_address,
        latitude=att_in.latitude,
        longitude=att_in.longitude
    )
    db.add(attendance)
    db.commit()
    db.refresh(attendance)

    log_action(
        db,
        action_type="MARK_ATTENDANCE",
        table_name="attendance",
        record_id=attendance.id,
        user_id=current_user.id,
        new_values={"status": att_in.status, "ip": ip_address}
    )

    return attendance

@router.get("/records", response_model=List[schemas.AttendanceOut])
def get_attendance_records(
    student_id: Optional[int] = None,
    assignment_id: Optional[int] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user),
    approved_user: models.User = Depends(deps.check_student_application_approved)
):
    query = db.query(models.Attendance)

    # Segment queries by role
    if current_user.role.name == "Student":
        student = db.query(models.Student).filter(models.Student.user_id == current_user.id).first()
        if not student:
            return []
        query = query.filter(models.Attendance.student_id == student.id)
    elif current_user.role.name == "Project Guide":
        guide = db.query(models.Guide).filter(models.Guide.user_id == current_user.id).first()
        if not guide:
            return []
        # Join assignment to filter by guide
        query = query.join(models.Assignment).filter(models.Assignment.guide_id == guide.id)
    elif current_user.role.name == "Plant/Unit HRD":
        # HRD can query for any assignment in their plant
        pass

    if student_id:
        query = query.filter(models.Attendance.student_id == student_id)
    if assignment_id:
        query = query.filter(models.Attendance.assignment_id == assignment_id)
    if start_date:
        query = query.filter(models.Attendance.date >= start_date)
    if end_date:
        query = query.filter(models.Attendance.date <= end_date)

    return query.all()

@router.post("/override", response_model=schemas.AttendanceOut)
def override_attendance(
    assignment_id: int,
    date_to_change: date,
    override: schemas.AttendanceOverride,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.RoleChecker(["Project Guide", "Plant/Unit HRD", "Admin MTI", "Admin SDTD"]))
):
    # Retrieve assignment
    assignment = db.query(models.Assignment).filter(models.Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assignment not found"
        )

    # Check if record exists
    attendance = db.query(models.Attendance).filter(
        models.Attendance.assignment_id == assignment_id,
        models.Attendance.date == date_to_change
    ).first()

    old_status = None
    if attendance:
        old_status = attendance.status
        attendance.status = override.status
        attendance.marked_by = current_user.id
    else:
        # Create a new back-dated record
        attendance = models.Attendance(
            assignment_id=assignment_id,
            student_id=assignment.student_id,
            date=date_to_change,
            status=override.status,
            marked_by=current_user.id
        )
        db.add(attendance)

    db.commit()
    db.refresh(attendance)

    log_action(
        db,
        action_type="OVERRIDE_ATTENDANCE",
        table_name="attendance",
        record_id=attendance.id,
        user_id=current_user.id,
        old_values={"status": old_status} if old_status else None,
        new_values={"status": attendance.status, "date": str(date_to_change)}
    )

    return attendance

@router.get("/summary/{assignment_id}")
def get_attendance_summary(
    assignment_id: int,
    db: Session = Depends(deps.get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    records = db.query(models.Attendance).filter(
        models.Attendance.assignment_id == assignment_id
    ).all()
    present = sum(1 for r in records if r.status == "Present")
    leave   = sum(1 for r in records if r.status == "Leave")
    absent  = sum(1 for r in records if r.status == "Absent")
    return {
        "assignment_id": assignment_id,
        "total": len(records),
        "present": present,
        "leave": leave,
        "absent": absent,
        "attendance_percentage": round((present / len(records)) * 100, 1) if records else 0.0
    }
