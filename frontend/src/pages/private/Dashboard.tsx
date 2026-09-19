import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, Users, AlertTriangle, QrCode, Loader2, ChevronRight } from '../../components/icons';
import api from '../../services/api';
import type { DashboardStats } from '../../types';
import AdminStats from '../../components/AdminStats';

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [patientName, setPatientName] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const [statsRes, profileRes] = await Promise.all([
          api.get<DashboardStats>('/api/v1/dashboard/stats'),
          api.get('/api/v1/auth/profile')
        ]);
        setStats(statsRes.data);
        setIsAdmin(profileRes.data.is_admin);
        setPatientName(profileRes.data.name);
      } catch {
        // Silently handle - will show defaults
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Buenos dias';
    if (hour < 18) return 'Buenas tardes';
    return 'Buenas noches';
  };

  const quickCards = [
    {
      label: 'Perfil Medico',
      icon: Heart,
      color: 'text-primary bg-primary/5',
      path: '/medical-profile',
      info: stats ? (stats.profile_complete ? 'Completo' : 'Incompleto') : 'Cargando...',
    },
    {
      label: 'Contactos',
      icon: Users,
      color: 'text-blue-600 bg-blue-50',
      path: '/contacts',
      info: stats ? `${stats.contacts_count} contactos` : 'Cargando...',
    },
    {
      label: 'Alertas',
      icon: AlertTriangle,
      color: 'text-orange-600 bg-orange-50',
      path: '/alerts',
      info: stats?.last_alert_date
        ? `Ultima: ${new Date(stats.last_alert_date).toLocaleDateString()}`
        : 'Sin alertas',
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="h-lg text-gray-900">
          {getGreeting()}{patientName ? `, ${patientName}` : ''}
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">Bienvenido a tu panel de emergencia</p>
      </div>

      {!isAdmin && (
        <div
          onClick={() => navigate('/qr')}
          className="bg-white rounded-lg shadow-sm p-4 flex items-center gap-4 cursor-pointer hover:shadow-md transition-shadow"
        >
        <div className="w-16 h-16 bg-primary/5 rounded-md flex items-center justify-center flex-shrink-0">
          <QrCode className="w-8 h-8 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900">Mi QR</h3>
          <p className="text-xs text-gray-500 truncate mt-0.5">
            {stats ? `${stats.qr_downloads} descargas` : 'Gestiona tu codigo QR'}
          </p>
        </div>
        <ChevronRight className="w-5 h-5 text-gray-300" />
      </div>
      )}

      {isAdmin && (
        <div className="space-y-2">
          <AdminStats />
        </div>
      )}

      {!isAdmin && quickCards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.path}
            onClick={() => navigate(card.path)}
            className="bg-white rounded-lg shadow-sm p-4 flex items-center gap-4 cursor-pointer hover:shadow-md transition-shadow"
          >
            <div className={`w-12 h-12 rounded-md flex items-center justify-center flex-shrink-0 ${card.color}`}>
              <Icon className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-gray-900">{card.label}</h3>
              <p className="text-xs text-gray-500 mt-0.5">{card.info}</p>
            </div>
            <ChevronRight className="w-5 h-5 text-gray-300" />
          </div>
        );
      })}

      {loading && (
        <div className="flex justify-center py-4">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      )}
    </div>
  );
}
