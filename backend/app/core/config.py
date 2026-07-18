import os
from dotenv import load_dotenv

# Load .env file
load_dotenv()

class Settings:
    PROJECT_NAME: str = "SAIL Internship Management System (SIMS)"
    
    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "mysql+pymysql://root:password@localhost:3306/sail_ims")
    
    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "949ba3ecda457df78f0a7114e9f7831d102fe2b5a1532f83138b1fb287a1d10e")
    ALGORITHM: str = os.getenv("ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
    REFRESH_TOKEN_EXPIRE_DAYS: int = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "7"))
    
    # Storage
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", "storage")
    
    # Initial Admin Seed Details
    MTI_ADMIN_EMAIL: str = os.getenv("MTI_ADMIN_EMAIL", "admin.mti@sail.co.in")
    MTI_ADMIN_PASSWORD: str = os.getenv("MTI_ADMIN_PASSWORD", "AdminMTI@123")
    SDTD_ADMIN_EMAIL: str = os.getenv("SDTD_ADMIN_EMAIL", "admin.sdtd@sail.co.in")
    SDTD_ADMIN_PASSWORD: str = os.getenv("SDTD_ADMIN_PASSWORD", "AdminSDTD@123")
    SUPER_ADMIN_EMAIL: str = os.getenv("SUPER_ADMIN_EMAIL", "super.admin@sail.co.in")
    SUPER_ADMIN_PASSWORD: str = os.getenv("SUPER_ADMIN_PASSWORD", "SuperAdmin@123")
    DIRECTOR_EMAIL: str = os.getenv("DIRECTOR_EMAIL", "director.personnel@sail.co.in")
    DIRECTOR_PASSWORD: str = os.getenv("DIRECTOR_PASSWORD", "Director@123")
    EVAL_COMMITTEE_EMAIL: str = os.getenv("EVAL_COMMITTEE_EMAIL", "committee.evaluator@sail.co.in")
    EVAL_COMMITTEE_PASSWORD: str = os.getenv("EVAL_COMMITTEE_PASSWORD", "Evaluator@123")
    SELECTION_COMMITTEE_EMAIL: str = os.getenv("SELECTION_COMMITTEE_EMAIL", "committee.selection@sail.co.in")
    SELECTION_COMMITTEE_PASSWORD: str = os.getenv("SELECTION_COMMITTEE_PASSWORD", "Committee@123")
    HRD_BHILAI_EMAIL: str = os.getenv("HRD_BHILAI_EMAIL", "hrd.bhilai@sail.co.in")
    HRD_BHILAI_PASSWORD: str = os.getenv("HRD_BHILAI_PASSWORD", "BhilaiHRD@123")
    GUIDE_RAJESH_EMAIL: str = os.getenv("GUIDE_RAJESH_EMAIL", "guide.rajesh@sail.co.in")
    GUIDE_RAJESH_PASSWORD: str = os.getenv("GUIDE_RAJESH_PASSWORD", "GuideRajesh@123")

    # Rate Limiting Configurations (Configurable via env vars)
    AUTH_IP_WINDOW: int = int(os.getenv("AUTH_IP_WINDOW", "60"))
    AUTH_IP_MAX_REQUESTS: int = int(os.getenv("AUTH_IP_MAX_REQUESTS", "5"))
    AUTH_BASE_BACKOFF: float = float(os.getenv("AUTH_BASE_BACKOFF", "2.0"))
    AUTH_MAX_BACKOFF: float = float(os.getenv("AUTH_MAX_BACKOFF", "300.0"))
    
    PUBLIC_WINDOW: int = int(os.getenv("PUBLIC_WINDOW", "60"))
    PUBLIC_MAX_REQUESTS: int = int(os.getenv("PUBLIC_MAX_REQUESTS", "30"))
    
    AUTHED_WINDOW: int = int(os.getenv("AUTHED_WINDOW", "60"))
    AUTHED_MAX_REQUESTS: int = int(os.getenv("AUTHED_MAX_REQUESTS", "100"))

settings = Settings()

# Ensure storage directory exists
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(os.path.join(settings.UPLOAD_DIR, "resumes"), exist_ok=True)
os.makedirs(os.path.join(settings.UPLOAD_DIR, "identity_proofs"), exist_ok=True)
os.makedirs(os.path.join(settings.UPLOAD_DIR, "photographs"), exist_ok=True)
os.makedirs(os.path.join(settings.UPLOAD_DIR, "approval_letters"), exist_ok=True)
os.makedirs(os.path.join(settings.UPLOAD_DIR, "auth_docs"), exist_ok=True)
os.makedirs(os.path.join(settings.UPLOAD_DIR, "reports"), exist_ok=True)
os.makedirs(os.path.join(settings.UPLOAD_DIR, "cheques"), exist_ok=True)
os.makedirs(os.path.join(settings.UPLOAD_DIR, "certificates"), exist_ok=True)
os.makedirs(os.path.join(settings.UPLOAD_DIR, "offers"), exist_ok=True)
os.makedirs(os.path.join(settings.UPLOAD_DIR, "college_ids"), exist_ok=True)
os.makedirs(os.path.join(settings.UPLOAD_DIR, "aadhar_cards"), exist_ok=True)
os.makedirs(os.path.join(settings.UPLOAD_DIR, "applications"), exist_ok=True)
