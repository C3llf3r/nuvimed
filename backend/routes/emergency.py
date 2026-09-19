import os
from fastapi import APIRouter, HTTPException, Request, BackgroundTasks, Depends
from fastapi.responses import FileResponse
from core.exceptions import not_found, bad_request
from core.utils import get_client_ip
from models import AlertRequest
from database import get_db, parse_json_field
from database_models import QRCode, Patient, MedicalProfile, EmergencyContact, Alert
from services.schedule_service import get_active_schedule
from services.alert_service import process_background_notifications
from services.rate_limit import SlidingWindowLimiter
from sqlalchemy.orm import Session
from config import AUDIO_DIR
from datetime import datetime

router = APIRouter(prefix="/api/v1/e", tags=["emergency"])

_limit_per_ip = SlidingWindowLimiter(max_requests=10, window_seconds=60)
_limit_per_qr = SlidingWindowLimiter(max_requests=5, window_seconds=60)


@router.get("/{qr_hash}")
def get_emergency_profile(qr_hash: str, db: Session = Depends(get_db)):
    qr = db.query(QRCode).filter(QRCode.qr_hash == qr_hash, QRCode.is_active == True).first()
    if qr is None:
        raise not_found("QR invalido o inactivo")
    patient = db.query(Patient).filter(Patient.id == qr.patient_id).first()
    if patient is None:
        raise not_found("Paciente no encontrado")
    mp = db.query(MedicalProfile).filter(MedicalProfile.patient_id == patient.id).first()
    contacts_rows = db.query(EmergencyContact).filter(
        EmergencyContact.patient_id == patient.id,
        EmergencyContact.is_active == True
    ).order_by(EmergencyContact.priority.asc()).all()
    contacts = [{"name": c.name, "relationship": c.relationship, "phone": c.phone} for c in contacts_rows]
    medical = {
        "blood_type": mp.blood_type if mp else None,
        "allergies": parse_json_field(mp.allergies if mp else None, "allergies"),
        "medical_conditions": parse_json_field(mp.medical_conditions if mp else None, "medical_conditions"),
        "medications": parse_json_field(mp.medications if mp else None, "medications"),
        "organ_donor": mp.organ_donor if mp and mp.organ_donor is not None else None,
        "emergency_notes": mp.emergency_notes if mp else None,
    }
    alert_pending = db.query(Alert).filter(
        Alert.patient_id == patient.id,
        Alert.status == 'pending'
    ).order_by(Alert.created_at.desc()).first()
    audio_url = None
    if mp and mp.audio_file:
        audio_url = f"/api/v1/e/audio/{mp.audio_file}"
    return {
        "patient": {
            "name": patient.name,
            "surname": patient.surname,
            "profile_photo_url": patient.profile_photo_url,
            "country_code": patient.country_code or "591",
        },
        "medical": medical,
        "contacts": contacts,
        "alert_triggered": alert_pending is not None,
        "audio_url": audio_url,
    }


def _resolve_audio_path(filename: str) -> str:
    base = os.path.realpath(AUDIO_DIR)
    if not filename or os.path.basename(filename) != filename or "\\" in filename or filename in {".", ".."}:
        raise bad_request("Nombre de archivo invalido")
    filepath = os.path.realpath(os.path.join(base, filename))
    if not filepath.startswith(base + os.sep):
        raise bad_request("Nombre de archivo invalido")
    return filepath


@router.get("/audio/{filename}")
def get_audio_file(filename: str):
    filepath = _resolve_audio_path(filename)
    if not os.path.exists(filepath):
        raise not_found("Audio no encontrado")
    return FileResponse(filepath, media_type="audio/webm")


