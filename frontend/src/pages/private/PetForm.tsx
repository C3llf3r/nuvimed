import { useEffect, useState } from 'react';
import { X, Loader2 } from '../../components/icons';
import { createPet, updatePet } from '../../services/pets';
import type { Pet, PetRequest, PetUpdateRequest } from '../../types';

interface PetFormProps {
  pet: Pet | null;
  onClose: () => void;
  onSaved: () => void;
}

const EMPTY = {
  name: '',
  species: '',
  breed: '',
  birth_date: '',
  sex: '',
  chip_number: '',
  photo_url: '',
  notes: '',
};

export default function PetForm({ pet, onClose, onSaved }: PetFormProps) {
  const [form, setForm] = useState<typeof EMPTY>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (pet) {
      setForm({
        name: pet.name,
        species: pet.species || '',
        breed: pet.breed || '',
        birth_date: pet.birth_date || '',
        sex: pet.sex || '',
        chip_number: pet.chip_number || '',
        photo_url: pet.photo_url || '',
        notes: pet.notes || '',
      });
    }
  }, [pet]);

  const update = (key: keyof typeof EMPTY, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('El nombre es obligatorio.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const payload: PetRequest | PetUpdateRequest = {
        name: form.name.trim(),
        species: form.species.trim() || undefined,
        breed: form.breed.trim() || undefined,
        birth_date: form.birth_date || undefined,
        sex: form.sex || undefined,
        chip_number: form.chip_number.trim() || undefined,
        photo_url: form.photo_url.trim() || undefined,
        notes: form.notes.trim() || undefined,
      };
      if (pet) {
        await updatePet(pet.id, payload as PetUpdateRequest);
      } else {
        await createPet(payload as PetRequest);
      }
      onSaved();
    } catch {
      setError('Error al guardar la mascota.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary';

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg p-6 w-full max-w-sm max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            {pet ? 'Editar Mascota' : 'Agregar Mascota'}
          </h3>
          <button onClick={onClose} className="p-1 text-gray-500 hover:text-gray-700" aria-label="Cerrar">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md mb-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
              className={inputClass}
              placeholder="Nombre de la mascota"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Especie</label>
              <input
                type="text"
                value={form.species}
                onChange={(e) => update('species', e.target.value)}
                className={inputClass}
                placeholder="Perro, gato..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Raza</label>
              <input
                type="text"
                value={form.breed}
                onChange={(e) => update('breed', e.target.value)}
                className={inputClass}
                placeholder="Raza"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fecha de nacimiento</label>
              <input
                type="date"
                value={form.birth_date}
                onChange={(e) => update('birth_date', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sexo</label>
              <select
                value={form.sex}
                onChange={(e) => update('sex', e.target.value)}
                className={inputClass}
              >
                <option value="">Sin especificar</option>
                <option value="Macho">Macho</option>
                <option value="Hembra">Hembra</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Chip</label>
            <input
              type="text"
              value={form.chip_number}
              onChange={(e) => update('chip_number', e.target.value)}
              className={inputClass}
              placeholder="Número de chip"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Foto (URL)</label>
            <input
              type="text"
              value={form.photo_url}
              onChange={(e) => update('photo_url', e.target.value)}
              className={inputClass}
              placeholder="https://..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notas</label>
            <textarea
              value={form.notes}
              onChange={(e) => update('notes', e.target.value)}
              className={`${inputClass} resize-none`}
              rows={3}
              placeholder="Notas generales"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-primary text-[#171717] py-2 rounded-md text-sm font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {pet ? 'Guardar cambios' : 'Agregar Mascota'}
          </button>
        </form>
      </div>
    </div>
  );
}
