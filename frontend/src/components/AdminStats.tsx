import { useEffect, useState } from 'react';
import api from '../services/api';
import { Users, AlertTriangle } from './icons';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

interface AdminStatsType {
  total_patients: number;
  active_qrs: number;
  total_alerts: number;
  complete_profiles: number;
  incomplete_profiles: number;
}

export default function AdminStats() {
  const [stats, setStats] = useState<AdminStatsType | null>(null);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await api.get('/api/v1/admin/stats');
      setStats(res.data);
    } catch {
      // Handle silently
    }
  };

  if (!stats) return <div className="h-32 bg-gray-100 animate-pulse rounded-2xl w-full"></div>;

  const profileData = [
    { name: 'Completos', value: stats.complete_profiles, color: '#8b5cf6' },
    { name: 'Incompletos', value: stats.incomplete_profiles, color: '#e5e7eb' },
  ];

  const qrData = [
    { name: 'Activos', value: stats.active_qrs, color: '#10b981' },
    { name: 'Sin Activar', value: stats.total_patients - stats.active_qrs, color: '#f3f4f6' },
  ];

  return (
    <div className="space-y-4 my-6">
      {/* Top mini cards for core metrics */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-surface border border-gray-200 rounded-xl p-4 shadow-sm flex items-center gap-3">
          <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-muted font-medium">Pacientes</p>
            <p className="text-xl font-black text-gray-900">{stats.total_patients}</p>
          </div>
        </div>
        <div className="bg-surface border border-gray-200 rounded-xl p-4 shadow-sm flex items-center gap-3">
          <div className="p-2 bg-red-100 text-red-600 rounded-lg">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-muted font-medium">Emergencias</p>
            <p className="text-xl font-black text-gray-900">{stats.total_alerts}</p>
          </div>
        </div>
      </div>

      {/* Graphical Charts */}
      <div className="bg-surface border border-gray-200 rounded-2xl p-5 shadow-sm">
        <h3 className="text-sm font-bold text-gray-800 mb-4 text-center">Adopción de Perfiles Médicos</h3>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={profileData}
                cx="50%"
                cy="50%"
                innerRadius={40}
                outerRadius={70}
                paddingAngle={5}
                dataKey="value"
                stroke="none"
              >
                {profileData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Legend verticalAlign="bottom" height={36} iconType="circle" />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-surface border border-gray-200 rounded-2xl p-5 shadow-sm">
        <h3 className="text-sm font-bold text-gray-800 mb-4 text-center">Estado de Códigos QR</h3>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={qrData}
                cx="50%"
                cy="50%"
                innerRadius={0}
                outerRadius={70}
                dataKey="value"
                stroke="none"
              >
                {qrData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Legend verticalAlign="bottom" height={36} iconType="circle" />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
