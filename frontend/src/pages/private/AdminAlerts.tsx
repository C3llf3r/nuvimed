import { useEffect, useState } from 'react';
import api from '../../services/api';
import { AlertTriangle, MapPin } from '../../components/icons';

interface Alert {
  id: number;
  patient_name: string;
  triggered_at: string;
  status: string;
  location_lat: number | null;
  location_lng: number | null;
  scanner_ip: string;
}

export default function AdminAlerts() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    try {
      const res = await api.get('/api/v1/admin/alerts');
      setAlerts(res.data);
    } catch (error) {
      console.error('Error fetching alerts', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-20">
      <div className="bg-surface rounded-2xl p-6 shadow-sm border border-gray-200">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center text-red-600">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h1 className="h-display text-gray-900">Centro de Monitoreo</h1>
            <p className="text-muted">Historial global de emergencias</p>
          </div>
        </div>
      </div>

      {loading ? (
        <p className="text-center text-muted">Cargando alertas...</p>
      ) : (
        <div className="bg-surface rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          {alerts.length === 0 ? (
            <p className="p-6 text-center text-muted">No hay alertas registradas en el sistema.</p>
          ) : (
            <div className="divide-y divide-gray-200">
              {alerts.map(a => (
                <div key={a.id} className="p-4 sm:p-6 flex flex-col gap-2 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <h3 className="h-sm font-bold text-gray-900 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                      {a.patient_name}
                    </h3>
                    <span className="text-xs font-medium px-2 py-1 bg-red-100 text-red-700 rounded-full uppercase tracking-wider">
                      {a.status}
                    </span>
                  </div>
                  
                  <div className="text-sm text-gray-500 flex flex-col gap-1 mt-2">
                    <p>🕒 {new Date(a.triggered_at).toLocaleString()}</p>
                    <p>🌐 IP del escáner: {a.scanner_ip || 'Desconocida'}</p>
                    
                    {a.location_lat && a.location_lng ? (
                      <a 
                        href={`https://www.google.com/maps/search/?api=1&query=${a.location_lat},${a.location_lng}`}
                        target="_blank" 
                        rel="noreferrer"
                        className="flex items-center gap-1 text-primary hover:underline mt-1 w-fit"
                      >
                        <MapPin className="w-4 h-4" />
                        Ver en el mapa
                      </a>
                    ) : (
                      <p className="flex items-center gap-1 text-gray-400 mt-1">
                        <MapPin className="w-4 h-4" />
                        Ubicación no compartida
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
