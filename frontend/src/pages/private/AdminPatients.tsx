import { useEffect, useState } from 'react';
import api from '../../services/api';
import { Home, Download } from '../../components/icons';

interface Patient {
  id: number;
  name: string;
  surname: string;
  email: string;
  phone: string;
  is_active: boolean;
  is_admin: boolean;
  has_profile: boolean;
  created_at: string;
  qr_hash: string | null;
}

export default function AdminPatients() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedQr, setSelectedQr] = useState<string | null>(null);

  useEffect(() => {
    fetchPatients();
  }, []);

  const fetchPatients = async () => {
    try {
      const res = await api.get('/api/v1/admin/patients');
      setPatients(res.data);
    } catch (error) {
      console.error('Error fetching patients', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      const res = await api.get('/api/v1/admin/patients/export/csv', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'pacientes_nuvimed.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      alert('Error al exportar los datos');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-20">
      <div className="bg-surface rounded-2xl p-6 shadow-sm border border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-primary">
            <Home className="w-6 h-6" />
          </div>
          <div>
            <h1 className="h-display">Administración</h1>
            <p className="text-muted">Lista de todos los pacientes registrados</p>
          </div>
        </div>
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-lg transition-colors w-fit"
        >
          <Download className="w-4 h-4" />
          Exportar CSV
        </button>
      </div>

      {loading ? (
        <p className="text-center text-muted">Cargando pacientes...</p>
      ) : (
        <div className="bg-surface rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          {patients.length === 0 ? (
            <p className="p-6 text-center text-muted">No hay pacientes registrados.</p>
          ) : (
            <div className="divide-y divide-gray-200">
              {patients.map(p => (
                <div key={p.id} className="p-4 sm:p-6 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between hover:bg-gray-50 transition-colors">
                  <div className="flex-1">
                    <h3 className="h-sm font-bold flex items-center gap-2">
                      {p.name} {p.surname}
                      {p.is_admin && <span className="px-2 py-0.5 bg-primary/20 text-primary text-xs rounded-full">Admin</span>}
                    </h3>
                    <p className="text-muted text-sm mt-1">{p.email}</p>
                    <p className="text-faint text-xs mt-1">Registrado el {new Date(p.created_at).toLocaleDateString()}</p>
                  </div>
                  
                  <div className="flex items-center gap-3 w-full sm:w-auto mt-2 sm:mt-0">
                    <div className="flex-1 sm:flex-none flex flex-col gap-1 items-end">
                      <span className={`text-xs px-2 py-1 rounded-full ${p.has_profile ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                        {p.has_profile ? 'Perfil completo' : 'Sin perfil'}
                      </span>
                    </div>
                    
                    {p.qr_hash ? (
                      <button
                        onClick={() => setSelectedQr(p.qr_hash)}
                        className="px-3 py-1.5 mt-2 rounded-lg text-sm font-medium transition-colors bg-purple-50 text-purple-600 hover:bg-purple-100"
                      >
                        Ver QR
                      </button>
                    ) : (
                      <span className="text-xs text-gray-400 mt-2 block">Sin QR generado</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {selectedQr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl p-6 shadow-xl w-full max-w-xs text-center animate-fade-in relative">
            <button 
              onClick={() => setSelectedQr(null)}
              className="absolute top-2 right-2 w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200"
            >
              ✕
            </button>
            <h3 className="font-bold text-gray-900 mb-4">Código QR del Paciente</h3>
            <div className="bg-white p-2 rounded-xl border border-gray-200 shadow-inner mb-4">
              <img 
                src={`${import.meta.env.VITE_API_URL || ''}/api/v1/emergency/qr/${selectedQr}`} 
                alt="QR Code"
                className="w-full h-auto rounded-lg"
              />
            </div>
            <a 
              href={`https://nuvimed.nerosystem.solutions/scan/${selectedQr}`}
              target="_blank"
              rel="noreferrer"
              className="text-sm text-primary hover:underline"
            >
              Abrir perfil público
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
