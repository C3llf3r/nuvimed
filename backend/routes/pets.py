import json
import secrets
from datetime import datetime
from fastapi import APIRouter, Depends, Request, BackgroundTasks, HTTPException
from models import (
    PetRequest,
    PetUpdateRequest,
    PetMedicalProfileRequest,
    PetContactRequest,
    PetContactUpdateRequest,
    PetAlertRequest,
)
from database import get_db, parse_json_field
from database_models import (
    Patient,
    Pet,
    PetMedicalProfile,
    PetContact,
    PetQRCode,
    PetAlert,
)
from routes.auth import get_current_user
from services.qr_service import generate_qr_svg
from services.rate_limit import SlidingWindowLimiter
from services.pet_alert_service import process_pet_background_notifications
from core.exceptions import not_found, bad_request
from core.utils import get_client_ip
from sqlalchemy.orm import Session
from config import MEDIBAND_URL

router = APIRouter(prefix="/api/v1/pets", tags=["pets"])

_limit_per_ip = SlidingWindowLimiter(max_requests=10, window_seconds=60)
_limit_per_qr = SlidingWindowLimiter(max_requests=5, window_seconds=60)


def serialize_pet(pet: Pet):
    return {
        "id": pet.id,
        "patient_id": pet.patient_id,
        "name": pet.name,
        "species": pet.species,
        "breed": pet.breed,
        "birth_date": pet.birth_date,
        "sex": pet.sex,
        "chip_number": pet.chip_number,
        "photo_url": pet.photo_url,
        "notes": pet.notes,
        "created_at": pet.created_at,
        "updated_at": pet.updated_at,
    }


def serialize_pet_contact(c: PetContact):
    return {
        "id": c.id,
        "pet_id": c.pet_id,
        "name": c.name,
        "relationship": c.relationship,
        "phone": c.phone,
        "email": c.email,
        "is_active": c.is_active,
        "created_at": c.created_at,
    }


def get_or_create_pet_qr(pet_id: int, db: Session):
    qr = db.query(PetQRCode).filter(PetQRCode.pet_id == pet_id, PetQRCode.is_active == True).first()
    if qr is None:
        existing_qr = db.query(PetQRCode).filter(PetQRCode.pet_id == pet_id).first()
        if existing_qr:
            existing_qr.qr_hash = secrets.token_hex(32)
            existing_qr.is_active = True
            existing_qr.regenerated_at = datetime.utcnow()
            db.commit()
            db.refresh(existing_qr)
            return existing_qr
        else:
            qr_hash = secrets.token_hex(32)
            qr = PetQRCode(pet_id=pet_id, qr_hash=qr_hash)
            db.add(qr)
            db.commit()
            db.refresh(qr)
    return qr


