from fastapi import APIRouter, Depends
from routes.auth import get_current_user
from database import get_db
from database_models import QRCode, Patient
from services.qr_service import generate_qr_svg
from sqlalchemy.orm import Session
from config import MEDIBAND_URL
import secrets
from datetime import datetime

router = APIRouter(prefix="/api/v1/qr", tags=["qr"])


def get_or_create_qr(patient_id: int, db: Session):
    qr = db.query(QRCode).filter(QRCode.patient_id == patient_id, QRCode.is_active == True).first()
    if qr is None:
        existing_qr = db.query(QRCode).filter(QRCode.patient_id == patient_id).first()
        if existing_qr:
            existing_qr.qr_hash = secrets.token_hex(32)
            existing_qr.is_active = True
            existing_qr.regenerated_at = datetime.utcnow()
            db.commit()
            db.refresh(existing_qr)
            return existing_qr
        else:
            qr_hash = secrets.token_hex(32)
            qr = QRCode(patient_id=patient_id, qr_hash=qr_hash)
            db.add(qr)
            db.commit()
            db.refresh(qr)
    return qr


@router.get("/current")
def get_current_qr(patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    qr = get_or_create_qr(patient.id, db)
    public_url = f"{MEDIBAND_URL}/e/{qr.qr_hash}"
    qr_svg = generate_qr_svg(public_url)
    return {
        "qr_hash": qr.qr_hash,
        "public_url": public_url,
        "qr_svg": f"data:image/png;base64,{qr_svg}",
        "is_active": qr.is_active,
        "created_at": qr.created_at,
        "download_count": qr.download_count,
    }


@router.post("/regenerate")
def regenerate_qr(patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    existing_qr = db.query(QRCode).filter(QRCode.patient_id == patient.id).first()
    if existing_qr:
        existing_qr.is_active = False
        db.commit()
    
    get_or_create_qr(patient.id, db)
    return get_current_qr(patient=patient, db=db)
