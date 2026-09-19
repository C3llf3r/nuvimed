import api from './api';
import type {
  Pet,
  PetDetail,
  PetRequest,
  PetUpdateRequest,
  PetMedicalProfile,
  PetMedicalProfileRequest,
  PetContact,
  PetContactRequest,
  PetContactUpdateRequest,
  PetQRCode,
  PetAlertRequest,
  PetAlertResponse,
  PetAlertDetail,
  PetPublicProfile,
} from '../types';

export async function listPets(): Promise<Pet[]> {
  const { data } = await api.get<{ pets: Pet[] }>('/api/v1/pets');
  return data.pets;
}

export async function createPet(payload: PetRequest): Promise<Pet> {
  const { data } = await api.post<Pet>('/api/v1/pets', payload);
  return data;
}

export async function getPet(petId: number): Promise<PetDetail> {
  const { data } = await api.get<PetDetail>(`/api/v1/pets/${petId}`);
  return data;
}

export async function updatePet(petId: number, payload: PetUpdateRequest): Promise<Pet> {
  const { data } = await api.put<Pet>(`/api/v1/pets/${petId}`, payload);
  return data;
}

export async function deletePet(petId: number): Promise<void> {
  await api.delete(`/api/v1/pets/${petId}`);
}

export async function updateMedicalProfile(
  petId: number,
  payload: PetMedicalProfileRequest
): Promise<PetMedicalProfile> {
  const { data } = await api.put<PetMedicalProfile>(`/api/v1/pets/${petId}/medical-profile`, payload);
  return data;
}

export async function listContacts(petId: number): Promise<PetContact[]> {
  const { data } = await api.get<{ contacts: PetContact[] }>(`/api/v1/pets/${petId}/contacts`);
  return data.contacts;
}

export async function createContact(petId: number, payload: PetContactRequest): Promise<PetContact> {
  const { data } = await api.post<PetContact>(`/api/v1/pets/${petId}/contacts`, payload);
  return data;
}

export async function updateContact(
  petId: number,
  contactId: number,
  payload: PetContactUpdateRequest
): Promise<PetContact> {
  const { data } = await api.put<PetContact>(`/api/v1/pets/${petId}/contacts/${contactId}`, payload);
  return data;
}

export async function deleteContact(petId: number, contactId: number): Promise<void> {
  await api.delete(`/api/v1/pets/${petId}/contacts/${contactId}`);
}

export async function getPetQR(petId: number): Promise<PetQRCode> {
  const { data } = await api.get<PetQRCode>(`/api/v1/pets/${petId}/qr`);
  return data;
}

export async function regeneratePetQR(petId: number): Promise<PetQRCode> {
  const { data } = await api.post<PetQRCode>(`/api/v1/pets/${petId}/qr/regenerate`);
  return data;
}

export async function triggerPetAlert(qrHash: string, payload: PetAlertRequest): Promise<PetAlertResponse> {
  const { data } = await api.post<PetAlertResponse>(`/api/v1/pets/public/${qrHash}/alert`, payload);
  return data;
}

export async function getPublicPetProfile(qrHash: string): Promise<PetPublicProfile> {
  const { data } = await api.get<PetPublicProfile>(`/api/v1/pets/public/${qrHash}`);
  return data;
}

export async function getPublicPetAlertDetail(qrHash: string, alertId: number): Promise<PetAlertDetail> {
  const { data } = await api.get<PetAlertDetail>(`/api/v1/pets/public/${qrHash}/alert/${alertId}`);
  return data;
}
