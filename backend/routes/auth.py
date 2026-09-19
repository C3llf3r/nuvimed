from fastapi import APIRouter, Depends, Request, UploadFile, File, Form
from core.exceptions import unauthorized, forbidden, not_found, conflict, bad_request
from models import RegisterRequest, LoginRequest, UpdateProfileRequest, ChangePasswordRequest
from database import get_db
from database_models import Patient, MedicalProfile
from sqlalchemy.orm import Session
from services.auth_service import hash_password, verify_password, create_token, verify_token
from services.email_service import send_verification_email, send_password_reset_email
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from datetime import datetime, timedelta, timezone
from pydantic import BaseModel
import secrets, os, uuid, logging
from core.limiter import limiter
from config import PHOTO_DIR, ALLOWED_PHOTO_EXTENSIONS, MAX_PHOTO_SIZE, GOOGLE_CLIENT_ID, REQUIRE_EMAIL_VERIFICATION
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])
security = HTTPBearer(auto_error=False)
logger = logging.getLogger("mediband.auth")


class ForgotPasswordRequest(BaseModel):
    email: str


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


class GoogleLoginRequest(BaseModel):
    credential: str


@router.post("/google")
def google_login(req: GoogleLoginRequest, db: Session = Depends(get_db)):
    if not GOOGLE_CLIENT_ID:
        raise bad_request("Google OAuth no configurado")
    try:
        info = id_token.verify_oauth2_token(req.credential, google_requests.Request(), GOOGLE_CLIENT_ID)
    except ValueError as e:
        raise unauthorized(f"Token de Google invalido: {e}")
    google_sub = info.get("sub")
    email = info.get("email")
    name = info.get("given_name", "")
    surname = info.get("family_name", "")
    picture = info.get("picture", "")
    if not email:
        raise bad_request("Google no proporciono email")
    patient = db.query(Patient).filter(Patient.google_id == google_sub).first()
    is_new = False
    if patient:
        if picture and not patient.profile_photo_url:
            patient.profile_photo_url = picture
            db.commit()
    else:
        existing = db.query(Patient).filter(Patient.email == email).first()
        if existing:
            existing.google_id = google_sub
            if picture and not existing.profile_photo_url:
                existing.profile_photo_url = picture
            existing.email_verified = True
            db.commit()
            patient = existing
        else:
            random_pass = secrets.token_hex(24)
            pwd_hash = hash_password(random_pass)
            patient = Patient(
                name=name.strip() or email.split("@")[0],
                surname=surname.strip() or "",
                email=email,
                password_hash=pwd_hash,
                google_id=google_sub,
                profile_photo_url=picture,
                email_verified=True,
            )
            db.add(patient)
            db.commit()
            db.refresh(patient)
            mp = MedicalProfile(patient_id=patient.id)
            db.add(mp)
            db.commit()
            is_new = True
    token = create_token(patient.id, patient.email, patient.name, patient.is_admin)
    return {
        "token": token,
        "is_new": is_new,
        "patient": {
            "id": patient.id,
            "name": patient.name,
            "surname": patient.surname,
            "email": patient.email,
            "profile_photo_url": patient.profile_photo_url,
            "is_admin": patient.is_admin,
        },
    }


def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security), db: Session = Depends(get_db)):
    if credentials is None:
        raise unauthorized("Token requerido")
    try:
        payload = verify_token(credentials.credentials)
    except Exception:
        raise unauthorized("Token invalido o expirado")
    patient = db.query(Patient).filter(Patient.id == int(payload["sub"])).first()
    if patient is None or not patient.is_active:
        raise unauthorized("Paciente no encontrado")
    if REQUIRE_EMAIL_VERIFICATION and not patient.email_verified:
        raise forbidden("Email no verificado. Revisa tu bandeja de entrada.")
    return patient


@router.post("/register", status_code=201)
@limiter.limit("5/minute")
def register(req: RegisterRequest, request: Request, db: Session = Depends(get_db)):
    existing = db.query(Patient).filter(Patient.email == req.email).first()
    if existing:
        raise conflict("El email ya esta registrado")
    pwd_hash = hash_password(req.password)
    verif_token = secrets.token_urlsafe(32)
    new_patient = Patient(
        name=req.name,
        surname=req.surname,
        email=req.email,
        password_hash=pwd_hash,
        phone=req.phone,
        country_code=req.country_code,
        verification_token=verif_token
    )
    db.add(new_patient)
    db.commit()
    db.refresh(new_patient)
    send_verification_email(req.email, req.name, verif_token)
    token = create_token(new_patient.id, req.email, req.name, False)
    return {"id": new_patient.id, "name": req.name, "email": req.email, "token": token}


