import { useEffect, useState, type FormEvent } from 'react';
import {
  Clock,
  X,
  Loader2,
  Trash2,
} from '../../components/icons';
import api from '../../services/api';
import type { Schedule, EmergencyContact } from '../../types';

const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado'];
const emptySchedule = {
  name: '',
  day_of_week: 1,
  start_time: '09:00',
  end_time: '17:00',
  contact_id: undefined as number | undefined,
  institution_name: '',
  institution_phone: '',
};

export default function Schedules() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptySchedule);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      const [schedRes, contactRes] = await Promise.all([
        api.get<{ schedules: Schedule[] }>('/api/v1/schedules'),
        api.get<{ contacts: EmergencyContact[] }>('/api/v1/contacts'),
      ]);
      setSchedules(schedRes.data.schedules);
      setContacts(contactRes.data.contacts);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openAdd = () => {
    setForm(emptySchedule);
    setEditingId(null);
    setShowModal(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('El nombre del horario es obligatorio.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        ...form,
        contact_id: form.contact_id || undefined,
        institution_name: form.institution_name || undefined,
        institution_phone: form.institution_phone || undefined,
      };
      if (editingId) {
        await api.put(`/api/v1/schedules/${editingId}`, payload);
      } else {
        await api.post('/api/v1/schedules', payload);
      }
      setShowModal(false);
      await fetchData();
    } catch {
      setError('Error al guardar el horario.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Eliminar este horario?')) return;
    try {
      await api.delete(`/api/v1/schedules/${id}`);
      await fetchData();
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <Clock className="w-5 h-5 text-primary" />
        <h2 className="h-md text-gray-900">Horarios</h2>
      </div>

      {schedules.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm p-8 text-center">
          <Clock className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 text-sm mb-4">No tienes horarios registrados.</p>
          <button
            onClick={openAdd}
            className="bg-primary text-[#171717] px-4 py-2 rounded-md text-sm font-medium hover:bg-primary-dark transition-colors"
          >
            Agregar Horario
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {schedules.map((s) => (
            <div key={s.id} className="bg-white rounded-lg shadow-sm p-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-gray-900">{s.name}</h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {DAYS[s.day_of_week]} | {s.start_time} - {s.end_time}
                  </p>
                  {s.contact_id && (
                    <p className="text-xs text-primary mt-0.5">
                      Contacto asignado ID: {s.contact_id}
                    </p>
                  )}
                  {s.institution_name && (
                    <p className="text-xs text-gray-500 mt-0.5">
                      {s.institution_name} {s.institution_phone ? `- ${s.institution_phone}` : ''}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleDelete(s.id)}
                    className="p-1.5 text-gray-500 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}

          <button
            onClick={openAdd}
            className="w-full py-3 border-2 border-dashed border-gray-300 rounded-2xl text-sm text-gray-500 hover:border-primary hover:text-primary transition-colors"
          >
            Agregar Horario
          </button>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">
                {editingId ? 'Editar Horario' : 'Agregar Horario'}
              </h3>
              <button onClick={() => setShowModal(false)} className="text-gray-500 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Nombre del horario"
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Dia de la semana</label>
                <select
                  value={form.day_of_week}
                  onChange={(e) => setForm({ ...form, day_of_week: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                >
                  {DAYS.map((day, i) => (
                    <option key={i} value={i}>{day}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Hora inicio</label>
                  <input
                    type="time"
                    value={form.start_time}
                    onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Hora fin</label>
                  <input
                    type="time"
                    value={form.end_time}
                    onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Contacto asignado (opcional)
                </label>
                <select
                  value={form.contact_id || ''}
                  onChange={(e) => setForm({ ...form, contact_id: e.target.value ? Number(e.target.value) : undefined })}
                  className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                >
                  <option value="">Sin contacto</option>
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} - {c.relationship}</option>
                  ))}
                </select>
              </div>

              <input
                type="text"
                value={form.institution_name}
                onChange={(e) => setForm({ ...form, institution_name: e.target.value })}
                placeholder="Institucion (opcional)"
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />

              <input
                type="tel"
                value={form.institution_phone}
                onChange={(e) => setForm({ ...form, institution_phone: e.target.value })}
                placeholder="Telefono institucion (opcional)"
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-md font-medium text-sm hover:bg-gray-300 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 bg-primary text-[#171717] rounded-md font-medium text-sm hover:bg-primary-dark transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : editingId ? 'Guardar' : 'Agregar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
