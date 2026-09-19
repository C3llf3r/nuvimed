from fastapi import APIRouter, Depends
from core.exceptions import unauthorized, forbidden, not_found, conflict, bad_request
from models import ScheduleRequest, ScheduleUpdateRequest
from database import get_db
from database_models import Schedule, EmergencyContact, Patient
from sqlalchemy.orm import Session
from routes.auth import get_current_user

router = APIRouter(prefix="/api/v1/schedules", tags=["schedules"])


@router.get("")
def list_schedules(patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    schedules = db.query(Schedule).filter(Schedule.patient_id == patient.id).order_by(Schedule.day_of_week, Schedule.start_time).all()
    result = []
    for s in schedules:
        contact_name = s.contact.name if s.contact else None
        contact_phone = s.contact.phone if s.contact else None
        result.append({
            "id": s.id,
            "name": s.name,
            "day_of_week": s.day_of_week,
            "start_time": s.start_time,
            "end_time": s.end_time,
            "contact_id": s.contact_id,
            "contact": {"name": contact_name, "phone": contact_phone} if contact_name else None,
            "institution_name": s.institution_name,
            "institution_phone": s.institution_phone,
            "is_active": s.is_active,
        })
    return {"schedules": result}


@router.post("", status_code=201)
def create_schedule(req: ScheduleRequest, patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    schedule = Schedule(
        patient_id=patient.id,
        name=req.name,
        day_of_week=req.day_of_week,
        start_time=req.start_time,
        end_time=req.end_time,
        contact_id=req.contact_id,
        institution_name=req.institution_name,
        institution_phone=req.institution_phone
    )
    db.add(schedule)
    db.commit()
    db.refresh(schedule)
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


@router.put("/{schedule_id}")
def update_schedule(schedule_id: int, req: ScheduleUpdateRequest, patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    schedule = db.query(Schedule).filter(Schedule.id == schedule_id, Schedule.patient_id == patient.id).first()
    if schedule is None:
        raise not_found("Horario no encontrado")
        
    updated = False
    for field in ("name", "day_of_week", "start_time", "end_time", "contact_id", "institution_name", "institution_phone", "is_active"):
        val = getattr(req, field, None)
        if val is not None:
            setattr(schedule, field, val)
            updated = True
            
    if not updated:
        raise bad_request("No hay campos para actualizar")
        
    db.commit()
    db.refresh(schedule)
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


@router.delete("/{schedule_id}", status_code=204)
def delete_schedule(schedule_id: int, patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    schedule = db.query(Schedule).filter(Schedule.id == schedule_id, Schedule.patient_id == patient.id).first()
    if schedule is None:
        raise not_found("Horario no encontrado")
        
    db.delete(schedule)
    db.commit()
