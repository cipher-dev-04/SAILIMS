from sqlalchemy.orm import Session
from app.models.models import AuditLog
from typing import Optional, Any, Dict

def log_action(
    db: Session,
    action_type: str,
    table_name: str,
    record_id: Optional[int] = None,
    user_id: Optional[int] = None,
    old_values: Optional[Dict[str, Any]] = None,
    new_values: Optional[Dict[str, Any]] = None,
    ip_address: Optional[str] = None
):
    try:
        audit_entry = AuditLog(
            user_id=user_id,
            action_type=action_type,
            table_name=table_name,
            record_id=record_id,
            old_values=old_values,
            new_values=new_values,
            ip_address=ip_address
        )
        db.add(audit_entry)
        db.commit()
    except Exception as e:
        # Avoid crashing the transaction if audit logging fails, log error to stdout
        db.rollback()
        print(f"Failed to log audit entry: {str(e)}")
