import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy.orm import Session
from app.core.database import SessionLocal
from app.models.models import Project, Guide, Plant, User

def seed_projects():
    db = SessionLocal()
    try:
        # Get guide
        guide = db.query(Guide).first()
        if not guide:
            print("No guide found in DB. Please run db_init.py first.")
            return

        plant = db.query(Plant).filter(Plant.name == "Bhilai Steel Plant (BSP)").first()
        if not plant:
            print("Bhilai plant not found.")
            return

        it_projects = [
            ("SAIL Cloud Infrastructure Migration", "Develop and execute a secure cloud migration roadmap for mission-critical core systems."),
            ("AI-based Raw Material Yield Analytics", "Apply machine learning algorithms to predict and optimize steel manufacturing yield rates."),
            ("Real-time Blast Furnace Remote Telemetry", "Build an IoT telemetry dashboard to aggregate blast furnace sensory parameters in real-time.")
        ]

        mgt_projects = [
            ("SAIL Corporate Employee Wellness Strategy", "Design a comprehensive, metrics-driven workplace wellness framework for SAIL plants."),
            ("Optimized Supply Chain Logistics for Bhilai Plant", "Construct a supply chain simulation model to minimize transit bottlenecks for coal shipments."),
            ("Marketing Campaign Effectiveness for Hot Rolled Steel", "Perform market research and campaign analysis to evaluate steel brand equity in B2B markets.")
        ]

        # Seed IT
        for title, desc in it_projects:
            proj = db.query(Project).filter(Project.title == title).first()
            if not proj:
                proj = Project(
                    title=title,
                    description=desc,
                    sector="Technical",
                    guide_id=guide.id,
                    plant_id=plant.id,
                    status="Approved",
                    max_interns=2
                )
                db.add(proj)
                print(f"Seeded Technical Project: {title}")

        # Seed Management
        for title, desc in mgt_projects:
            proj = db.query(Project).filter(Project.title == title).first()
            if not proj:
                proj = Project(
                    title=title,
                    description=desc,
                    sector="Management",
                    guide_id=guide.id,
                    plant_id=plant.id,
                    status="Approved",
                    max_interns=2
                )
                db.add(proj)
                print(f"Seeded Management Project: {title}")

        db.commit()
        print("Projects seeding completed.")
    finally:
        db.close()

if __name__ == "__main__":
    seed_projects()
