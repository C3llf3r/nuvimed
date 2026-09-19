import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Droplets,
  AlertTriangle,
  Pill,
  Stethoscope,
  Phone,
  HeartPulse,
  Loader2,
  AlertCircle,
  Volume2,
} from '../../components/icons';
import api from '../../services/api';
import type { EmergencyProfileData } from '../../types';

export default function EmergencyProfile() {
  const { qrHash } = useParams<{ qrHash: string }>();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<EmergencyProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = async () => {
    if (!qrHash) return;
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<EmergencyProfileData>(`/api/v1/e/${qrHash}`);
      setProfile(data);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as { response?: { status?: number } };
        if (axiosErr.response?.status === 404) {
          setError('Perfil no encontrado. El enlace QR puede ser invalido.');
        } else {
          setError('Error al cargar el perfil. Intente nuevamente.');
        }
      } else {
        setError('Error de conexion. Verifique su internet.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [qrHash]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 text-gray-500">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p>Cargando perfil medico...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-sm p-8 max-w-sm w-full text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="h-lg text-gray-900 mb-2">Error</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={fetchProfile}
            className="bg-primary text-[#171717] px-6 py-2.5 rounded-md font-medium hover:bg-primary-dark transition-colors"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  const fullName = `${profile.patient.name} ${profile.patient.surname}`;
  const initials = `${profile.patient.name.charAt(0)}${profile.patient.surname.charAt(0)}`.toUpperCase();

  return (
    <div className="min-h-screen bg-gray-100 pb-32">
      {/* 1. Encabezado Rojo de Urgencia */}
      <div className="bg-red-600 text-white w-full py-6 px-4 shadow-md text-center rounded-b-3xl">
        <h2 className="text-sm font-bold uppercase tracking-widest mb-1 opacity-90 flex items-center justify-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          Perfil Médico de Emergencia
        </h2>
        
        <div className="w-24 h-24 rounded-full bg-white/20 border-4 border-white/40 flex items-center justify-center mx-auto mt-4 mb-3 shadow-lg">
          {profile.patient.profile_photo_url ? (
            <img
              src={profile.patient.profile_photo_url}
              alt={fullName}
              className="w-full h-full rounded-full object-cover"
            />
          ) : (
            <span className="text-3xl font-bold">{initials}</span>
          )}
        </div>
        <h1 className="text-2xl font-black">{fullName}</h1>
      </div>

      <div className="max-w-md mx-auto px-4 pt-6">

        {profile.audio_url && (
          <div className="bg-white rounded-2xl shadow-sm border-l-4 border-l-primary p-4 mb-4">
            <div className="flex items-center gap-2 mb-3">
              <Volume2 className="w-5 h-5 text-primary" />
              <h2 className="font-bold text-gray-900">Mensaje de Voz del Paciente</h2>
            </div>
            <audio src={profile.audio_url} controls className="w-full" />
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm p-5 mb-4 border border-gray-200">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-100">
            <HeartPulse className="w-5 h-5 text-red-600 animate-pulse" />
            <h2 className="text-lg font-bold text-gray-900">Signos y Datos Vitales</h2>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-5">
            {profile.medical.blood_type && (
              <div className="flex flex-col items-center justify-center p-4 bg-red-50 border border-red-100 rounded-xl">
                <Droplets className="w-8 h-8 text-red-600 mb-1" />
                <p className="text-xs text-red-600 font-semibold uppercase">Tipo de Sangre</p>
                <p className="text-2xl font-black text-red-900">{profile.medical.blood_type}</p>
              </div>
            )}

            {profile.medical.organ_donor && (
              <div className="flex flex-col items-center justify-center p-4 bg-green-50 border border-green-100 rounded-xl">
                <HeartPulse className="w-8 h-8 text-green-600 mb-1" />
                <p className="text-xs text-green-600 font-semibold uppercase">Donante</p>
                <p className="text-lg font-black text-green-900">Órganos</p>
              </div>
            )}
          </div>

          {profile.medical.allergies.length > 0 && (
            <div className="mb-5">
              <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2 uppercase tracking-wide">
                <div className="w-6 h-6 rounded-full bg-yellow-100 text-yellow-600 flex items-center justify-center">
                  <AlertTriangle className="w-3.5 h-3.5" />
                </div>
                Alergias
              </h3>
              <div className="space-y-2">
                {profile.medical.allergies.map((a, i) => (
                  <div
                    key={i}
                    className={`p-2.5 rounded-md text-sm ${
                      a.severity === 'severa'
                        ? 'bg-red-50 border border-red-200'
                        : 'bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-gray-900">{a.name}</span>
                      {a.severity === 'severa' && (
                        <span className="text-xs px-2 py-0.5 bg-red-200 text-red-800 rounded-full font-medium">
                          Severa
                        </span>
                      )}
                    </div>
                    {a.severity !== 'severa' && (
                      <span className="text-xs text-gray-400 capitalize">{a.severity}</span>
                    )}
                    {a.notes && <p className="text-xs text-gray-500 mt-1">{a.notes}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {profile.medical.medical_conditions.length > 0 && (
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1">
                <Stethoscope className="w-4 h-4 text-gray-600" />
                Condiciones Medicas
              </h3>
              <div className="space-y-1.5">
                {profile.medical.medical_conditions.map((c, i) => (
                  <div key={i} className="p-2.5 bg-gray-50 rounded-md text-sm">
                    <span className="font-medium text-gray-900">{c.name}</span>
                    {c.notes && <p className="text-xs text-gray-500 mt-0.5">{c.notes}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {profile.medical.medications.length > 0 && (
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1">
                <Pill className="w-4 h-4 text-gray-600" />
                Medicamentos
              </h3>
              <div className="space-y-1.5">
                {profile.medical.medications.map((m, i) => (
                  <div key={i} className="p-2.5 bg-gray-50 rounded-md text-sm">
                    <span className="font-medium text-gray-900">{m.name}</span>
                    {(m.dose || m.frequency) && (
                      <p className="text-xs text-gray-500 mt-0.5">
                        {[m.dose, m.frequency].filter(Boolean).join(' - ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {profile.medical.emergency_notes && (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Notas de Emergencia</h3>
              <p className="p-3 bg-yellow-50 border border-yellow-200 rounded-md text-sm text-gray-700">
                {profile.medical.emergency_notes}
              </p>
            </div>
          )}

          {!profile.medical.blood_type &&
            profile.medical.allergies.length === 0 &&
            profile.medical.medical_conditions.length === 0 &&
            profile.medical.medications.length === 0 && (
              <p className="text-gray-400 text-sm text-center py-4">
                No hay informacion medica registrada
              </p>
            )}
        </div>

        {profile.contacts.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm p-5 mb-4 border border-gray-200">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-100">
              <Phone className="w-5 h-5 text-gray-700" />
              <h2 className="text-lg font-bold text-gray-900">Contactos de Emergencia</h2>
            </div>
            <div className="space-y-3">
              {profile.contacts.map((c, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-md"
                >
                  <div>
                    <p className="font-medium text-gray-900">{c.name}</p>
                    <p className="text-xs text-gray-500">{c.relationship}</p>
                  </div>
                  <a
                    href={`tel:${c.phone}`}
                    className="flex items-center gap-2 bg-green-500 text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-green-600 transition-colors shadow-md"
                  >
                    <Phone className="w-4 h-4" />
                    Llamar
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}

        {profile.alert_triggered && (
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 mb-4 text-center">
            <AlertTriangle className="w-6 h-6 text-orange-600 mx-auto mb-2" />
            <p className="text-sm font-medium text-orange-800">
              Una alerta de emergencia ya fue enviada recientemente
            </p>
          </div>
        )}
      </div>

      <button
        onClick={() => navigate(`/e/${qrHash}/confirm`)}
        disabled={profile.alert_triggered}
        className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-md bg-red-600 text-white rounded-2xl h-16 text-lg font-bold shadow-[0_0_20px_rgba(220,38,38,0.4)] animate-pulse hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:animate-none flex items-center justify-center gap-2"
      >
        <AlertTriangle className="w-6 h-6" />
        Notificar Emergencia por GPS
      </button>
    </div>
  );
}
