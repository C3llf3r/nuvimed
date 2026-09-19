import { useEffect, useState, type FormEvent } from 'react';
import {
  Users,
  Phone,
  MessageCircle,
  Trash2,
  ChevronUp,
  ChevronDown,
  X,
  Loader2,
} from '../../components/icons';
import api from '../../services/api';
import type { EmergencyContact } from '../../types';

const emptyContact = {
  name: '',
  relationship: '',
  phone: '',
  email: '',
  notify_whatsapp: true,
};

export default function Contacts() {
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyContact);
  const [error, setError] = useState<string | null>(null);

  const fetchContacts = async () => {
    try {
      const { data } = await api.get<{ contacts: EmergencyContact[] }>('/api/v1/contacts');
      setContacts(data.contacts);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  const openAdd = () => {
    setForm(emptyContact);
    setEditingId(null);
    setShowModal(true);
  };

  const openEdit = (c: EmergencyContact) => {
    setForm({
      name: c.name,
      relationship: c.relationship,
      phone: c.phone,
      email: c.email || '',
      notify_whatsapp: c.notify_whatsapp,
    });
    setEditingId(c.id);
    setShowModal(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      setError('Nombre y telefono son obligatorios.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = { ...form, email: form.email || undefined };
      if (editingId) {
        await api.put(`/api/v1/contacts/${editingId}`, payload);
      } else {
        await api.post('/api/v1/contacts', payload);
      }
      setShowModal(false);
      await fetchContacts();
    } catch {
      setError('Error al guardar el contacto.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Eliminar este contacto de emergencia?')) return;
    try {
      await api.delete(`/api/v1/contacts/${id}`);
      await fetchContacts();
    } catch {
      // ignore
    }
  };

  const movePriority = async (id: number, direction: 'up' | 'down') => {
    try {
      await api.put(`/api/v1/contacts/${id}/priority`, { direction });
      await fetchContacts();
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
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-primary" />
          <h2 className="h-md text-gray-900">Contactos de Emergencia</h2>
        </div>
        <span className="text-xs text-gray-500">{contacts.length} contactos</span>
      </div>

      {contacts.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm p-8 text-center">
          <Users className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 text-sm mb-4">No tienes contactos de emergencia registrados.</p>
          <button
            onClick={openAdd}
            className="bg-primary text-[#171717] px-4 py-2 rounded-md text-sm font-medium hover:bg-primary-dark transition-colors"
          >
            Agregar Contacto
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {contacts.map((c, idx) => (
            <div
              key={c.id}
              className="bg-white rounded-lg shadow-sm p-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-gray-900">{c.name}</h3>
                    {c.notify_whatsapp && (
                      <MessageCircle className="w-4 h-4 text-green-600" />
                    )}
                  </div>
                  <p className="text-xs text-gray-500">{c.relationship}</p>
                  <a
                    href={`tel:${c.phone}`}
                    className="text-sm text-primary font-medium mt-1 flex items-center gap-1 hover:underline"
                  >
                    <Phone className="w-3 h-3" />
                    {c.phone}
                  </a>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => movePriority(c.id, 'up')}
                    disabled={idx === 0}
                    className="p-1.5 text-gray-500 hover:text-gray-700 disabled:opacity-30"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => movePriority(c.id, 'down')}
                    disabled={idx === contacts.length - 1}
                    className="p-1.5 text-gray-500 hover:text-gray-700 disabled:opacity-30"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => openEdit(c)}
                    className="p-1.5 text-gray-500 hover:text-primary"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => handleDelete(c.id)}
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
            Agregar Contacto
          </button>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">
                {editingId ? 'Editar Contacto' : 'Agregar Contacto'}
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
                placeholder="Nombre completo"
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />
              <input
                type="text"
                value={form.relationship}
                onChange={(e) => setForm({ ...form, relationship: e.target.value })}
                placeholder="Parentesco (ej: Hermano, Esposo)"
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="Numero de telefono"
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Email (opcional)"
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
              />
              <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-md cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.notify_whatsapp}
                  onChange={(e) => setForm({ ...form, notify_whatsapp: e.target.checked })}
                  className="w-4 h-4 text-primary rounded focus:ring-primary"
                />
                <span className="text-sm font-medium text-gray-700">Notificar via WhatsApp</span>
              </label>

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
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : editingId ? (
                    'Guardar'
                  ) : (
                    'Agregar'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
