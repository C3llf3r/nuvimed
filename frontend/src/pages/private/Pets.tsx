import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Paw, Trash2, Loader2 } from '../../components/icons';
import { listPets, deletePet } from '../../services/pets';
import type { Pet } from '../../types';
import PetForm from './PetForm';

export default function Pets() {
  const navigate = useNavigate();
  const [pets, setPets] = useState<Pet[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Pet | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchPets = async () => {
    setLoading(true);
    try {
      const data = await listPets();
      setPets(data);
    } catch {
      setError('Error al cargar las mascotas.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPets();
  }, []);

  const handleDelete = async (id: number) => {
    if (!window.confirm('¿Seguro que deseas eliminar esta mascota?')) return;
    setDeleting(id);
    try {
      await deletePet(id);
      setPets(pets.filter((p) => p.id !== id));
    } catch {
      setError('Error al eliminar la mascota.');
    } finally {
      setDeleting(null);
    }
  };

  const handleSaved = () => {
    setShowForm(false);
    setEditing(null);
    fetchPets();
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
          <Paw className="w-5 h-5 text-primary" />
          <h2 className="h-md text-gray-900">Mis Mascotas</h2>
        </div>
        <span className="text-xs text-gray-500">{pets.length} mascotas</span>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-md mb-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {pets.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm p-8 text-center">
          <Paw className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 text-sm mb-4">No tienes mascotas registradas.</p>
          <button
            onClick={() => { setEditing(null); setShowForm(true); }}
            className="bg-primary text-[#171717] px-4 py-2 rounded-md text-sm font-medium hover:bg-primary-dark transition-colors"
          >
            Agregar Mascota
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {pets.map((pet) => (
            <div key={pet.id} className="bg-white rounded-lg shadow-sm p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <button
                    onClick={() => navigate(`/pets/${pet.id}`)}
                    className="text-left flex items-center gap-3 w-full hover:opacity-90"
                  >
                    {pet.photo_url ? (
                      <img
                        src={pet.photo_url}
                        alt={pet.name}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <Paw className="w-6 h-6" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-semibold text-gray-900">{pet.name}</h3>
                      <p className="text-xs text-gray-500">
                        {[pet.species, pet.breed].filter(Boolean).join(' • ') || 'Sin datos de especie'}
                      </p>
                    </div>
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => { setEditing(pet); setShowForm(true); }}
                    className="p-1.5 text-gray-500 hover:text-primary"
                    aria-label="Editar mascota"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => handleDelete(pet.id)}
                    disabled={deleting === pet.id}
                    className="p-1.5 text-gray-500 hover:text-red-500 disabled:opacity-50"
                    aria-label="Eliminar mascota"
                  >
                    {deleting === pet.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))}

          <button
            onClick={() => { setEditing(null); setShowForm(true); }}
            className="w-full py-3 border-2 border-dashed border-gray-300 rounded-2xl text-sm text-gray-500 hover:border-primary hover:text-primary transition-colors"
          >
            Agregar Mascota
          </button>
        </div>
      )}

      {showForm && (
        <PetForm
          pet={editing}
          onClose={() => { setShowForm(false); setEditing(null); }}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
