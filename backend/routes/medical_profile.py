import os
import uuid
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from models import MedicalProfileRequest
from database import get_db, parse_json_field
from database_models import Patient, MedicalProfile
from routes.auth import get_current_user
from sqlalchemy.orm import Session
from core.exceptions import bad_request
from config import AUDIO_DIR, MAX_AUDIO_SIZE, ALLOWED_AUDIO_EXTENSIONS
import json

router = APIRouter(prefix="/api/v1", tags=["medical_profile"])


@router.post("/medical-profile/audio")
def upload_audio(file: UploadFile = File(...), patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    if not file.content_type or not file.content_type.startswith("audio/"):
        raise bad_request("Solo se permiten archivos de audio")
    ext = os.path.splitext(file.filename or "audio.webm")[1].lower() or ".webm"
    if ext not in ALLOWED_AUDIO_EXTENSIONS:
        raise bad_request(f"Extension de audio no permitida: {ext}")
    contents = file.file.read()
    if len(contents) > MAX_AUDIO_SIZE:
        raise HTTPException(status_code=413, detail="El archivo de audio excede el tamano maximo de 10MB")
    filename = f"{patient.id}_{uuid.uuid4().hex}{ext}"
    filepath = os.path.join(AUDIO_DIR, filename)
    with open(filepath, "wb") as f:
        f.write(contents)
    mp = db.query(MedicalProfile).filter(MedicalProfile.patient_id == patient.id).first()
    if mp and mp.audio_file:
        old_path = os.path.join(AUDIO_DIR, mp.audio_file)
        if os.path.exists(old_path):
            os.remove(old_path)
    if mp:
        mp.audio_file = filename
    else:
        mp = MedicalProfile(patient_id=patient.id, audio_file=filename)
        db.add(mp)
    db.commit()
    return {"audio_url": f"/api/v1/e/audio/{filename}"}


@router.delete("/medical-profile/audio")
def delete_audio(patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    mp = db.query(MedicalProfile).filter(MedicalProfile.patient_id == patient.id).first()
    if mp and mp.audio_file:
        old_path = os.path.join(AUDIO_DIR, mp.audio_file)
        if os.path.exists(old_path):
            os.remove(old_path)
        mp.audio_file = None
        db.commit()
    return {"status": "ok"}


@router.get("/medical-profile")
def get_medical_profile(patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    mp = db.query(MedicalProfile).filter(MedicalProfile.patient_id == patient.id).first()
    if mp is None:
        return {
            "blood_type": None,
            "allergies": [],
            "medical_conditions": [],
            "medications": [],
            "surgeries": [],
            "organ_donor": None,
            "emergency_notes": None,
            "has_medical_insurance": None,
            "insurance_provider": None,
            "insurance_number": None,
        }
    audio_url = f"/api/v1/e/audio/{mp.audio_file}" if mp.audio_file else None
    return {
        "blood_type": mp.blood_type,
        "allergies": parse_json_field(mp.allergies, "allergies"),
        "medical_conditions": parse_json_field(mp.medical_conditions, "medical_conditions"),
        "medications": parse_json_field(mp.medications, "medications"),
        "surgeries": parse_json_field(mp.surgeries, "surgeries"),
        "organ_donor": mp.organ_donor,
        "emergency_notes": mp.emergency_notes,
        "has_medical_insurance": mp.has_medical_insurance,
        "insurance_provider": mp.insurance_provider,
        "insurance_number": mp.insurance_number,
        "audio_url": audio_url,
    }


@router.put("/medical-profile")
def upsert_medical_profile(req: MedicalProfileRequest, patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    mp = db.query(MedicalProfile).filter(MedicalProfile.patient_id == patient.id).first()
    if mp:
        mp.blood_type = req.blood_type
        mp.allergies = json.dumps(req.allergies or [])
        mp.medical_conditions = json.dumps(req.medical_conditions or [])
        mp.medications = json.dumps(req.medications or [])
        mp.surgeries = json.dumps(req.surgeries or [])
        mp.organ_donor = req.organ_donor
        mp.emergency_notes = req.emergency_notes
        mp.has_medical_insurance = req.has_medical_insurance
        mp.insurance_provider = req.insurance_provider
        mp.insurance_number = req.insurance_number
    else:
        mp = MedicalProfile(
            patient_id=patient.id,
            blood_type=req.blood_type,
            allergies=json.dumps(req.allergies or []),
            medical_conditions=json.dumps(req.medical_conditions or []),
            medications=json.dumps(req.medications or []),
            surgeries=json.dumps(req.surgeries or []),
            organ_donor=req.organ_donor,
            emergency_notes=req.emergency_notes,
            has_medical_insurance=req.has_medical_insurance,
            insurance_provider=req.insurance_provider,
            insurance_number=req.insurance_number
        )
        db.add(mp)
    db.commit()
    return {"status": "ok", "message": "Perfil medico actualizado"}
