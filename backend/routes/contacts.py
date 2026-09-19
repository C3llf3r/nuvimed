from fastapi import APIRouter, Depends
from models import ContactRequest, ContactUpdateRequest, ReorderRequest
from database import get_db
from database_models import EmergencyContact, Patient
from sqlalchemy.orm import Session
from sqlalchemy import func
from routes.auth import get_current_user
from core.exceptions import unauthorized, forbidden, not_found, conflict, bad_request

router = APIRouter(prefix="/api/v1/contacts", tags=["contacts"])


@router.get("")
def list_contacts(patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    contacts = db.query(EmergencyContact).filter(
        EmergencyContact.patient_id == patient.id,
        EmergencyContact.is_active == True
    ).order_by(EmergencyContact.priority.asc()).all()
    return {"contacts": [
        {
            "id": c.id,
            "patient_id": c.patient_id,
            "name": c.name,
            "relationship": c.relationship,
            "phone": c.phone,
            "email": c.email,
            "priority": c.priority,
            "notify_whatsapp": c.notify_whatsapp,
            "notify_sms": c.notify_sms,
            "is_active": c.is_active,
            "created_at": c.created_at
        } for c in contacts
    ]}


@router.post("", status_code=201)
def create_contact(req: ContactRequest, patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    max_priority = db.query(func.coalesce(func.max(EmergencyContact.priority), 0)).filter(
        EmergencyContact.patient_id == patient.id
    ).scalar() or 0
    max_priority += 1
    
    contact = EmergencyContact(
        patient_id=patient.id,
        name=req.name,
        relationship=req.relationship,
        phone=req.phone,
        email=req.email,
        priority=max_priority,
        notify_whatsapp=req.notify_whatsapp,
        notify_sms=req.notify_sms
    )
    db.add(contact)
    db.commit()
    db.refresh(contact)
    return {
        "id": contact.id,
        "patient_id": contact.patient_id,
        "name": contact.name,
        "relationship": contact.relationship,
        "phone": contact.phone,
        "email": contact.email,
        "priority": contact.priority,
        "notify_whatsapp": contact.notify_whatsapp,
        "notify_sms": contact.notify_sms,
        "is_active": contact.is_active,
        "created_at": contact.created_at
    }


@router.put("/{contact_id}")
def update_contact(contact_id: int, req: ContactUpdateRequest, patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    contact = db.query(EmergencyContact).filter(
        EmergencyContact.id == contact_id,
        EmergencyContact.patient_id == patient.id
    ).first()
    
    if contact is None:
        raise not_found("Contacto no encontrado")
        
    updated = False
    for field in ("name", "relationship", "phone", "email", "notify_whatsapp", "notify_sms"):
        val = getattr(req, field, None)
        if val is not None:
            setattr(contact, field, val)
            updated = True
            
    if not updated:
        raise bad_request("No hay campos para actualizar")
        
    db.commit()
    db.refresh(contact)
    return {
        "id": contact.id,
        "patient_id": contact.patient_id,
        "name": contact.name,
        "relationship": contact.relationship,
        "phone": contact.phone,
        "email": contact.email,
        "priority": contact.priority,
        "notify_whatsapp": contact.notify_whatsapp,
        "notify_sms": contact.notify_sms,
        "is_active": contact.is_active,
        "created_at": contact.created_at
    }


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int, patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    contact = db.query(EmergencyContact).filter(
        EmergencyContact.id == contact_id,
        EmergencyContact.patient_id == patient.id
    ).first()
    
    if contact is None:
        raise not_found("Contacto no encontrado")
        
    db.delete(contact)
    
    contacts_to_update = db.query(EmergencyContact).filter(
        EmergencyContact.patient_id == patient.id
    ).order_by(EmergencyContact.priority.asc()).all()
    
    for i, c in enumerate(contacts_to_update, start=1):
        c.priority = i
        
    db.commit()


@router.patch("/reorder")
def reorder_contacts(req: ReorderRequest, patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    for idx, cid in enumerate(req.order, start=1):
        contact = db.query(EmergencyContact).filter(
            EmergencyContact.id == cid,
            EmergencyContact.patient_id == patient.id
        ).first()
        if contact:
            contact.priority = idx
            
    db.commit()
    return {"status": "ok"}
