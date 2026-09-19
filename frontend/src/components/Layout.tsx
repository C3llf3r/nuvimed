import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Home, Heart, Users, QrCode, LogOut, AlertTriangle } from './icons';
import { removeToken } from '../services/auth';

const navItems = [
  { path: '/dashboard', label: 'Inicio', icon: Home },
  { path: '/medical-profile', label: 'Perfil', icon: Heart },
  { path: '/contacts', label: 'Contactos', icon: Users },
  { path: '/qr', label: 'Mi QR', icon: QrCode },
  { path: '/alerts', label: 'Alertas', icon: AlertTriangle },
];

const adminNavItems = [
  { path: '/dashboard', label: 'Inicio', icon: Home },
  { path: '/admin/patients', label: 'Pacientes', icon: Users },
  { path: '/admin/alerts', label: 'Emergencias', icon: AlertTriangle },
];

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    removeToken();
    navigate('/login');
  };

  let isAdmin = false;
  try {
    const token = localStorage.getItem('mediband_token');
    if (token) {
      const payload = JSON.parse(atob(token.split('.')[1]));
      isAdmin = payload.is_admin === true;
    }
  } catch {
    // ignore
  }

  const currentNavItems = isAdmin ? adminNavItems : navItems;

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between max-w-md mx-auto w-full">
        <span className="text-lg font-bold text-primary">NuviMed QR</span>
        <button
          onClick={handleLogout}
          className="p-2 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
          aria-label="Cerrar sesion"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </header>

      <main className="flex-1 max-w-md mx-auto w-full pb-20 px-4 pt-4">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-gray-200 z-50">
        <div className="flex justify-around py-2">
          {currentNavItems.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg transition-colors ${
                  isActive
                    ? 'text-primary'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
