from fastapi import APIRouter, Depends, Response
from core.exceptions import unauthorized, forbidden, not_found, conflict, bad_request
import csv
import io
from sqlalchemy.orm import Session
from database import get_db
from database_models import Patient, MedicalProfile, Alert, QRCode
from routes.auth import get_current_user

router = APIRouter(prefix="/api/v1/admin", tags=["admin"])

def get_admin_user(patient: Patient = Depends(get_current_user)):
    if not patient.is_admin:
        raise forbidden("No tienes permisos de administrador")
    return patient

@router.get("/patients")
def get_all_patients(admin: Patient = Depends(get_admin_user), db: Session = Depends(get_db)):
    patients = db.query(Patient).all()
    result = []
    for p in patients:
        has_profile = db.query(MedicalProfile).filter(MedicalProfile.patient_id == p.id).first() is not None
        qr = db.query(QRCode).filter(QRCode.patient_id == p.id).first()
        result.append({
            "id": p.id,
            "name": p.name,
            "surname": p.surname,
            "email": p.email,
            "phone": p.phone,
            "is_active": p.is_active,
            "is_admin": p.is_admin,
            "has_profile": has_profile,
            "created_at": p.created_at,
            "qr_hash": qr.qr_hash if qr else None
        })
    return result

@router.put("/patients/{patient_id}/toggle-status")
def toggle_patient_status(patient_id: int, admin: Patient = Depends(get_admin_user), db: Session = Depends(get_db)):
    if patient_id == admin.id:
        raise bad_request("No puedes desactivar tu propia cuenta")
        
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise not_found("Paciente no encontrado")
        
    patient.is_active = not patient.is_active
    db.commit()
    return {"message": "Estado actualizado", "is_active": patient.is_active}

@router.put("/patients/{patient_id}/toggle-admin")
def toggle_patient_admin(patient_id: int, admin: Patient = Depends(get_admin_user), db: Session = Depends(get_db)):
    if patient_id == admin.id:
        raise bad_request("No puedes quitarte el rol de administrador a ti mismo")
        
    patient = db.query(Patient).filter(Patient.id == patient_id).first()
    if not patient:
        raise not_found("Paciente no encontrado")
        
    patient.is_admin = not patient.is_admin
    db.commit()
    return {"message": "Rol actualizado", "is_admin": patient.is_admin}

@router.get("/patients/export/csv")
def export_patients_csv(admin: Patient = Depends(get_admin_user), db: Session = Depends(get_db)):
    patients = db.query(Patient).all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID", "Nombre", "Apellidos", "Email", "Telefono", "Fecha Registro", "Estado", "Rol"])
    
    for p in patients:
        writer.writerow([
            p.id, 
            p.name, 
            p.surname, 
            p.email, 
            p.phone or "N/A", 
            p.created_at.strftime("%Y-%m-%d %H:%M:%S") if p.created_at else "N/A", 
            "Activo" if p.is_active else "Inactivo",
            "Admin" if p.is_admin else "Paciente"
        ])
        
    response = Response(content=output.getvalue(), media_type="text/csv")
    response.headers["Content-Disposition"] = "attachment; filename=pacientes_nuvimed.csv"
    return response

@router.get("/alerts")
def get_all_alerts(admin: Patient = Depends(get_admin_user), db: Session = Depends(get_db)):
    alerts = db.query(Alert).order_by(Alert.triggered_at.desc()).limit(100).all()
    result = []
    for a in alerts:
        patient = db.query(Patient).filter(Patient.id == a.patient_id).first()
        result.append({
            "id": a.id,
            "patient_name": f"{patient.name} {patient.surname}" if patient else "Desconocido",
            "triggered_at": a.triggered_at,
            "status": a.status,
            "location_lat": a.location_lat,
            "location_lng": a.location_lng,
            "scanner_ip": a.scanner_ip
        })
    return result

@router.get("/stats")
def get_admin_stats(admin: Patient = Depends(get_admin_user), db: Session = Depends(get_db)):
    total_patients = db.query(Patient).count()
    active_qrs = db.query(QRCode).filter(QRCode.is_active == True).count()
    total_alerts = db.query(Alert).count()
    complete_profiles = db.query(MedicalProfile).count()
    
    return {
        "total_patients": total_patients,
        "active_qrs": active_qrs,
        "total_alerts": total_alerts,
        "complete_profiles": complete_profiles,
        "incomplete_profiles": total_patients - complete_profiles if total_patients > complete_profiles else 0
    }
