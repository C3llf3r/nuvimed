import { useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { HeartPulse, Loader2, Eye, EyeOff } from '../../components/icons';
import api from '../../services/api';
import { setToken } from '../../services/auth';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    surname: '',
    email: '',
    countryCode: '591',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateField = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.name.trim() || !form.surname.trim() || !form.email.trim() || !form.password.trim()) {
      setError('Los campos nombre, apellido, email y contrasena son obligatorios.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Las contrasenas no coinciden.');
      return;
    }
    if (form.password.length < 6) {
      setError('La contrasena debe tener al menos 6 caracteres.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError('Ingrese un email valido.');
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
      navigate('/dashboard');
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosErr = err as { response?: { status?: number; data?: { detail?: string } } };
        if (axiosErr.response?.status === 409) {
          setError('Este email ya esta registrado.');
        } else {
          setError(axiosErr.response?.data?.detail || 'Error al crear la cuenta.');
        }
      } else {
        setError('Error de conexion. Verifique su internet.');
      }
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all";

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-sm p-6 max-w-sm w-full">
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-3">
            <HeartPulse className="w-7 h-7 text-primary" />
          </div>
          <h1 className="h-display text-gray-900">Crear Cuenta</h1>
          <p className="text-sm text-gray-500 mt-1">Registrate en NuviMed</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Nombre</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="Juan"
                className={inputClass}
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Apellido</label>
              <input
                type="text"
                value={form.surname}
                onChange={(e) => updateField('surname', e.target.value)}
                placeholder="Perez"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              placeholder="tu@email.com"
              className={inputClass}
              autoComplete="email"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Teléfono (opcional)</label>
            <div className="flex gap-2">
              <select
                value={form.countryCode}
                onChange={(e) => updateField('countryCode', e.target.value)}
                className="w-1/3 px-2 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all bg-white"
              >
                <option value="591">🇧🇴 +591</option>
                <option value="54">🇦🇷 +54</option>
                <option value="56">🇨🇱 +56</option>
                <option value="57">🇨🇴 +57</option>
                <option value="52">🇲🇽 +52</option>
                <option value="51">🇵🇪 +51</option>
                <option value="34">🇪🇸 +34</option>
                <option value="1">🇺🇸 +1</option>
              </select>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                placeholder="12345678"
                className={`${inputClass} w-2/3`}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Contrasena</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => updateField('password', e.target.value)}
                placeholder="Min. 6 caracteres"
                className={`${inputClass} pr-10`}
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirmar Contrasena</label>
            <input
              type={showPassword ? 'text' : 'password'}
              value={form.confirmPassword}
              onChange={(e) => updateField('confirmPassword', e.target.value)}
              placeholder="Repite la contrasena"
              className={inputClass}
              autoComplete="new-password"
            />
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-primary text-[#171717] rounded-md font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 flex items-center justify-center gap-2 mt-1"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creando cuenta...
              </>
            ) : (
              'Crear Cuenta'
            )}
          </button>
        </form>

        <p className="text-center mt-6 text-sm text-gray-500">
          Ya tienes cuenta?{' '}
          <Link to="/login" className="text-primary font-medium hover:text-primary-dark">
            Iniciar sesion
          </Link>
        </p>
      </div>
    </div>
  );
}
