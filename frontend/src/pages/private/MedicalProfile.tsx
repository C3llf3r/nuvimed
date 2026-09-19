import { useEffect, useState, useRef, type FormEvent } from 'react';
import {
  Loader2,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  HeartPulse,
  Mic,
  Square,
} from '../../components/icons';
import api from '../../services/api';
import type { MedicalProfile, Allergy, MedicalCondition, Medication, Surgery } from '../../types';

type SectionKey = 'basic' | 'conditions' | 'allergies' | 'medications' | 'surgeries' | 'notes' | 'insurance' | 'audio';

const emptyProfile: MedicalProfile = {
  blood_type: '',
  allergies: [],
  medical_conditions: [],
  medications: [],
  surgeries: [],
  organ_donor: false,
  emergency_notes: '',
  has_medical_insurance: false,
  insurance_provider: '',
  insurance_number: '',
};

function Section({
  title,
  expanded,
  onToggle,
  children,
}: {
  title: string;
  expanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-lg shadow-sm mb-4 overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 hover:bg-gray-300 transition-colors"
      >
        <h3 className="font-semibold text-gray-900 text-sm">{title}</h3>
        {expanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
      </button>
      {expanded && <div className="px-4 pb-4 space-y-3">{children}</div>}
    </div>
  );
}

export default function MedicalProfilePage() {
  const [profile, setProfile] = useState<MedicalProfile>(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Record<SectionKey, boolean>>({
    basic: true,
    conditions: true,
    allergies: true,
    medications: true,
    surgeries: true,
    notes: true,
    insurance: true,
    audio: true,
  });

  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const toggleSection = (key: SectionKey) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get<MedicalProfile>('/api/v1/medical-profile');
        setProfile({ ...emptyProfile, ...data });
        if (data.audio_url) setAudioUrl(data.audio_url);
      } catch {
        // Will default to empty
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);
    try {
      await api.put('/api/v1/medical-profile', profile);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch {
      setError('Error al guardar el perfil medico.');
    } finally {
      setSaving(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mimeType });
        setRecordedBlob(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError('No se pudo acceder al microfono.');
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const uploadAudio = async () => {
    if (!recordedBlob) return;
    setUploadingAudio(true);
    setError(null);
    try {
      const ext = recordedBlob.type.includes('mp4') ? 'mp4' : 'webm';
      const formData = new FormData();
      formData.append('file', recordedBlob, `audio.${ext}`);
      const { data } = await api.post<{ audio_url: string }>('/api/v1/medical-profile/audio', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setAudioUrl(data.audio_url);
      setRecordedBlob(null);
    } catch {
      setError('Error al subir el audio.');
    } finally {
      setUploadingAudio(false);
    }
  };

  const deleteAudio = async () => {
    try {
      await api.delete('/api/v1/medical-profile/audio');
      setAudioUrl(null);
      setRecordedBlob(null);
    } catch {
      setError('Error al eliminar el audio.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <HeartPulse className="w-5 h-5 text-primary" />
        <h2 className="h-md text-gray-900">Perfil Medico</h2>
      </div>

      <form onSubmit={handleSave} className="space-y-0">
        <Section title="Datos Basicos" expanded={expandedSections.basic} onToggle={() => toggleSection('basic')}>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Grupo Sanguineo</label>
            <select
              value={profile.blood_type || ''}
              onChange={(e) => setProfile({ ...profile, blood_type: e.target.value || undefined })}
              className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
            >
              <option value="">Seleccionar...</option>
              <option value="A+">A+</option>
              <option value="A-">A-</option>
              <option value="B+">B+</option>
              <option value="B-">B-</option>
              <option value="AB+">AB+</option>
              <option value="AB-">AB-</option>
              <option value="O+">O+</option>
              <option value="O-">O-</option>
            </select>
          </div>
          <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-md cursor-pointer">
            <input
              type="checkbox"
              checked={profile.organ_donor || false}
              onChange={(e) => setProfile({ ...profile, organ_donor: e.target.checked })}
              className="w-4 h-4 text-primary rounded focus:ring-primary"
            />
            <span className="text-sm font-medium text-gray-700">Soy donante de organos</span>
          </label>
        </Section>

        <Section title="Condiciones Medicas" expanded={expandedSections.conditions} onToggle={() => toggleSection('conditions')}>
          {profile.medical_conditions.map((cond, i) => (
            <div key={i} className="flex gap-2 items-start">
              <div className="flex-1 space-y-1.5">
                <input
                  type="text"
                  value={cond.name}
                  onChange={(e) => {
                    const updated = [...profile.medical_conditions];
                    updated[i] = { ...updated[i], name: e.target.value };
                    setProfile({ ...profile, medical_conditions: updated });
                  }}
                  placeholder="Nombre de la condicion"
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                />
                <input
                  type="text"
                  value={cond.notes || ''}
                  onChange={(e) => {
                    const updated = [...profile.medical_conditions];
                    updated[i] = { ...updated[i], notes: e.target.value };
                    setProfile({ ...profile, medical_conditions: updated });
                  }}
                  placeholder="Notas (opcional)"
                  className="w-full px-3 py-2 border border-gray-200 rounded text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const updated = profile.medical_conditions.filter((_, idx) => idx !== i);
                  setProfile({ ...profile, medical_conditions: updated });
                }}
                className="p-2 text-gray-400 hover:text-red-500 mt-1"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              const newCond: MedicalCondition = { name: '', notes: '' };
              setProfile({
                ...profile,
                medical_conditions: [...profile.medical_conditions, newCond],
              });
            }}
            className="flex items-center gap-1.5 text-primary text-sm font-medium hover:text-primary-dark"
          >
            <Plus className="w-4 h-4" /> Agregar condicion
          </button>
        </Section>

        <Section title="Alergias" expanded={expandedSections.allergies} onToggle={() => toggleSection('allergies')}>
          {profile.allergies.map((allergy, i) => (
            <div key={i} className="flex gap-2 items-start">
              <div className="flex-1 space-y-1.5">
                <input
                  type="text"
                  value={allergy.name}
                  onChange={(e) => {
                    const updated = [...profile.allergies];
                    updated[i] = { ...updated[i], name: e.target.value };
                    setProfile({ ...profile, allergies: updated });
                  }}
                  placeholder="Nombre de la alergia"
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                />
                <div className="flex gap-2">
                  <select
                    value={allergy.severity}
                    onChange={(e) => {
                      const updated = [...profile.allergies];
                      updated[i] = { ...updated[i], severity: e.target.value as Allergy['severity'] };
                      setProfile({ ...profile, allergies: updated });
                    }}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  >
                    <option value="baja">Baja</option>
                    <option value="media">Media</option>
                    <option value="severa">Severa</option>
                  </select>
                  <input
                    type="text"
                    value={allergy.notes || ''}
                    onChange={(e) => {
                      const updated = [...profile.allergies];
                      updated[i] = { ...updated[i], notes: e.target.value };
                      setProfile({ ...profile, allergies: updated });
                    }}
                    placeholder="Notas"
                    className="flex-1 px-3 py-2 border border-gray-200 rounded text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const updated = profile.allergies.filter((_, idx) => idx !== i);
                  setProfile({ ...profile, allergies: updated });
                }}
                className="p-2 text-gray-400 hover:text-red-500 mt-1"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              const newAllergy: Allergy = { name: '', severity: 'baja' };
              setProfile({ ...profile, allergies: [...profile.allergies, newAllergy] });
            }}
            className="flex items-center gap-1.5 text-primary text-sm font-medium hover:text-primary-dark"
          >
            <Plus className="w-4 h-4" /> Agregar alergia
          </button>
        </Section>

        <Section title="Medicamentos" expanded={expandedSections.medications} onToggle={() => toggleSection('medications')}>
          {profile.medications.map((med, i) => (
            <div key={i} className="flex gap-2 items-start">
              <div className="flex-1 space-y-1.5">
                <input
                  type="text"
                  value={med.name}
                  onChange={(e) => {
                    const updated = [...profile.medications];
                    updated[i] = { ...updated[i], name: e.target.value };
                    setProfile({ ...profile, medications: updated });
                  }}
                  placeholder="Nombre del medicamento"
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={med.dose || ''}
                    onChange={(e) => {
                      const updated = [...profile.medications];
                      updated[i] = { ...updated[i], dose: e.target.value };
                      setProfile({ ...profile, medications: updated });
                    }}
                    placeholder="Dosis"
                    className="flex-1 px-3 py-2 border border-gray-200 rounded text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                  <input
                    type="text"
                    value={med.frequency || ''}
                    onChange={(e) => {
                      const updated = [...profile.medications];
                      updated[i] = { ...updated[i], frequency: e.target.value };
                      setProfile({ ...profile, medications: updated });
                    }}
                    placeholder="Frecuencia"
                    className="flex-1 px-3 py-2 border border-gray-200 rounded text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const updated = profile.medications.filter((_, idx) => idx !== i);
                  setProfile({ ...profile, medications: updated });
                }}
                className="p-2 text-gray-400 hover:text-red-500 mt-1"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              const newMed: Medication = { name: '', dose: '', frequency: '' };
              setProfile({ ...profile, medications: [...profile.medications, newMed] });
            }}
            className="flex items-center gap-1.5 text-primary text-sm font-medium hover:text-primary-dark"
          >
            <Plus className="w-4 h-4" /> Agregar medicamento
          </button>
        </Section>

        <Section title="Cirugias" expanded={expandedSections.surgeries} onToggle={() => toggleSection('surgeries')}>
          {profile.surgeries.map((surgery, i) => (
            <div key={i} className="flex gap-2 items-start">
              <div className="flex-1 space-y-1.5">
                <input
                  type="text"
                  value={surgery.name}
                  onChange={(e) => {
                    const updated = [...profile.surgeries];
                    updated[i] = { ...updated[i], name: e.target.value };
                    setProfile({ ...profile, surgeries: updated });
                  }}
                  placeholder="Nombre de la cirugia"
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                />
                <input
                  type="text"
                  value={surgery.notes || ''}
                  onChange={(e) => {
                    const updated = [...profile.surgeries];
                    updated[i] = { ...updated[i], notes: e.target.value };
                    setProfile({ ...profile, surgeries: updated });
                  }}
                  placeholder="Notas (opcional)"
                  className="w-full px-3 py-2 border border-gray-200 rounded text-xs focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const updated = profile.surgeries.filter((_, idx) => idx !== i);
                  setProfile({ ...profile, surgeries: updated });
                }}
                className="p-2 text-gray-400 hover:text-red-500 mt-1"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              const newSurgery: Surgery = { name: '', notes: '' };
              setProfile({ ...profile, surgeries: [...profile.surgeries, newSurgery] });
            }}
            className="flex items-center gap-1.5 text-primary text-sm font-medium hover:text-primary-dark"
          >
            <Plus className="w-4 h-4" /> Agregar cirugia
          </button>
        </Section>

        <Section title="Seguro Medico" expanded={expandedSections.insurance} onToggle={() => toggleSection('insurance')}>
          <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-md cursor-pointer">
            <input
              type="checkbox"
              checked={profile.has_medical_insurance || false}
              onChange={(e) =>
                setProfile({ ...profile, has_medical_insurance: e.target.checked })
              }
              className="w-4 h-4 text-primary rounded focus:ring-primary"
            />
            <span className="text-sm font-medium text-gray-700">Tengo seguro medico</span>
          </label>
          {profile.has_medical_insurance && (
            <div className="space-y-2 pt-2">
              <input
                type="text"
                value={profile.insurance_provider || ''}
                onChange={(e) => setProfile({ ...profile, insurance_provider: e.target.value })}
                placeholder="Nombre del seguro"
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />
              <input
                type="text"
                value={profile.insurance_number || ''}
                onChange={(e) => setProfile({ ...profile, insurance_number: e.target.value })}
                placeholder="Numero de poliza"
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />
            </div>
          )}
        </Section>

        <Section title="Notas de Emergencia" expanded={expandedSections.notes} onToggle={() => toggleSection('notes')}>
          <textarea
            value={profile.emergency_notes || ''}
            onChange={(e) => setProfile({ ...profile, emergency_notes: e.target.value })}
            placeholder="Informacion importante para primeros respondientes..."
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none resize-none"
          />
        </Section>

        <Section title="Mensaje de Voz" expanded={expandedSections.audio} onToggle={() => toggleSection('audio')}>
          {audioUrl && !recordedBlob && (
            <div className="space-y-2">
              <audio src={audioUrl} controls className="w-full" />
              <button
                type="button"
                onClick={deleteAudio}
                className="flex items-center gap-1.5 text-red-600 text-sm font-medium"
              >
                <Trash2 className="w-4 h-4" /> Eliminar audio
              </button>
            </div>
          )}

          {!audioUrl && !recordedBlob && !recording && (
            <button
              type="button"
              onClick={startRecording}
              className="flex items-center gap-2 w-full py-3 px-4 bg-red-50 text-red-700 rounded-md font-medium hover:bg-red-100 transition-colors"
            >
              <Mic className="w-5 h-5" />
              Grabar mensaje de voz
            </button>
          )}

          {recording && (
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-red-50 rounded-md">
                <span className="w-3 h-3 bg-red-600 rounded-full animate-pulse" />
                <span className="text-sm font-medium text-red-700">Grabando...</span>
                <button
                  type="button"
                  onClick={stopRecording}
                  className="ml-auto flex items-center gap-1 px-3 py-1.5 bg-red-600 text-white rounded-lg text-sm font-medium"
                >
                  <Square className="w-4 h-4" /> Detener
                </button>
              </div>
            </div>
          )}

          {recordedBlob && !recording && (
            <div className="space-y-2">
              <audio src={URL.createObjectURL(recordedBlob)} controls className="w-full" />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={startRecording}
                  className="flex-1 py-2 px-3 bg-gray-100 text-gray-700 rounded-md text-sm font-medium hover:bg-gray-300 transition-colors"
                >
                  Volver a grabar
                </button>
                <button
                  type="button"
                  onClick={uploadAudio}
                  disabled={uploadingAudio}
                  className="flex-1 py-2 px-3 bg-primary text-[#171717] rounded-md text-sm font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
                >
                  {uploadingAudio ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Subiendo...</>
                  ) : (
                    'Guardar audio'
                  )}
                </button>
              </div>
            </div>
          )}
        </Section>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700 mb-4">
            {error}
          </div>
        )}

        {success && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-md text-sm text-green-700 mb-4">
            Perfil medico guardado exitosamente.
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3 bg-primary text-[#171717] rounded-md font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Guardando...
            </>
          ) : (
            'Guardar Cambios'
          )}
        </button>
      </form>
    </div>
  );
}