@router.post("/{qr_hash}/alert")
def trigger_alert(qr_hash: str, req: AlertRequest, request: Request, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    client_ip = get_client_ip(request)
    if not _limit_per_ip.allow(client_ip) or not _limit_per_qr.allow(qr_hash):
        raise HTTPException(429, "Demasiadas alertas. Intenta en unos minutos.")
    qr = db.query(QRCode).filter(QRCode.qr_hash == qr_hash, QRCode.is_active == True).first()
    if qr is None:
        raise not_found("QR invalido o inactivo")
    patient = db.query(Patient).filter(Patient.id == qr.patient_id).first()
    if patient is None:
        raise not_found("Paciente no encontrado")
    mp = db.query(MedicalProfile).filter(MedicalProfile.patient_id == patient.id).first()

    now = datetime.now()
    schedule = get_active_schedule(patient.id, now)
    contacts_to_notify = []
    if schedule and schedule.get("contact_id"):
        contact = db.query(EmergencyContact).filter(EmergencyContact.id == schedule["contact_id"]).first()
        if contact:
            contacts_to_notify.append({
                "id": contact.id,
                "name": contact.name,
                "relationship": contact.relationship,
                "phone": contact.phone
            })
    else:
        all_contacts = db.query(EmergencyContact).filter(
            EmergencyContact.patient_id == patient.id,
            EmergencyContact.is_active == True,
            EmergencyContact.notify_whatsapp == True
        ).order_by(EmergencyContact.priority.asc()).all()
        contacts_to_notify = [{"id": c.id, "name": c.name, "relationship": c.relationship, "phone": c.phone} for c in all_contacts]

    location_link = "Ubicacion no disponible"
    if req.location_lat and req.location_lng:
        location_link = f"https://www.google.com/maps?q={req.location_lat},{req.location_lng}"
    elif req.location_address:
        location_link = req.location_address

    conditions_text = ""
    if mp and mp.medical_conditions:
        conds = parse_json_field(mp.medical_conditions, "medical_conditions")
        if conds:
            conditions_text = "Condicion: " + ", ".join(c.get("name", "") for c in conds)

    allergies_text = ""
    if mp and mp.allergies:
        algs = parse_json_field(mp.allergies, "allergies")
        if algs:
            allergies_text = "Alergias: " + ", ".join(a.get("name", "") for a in algs)

    medical_info = "\n".join(filter(None, [conditions_text, allergies_text]))

    new_alert = Alert(
        patient_id=patient.id,
        qr_hash=qr_hash,
        location_lat=req.location_lat,
        location_lng=req.location_lng,
        location_address=req.location_address,
        scanner_ip=client_ip,
        scanner_user_agent=(request.headers.get("user-agent", "") or "")[:500],
        status="pending",
        notes=req.scanner_note,
    )
    db.add(new_alert)
    db.commit()
    db.refresh(new_alert)
    alert_id = new_alert.id

    background_tasks.add_task(
        process_background_notifications,
        alert_id, contacts_to_notify, {"name": patient.name, "surname": patient.surname}, location_link, medical_info
    )

    return {
        "alert_id": alert_id,
        "status": "pending",
        "message": "Enviando alertas a tus contactos de emergencia...",
    }


@router.get("/{qr_hash}/alert/{alert_id}")
def get_alert_detail(qr_hash: str, alert_id: int, db: Session = Depends(get_db)):
    qr = db.query(QRCode).filter(QRCode.qr_hash == qr_hash, QRCode.is_active == True).first()
    if qr is None:
        raise not_found("QR invalido o inactivo")

    alert = db.query(Alert).filter(
        Alert.id == alert_id,
        Alert.patient_id == qr.patient_id,
        Alert.qr_hash == qr_hash
    ).first()

    if alert is None:
        raise not_found("Alerta no encontrada")

    notified = parse_json_field(alert.notified_contacts, "notified_contacts")
    total = db.query(EmergencyContact).filter(
        EmergencyContact.patient_id == qr.patient_id,
        EmergencyContact.is_active == True
    ).count()

    return {
        "id": alert.id,
        "triggered_at": alert.triggered_at,
        "location_lat": alert.location_lat,
        "location_lng": alert.location_lng,
        "location_address": alert.location_address,
        "description": alert.notes,
        "status": alert.status,
        "notified_contacts": len(notified),
        "total_contacts": total,
    }