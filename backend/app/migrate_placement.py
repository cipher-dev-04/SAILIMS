import sys
import os

# Adjust path to import app modules correctly
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import text
from app.core.database import engine

def run_migration():
    dialect = engine.dialect.name
    print(f"Database dialect detected: {dialect}")
    
    with engine.begin() as connection:
        if dialect == "sqlite":
            columns_to_add = [
                ("college_shortlisted", "BOOLEAN DEFAULT 0"),
                ("college_shortlisted_by", "INTEGER"),
                ("college_shortlisted_at", "DATETIME"),
                ("college_rejection_reason", "TEXT"),
                ("college_review_status", "VARCHAR(50) DEFAULT 'Pending'")
            ]
            for col_name, col_type in columns_to_add:
                try:
                    connection.execute(text(f"ALTER TABLE applications ADD COLUMN {col_name} {col_type};"))
                    print(f"Added column {col_name} to applications table (SQLite)")
                except Exception as e:
                    print(f"Column {col_name} might already exist or error: {e}")
        else: # mysql
            statements = [
                "ALTER TABLE applications ADD COLUMN college_shortlisted BOOLEAN DEFAULT FALSE;",
                "ALTER TABLE applications ADD COLUMN college_shortlisted_by INT NULL;",
                "ALTER TABLE applications ADD COLUMN college_shortlisted_at DATETIME NULL;",
                "ALTER TABLE applications ADD COLUMN college_rejection_reason TEXT NULL;",
                "ALTER TABLE applications ADD COLUMN college_review_status VARCHAR(50) DEFAULT 'Pending';",
                "ALTER TABLE applications ADD CONSTRAINT fk_college_shortlisted_by FOREIGN KEY (college_shortlisted_by) REFERENCES users(id);"
            ]
            for stmt in statements:
                try:
                    connection.execute(text(stmt))
                    print(f"Executed: {stmt}")
                except Exception as e:
                    print(f"Error executing: {stmt}. It might already exist. Error: {e}")

if __name__ == "__main__":
    run_migration()
