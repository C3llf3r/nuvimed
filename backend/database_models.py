from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, Numeric
from sqlalchemy.orm import declarative_base
from sqlalchemy.orm import relationship as sa_relationship
from sqlalchemy.sql import func
import json

Base = declarative_base()

class Patient(Base):
    __tablename__ = "patients"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    surname = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    google_id = Column(String(255), unique=True, nullable=True, index=True)
    phone = Column(String(20))
    country_code = Column(String(5), default="591")
    birth_date = Column(String(20))
    profile_photo_url = Column(String(500))
    is_active = Column(Boolean, default=True)
    is_admin = Column(Boolean, default=False)
    email_verified = Column(Boolean, default=False)
    verification_token = Column(String(64))
    reset_token = Column(String(64))
    reset_token_expiry = Column(DateTime)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

    profile = sa_relationship("MedicalProfile", back_populates="patient", uselist=False, cascade="all, delete-orphan")
    contacts = sa_relationship("EmergencyContact", back_populates="patient", cascade="all, delete-orphan")
    schedules = sa_relationship("Schedule", back_populates="patient", cascade="all, delete-orphan")
    qr_code = sa_relationship("QRCode", back_populates="patient", uselist=False, cascade="all, delete-orphan")
    alerts = sa_relationship("Alert", back_populates="patient", cascade="all, delete-orphan")
    pets = sa_relationship("Pet", back_populates="patient", cascade="all, delete-orphan")

class MedicalProfile(Base):
    __tablename__ = "medical_profiles"
    
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), unique=True, nullable=False)
    blood_type = Column(String(5))
    allergies = Column(Text)
    medical_conditions = Column(Text)
    medications = Column(Text)
    surgeries = Column(Text)
    organ_donor = Column(Boolean)
    emergency_notes = Column(Text)
    has_medical_insurance = Column(Boolean)
    insurance_provider = Column(String(100))
    insurance_number = Column(String(50))
    audio_file = Column(String(255))
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

    patient = sa_relationship("Patient", back_populates="profile")

class EmergencyContact(Base):
    __tablename__ = "emergency_contacts"
    
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    name = Column(String(150), nullable=False)
    relationship = Column(String(50), nullable=False)
    phone = Column(String(20), nullable=False)
    email = Column(String(255))
    priority = Column(Integer, default=1)
    notify_whatsapp = Column(Boolean, default=True)
    notify_sms = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=func.now())

    patient = sa_relationship("Patient", back_populates="contacts")

class Schedule(Base):
    __tablename__ = "schedules"
    
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    name = Column(String(100), nullable=False)
    day_of_week = Column(Integer, nullable=False)
    start_time = Column(String, nullable=False)
    end_time = Column(String, nullable=False)
    contact_id = Column(Integer, ForeignKey("emergency_contacts.id"))
    institution_name = Column(String(150))
    institution_phone = Column(String(20))
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=func.now())

    patient = sa_relationship("Patient", back_populates="schedules")

class QRCode(Base):
    __tablename__ = "qr_codes"
    
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), unique=True, nullable=False)
    qr_hash = Column(String(64), unique=True, nullable=False, index=True)
    is_active = Column(Boolean, default=True)
    regenerated_at = Column(DateTime)
    download_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=func.now())

    patient = sa_relationship("Patient", back_populates="qr_code")

class Alert(Base):
    __tablename__ = "alerts"
    
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    qr_hash = Column(String(64), nullable=False)
    triggered_at = Column(DateTime, default=func.now(), index=True)
    location_lat = Column(Numeric(10, 7))
    location_lng = Column(Numeric(10, 7))
    location_address = Column(String(300))
    scanner_ip = Column(String(45))
    scanner_user_agent = Column(String(500))
    status = Column(String(20), default="pending", index=True)
    notified_contacts = Column(Text)
    resolved_at = Column(DateTime)
    notes = Column(Text)
    created_at = Column(DateTime, default=func.now())

    patient = sa_relationship("Patient", back_populates="alerts")


class Pet(Base):
    __tablename__ = "pets"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False)
    name = Column(String(100), nullable=False)
    species = Column(String(50))
    breed = Column(String(100))
    birth_date = Column(String)
    sex = Column(String(10))
    chip_number = Column(String(50))
    photo_url = Column(String(500))
    notes = Column(Text)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

    patient = sa_relationship("Patient", back_populates="pets")
    medical_profile = sa_relationship("PetMedicalProfile", back_populates="pet", uselist=False, cascade="all, delete-orphan")
    contacts = sa_relationship("PetContact", back_populates="pet", cascade="all, delete-orphan")
    qr_code = sa_relationship("PetQRCode", back_populates="pet", uselist=False, cascade="all, delete-orphan")
    alerts = sa_relationship("PetAlert", back_populates="pet", cascade="all, delete-orphan")


class PetMedicalProfile(Base):
    __tablename__ = "pet_medical_profiles"

    id = Column(Integer, primary_key=True, index=True)
    pet_id = Column(Integer, ForeignKey("pets.id"), unique=True, nullable=False)
    allergies = Column(Text)
    medications = Column(Text)
    vaccines = Column(Text)
    conditions = Column(Text)
    vet_name = Column(String(100))
    vet_phone = Column(String(20))
    emergency_notes = Column(Text)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

    pet = sa_relationship("Pet", back_populates="medical_profile")


class PetContact(Base):
    __tablename__ = "pet_contacts"

    id = Column(Integer, primary_key=True, index=True)
    pet_id = Column(Integer, ForeignKey("pets.id"), nullable=False)
    name = Column(String(150), nullable=False)
    relationship = Column(String(50), nullable=False)
    phone = Column(String(20), nullable=False)
    email = Column(String(255))
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=func.now())

    pet = sa_relationship("Pet", back_populates="contacts")


class PetQRCode(Base):
    __tablename__ = "pet_qr_codes"

    id = Column(Integer, primary_key=True, index=True)
    pet_id = Column(Integer, ForeignKey("pets.id"), unique=True, nullable=False)
    qr_hash = Column(String(64), unique=True, nullable=False, index=True)
    is_active = Column(Boolean, default=True)
    regenerated_at = Column(DateTime)
    download_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=func.now())

    pet = sa_relationship("Pet", back_populates="qr_code")


class PetAlert(Base):
    __tablename__ = "pet_alerts"

    id = Column(Integer, primary_key=True, index=True)
    pet_id = Column(Integer, ForeignKey("pets.id"), nullable=False)
    qr_hash = Column(String(64), nullable=False)
    triggered_at = Column(DateTime, default=func.now(), index=True)
    location_lat = Column(Numeric(10, 7))
    location_lng = Column(Numeric(10, 7))
    location_address = Column(String(300))
    scanner_ip = Column(String(45))
    scanner_user_agent = Column(String(500))
    status = Column(String(20), default="pending", index=True)
    notified_contacts = Column(Text)
    resolved_at = Column(DateTime)
    notes = Column(Text)
    created_at = Column(DateTime, default=func.now())

    pet = sa_relationship("Pet", back_populates="alerts")
