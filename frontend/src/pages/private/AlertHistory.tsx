import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Loader2,
  ChevronDown,
  ChevronUp,
  MapPin,
  Clock,
} from '../../components/icons';
import api from '../../services/api';
import type { Alert, AlertListResponse } from '../../types';

const STATUS_LABELS: Record<Alert['status'], string> = {
  pending: 'Pendiente',
  notified: 'Notificado',
  resolved: 'Resuelto',
  expired: 'Expirado',
};
const STATUS_COLORS: Record<Alert['status'], string> = {
  pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  notified: 'bg-green-100 text-green-800 border-green-200',
  resolved: 'bg-blue-100 text-blue-800 border-blue-200',
  expired: 'bg-gray-100 text-gray-500 border-gray-200',
};

export default function AlertHistory() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<Alert['status'] | 'all'>('all');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  const fetchAlerts = async (pageNum: number, append = false) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    try {
      const params: Record<string, unknown> = { page: pageNum, limit: 20 };
      if (statusFilter !== 'all') params.status = statusFilter;
      const { data } = await api.get<AlertListResponse>('/api/v1/alerts', { params });
      if (append) {
        setAlerts((prev) => [...prev, ...data.alerts]);
      } else {
        setAlerts(data.alerts);
      }
      setTotal(data.pagination.total);
      setPage(pageNum);
    } catch {
      // ignore
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    setPage(1);
    fetchAlerts(1);
  }, [statusFilter]);

  const handleLoadMore = () => {
    fetchAlerts(page + 1, true);
  };

  const filteredAlerts = statusFilter === 'all'
    ? alerts
    : alerts.filter((a) => a.status === statusFilter);

  const tabs: Array<{ key: Alert['status'] | 'all'; label: string }> = [
    { key: 'all', label: 'Todas' },
    { key: 'pending', label: 'Activas' },
    { key: 'notified', label: 'Notificadas' },
    { key: 'resolved', label: 'Resueltas' },
  ];

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <AlertTriangle className="w-5 h-5 text-primary" />
        <h2 className="h-md text-gray-900">Historial de Alertas</h2>
      </div>

      <div className="flex gap-1 mb-4 bg-white rounded-md p-1 shadow-sm overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setStatusFilter(tab.key)}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              statusFilter === tab.key
                ? 'bg-primary text-[#171717]'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : filteredAlerts.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm p-8 text-center">
          <AlertTriangle className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 text-sm">No hay alertas registradas.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredAlerts.map((alert) => {
            const isExpanded = expandedId === alert.id;
            return (
              <div
                key={alert.id}
                className="bg-white rounded-lg shadow-sm overflow-hidden"
              >
                <button
                  onClick={() => setExpandedId(isExpanded ? null : alert.id)}
                  className="w-full p-4 flex items-start justify-between text-left hover:bg-gray-300 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${STATUS_COLORS[alert.status]}`}>
                        {STATUS_LABELS[alert.status]}
                      </span>
                      <span className="text-xs text-gray-500">
                        {new Date(alert.triggered_at).toLocaleString()}
                      </span>
                    </div>
                    {alert.notified_count !== undefined && (
                      <p className="text-xs text-gray-500 mt-1">
                        Contactos notificados: {alert.notified_count}
                      </p>
                    )}
                    {alert.location_address && (
                      <p className="text-xs text-gray-500 mt-1 truncate flex items-center gap-1">
                        <MapPin className="w-3 h-3 flex-shrink-0" />
                        {alert.location_address}
                      </p>
                    )}
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-gray-500 mt-1 flex-shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-gray-500 mt-1 flex-shrink-0" />
                  )}
                </button>

                {isExpanded && (
                  <div className="px-4 pb-4 border-t border-gray-200 pt-3">
                    <div className="space-y-2 text-xs text-gray-600">
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-gray-500" />
                        <span>Activada: {new Date(alert.triggered_at).toLocaleString()}</span>
                      </div>
                      {alert.location_address && (
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-gray-500" />
                          <span>{alert.location_address}</span>
                        </div>
                      )}
                      {alert.notified_count !== undefined && (
                        <p>Notificaciones enviadas: {alert.notified_count}</p>
                      )}
                      <p className="text-gray-500">ID: {alert.id}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {filteredAlerts.length < total && (
            <button
              onClick={handleLoadMore}
              disabled={loadingMore}
              className="w-full py-3 text-primary text-sm font-medium hover:bg-primary/5 rounded-md transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loadingMore ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                `Cargar mas (${filteredAlerts.length} de ${total})`
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
