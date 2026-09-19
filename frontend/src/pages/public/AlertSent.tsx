import { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, ArrowLeft, Loader2, AlertCircle } from '../../components/icons';
import api from '../../services/api';
import type { AlertDetail } from '../../types';

export default function AlertSent() {
  const { qrHash } = useParams<{ qrHash: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const alertId = searchParams.get('alertId');
  const [alertDetail, setAlertDetail] = useState<AlertDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!qrHash || !alertId) {
      setLoading(false);
      return;
    }
    const fetchAlert = async () => {
      try {
        const { data } = await api.get<AlertDetail>(`/api/v1/e/${qrHash}/alert/${alertId}`);
        setAlertDetail(data);
      } catch {
        setError('No se pudo verificar el estado de la alerta.');
      } finally {
        setLoading(false);
      }
    };
    fetchAlert();
  }, [qrHash, alertId]);

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-sm p-6 max-w-sm w-full text-center">
        {loading ? (
          <div className="flex flex-col items-center gap-3 py-8 text-gray-500">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p>Verificando estado de la alerta...</p>
          </div>
        ) : error ? (
          <>
            <AlertCircle className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
            <h2 className="h-lg text-gray-900 mb-2">Alerta Enviada</h2>
            <p className="text-sm text-gray-500 mb-6">{error}</p>
          </>
        ) : (
          <>
            <CheckCircle2 className="w-16 h-16 text-success mx-auto mb-4" />
            <h1 className="h-lg text-gray-900 mb-2">
              Alerta Enviada Exitosamente
            </h1>
            {alertDetail && (
              <p className="text-sm text-gray-500 mb-2">
                {alertDetail.notified_contacts} de {alertDetail.total_contacts} contactos han sido notificados.
              </p>
            )}
            {alertDetail?.status && (
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium mb-4 ${
                alertDetail.status === 'notified' ? 'bg-green-100 text-green-800' :
                alertDetail.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                'bg-gray-100 text-gray-600'
              }`}>
                Estado: {alertDetail.status === 'notified' ? 'Notificado' :
                         alertDetail.status === 'pending' ? 'Pendiente' :
                         alertDetail.status === 'resolved' ? 'Resuelto' : 'Expirado'}
              </span>
            )}
          </>
        )}

        <button
          onClick={() => navigate(`/e/${qrHash}`)}
          className="mt-4 flex items-center justify-center gap-1.5 mx-auto text-primary hover:text-primary-dark transition-colors text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver al perfil
        </button>
      </div>
    </div>
  );
}