@router.post("/login")
@limiter.limit("10/minute")
def login(req: LoginRequest, request: Request, db: Session = Depends(get_db)):
    patient = db.query(Patient).filter(Patient.email == req.email).first()
    if patient is None or not verify_password(req.password, patient.password_hash):
        raise unauthorized("Credenciales invalidas")
    if not patient.is_active:
        raise unauthorized("Cuenta desactivada")
    if REQUIRE_EMAIL_VERIFICATION and not patient.email_verified:
        raise forbidden("Email no verificado. Revisa tu bandeja de entrada.")
    token = create_token(patient.id, patient.email, patient.name, patient.is_admin)
    mp = db.query(MedicalProfile).filter(MedicalProfile.patient_id == patient.id).first()
    return {
        "token": token,
        "patient": {
            "id": patient.id,
            "name": patient.name,
            "surname": patient.surname,
            "email": patient.email,
            "has_profile": mp is not None,
            "is_admin": patient.is_admin,
        },
    }


@router.get("/profile")
def get_profile(patient: Patient = Depends(get_current_user)):
    return {
        "id": patient.id,
        "name": patient.name,
        "surname": patient.surname,
        "email": patient.email,
        "phone": patient.phone,
        "birth_date": patient.birth_date,
        "profile_photo_url": patient.profile_photo_url,
        "is_active": patient.is_active,
        "is_admin": patient.is_admin,
        "email_verified": patient.email_verified,
        "created_at": patient.created_at,
    }


@router.put("/password")
def change_password(req: ChangePasswordRequest, patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    if not verify_password(req.current_password, patient.password_hash):
        raise bad_request("Contrasena actual incorrecta")
    if req.current_password == req.new_password:
        raise bad_request("La nueva contrasena debe ser diferente a la actual")
    patient.password_hash = hash_password(req.new_password)
    db.commit()
    return {"message": "Contrasena actualizada"}


@router.post("/profile/photo")
async def upload_photo(file: UploadFile = File(...), patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    ext = os.path.splitext(file.filename)[1].lower() if file.filename else ""
    if ext not in ALLOWED_PHOTO_EXTENSIONS:
        raise bad_request(f"Formato no permitido. Usa: {', '.join(sorted(ALLOWED_PHOTO_EXTENSIONS))}")
    contents = await file.read()
    if len(contents) > MAX_PHOTO_SIZE:
        raise bad_request(f"La imagen excede el maximo de {MAX_PHOTO_SIZE // (1024*1024)}MB")
    if patient.profile_photo_url:
        old_path = os.path.join(PHOTO_DIR, os.path.basename(patient.profile_photo_url))
        if os.path.exists(old_path):
            os.remove(old_path)
    filename = f"{uuid.uuid4().hex}{ext}"
    dest = os.path.join(PHOTO_DIR, filename)
    with open(dest, "wb") as f:
        f.write(contents)
    photo_url = f"/uploads/photos/{filename}"
    patient.profile_photo_url = photo_url
    db.commit()
    return {"profile_photo_url": photo_url}


@router.get("/verify-email/{token}")
def verify_email(token: str, db: Session = Depends(get_db)):
    patient = db.query(Patient).filter(
        Patient.verification_token == token,
        Patient.email_verified == False
    ).first()
    if patient is None:
        raise bad_request("Token invalido o el email ya fue verificado")
    patient.email_verified = True
    patient.verification_token = None
    db.commit()
    return {"message": "Email verificado correctamente"}


@router.post("/forgot-password")
@limiter.limit("5/minute")
def forgot_password(req: ForgotPasswordRequest, request: Request, db: Session = Depends(get_db)):
    patient = db.query(Patient).filter(Patient.email == req.email).first()
    if patient is None:
        return {"message": "Si el email existe, recibiras un enlace para restablecer tu contrasena"}
    reset_token = secrets.token_urlsafe(32)
    patient.reset_token = reset_token
    patient.reset_token_expiry = datetime.now(timezone.utc) + timedelta(hours=1)
    db.commit()
    send_password_reset_email(patient.email, patient.name, reset_token)
    return {"message": "Si el email existe, recibiras un enlace para restablecer tu contrasena"}


@router.post("/reset-password")
@limiter.limit("5/minute")
def reset_password(req: ResetPasswordRequest, request: Request, db: Session = Depends(get_db)):
    patient = db.query(Patient).filter(
        Patient.reset_token == req.token,
        Patient.reset_token_expiry > datetime.now(timezone.utc)
    ).first()
    if patient is None:
        raise bad_request("Token invalido o expirado")
    patient.password_hash = hash_password(req.new_password)
    patient.reset_token = None
    patient.reset_token_expiry = None
    db.commit()
    return {"message": "Contrasena restablecida correctamente"}


@router.put("/profile")
def update_profile(req: UpdateProfileRequest, patient: Patient = Depends(get_current_user), db: Session = Depends(get_db)):
    updated = False
    for field in ("name", "surname", "phone", "birth_date"):
        val = getattr(req, field, None)
        if val is not None:
            setattr(patient, field, val)
            updated = True
    if not updated:
        raise bad_request("No hay campos para actualizar")
    db.commit()
    db.refresh(patient)
    return {
        "id": patient.id,
        "name": patient.name,
        "surname": patient.surname,
        "email": patient.email,
        "phone": patient.phone,
        "birth_date": patient.birth_date,
        "profile_photo_url": patient.profile_photo_url,
    }
