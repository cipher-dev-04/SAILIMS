import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy.orm import Session
from app.core.database import SessionLocal
from app.models.models import User, Student, College, Role
from app.core.security import get_password_hash

def seed_students():
    db = SessionLocal()
    try:
        student_role = db.query(Role).filter(Role.name == "Student").first()
        if not student_role:
            print("Student role not found.")
            return

        # Seed IIT Bombay Student (IT sector)
        iit_student = db.query(User).filter(User.email == "iit.student@iitb.ac.in").first()
        if not iit_student:
            iit_student = User(
                email="iit.student@iitb.ac.in",
                password_hash=get_password_hash("Test@12345"),
                first_name="Amit",
                last_name="Kumar",
                role_id=student_role.id,
                is_active=True
            )
            db.add(iit_student)
            db.commit()
            db.refresh(iit_student)
            
            student_profile = Student(
                user_id=iit_student.id,
                college_id=1,  # IIT Bombay
                enrollment_no="IITB-IT-2026",
                branch="Computer Science",
                discipline="IT",
                cgpa=9.2,
                mobile="9876543210",
                is_verified=True
            )
            db.add(student_profile)
            db.commit()
            print("Seeded IIT Bombay student.")
        else:
            print("IIT Bombay student already seeded.")

        # Seed IIM Ahmedabad Student (Management sector)
        iim_student = db.query(User).filter(User.email == "iim.student@iima.ac.in").first()
        if not iim_student:
            iim_student = User(
                email="iim.student@iima.ac.in",
                password_hash=get_password_hash("Test@12345"),
                first_name="Pooja",
                last_name="Patel",
                role_id=student_role.id,
                is_active=True
            )
            db.add(iim_student)
            db.commit()
            db.refresh(iim_student)
            
            student_profile = Student(
                user_id=iim_student.id,
                college_id=2,  # IIM Ahmedabad
                enrollment_no="IIMA-MGT-2026",
                branch="MBA",
                discipline="Management",
                cgpa=8.8,
                mobile="9876543211",
                is_verified=True
            )
            db.add(student_profile)
            db.commit()
            print("Seeded IIM Ahmedabad student.")
        else:
            print("IIM Ahmedabad student already seeded.")
            
    finally:
        db.close()

if __name__ == "__main__":
    seed_students()
