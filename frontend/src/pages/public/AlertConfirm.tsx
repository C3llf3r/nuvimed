import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Loader2 } from '../../components/icons';
import api from '../../services/api';
import { getCurrentPosition } from '../../services/location';

export default function AlertConfirm() {
  const { qrHash } = useParams<{ qrHash: string }>();
  const navigate = useNavigate();
  const [description, setDescription] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSendAlert = async () => {
    if (!qrHash) return;
    setSending(true);
    setError(null);
    try {
      let lat: number | undefined;
      let lng: number | undefined;
      try {
        const pos = await getCurrentPosition();
        lat = pos.lat;
        lng = pos.lng;
      } catch {
        // Location is optional, continue without it
      }

      const payload: Record<string, unknown> = {};
      if (description.trim()) payload.scanner_note = description.trim();
      if (lat !== undefined && lng !== undefined) {
        payload.location_lat = lat;
        payload.location_lng = lng;
      }

      const { data } = await api.post(`/api/v1/e/${qrHash}/alert`, payload);
      navigate(`/e/${qrHash}/sent?alertId=${data.alert_id}`);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as { response?: { status?: number; data?: { detail?: string } } };
        if (axiosErr.response?.status === 409) {
          setError('Ya existe una alerta activa para este paciente.');
        } else {
          setError(axiosErr.response?.data?.detail || 'Error al enviar la alerta.');
        }
      } else {
        setError('Error de conexion. Verifique su internet.');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-sm p-6 max-w-sm w-full">
        <button
          onClick={() => navigate(`/e/${qrHash}`)}
          className="flex items-center gap-1.5 text-gray-500 hover:text-gray-700 mb-4 transition-colors text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver al perfil
        </button>

        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertTriangle className="w-8 h-8 text-danger" />
        </div>

        <h1 className="h-lg text-center text-gray-900 mb-2">
          Confirmar Alerta de Emergencia
        </h1>
        <p className="text-sm text-gray-500 text-center mb-6">
          Se notificara a los contactos de emergencia registrados via WhatsApp con su ubicacion actual.
        </p>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Descripcion de la situacion (opcional)
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ej: Accidente en la calle, dolor en el pecho..."
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none resize-none transition-all"
          />
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md mb-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={() => navigate(`/e/${qrHash}`)}
            disabled={sending}
            className="flex-1 py-3 bg-gray-100 text-gray-700 rounded-md font-medium hover:bg-gray-300 transition-colors disabled:opacity-50 text-sm"
          >
            No, gracias
          </button>
          <button
            onClick={handleSendAlert}
            disabled={sending}
            className="flex-1 py-3 bg-danger text-white-pure rounded-md font-medium hover:bg-danger-dark transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
          >
            {sending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Enviando...
              </>
            ) : (
              'Si, enviar alerta'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
