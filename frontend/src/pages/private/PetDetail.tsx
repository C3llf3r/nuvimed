import { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Paw,
  Loader2,
  ArrowLeft,
  Phone,
  Trash2,
  X,
  Plus,
  QrCode,
  Download,
  Share2,
  RefreshCw,
  HeartPulse,
  Stethoscope,
} from '../../components/icons';
import {
  getPet,
  updateMedicalProfile,
  listContacts,
  createContact,
  updateContact,
  deleteContact,
  getPetQR,
  regeneratePetQR,
} from '../../services/pets';
import type {
  PetDetail,
  PetMedicalProfileRequest,
  PetContact,
  PetContactRequest,
  PetContactUpdateRequest,
  PetQRCode,
} from '../../types';

type Tab = 'medical' | 'contacts' | 'qr';

const EMPTY_MEDICAL: PetMedicalProfileRequest = {
  allergies: [],
  medications: [],
  vaccines: [],
  conditions: [],
  vet_name: '',
  vet_phone: '',
  emergency_notes: '',
};

const EMPTY_CONTACT = { name: '', relationship: '', phone: '', email: '' };

export default function PetDetail() {
  const { petId } = useParams();
  const navigate = useNavigate();
  const id = Number(petId);

  const [pet, setPet] = useState<PetDetail | null>(null);
  const [tab, setTab] = useState<Tab>('medical');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [medical, setMedical] = useState<PetMedicalProfileRequest>(EMPTY_MEDICAL);
  const [savingMedical, setSavingMedical] = useState(false);
  const [medicalSaved, setMedicalSaved] = useState(false);

  const [contacts, setContacts] = useState<PetContact[]>([]);
  const [showContactModal, setShowContactModal] = useState(false);
  const [contactForm, setContactForm] = useState(EMPTY_CONTACT);
  const [editingContactId, setEditingContactId] = useState<number | null>(null);
  const [savingContact, setSavingContact] = useState(false);

  const [qr, setQr] = useState<PetQRCode | null>(null);
  const [loadingQr, setLoadingQr] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  const fetchPet = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getPet(id);
      setPet(data);
      setMedical({
        allergies: data.medical_profile?.allergies || [],
        medications: data.medical_profile?.medications || [],
        vaccines: data.medical_profile?.vaccines || [],
        conditions: data.medical_profile?.conditions || [],
        vet_name: data.medical_profile?.vet_name || '',
        vet_phone: data.medical_profile?.vet_phone || '',
        emergency_notes: data.medical_profile?.emergency_notes || '',
      });
    } catch {
      setError('Error al cargar la mascota.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchContacts = useCallback(async () => {
    try {
      setContacts(await listContacts(id));
    } catch {
      setContacts([]);
    }
  }, [id]);

  const fetchQr = useCallback(async () => {
    setLoadingQr(true);
    try {
      setQr(await getPetQR(id));
    } catch {
      setQr(null);
    } finally {
      setLoadingQr(false);
    }
  }, [id]);

  useEffect(() => {
    fetchPet();
  }, [fetchPet]);

  const handleTab = (next: Tab) => {
    setTab(next);
    if (next === 'contacts') fetchContacts();
    if (next === 'qr') fetchQr();
  };

  const saveMedical = async () => {
    setSavingMedical(true);
    setMedicalSaved(false);
    setError(null);
    try {
      await updateMedicalProfile(id, medical);
      setMedicalSaved(true);
      setTimeout(() => setMedicalSaved(false), 2000);
    } catch {
      setError('Error al guardar el perfil médico.');
    } finally {
      setSavingMedical(false);
    }
  };

  const openAddContact = () => {
    setContactForm(EMPTY_CONTACT);
    setEditingContactId(null);
    setShowContactModal(true);
  };

  const openEditContact = (c: PetContact) => {
    setContactForm({
      name: c.name,
      relationship: c.relationship,
      phone: c.phone,
      email: c.email || '',
    });
    setEditingContactId(c.id);
    setShowContactModal(true);
  };

  const saveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.phone.trim()) return;
    setSavingContact(true);
    setError(null);
    try {
      if (editingContactId) {
        await updateContact(id, editingContactId, contactForm as PetContactUpdateRequest);
      } else {
        await createContact(id, contactForm as PetContactRequest);
      }
      setShowContactModal(false);
      fetchContacts();
    } catch {
      setError('Error al guardar el contacto.');
    } finally {
      setSavingContact(false);
    }
  };

  const removeContact = async (contactId: number) => {
    if (!window.confirm('¿Seguro que deseas eliminar este contacto?')) return;
    try {
      await deleteContact(id, contactId);
      fetchContacts();
    } catch {
      setError('Error al eliminar el contacto.');
    }
  };

  const handleRegenerate = async () => {
    if (!window.confirm('¿Regenerar el código QR? El enlace anterior dejará de funcionar.')) return;
    setRegenerating(true);
    setError(null);
    try {
      setQr(await regeneratePetQR(id));
    } catch {
      setError('Error al regenerar el código QR.');
    } finally {
      setRegenerating(false);
    }
  };

  const copyUrl = async () => {
    if (!qr?.public_url) return;
    try {
      await navigator.clipboard.writeText(qr.public_url);
    } catch {
      setError('No se pudo copiar el enlace.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!pet) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-8 text-center">
        <p className="text-gray-500 text-sm mb-4">{error || 'Mascota no encontrada.'}</p>
        <button
          onClick={() => navigate('/pets')}
          className="bg-primary text-[#171717] px-4 py-2 rounded-md text-sm font-medium hover:bg-primary-dark transition-colors"
        >
          Volver a Mascotas
        </button>
      </div>
    );
  }

  const inputClass =
    'w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none';

  return (
    <div>
      <button
        onClick={() => navigate('/pets')}
        className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver
      </button>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-md mb-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm p-4 mb-4">
        <div className="flex items-center gap-3">
          {pet.photo_url ? (
            <img src={pet.photo_url} alt={pet.name} className="w-14 h-14 rounded-full object-cover" />
          ) : (
            <div className="w-14 h-14 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Paw className="w-7 h-7" />
            </div>
          )}
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{pet.name}</h2>
            <p className="text-xs text-gray-500">
              {[pet.species, pet.breed, pet.sex].filter(Boolean).join(' • ') || 'Sin datos de especie'}
            </p>
            {pet.chip_number && (
              <p className="text-xs text-gray-400 mt-0.5">Chip: {pet.chip_number}</p>
            )}
          </div>
        </div>
      </div>

      <div className="flex gap-1 bg-white rounded-lg shadow-sm p-1 mb-4">
        {(
          [
            ['medical', 'Perfil Médico'],
            ['contacts', 'Contactos'],
            ['qr', 'Código QR'],
          ] as [Tab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => handleTab(key)}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
              tab === key
                ? 'bg-primary/10 text-primary'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'medical' && (
        <div className="space-y-4">
          {(
            [
              ['allergies', 'Alergias'],
              ['medications', 'Medicamentos'],
              ['vaccines', 'Vacunas'],
              ['conditions', 'Condiciones'],
            ] as [keyof PetMedicalProfileRequest, string][]
          ).map(([key, label]) => (
            <div key={key} className="bg-white rounded-lg shadow-sm p-4">
              <label className="block font-medium text-gray-900 mb-2 text-sm flex items-center gap-2">
                <Stethoscope className="w-4 h-4 text-primary" />
                {label}
              </label>
              <textarea
                value={(medical[key] as string[]).join('\n')}
                onChange={(e) =>
                  setMedical({
                    ...medical,
                    [key]: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                  })
                }
                placeholder={'Uno por línea (ej: Penicilina)'}
                className={`${inputClass} resize-none`}
                rows={3}
              />
            </div>
          ))}

          <div className="bg-white rounded-lg shadow-sm p-4">
            <label className="block font-medium text-gray-900 mb-2 text-sm flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-primary" />
              Veterinario
            </label>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <input
                type="text"
                value={medical.vet_name}
                onChange={(e) => setMedical({ ...medical, vet_name: e.target.value })}
                placeholder="Nombre del veterinario"
                className={inputClass}
              />
              <input
                type="tel"
                value={medical.vet_phone}
                onChange={(e) => setMedical({ ...medical, vet_phone: e.target.value })}
                placeholder="Teléfono"
                className={inputClass}
              />
            </div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notas de emergencia</label>
            <textarea
              value={medical.emergency_notes}
              onChange={(e) => setMedical({ ...medical, emergency_notes: e.target.value })}
              placeholder="Instrucciones para emergencias"
              className={`${inputClass} resize-none`}
              rows={3}
            />
          </div>

          <button
            onClick={saveMedical}
            disabled={savingMedical}
            className="w-full bg-primary text-[#171717] py-2 rounded-md text-sm font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {savingMedical && <Loader2 className="w-4 h-4 animate-spin" />}
            {medicalSaved ? 'Guardado' : 'Guardar Perfil Médico'}
          </button>
        </div>
      )}

      {tab === 'contacts' && (
        <div className="space-y-3">
          {contacts.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm p-8 text-center">
              <Phone className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 text-sm mb-4">No hay contactos de emergencia.</p>
            </div>
          ) : (
            contacts.map((c) => (
              <div key={c.id} className="bg-white rounded-lg shadow-sm p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900">{c.name}</h3>
                    <p className="text-xs text-gray-500">{c.relationship}</p>
                    <a
                      href={`tel:${c.phone}`}
                      className="text-sm text-primary font-medium mt-1 flex items-center gap-1 hover:underline"
                    >
                      <Phone className="w-3 h-3" />
                      {c.phone}
                    </a>
                    {c.email && <p className="text-xs text-gray-500 mt-0.5">{c.email}</p>}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditContact(c)}
                      className="p-1.5 text-gray-500 hover:text-primary"
                      aria-label="Editar contacto"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => removeContact(c.id)}
                      className="p-1.5 text-gray-500 hover:text-red-500"
                      aria-label="Eliminar contacto"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}

          <button
            onClick={openAddContact}
            className="w-full py-3 border-2 border-dashed border-gray-300 rounded-2xl text-sm text-gray-500 hover:border-primary hover:text-primary transition-colors flex items-center justify-center gap-1"
          >
            <Plus className="w-4 h-4" />
            Agregar Contacto
          </button>
        </div>
      )}

      {tab === 'qr' && (
        <div className="bg-white rounded-lg shadow-sm p-6 text-center">
          <h3 className="font-semibold text-gray-900 mb-1 flex items-center justify-center gap-2">
            <QrCode className="w-4 h-4 text-primary" />
            Código QR de Emergencia
          </h3>
          <p className="text-xs text-gray-500 mb-4">
            Escanea para ver el perfil de emergencia de {pet.name}.
          </p>

          {loadingQr ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : qr ? (
            <>
              <img
                src={qr.qr_svg}
                alt={`QR de ${pet.name}`}
                className="w-48 h-48 mx-auto mb-4 rounded-lg"
              />
              <p className="text-xs text-gray-400 mb-4">
                Descargas: {qr.download_count}
              </p>
              <div className="flex gap-2 justify-center flex-wrap">
                <a
                  href={qr.qr_svg}
                  download={`qr-${pet.name}.svg`}
                  className="flex items-center gap-1 px-4 py-2 bg-primary text-[#171717] rounded-md text-sm font-medium hover:bg-primary-dark transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Descargar
                </a>
                <button
                  onClick={copyUrl}
                  className="flex items-center gap-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-md text-sm font-medium hover:bg-gray-200 transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                  Copiar enlace
                </button>
                <button
                  onClick={handleRegenerate}
                  disabled={regenerating}
                  className="flex items-center gap-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md text-sm font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  {regenerating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4" />
                  )}
                  Regenerar
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm text-gray-500 py-8">No se pudo generar el código QR.</p>
          )}
        </div>
      )}

      {showContactModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">
                {editingContactId ? 'Editar Contacto' : 'Agregar Contacto'}
              </h3>
              <button onClick={() => setShowContactModal(false)} className="text-gray-500 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={saveContact} className="space-y-3">
              <input
                type="text"
                value={contactForm.name}
                onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                placeholder="Nombre completo"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />
              <input
                type="text"
                value={contactForm.relationship}
                onChange={(e) => setContactForm({ ...contactForm, relationship: e.target.value })}
                placeholder="Parentesco (ej: Dueño, Familia)"
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />
              <input
                type="tel"
                value={contactForm.phone}
                onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                placeholder="Numero de telefono"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />
              <input
                type="email"
                value={contactForm.email}
                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                placeholder="Email (opcional)"
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowContactModal(false)}
                  className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-md font-medium text-sm hover:bg-gray-300 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingContact}
                  className="flex-1 py-2.5 bg-primary text-[#171717] rounded-md font-medium text-sm hover:bg-primary-dark transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {savingContact ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : editingContactId ? (
                    'Guardar'
                  ) : (
                    'Agregar'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
