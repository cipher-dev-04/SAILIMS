import sys
import os
# Adjust path to import app modules correctly
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import text
from app.core.database import engine

def alter_database():
    statements = [
        # Alter applications table
        "ALTER TABLE applications ADD COLUMN project_preference_1_id INT NULL;",
        "ALTER TABLE applications ADD COLUMN project_preference_2_id INT NULL;",
        "ALTER TABLE applications ADD COLUMN project_preference_3_id INT NULL;",
        "ALTER TABLE applications ADD CONSTRAINT fk_pref_1 FOREIGN KEY (project_preference_1_id) REFERENCES projects(id);",
        "ALTER TABLE applications ADD CONSTRAINT fk_pref_2 FOREIGN KEY (project_preference_2_id) REFERENCES projects(id);",
        "ALTER TABLE applications ADD CONSTRAINT fk_pref_3 FOREIGN KEY (project_preference_3_id) REFERENCES projects(id);",
        # Alter application_documents table to accept any VARCHAR document type
        "ALTER TABLE application_documents MODIFY COLUMN document_type VARCHAR(50) NOT NULL;"
    ]
    
    with engine.begin() as connection:
        # Check if columns already exist to avoid errors if run multiple times
        try:
            result = connection.execute(text("SHOW COLUMNS FROM applications LIKE 'project_preference_1_id';"))
            column_exists = result.fetchone()
        except Exception as e:
            print(f"Error checking table columns: {e}")
            return
            
        if column_exists:
            print("Alterations already applied to applications table.")
        else:
            print("Applying database table alterations...")
            for stmt in statements[:6]:
                try:
                    connection.execute(text(stmt))
                    print(f"Executed: {stmt}")
                except Exception as e:
                    print(f"Error executing statement '{stmt}': {e}")
                    
        # Modify document_type column separately
        try:
            connection.execute(text(statements[6]))
            print(f"Executed: {statements[6]}")
        except Exception as e:
            print(f"Error executing statement '{statements[6]}': {e}")
                
    print("Database alterations check/run completed.")

if __name__ == "__main__":
    alter_database()
