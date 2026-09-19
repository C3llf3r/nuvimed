import { useState, type FormEvent, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { HeartPulse, Loader2, Eye, EyeOff, X } from './icons';
import api from '../services/api';
import { setToken } from '../services/auth';

interface AuthSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'register';
}

export default function AuthSidebar({ isOpen, onClose, initialMode = 'login' }: AuthSidebarProps) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  
  // Login State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Register State
  const [form, setForm] = useState({
    name: '',
    surname: '',
    email: '',
    countryCode: '591',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  // Common State
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError(null);
    }
  }, [isOpen, initialMode]);

  const updateField = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Todos los campos son obligatorios.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.post('/api/v1/auth/login', {
        email: email.trim(),
        password,
      });
      setToken(data.token);
      onClose();
      navigate('/dashboard');
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as { response?: { status?: number; data?: { detail?: string } } };
        if (axiosErr.response?.status === 401) {
          setError('Email o contraseña incorrectos.');
        } else {
          setError(axiosErr.response?.data?.detail || 'Error al iniciar sesión.');
        }
      } else {
        setError('Error de conexión. Verifique su internet.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.name.trim() || !form.surname.trim() || !form.email.trim() || !form.password.trim()) {
      setError('Los campos nombre, apellido, email y contraseña son obligatorios.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    if (form.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError('Ingrese un email válido.');
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post('/api/v1/auth/register', {
        name: form.name.trim(),
        surname: form.surname.trim(),
        email: form.email.trim(),
        country_code: form.countryCode,
        phone: form.phone.trim() || undefined,
        password: form.password,
      });
      setToken(data.token);
      onClose();
      navigate('/dashboard');
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as { response?: { status?: number; data?: { detail?: string } } };
        if (axiosErr.response?.status === 409) {
          setError('Este email ya está registrado.');
        } else {
          setError(axiosErr.response?.data?.detail || 'Error al crear la cuenta.');
        }
      } else {
        setError('Error de conexión. Verifique su internet.');
      }
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-nuvi-orange focus:border-nuvi-orange outline-none transition-all";

  return (
    <>
      {/* Backdrop */}
      <div 
        className={`fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-[100] transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />
      
      {/* Sidebar Panel */}
      <div 
        className={`fixed inset-y-0 right-0 w-full md:w-[450px] bg-white shadow-2xl z-[110] transform transition-transform duration-300 ease-in-out overflow-y-auto ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="p-6 md:p-8 flex flex-col min-h-full">
          {/* Header */}
          <div className="flex justify-between items-start mb-8">
            <div className="flex items-center gap-2">
              <HeartPulse className="text-nuvi-orange w-8 h-8" />
              <span className="font-bold text-xl tracking-tight text-gray-900">NuviMed<span className="text-nuvi-orange">.</span></span>
            </div>
            <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 bg-gray-50 rounded-full transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-extrabold text-gray-900 mb-2">
              {mode === 'login' ? 'Bienvenido de nuevo' : 'Crea tu Perfil Gratis'}
            </h2>
            <p className="text-gray-500">
              {mode === 'login' ? 'Ingresa tus datos para acceder a tu perfil.' : 'Protege tu información y a los que más amas.'}
            </p>
          </div>

          {/* Forms */}
          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-5 flex-1">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@email.com"
                  className={inputClass}
                  autoComplete="email"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">Contraseña</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`${inputClass} pr-10`}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="p-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600 font-medium">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-gray-900 text-white rounded-xl font-bold hover:bg-gray-800 transition-colors shadow-lg disabled:opacity-50 flex items-center justify-center gap-2 mt-4"
              >
                {loading ? <><Loader2 className="w-5 h-5 animate-spin" /> Ingresando...</> : 'Iniciar Sesión'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-4 flex-1">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">Nombre</label>
                  <input type="text" value={form.name} onChange={(e) => updateField('name', e.target.value)} placeholder="Juan" className={inputClass} />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">Apellido</label>
                  <input type="text" value={form.surname} onChange={(e) => updateField('surname', e.target.value)} placeholder="Pérez" className={inputClass} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">Email</label>
                <input type="email" value={form.email} onChange={(e) => updateField('email', e.target.value)} placeholder="tu@email.com" className={inputClass} autoComplete="email" />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">Teléfono (opcional)</label>
                <div className="flex gap-2">
                  <select value={form.countryCode} onChange={(e) => updateField('countryCode', e.target.value)} className="w-1/3 px-2 py-3 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-nuvi-orange outline-none bg-white">
                    <option value="591">🇧🇴 +591</option>
                    <option value="54">🇦🇷 +54</option>
                    <option value="56">🇨🇱 +56</option>
                    <option value="57">🇨🇴 +57</option>
                    <option value="52">🇲🇽 +52</option>
                    <option value="51">🇵🇪 +51</option>
                    <option value="34">🇪🇸 +34</option>
                    <option value="1">🇺🇸 +1</option>
                  </select>
                  <input type="tel" value={form.phone} onChange={(e) => updateField('phone', e.target.value)} placeholder="12345678" className={`${inputClass} w-2/3`} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">Contraseña</label>
                <div className="relative">
                  <input type={showPassword ? 'text' : 'password'} value={form.password} onChange={(e) => updateField('password', e.target.value)} placeholder="Min. 6 caracteres" className={`${inputClass} pr-10`} autoComplete="new-password" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600" tabIndex={-1}>
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">Confirmar Contraseña</label>
                <input type={showPassword ? 'text' : 'password'} value={form.confirmPassword} onChange={(e) => updateField('confirmPassword', e.target.value)} placeholder="Repite la contraseña" className={inputClass} autoComplete="new-password" />
              </div>

              {error && (
                <div className="p-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600 font-medium">
                  {error}
                </div>
              )}

              <button type="submit" disabled={loading} className="w-full py-4 bg-nuvi-orange text-white rounded-xl font-bold hover:bg-orange-700 transition-colors shadow-lg shadow-orange-500/30 disabled:opacity-50 flex items-center justify-center gap-2 mt-4">
                {loading ? <><Loader2 className="w-5 h-5 animate-spin" /> Creando cuenta...</> : 'Comenzar Ahora'}
              </button>
            </form>
          )}

          {/* Toggle Button */}
          <div className="mt-8 pt-6 border-t border-gray-100 text-center">
            <p className="text-gray-600">
              {mode === 'login' ? '¿No tienes cuenta?' : '¿Ya tienes una cuenta?'}
            </p>
            <button 
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError(null);
              }}
              className="mt-2 text-nuvi-orange font-bold hover:text-orange-700 transition-colors"
            >
              {mode === 'login' ? 'Crear perfil gratis' : 'Iniciar sesión'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
