// src/pages/AuthorManagementPage.jsx
import { useState, useEffect } from 'react';
import { useAuthContext } from '../contexts/AuthContext';
import { 
  CATALOG_API_URL, 
  apiGet, 
  apiPost, 
  apiPut, 
  apiDelete 
} from '../services/api';

export default function AuthorManagementPage() {
  const [authors, setAuthors] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editingAuthor, setEditingAuthor] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    bio: '',
    birth_date: '',
    nationality: '',
    photo: null
  });
  const [photoPreview, setPhotoPreview] = useState(null);

  const { user } = useAuthContext();

  useEffect(() => {
    fetchAuthors();
  }, []);

  const fetchAuthors = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const authorsData = await apiGet(`${CATALOG_API_URL}/authors/`);
      
      // Vérifier si la réponse est un tableau ou contient une propriété results
      const authorsArray = Array.isArray(authorsData) 
        ? authorsData 
        : authorsData.results || authorsData.data || [];
      
      setAuthors(authorsArray);
    } catch (error) {
      console.error('Erreur:', error);
      setError(error.message || 'Impossible de charger les auteurs');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateAuthor = () => {
    setFormData({ 
      first_name: '', 
      last_name: '', 
      bio: '', 
      birth_date: '',
      nationality: '',
      photo: null
    });
    setPhotoPreview(null);
    setEditingAuthor(null);
    setShowCreateForm(true);
  };

  const handleEditAuthor = (author) => {
    setFormData({
      first_name: author.first_name || '',
      last_name: author.last_name || '',
      bio: author.bio || '',
      birth_date: author.birth_date || '',
      nationality: author.nationality || '',
      photo: null
    });
    setPhotoPreview(author.photo || null);
    setEditingAuthor(author);
    setShowCreateForm(true);
  };

  const handleSaveAuthor = async (e) => {
  e.preventDefault();
  try {
    setError(null);
    
    // Créer FormData pour gérer les fichiers
    const formDataToSend = new FormData();
    formDataToSend.append('first_name', formData.first_name);
    formDataToSend.append('last_name', formData.last_name);
    formDataToSend.append('bio', formData.bio);
    if (formData.birth_date) {
      formDataToSend.append('birth_date', formData.birth_date);
    }
    if (formData.nationality) {
      formDataToSend.append('nationality', formData.nationality);
    }
    if (formData.photo) {
      formDataToSend.append('photo', formData.photo);
    }

    let savedAuthor;
    
    if (editingAuthor) {
      // Utiliser le troisième paramètre "true" pour indiquer que c'est un FormData
      savedAuthor = await apiPut(`${CATALOG_API_URL}/authors/${editingAuthor.id}/`, formDataToSend, true);
      setAuthors(authors.map(a => a.id === savedAuthor.id ? savedAuthor : a));
    } else {
      // Utiliser le troisième paramètre "true" pour indiquer que c'est un FormData
      savedAuthor = await apiPost(`${CATALOG_API_URL}/authors/`, formDataToSend, true);
      setAuthors([...authors, savedAuthor]);
    }
    
    setShowCreateForm(false);
    setEditingAuthor(null);
    setPhotoPreview(null);
    alert('Auteur sauvegardé avec succès !');
  } catch (error) {
    console.error('Erreur:', error);
    
    // Gestion des erreurs Django REST Framework
    if (error.response?.data) {
      const errorMessages = Object.entries(error.response.data)
        .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
        .join('\n');
      setError(errorMessages);
    } else {
      setError(error.message || 'Erreur lors de la sauvegarde');
    }
  }
};
  const handleDeleteAuthor = async (authorId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cet auteur ?')) {
      return;
    }

    try {
      await apiDelete(`${CATALOG_API_URL}/authors/${authorId}/`);
      setAuthors(authors.filter(author => author.id !== authorId));
      alert('Auteur supprimé avec succès');
    } catch (error) {
      console.error('Erreur:', error);
      
      // Gestion des erreurs de suppression
      if (error.response?.status === 403) {
        alert('Permission refusée : Vous n\'avez pas les droits pour supprimer un auteur');
      } else if (error.response?.status === 404) {
        alert('Auteur non trouvé');
      } else {
        alert(error.message || 'Erreur lors de la suppression');
      }
    }
  };

  const handleCancel = () => {
    setShowCreateForm(false);
    setEditingAuthor(null);
    setPhotoPreview(null);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData(prev => ({
        ...prev,
        photo: file
      }));
      
      // Créer une preview de l'image
      const reader = new FileReader();
      reader.onload = (e) => {
        setPhotoPreview(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const removePhoto = () => {
    setFormData(prev => ({
      ...prev,
      photo: null
    }));
    setPhotoPreview(null);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-6 flex justify-center items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-white">
          Gestion des Auteurs
        </h1>
        
        {user?.role === 'librarian' || user?.role === 'admin' ? (
          <button
            onClick={handleCreateAuthor}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            + Nouvel Auteur
          </button>
        ) : null}
      </div>

      {error && (
        <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 text-red-700 dark:text-red-300 px-4 py-3 rounded mb-6 whitespace-pre-wrap">
          {error}
        </div>
      )}

      {showCreateForm && (user?.role === 'librarian' || user?.role === 'admin') && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-800 dark:text-white">
            {editingAuthor ? 'Modifier l\'auteur' : 'Créer un nouvel auteur'}
          </h2>
          <form onSubmit={handleSaveAuthor} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Prénom *
                </label>
                <input
                  type="text"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleChange}
                  required
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Nom *
                </label>
                <input
                  type="text"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleChange}
                  required
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Date de naissance
                </label>
                <input
                  type="date"
                  name="birth_date"
                  value={formData.birth_date}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Nationalité
                </label>
                <input
                  type="text"
                  name="nationality"
                  value={formData.nationality}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Photo
              </label>
              <div className="flex items-center space-x-4">
                {photoPreview && (
                  <div className="relative">
                    <img 
                      src={photoPreview} 
                      alt="Preview" 
                      className="w-20 h-20 object-cover rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={removePhoto}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 text-xs"
                    >
                      ×
                    </button>
                  </div>
                )}
                <input
                  type="file"
                  name="photo"
                  onChange={handleFileChange}
                  accept="image/*"
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Biographie
              </label>
              <textarea
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                rows="4"
                className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>

            <div className="flex justify-end space-x-4 pt-4">
              <button
                type="button"
                onClick={handleCancel}
                className="px-6 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                {editingAuthor ? 'Modifier' : 'Créer'} l'auteur
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Auteur
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Nationalité
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Date de naissance
                </th>
                {(user?.role === 'librarian' || user?.role === 'admin') && (
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
              {authors.map((author) => (
                <tr key={author.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      {author.photo && (
                        <img 
                          src={author.photo} 
                          alt={author.full_name}
                          className="w-10 h-10 rounded-full object-cover mr-3"
                        />
                      )}
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {author.first_name} {author.last_name}
                        </div>
                        {author.bio && (
                          <div className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
                            {author.bio.length > 100 ? `${author.bio.substring(0, 100)}...` : author.bio}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">
                    {author.nationality || 'Non spécifiée'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">
                    {author.birth_date ? new Date(author.birth_date).toLocaleDateString('fr-FR') : 'Non spécifiée'}
                  </td>
                  {(user?.role === 'librarian' || user?.role === 'admin') && (
                    <td className="px-6 py-4 text-sm font-medium">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleEditAuthor(author)}
                          className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                        >
                          Modifier
                        </button>
                        <button
                          onClick={() => handleDeleteAuthor(author.id)}
                          className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                        >
                          Supprimer
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {authors.length === 0 && !showCreateForm && (
        <div className="text-center py-12">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8">
            <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              Aucun auteur
            </h3>
            <p className="text-gray-500 dark:text-gray-400">
              Aucun auteur n'est enregistré dans le système.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}