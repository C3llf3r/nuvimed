from datetime import datetime
from database import SessionLocal
from database_models import Schedule


def get_active_schedule(patient_id: int, now: datetime = None) -> dict:
    if now is None:
        now = datetime.now()
    day = now.weekday()
    current_time = now.strftime("%H:%M")
    
    db = SessionLocal()
    try:
        schedule = db.query(Schedule).filter(
            Schedule.patient_id == patient_id,
            Schedule.is_active == True,
            Schedule.day_of_week == day,
            Schedule.start_time <= current_time,
            Schedule.end_time >= current_time
        ).order_by(Schedule.start_time.asc()).first()
        
        if schedule:
            return {
                "id": schedule.id,
                "patient_id": schedule.patient_id,
                "name": schedule.name,
                "day_of_week": schedule.day_of_week,
                "start_time": schedule.start_time,
                "end_time": schedule.end_time,
                "contact_id": schedule.contact_id,
                "institution_name": schedule.institution_name,
                "institution_phone": schedule.institution_phone,
                "is_active": schedule.is_active,
                "created_at": schedule.created_at
            }
        return None
    finally:
        db.close()
