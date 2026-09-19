import re
from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional


def _validate_password(v: str) -> str:
    if len(v) < 8:
        raise ValueError("La contrasena debe tener al menos 8 caracteres")
    if not re.search(r"[A-Za-z]", v):
        raise ValueError("La contrasena debe contener al menos una letra")
    if not re.search(r"\d", v):
        raise ValueError("La contrasena debe contener al menos un numero")
    return v


def _validate_phone(v: Optional[str]) -> Optional[str]:
    if v is not None and v.strip():
        cleaned = re.sub(r"[\s\-\(\)\+]", "", v)
        if not cleaned.isdigit() or len(cleaned) < 7:
            raise ValueError("Telefono invalido")
    return v


class RegisterRequest(BaseModel):
    name: str
    surname: str
    email: str
    password: str
    phone: Optional[str] = None
    country_code: str = "591"

    _validate_password = field_validator("password")(_validate_password)
    _validate_phone = field_validator("phone")(_validate_phone)


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    token: str


class PatientResponse(BaseModel):
    id: int
    name: str
    surname: str
    email: str
    phone: Optional[str] = None
    birth_date: Optional[str] = None
    profile_photo_url: Optional[str] = None
    is_active: bool
    created_at: str


class LoginResponse(BaseModel):
    token: str
    patient: dict


class RegisterResponse(BaseModel):
    id: int
    name: str
    email: str
    token: str


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

    _validate_new_password = field_validator("new_password")(_validate_password)


class UpdateProfileRequest(BaseModel):
    name: Optional[str] = None
    surname: Optional[str] = None
    phone: Optional[str] = None
    birth_date: Optional[str] = None

    _validate_phone = field_validator("phone")(_validate_phone)


class AllergyItem(BaseModel):
    name: str
    severity: str = "baja"
    notes: Optional[str] = None


class ConditionItem(BaseModel):
    name: str
    diagnosed_date: Optional[str] = None
    notes: Optional[str] = None


class MedicationItem(BaseModel):
    name: str
    dose: Optional[str] = None
    frequency: Optional[str] = None


class SurgeryItem(BaseModel):
    name: str
    date: Optional[str] = None
    notes: Optional[str] = None


class MedicalProfileRequest(BaseModel):
    blood_type: Optional[str] = None
    allergies: Optional[list] = None
    medical_conditions: Optional[list] = None
    medications: Optional[list] = None
    surgeries: Optional[list] = None
    organ_donor: Optional[bool] = None
    emergency_notes: Optional[str] = None
    has_medical_insurance: Optional[bool] = None
    insurance_provider: Optional[str] = None
    insurance_number: Optional[str] = None


class MedicalProfileResponse(BaseModel):
    blood_type: Optional[str] = None
    allergies: list = []
    medical_conditions: list = []
    medications: list = []
    surgeries: list = []
    organ_donor: Optional[bool] = None
    emergency_notes: Optional[str] = None
    has_medical_insurance: Optional[bool] = None
    insurance_provider: Optional[str] = None
    insurance_number: Optional[str] = None


class ContactRequest(BaseModel):
    name: str
    relationship: str
    phone: str
    email: Optional[str] = None
    notify_whatsapp: bool = True
    notify_sms: bool = False

    _validate_phone = field_validator("phone")(_validate_phone)


class ContactUpdateRequest(BaseModel):
    name: Optional[str] = None
    relationship: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    notify_whatsapp: Optional[bool] = None
    notify_sms: Optional[bool] = None


class ReorderRequest(BaseModel):
    order: list[int]


class ScheduleRequest(BaseModel):
    name: str
    day_of_week: int
    start_time: str
    end_time: str
    contact_id: Optional[int] = None
    institution_name: Optional[str] = None
    institution_phone: Optional[str] = None


class ScheduleUpdateRequest(BaseModel):
    name: Optional[str] = None
    day_of_week: Optional[int] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    contact_id: Optional[int] = None
    institution_name: Optional[str] = None
    institution_phone: Optional[str] = None
    is_active: Optional[bool] = None


class AlertRequest(BaseModel):
    location_lat: Optional[float] = None
    location_lng: Optional[float] = None
    location_address: Optional[str] = None
    scanner_note: Optional[str] = None


class AlertResponse(BaseModel):
    alert_id: int
    status: str
    notified_contacts: int
    message: str


class PetRequest(BaseModel):
    name: str
    species: Optional[str] = None
    breed: Optional[str] = None
    birth_date: Optional[str] = None
    sex: Optional[str] = None
    chip_number: Optional[str] = None
    photo_url: Optional[str] = None
    notes: Optional[str] = None


class PetUpdateRequest(BaseModel):
    name: Optional[str] = None
    species: Optional[str] = None
    breed: Optional[str] = None
    birth_date: Optional[str] = None
    sex: Optional[str] = None
    chip_number: Optional[str] = None
    photo_url: Optional[str] = None
    notes: Optional[str] = None


class PetMedicalProfileRequest(BaseModel):
    allergies: Optional[list] = None
    medications: Optional[list] = None
    vaccines: Optional[list] = None
    conditions: Optional[list] = None
    vet_name: Optional[str] = None
    vet_phone: Optional[str] = None
    emergency_notes: Optional[str] = None


class PetMedicalProfileResponse(BaseModel):
    allergies: list = []
    medications: list = []
    vaccines: list = []
    conditions: list = []
    vet_name: Optional[str] = None
    vet_phone: Optional[str] = None
    emergency_notes: Optional[str] = None


class PetContactRequest(BaseModel):
    name: str
    relationship: str
    phone: str
    email: Optional[str] = None

    _validate_phone = field_validator("phone")(_validate_phone)


class PetContactUpdateRequest(BaseModel):
    name: Optional[str] = None
    relationship: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None


class PetAlertRequest(BaseModel):
    location_lat: Optional[float] = None
    location_lng: Optional[float] = None
    location_address: Optional[str] = None
    scanner_note: Optional[str] = None


class PetAlertResponse(BaseModel):
    alert_id: int
    status: str
    notified_contacts: int
    message: str