@router.get("")
def list_pets(patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    pets = db.query(Pet).filter(Pet.patient_id == patient.id).all()
    return {"pets": [serialize_pet(p) for p in pets]}


@router.post("", status_code=201)
def create_pet(req: PetRequest, patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    if not req.name or not req.name.strip():
        raise bad_request("El nombre de la mascota es obligatorio")
    pet = Pet(
        patient_id=patient.id,
        name=req.name.strip(),
        species=req.species,
        breed=req.breed,
        birth_date=req.birth_date,
        sex=req.sex,
        chip_number=req.chip_number,
        photo_url=req.photo_url,
        notes=req.notes,
    )
    db.add(pet)
    db.commit()
    db.refresh(pet)
    return serialize_pet(pet)


@router.get("/{pet_id}")
def get_pet(pet_id: int, patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.patient_id == patient.id).first()
    if pet is None:
        raise not_found("Mascota no encontrada")
    mp = db.query(PetMedicalProfile).filter(PetMedicalProfile.pet_id == pet.id).first()
    result = serialize_pet(pet)
    result["medical_profile"] = {
        "allergies": parse_json_field(mp.allergies if mp else None, "allergies"),
        "medications": parse_json_field(mp.medications if mp else None, "medications"),
        "vaccines": parse_json_field(mp.vaccines if mp else None, "vaccines"),
        "conditions": parse_json_field(mp.conditions if mp else None, "conditions"),
        "vet_name": mp.vet_name if mp else None,
        "vet_phone": mp.vet_phone if mp else None,
        "emergency_notes": mp.emergency_notes if mp else None,
    }
    return result


@router.put("/{pet_id}")
def update_pet(pet_id: int, req: PetUpdateRequest, patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.patient_id == patient.id).first()
    if pet is None:
        raise not_found("Mascota no encontrada")
    updated = False
    for field in ("name", "species", "breed", "birth_date", "sex", "chip_number", "photo_url", "notes"):
        val = getattr(req, field, None)
        if val is not None:
            setattr(pet, field, val)
            updated = True
    if not updated:
        raise bad_request("No hay campos para actualizar")
    db.commit()
    db.refresh(pet)
    return serialize_pet(pet)


@router.delete("/{pet_id}", status_code=204)
def delete_pet(pet_id: int, patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.patient_id == patient.id).first()
    if pet is None:
        raise not_found("Mascota no encontrada")
    db.delete(pet)
    db.commit()


@router.put("/{pet_id}/medical-profile")
def update_pet_medical_profile(pet_id: int, req: PetMedicalProfileRequest, patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.patient_id == patient.id).first()
    if pet is None:
        raise not_found("Mascota no encontrada")
    mp = db.query(PetMedicalProfile).filter(PetMedicalProfile.pet_id == pet.id).first()
    if mp is None:
        mp = PetMedicalProfile(pet_id=pet.id)
        db.add(mp)
    if req.allergies is not None:
        mp.allergies = json.dumps(req.allergies or [])
    if req.medications is not None:
        mp.medications = json.dumps(req.medications or [])
    if req.vaccines is not None:
        mp.vaccines = json.dumps(req.vaccines or [])
    if req.conditions is not None:
        mp.conditions = json.dumps(req.conditions or [])
    for field in ("vet_name", "vet_phone", "emergency_notes"):
        val = getattr(req, field, None)
        if val is not None:
            setattr(mp, field, val)
    db.commit()
    db.refresh(mp)
    return {
        "pet_id": mp.pet_id,
        "allergies": parse_json_field(mp.allergies, "allergies"),
        "medications": parse_json_field(mp.medications, "medications"),
        "vaccines": parse_json_field(mp.vaccines, "vaccines"),
        "conditions": parse_json_field(mp.conditions, "conditions"),
        "vet_name": mp.vet_name,
        "vet_phone": mp.vet_phone,
        "emergency_notes": mp.emergency_notes,
    }


@router.get("/{pet_id}/contacts")
def list_pet_contacts(pet_id: int, patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.patient_id == patient.id).first()
    if pet is None:
        raise not_found("Mascota no encontrada")
    contacts = db.query(PetContact).filter(
        PetContact.pet_id == pet.id,
        PetContact.is_active == True
    ).all()
    return {"contacts": [serialize_pet_contact(c) for c in contacts]}


@router.post("/{pet_id}/contacts", status_code=201)
def create_pet_contact(pet_id: int, req: PetContactRequest, patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.patient_id == patient.id).first()
    if pet is None:
        raise not_found("Mascota no encontrada")
    contact = PetContact(
        pet_id=pet.id,
        name=req.name,
        relationship=req.relationship,
        phone=req.phone,
        email=req.email,
    )
    db.add(contact)
    db.commit()
    db.refresh(contact)
    return serialize_pet_contact(contact)


@router.put("/{pet_id}/contacts/{contact_id}")
def update_pet_contact(pet_id: int, contact_id: int, req: PetContactUpdateRequest, patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    contact = db.query(PetContact).filter(
        PetContact.id == contact_id,
        PetContact.pet_id == pet_id,
    ).first()
    if contact is None:
        raise not_found("Contacto de mascota no encontrado")
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.patient_id == patient.id).first()
    if pet is None:
        raise not_found("Mascota no encontrada")
    updated = False
    for field in ("name", "relationship", "phone", "email"):
        val = getattr(req, field, None)
        if val is not None:
            setattr(contact, field, val)
            updated = True
    if not updated:
        raise bad_request("No hay campos para actualizar")
    db.commit()
    db.refresh(contact)
    return serialize_pet_contact(contact)


@router.delete("/{pet_id}/contacts/{contact_id}", status_code=204)
def delete_pet_contact(pet_id: int, contact_id: int, patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    contact = db.query(PetContact).filter(
        PetContact.id == contact_id,
        PetContact.pet_id == pet_id,
    ).first()
    if contact is None:
        raise not_found("Contacto de mascota no encontrado")
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.patient_id == patient.id).first()
    if pet is None:
        raise not_found("Mascota no encontrada")
    contact.is_active = False
    db.commit()


@router.get("/{pet_id}/qr")
def get_pet_qr(pet_id: int, patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.patient_id == patient.id).first()
    if pet is None:
        raise not_found("Mascota no encontrada")
    qr = get_or_create_pet_qr(pet.id, db)
    public_url = f"{MEDIBAND_URL}/pe/{qr.qr_hash}"
    qr_svg = generate_qr_svg(public_url)
    return {
        "pet_id": pet.id,
        "pet_name": pet.name,
        "qr_hash": qr.qr_hash,
        "public_url": public_url,
        "qr_svg": f"data:image/png;base64,{qr_svg}",
        "is_active": qr.is_active,
        "created_at": qr.created_at,
        "download_count": qr.download_count,
    }


@router.post("/{pet_id}/qr/regenerate")
def regenerate_pet_qr(pet_id: int, patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.patient_id == patient.id).first()
    if pet is None:
        raise not_found("Mascota no encontrada")
    existing_qr = db.query(PetQRCode).filter(PetQRCode.pet_id == pet.id).first()
    if existing_qr:
        existing_qr.is_active = False
        db.commit()
    get_or_create_pet_qr(pet.id, db)
    return get_pet_qr(pet_id=pet_id, patient=patient, db=db)


@router.get("/public/{qr_hash}")
def get_pet_emergency_profile(qr_hash: str, db: Session = Depends(get_db)):
    qr = db.query(PetQRCode).filter(PetQRCode.qr_hash == qr_hash, PetQRCode.is_active == True).first()
    if qr is None:
        raise not_found("QR invalido o inactivo")
    pet = db.query(Pet).filter(Pet.id == qr.pet_id).first()
    if pet is None:
        raise not_found("Mascota no encontrada")
    mp = db.query(PetMedicalProfile).filter(PetMedicalProfile.pet_id == pet.id).first()
    contacts_rows = db.query(PetContact).filter(
        PetContact.pet_id == pet.id,
        PetContact.is_active == True
    ).all()
    contacts = [{"name": c.name, "relationship": c.relationship, "phone": c.phone} for c in contacts_rows]
    medical = {
        "allergies": parse_json_field(mp.allergies if mp else None, "allergies"),
        "medications": parse_json_field(mp.medications if mp else None, "medications"),
        "vaccines": parse_json_field(mp.vaccines if mp else None, "vaccines"),
        "conditions": parse_json_field(mp.conditions if mp else None, "conditions"),
        "vet_name": mp.vet_name if mp else None,
        "vet_phone": mp.vet_phone if mp else None,
        "emergency_notes": mp.emergency_notes if mp else None,
    }
    return {
        "pet": {
            "name": pet.name,
            "species": pet.species,
            "breed": pet.breed,
            "photo_url": pet.photo_url,
        },
        "medical": medical,
        "contacts": contacts,
    }


@router.post("/public/{qr_hash}/alert")
def trigger_pet_alert(qr_hash: str, req: PetAlertRequest, request: Request, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    client_ip = get_client_ip(request)
    if not _limit_per_ip.allow(client_ip) or not _limit_per_qr.allow(qr_hash):
        raise HTTPException(429, "Demasiadas alertas. Intenta en unos minutos.")
    qr = db.query(PetQRCode).filter(PetQRCode.qr_hash == qr_hash, PetQRCode.is_active == True).first()
    if qr is None:
        raise not_found("QR invalido o inactivo")
    pet = db.query(Pet).filter(Pet.id == qr.pet_id).first()
    if pet is None:
        raise not_found("Mascota no encontrada")
    mp = db.query(PetMedicalProfile).filter(PetMedicalProfile.pet_id == pet.id).first()

    contacts_to_notify = db.query(PetContact).filter(
        PetContact.pet_id == pet.id,
        PetContact.is_active == True
    ).all()
    contacts_to_notify = [{"id": c.id, "name": c.name, "relationship": c.relationship, "phone": c.phone} for c in contacts_to_notify]

    location_link = "Ubicacion no disponible"
    if req.location_lat and req.location_lng:
        location_link = f"https://www.google.com/maps?q={req.location_lat},{req.location_lng}"
    elif req.location_address:
        location_link = req.location_address

    info_lines = []
    if mp and mp.conditions:
        conds = parse_json_field(mp.conditions, "conditions")
        if conds:
            info_lines.append("Condicion: " + ", ".join(c.get("name", "") for c in conds))
    if mp and mp.allergies:
        algs = parse_json_field(mp.allergies, "allergies")
        if algs:
            info_lines.append("Alergias: " + ", ".join(a.get("name", "") for a in algs))
    medical_info = "\n".join(info_lines)

    new_alert = PetAlert(
        pet_id=pet.id,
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
        process_pet_background_notifications,
        alert_id, contacts_to_notify, {"name": pet.name}, location_link, medical_info
    )

    return {
        "alert_id": alert_id,
        "status": "pending",
        "message": "Enviando alertas a los contactos de tu mascota...",
    }


@router.get("/public/{qr_hash}/alert/{alert_id}")
def get_pet_alert_detail(qr_hash: str, alert_id: int, db: Session = Depends(get_db)):
    qr = db.query(PetQRCode).filter(PetQRCode.qr_hash == qr_hash, PetQRCode.is_active == True).first()
    if qr is None:
        raise not_found("QR invalido o inactivo")
    alert = db.query(PetAlert).filter(
        PetAlert.id == alert_id,
        PetAlert.pet_id == qr.pet_id,
        PetAlert.qr_hash == qr_hash
    ).first()
    if alert is None:
        raise not_found("Alerta no encontrada")
    notified = parse_json_field(alert.notified_contacts, "notified_contacts")
    total = db.query(PetContact).filter(
        PetContact.pet_id == qr.pet_id,
        PetContact.is_active == True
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