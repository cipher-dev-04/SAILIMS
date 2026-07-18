import os
os.environ["TESTING"] = "True"
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import sys

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.main import app
from app.core.database import Base
from app.api.deps import get_db

# Create sqlite database for testing
SQLALCHEMY_DATABASE_URL = "sqlite:///./test_api.db"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Override get_db dependency
def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

# Setup tables
Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)

client = TestClient(app)

# Helper to initialize roles in sqlite test db
def init_test_roles():
    db = TestingSessionLocal()
    from app.models.models import Role, Plant
    roles = ["Admin MTI", "Admin SDTD", "College Placement Cell", "Student", "Plant/Unit HRD", "Project Guide", "Selection Committee"]
    for r in roles:
        if not db.query(Role).filter(Role.name == r).first():
            db.add(Role(name=r, description=f"Test {r}"))
    if not db.query(Plant).filter(Plant.name == "Test Plant").first():
        db.add(Plant(name="Test Plant", location="Test Location"))
    db.commit()
    db.close()

init_test_roles()

def test_read_root():
    response = client.get("/")
    assert response.status_code == 200
    assert "SAIL" in response.json()["message"]

def test_register_college_validation():
    # NIRF Rank > 50 must be rejected
    payload = {
        "name": "Eligible IIT Delhi",
        "nirf_rank": 2,
        "category": "IIT",
        "placement_officer_name": "Dr. Dev",
        "placement_officer_email": "placement@iitd.ac.in",
        "password": "SecurePassword123"
    }
    response = client.post("/api/v1/auth/register/college", json=payload)
    assert response.status_code == 201, f"Response error: {response.text}"
    assert response.json()["name"] == "Eligible IIT Delhi"

def test_register_college_ineligible():
    payload = {
        "name": "Ineligible College",
        "nirf_rank": 95,
        "category": "Top 50 NIRF",
        "placement_officer_name": "Dev",
        "placement_officer_email": "placement@ineligible.com",
        "password": "SecurePassword123"
    }
    response = client.post("/api/v1/auth/register/college", json=payload)
    # Status code 400 because ranking is > 50
    assert response.status_code == 400
    assert "only iit, iim, and top 50 nirf" in response.json()["detail"].lower()

def test_register_guide_grade_check():
    # Grade E6 is not eligible (must be E7+)
    payload = {
        "email": "guide.e6@sail.co.in",
        "password": "Password123",
        "first_name": "Rajesh",
        "last_name": "Kumar",
        "employee_id": "EMP12345",
        "designation": "Manager",
        "grade": "E6",
        "plant_id": 1,
        "department": "IT"
    }
    response = client.post("/api/v1/auth/register/guide", json=payload)
    assert response.status_code == 400
    assert "grade e7 or above" in response.json()["detail"].lower()
