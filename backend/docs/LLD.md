# SAIL Internship Management System - Low-Level Design (LLD)

This document describes the low-level design patterns, code modularity, SOLID principles, Clean Architecture layers, and class-level separations.

## 1. Clean Architecture & SOLID Principles

The system strictly adheres to the **Clean Architecture** model, decoupling external details (web routes, database engines) from the core business rules.

```
+-------------------------------------------------+
|                   API Routes                    |
|             (FastAPI APIRouter Controllers)     |
+-------------------------------------------------+
                        |
                        v
+-------------------------------------------------+
|                 Service Layer                   |
|        (Business Rules & Workflows)            |
+-------------------------------------------------+
                        |
                        v
+-------------------------------------------------+
|                Repository Layer                 |
|             (Database CRUD Operations)          |
+-------------------------------------------------+
                        |
                        v
+-------------------------------------------------+
|                Database Models                  |
|          (SQLAlchemy Entity Definitions)        |
+-------------------------------------------------+
```

### 1.1 SOLID Principles Application
- **Single Responsibility Principle (SRP)**: Each class or module focuses on exactly one responsibility. For example, `pdf_service.py` only handles PDF document rendering, while `auth.py` focuses entirely on session validation and account registration.
- **Open/Closed Principle (OCP)**: Code is designed to be open for extension but closed for modification. For instance, the storage service layer relies on an interface class. Adding S3 storage does not require editing existing client code.
- **Liskov Substitution Principle (LSP)**: Derived storage services (e.g. `LocalStorageService`, `S3StorageService`) can be substituted for the `IStorageService` interface without breaking the application logic.
- **Interface Segregation Principle (ISP)**: API endpoints are split across domain-specific routers (auth, applications, attendance, reports) rather than a single monolithic router.
- **Dependency Inversion Principle (DIP)**: High-level services do not depend directly on low-level database connectors. Instead, routers and services rely on abstracted dependencies injected via FastAPI's `Depends` engine.

---

## 2. Repository Pattern Design

Direct database calls in routers are avoided. Instead, database operations are encapsulated in Repositories.

### 2.1 Base Repository Pattern
A generic base repository handles common database operations (Create, Read, Update, Delete, Soft Delete):

```python
from typing import Generic, TypeVar, Type, List, Optional
from sqlalchemy.orm import Session
from app.core.database import Base

T = TypeVar('T', bound=Base)

class BaseRepository(Generic[T]):
    def __init__(self, model: Type[T]):
        self.model = model

    def get_by_id(self, db: Session, id: int) -> Optional[T]:
        return db.query(self.model).filter(self.model.id == id).first()

    def get_all(self, db: Session) -> List[T]:
        return db.query(self.model).all()

    def create(self, db: Session, obj_in) -> T:
        db_obj = self.model(**obj_in.dict())
        db.add(db_obj)
        db.commit()
        db.refresh(db_obj)
        return db_obj

    def update(self, db: Session, db_obj: T, obj_in) -> T:
        obj_data = obj_in.dict(exclude_unset=True)
        for field in obj_data:
            setattr(db_obj, field, obj_data[field])
        db.commit()
        db.refresh(db_obj)
        return db_obj

    def soft_delete(self, db: Session, db_obj: T) -> T:
        setattr(db_obj, "is_deleted", True)
        db.commit()
        db.refresh(db_obj)
        return db_obj
```

### 2.2 Customized Repositories
Domain-specific repositories extend the base repository:
- `StudentRepository`: Fetches student profiles, verifying NIRF categories.
- `ProjectRepository`: Handles guide queries, filtering projects by Plant/Unit HRD status.
- `AttendanceRepository`: Validates geofence conditions and counts monthly presence logs.

---

## 3. Data Flow Pattern & DTOs (Pydantic schemas)
For safety and clean data handling, requests and responses are strictly decoupled using Pydantic Data Transfer Objects (DTOs):
1. **Request Schemas**: Validate fields, check password length, match email domains, and enforce bounds (e.g. NIRF Rank <= 50, Score 0.0-10.0).
2. **Response Schemas**: Ensure internal credentials, deleted flags, and password hashes are never serialized and leaked through API outputs.