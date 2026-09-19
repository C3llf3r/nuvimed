export interface Patient {
  id: number;
  name: string;
  surname: string;
  email: string;
  phone?: string;
  profile_photo_url?: string | null;
}

export interface MedicalProfile {
  blood_type?: string;
  allergies: Allergy[];
  medical_conditions: MedicalCondition[];
  medications: Medication[];
  surgeries: Surgery[];
  organ_donor?: boolean;
  emergency_notes?: string;
  has_medical_insurance?: boolean;
  insurance_provider?: string;
  insurance_number?: string;
  audio_url?: string | null;
}

export interface Allergy {
  name: string;
  severity: 'baja' | 'media' | 'severa';
  notes?: string;
}

export interface MedicalCondition {
  name: string;
  diagnosed_date?: string;
  notes?: string;
}

export interface Medication {
  name: string;
  dose?: string;
  frequency?: string;
}

export interface Surgery {
  name: string;
  date?: string;
  notes?: string;
}

export interface EmergencyContact {
  id: number;
  name: string;
  relationship: string;
  phone: string;
  email?: string;
  priority: number;
  notify_whatsapp: boolean;
  is_active: boolean;
}

export interface Schedule {
  id: number;
  name: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  contact_id?: number;
  institution_name?: string;
  institution_phone?: string;
  is_active: boolean;
}

export interface QRData {
  qr_hash: string;
  public_url: string;
  qr_svg: string;
  is_active: boolean;
  created_at: string;
  download_count: number;
}

export interface Alert {
  id: number;
  triggered_at: string;
  location_address?: string;
  status: 'pending' | 'notified' | 'resolved' | 'expired';
  notified_count?: number;
}

export interface EmergencyProfileData {
  patient: {
    name: string;
    surname: string;
    profile_photo_url?: string | null;
  };
  medical: {
    blood_type?: string;
    allergies: Allergy[];
    medical_conditions: MedicalCondition[];
    medications: Medication[];
    organ_donor?: boolean;
    emergency_notes?: string;
  };
  contacts: Array<{
    name: string;
    relationship: string;
    phone: string;
  }>;
  alert_triggered: boolean;
  audio_url?: string | null;
}

export interface DashboardStats {
  profile_complete: boolean;
  contacts_count: number;
  last_alert_date: string | null;
  qr_downloads: number;
}

export interface AlertDetail {
  id: number;
  triggered_at: string;
  location_lat?: number;
  location_lng?: number;
  location_address?: string;
  description?: string;
  status: 'pending' | 'notified' | 'resolved' | 'expired';
  notified_contacts: number;
  total_contacts: number;
}

export interface AlertListResponse {
  alerts: Alert[];
  pagination: {
    total: number;
    page: number;
    limit: number;
  };
}

export interface Pet {
  id: number;
  patient_id: number;
  name: string;
  species?: string;
  breed?: string;
  birth_date?: string | null;
  sex?: string;
  chip_number?: string;
  photo_url?: string | null;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface PetRequest {
  name: string;
  species?: string;
  breed?: string;
  birth_date?: string | null;
  sex?: string;
  chip_number?: string;
  photo_url?: string | null;
  notes?: string;
}

export interface PetUpdateRequest {
  name?: string;
  species?: string;
  breed?: string;
  birth_date?: string | null;
  sex?: string;
  chip_number?: string;
  photo_url?: string | null;
  notes?: string;
}

export interface PetMedicalProfile {
  allergies: string[];
  medications: string[];
  vaccines: string[];
  conditions: string[];
  vet_name?: string;
  vet_phone?: string;
  emergency_notes?: string;
}

export interface PetMedicalProfileRequest {
  allergies?: string[];
  medications?: string[];
  vaccines?: string[];
  conditions?: string[];
  vet_name?: string;
  vet_phone?: string;
  emergency_notes?: string;
}

export interface PetDetail extends Pet {
  medical_profile: PetMedicalProfile | null;
}

export interface PetContact {
  id: number;
  pet_id: number;
  name: string;
  relationship: string;
  phone: string;
  email?: string | null;
  created_at: string;
}

export interface PetContactRequest {
  name: string;
  relationship: string;
  phone: string;
  email?: string | null;
}

export interface PetContactUpdateRequest {
  name?: string;
  relationship?: string;
  phone?: string;
  email?: string | null;
}

export interface PetQRCode {
  pet_id: number;
  pet_name: string;
  qr_hash: string;
  public_url: string;
  qr_svg: string;
  is_active: boolean;
  created_at: string;
  download_count: number;
}

export interface PetAlertRequest {
  location_lat?: number;
  location_lng?: number;
  location_address?: string;
  scanner_note?: string;
}

export interface PetAlertResponse {
  alert_id: number;
  status: string;
  message: string;
}

export interface PetAlertDetail {
  id: number;
  triggered_at: string;
  location_lat?: number;
  location_lng?: number;
  location_address?: string;
  description?: string;
  status: string;
  notified_contacts: number;
  total_contacts: number;
}

export interface PetPublicProfile {
  pet: {
    name: string;
    species?: string;
    breed?: string;
    photo_url?: string | null;
  };
  medical: PetMedicalProfile;
  contacts: Array<{
    name: string;
    relationship: string;
    phone: string;
  }>;
}
