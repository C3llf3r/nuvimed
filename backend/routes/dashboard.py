from fastapi import APIRouter, Depends
from database import get_db
from database_models import Patient, Alert, EmergencyContact, QRCode, MedicalProfile
from sqlalchemy.orm import Session
from routes.auth import get_current_user

router = APIRouter(prefix="/api/v1/dashboard", tags=["dashboard"])


@router.get("/stats")
def get_stats(patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    total_alerts = db.query(Alert).filter(Alert.patient_id == patient.id).count()
    pending_alerts = db.query(Alert).filter(Alert.patient_id == patient.id, Alert.status == 'pending').count()
    last_alert = db.query(Alert.triggered_at).filter(Alert.patient_id == patient.id).order_by(Alert.triggered_at.desc()).first()
    contacts_count = db.query(EmergencyContact).filter(EmergencyContact.patient_id == patient.id, EmergencyContact.is_active == True).count()
    qr = db.query(QRCode.download_count).filter(QRCode.patient_id == patient.id).first()
    mp = db.query(MedicalProfile.id).filter(MedicalProfile.patient_id == patient.id).first()
    
    return {
        "total_alerts": total_alerts,
        "pending_alerts": pending_alerts,
        "last_alert_date": last_alert[0] if last_alert else None,
        "contacts_count": contacts_count,
        "qr_downloads": qr[0] if qr else 0,
        "profile_complete": mp is not None,
    }
