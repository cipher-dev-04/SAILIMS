import sys
import os
# Adjust path to import app modules correctly
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy.orm import Session
from app.core.database import Base, engine, SessionLocal
from app.models.models import Role, User, Plant, Unit, Guide
from app.core.security import get_password_hash
from app.core.config import settings

def init_db():
    print("Creating tables in the database...")
    Base.metadata.create_all(bind=engine)
    print("Tables created successfully.")

    db = SessionLocal()
    try:
        seed_data(db)
    finally:
        db.close()

def seed_data(db: Session):
    print("Seeding default roles...")
    roles = [
        "Super Admin",
        "Admin MTI",
        "Admin SDTD",
        "College Placement Cell",
        "Student",
        "Plant/Unit HRD",
        "Project Guide",
        "Selection Committee",
        "Director Personnel",
        "Project Evaluation Committee"
    ]
    
    role_db_map = {}
    for r_name in roles:
        role = db.query(Role).filter(Role.name == r_name).first()
        if not role:
            role = Role(name=r_name, description=f"Default role for {r_name}")
            db.add(role)
            db.commit()
            db.refresh(role)
            print(f"Created role: {r_name}")
        role_db_map[r_name] = role.id

    print("Seeding sample plants and units with geofence coordinates...")
    plants_data = {
        "Bhilai Steel Plant (BSP)": ["Information Technology", "Human Resources", "Management", "Operations"],
        "Bokaro Steel Plant (BSL)": ["Information Technology", "Finance", "Corporate HRD", "Systems Audit"],
        "Rourkela Steel Plant (RSP)": ["Information Technology", "Project Management", "Marketing", "Quality Control"],
        "Durgapur Steel Plant (DSP)": ["Information Technology", "Administration", "Safety & Maintenance"],
        "SAIL Corporate Office": ["Corporate IT", "Personnel & Administration", "Finance & Accounts"]
    }

    plants_coords = {
        "Bhilai Steel Plant (BSP)": (21.192300, 81.385600),
        "Bokaro Steel Plant (BSL)": (23.669300, 86.151100),
        "Rourkela Steel Plant (RSP)": (22.257300, 84.882600),
        "Durgapur Steel Plant (DSP)": (23.553900, 87.272100),
        "SAIL Corporate Office": (28.591200, 77.220100)
    }

    for plant_name, units in plants_data.items():
        plant = db.query(Plant).filter(Plant.name == plant_name).first()
        lat, lon = plants_coords.get(plant_name, (None, None))
        if not plant:
            plant = Plant(name=plant_name, location="India", latitude=lat, longitude=lon)
            db.add(plant)
            db.commit()
            db.refresh(plant)
            print(f"Created plant: {plant_name}")
        else:
            plant.latitude = lat
            plant.longitude = lon
            db.commit()
        
        for unit_name in units:
            unit = db.query(Unit).filter(Unit.plant_id == plant.id, Unit.name == unit_name).first()
            if not unit:
                unit = Unit(plant_id=plant.id, name=unit_name)
                db.add(unit)
                print(f"  Created unit: {unit_name} for {plant_name}")
        db.commit()

    print("Seeding initial administrator and user accounts...")
    
    # 1. Super Admin
    super_admin_email = settings.SUPER_ADMIN_EMAIL
    super_admin = db.query(User).filter(User.email == super_admin_email).first()
    if not super_admin:
        super_admin = User(
            email=super_admin_email,
            password_hash=get_password_hash(settings.SUPER_ADMIN_PASSWORD),
            first_name="Super",
            last_name="Admin",
            role_id=role_db_map["Super Admin"],
            is_active=True
        )
        db.add(super_admin)
        print(f"Created Super Admin account: {super_admin_email}")

    # 2. MTI Admin
    mti_admin_email = settings.MTI_ADMIN_EMAIL
    mti_admin = db.query(User).filter(User.email == mti_admin_email).first()
    if not mti_admin:
        mti_admin = User(
            email=mti_admin_email,
            password_hash=get_password_hash(settings.MTI_ADMIN_PASSWORD),
            first_name="MTI",
            last_name="Administrator",
            role_id=role_db_map["Admin MTI"],
            is_active=True
        )
        db.add(mti_admin)
        print(f"Created MTI Admin account: {mti_admin_email}")

    # 3. SDTD Admin
    sdtd_admin_email = settings.SDTD_ADMIN_EMAIL
    sdtd_admin = db.query(User).filter(User.email == sdtd_admin_email).first()
    if not sdtd_admin:
        sdtd_admin = User(
            email=sdtd_admin_email,
            password_hash=get_password_hash(settings.SDTD_ADMIN_PASSWORD),
            first_name="SDTD",
            last_name="Administrator",
            role_id=role_db_map["Admin SDTD"],
            is_active=True
        )
        db.add(sdtd_admin)
        print(f"Created SDTD Admin account: {sdtd_admin_email}")

    # 4. Director Personnel
    director_email = settings.DIRECTOR_EMAIL
    director = db.query(User).filter(User.email == director_email).first()
    if not director:
        director = User(
            email=director_email,
            password_hash=get_password_hash(settings.DIRECTOR_PASSWORD),
            first_name="Director",
            last_name="Personnel",
            role_id=role_db_map["Director Personnel"],
            is_active=True
        )
        db.add(director)
        print(f"Created Director Personnel account: {director_email}")

    # 5. Project Evaluation Committee
    eval_email = settings.EVAL_COMMITTEE_EMAIL
    eval_member = db.query(User).filter(User.email == eval_email).first()
    if not eval_member:
        eval_member = User(
            email=eval_email,
            password_hash=get_password_hash(settings.EVAL_COMMITTEE_PASSWORD),
            first_name="Committee",
            last_name="Evaluator",
            role_id=role_db_map["Project Evaluation Committee"],
            is_active=True
        )
        db.add(eval_member)
        print(f"Created Evaluation Committee account: {eval_email}")

    # 6. Selection Committee
    sel_email = settings.SELECTION_COMMITTEE_EMAIL
    sel_member = db.query(User).filter(User.email == sel_email).first()
    if not sel_member:
        sel_member = User(
            email=sel_email,
            password_hash=get_password_hash(settings.SELECTION_COMMITTEE_PASSWORD),
            first_name="Selection",
            last_name="Committee",
            role_id=role_db_map["Selection Committee"],
            is_active=True
        )
        db.add(sel_member)
        print(f"Created Selection Committee account: {sel_email}")

    # 7. Plant HRD (Bhilai)
    hrd_email = settings.HRD_BHILAI_EMAIL
    hrd_user = db.query(User).filter(User.email == hrd_email).first()
    if not hrd_user:
        hrd_user = User(
            email=hrd_email,
            password_hash=get_password_hash(settings.HRD_BHILAI_PASSWORD),
            first_name="Bhilai",
            last_name="HRD",
            role_id=role_db_map["Plant/Unit HRD"],
            is_active=True
        )
        db.add(hrd_user)
        print(f"Created Plant HRD account: {hrd_email}")

    # 8. Project Guide
    guide_email = settings.GUIDE_RAJESH_EMAIL
    guide_user = db.query(User).filter(User.email == guide_email).first()
    bhilai_plant = db.query(Plant).filter(Plant.name == "Bhilai Steel Plant (BSP)").first()
    if bhilai_plant and not guide_user:
        guide_user = User(
            email=guide_email,
            password_hash=get_password_hash(settings.GUIDE_RAJESH_PASSWORD),
            first_name="Rajesh",
            last_name="Kumar",
            role_id=role_db_map["Project Guide"],
            is_active=True
        )
        db.add(guide_user)
        db.commit()
        db.refresh(guide_user)
        guide_profile = Guide(
            user_id=guide_user.id,
            employee_id="SAIL09876",
            designation="Assistant General Manager",
            grade="E7",
            plant_id=bhilai_plant.id,
            department="Information Technology"
        )
        db.add(guide_profile)
        print(f"Created Project Guide account & profile: {guide_email}")

    db.commit()
    print("Database seeding completed.")

if __name__ == "__main__":
    init_db()
