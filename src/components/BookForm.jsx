// src/components/BookForm.jsx
import { useState, useEffect, useCallback } from 'react';
import { CATALOG_API_URL, fetchWithAuth } from '../services/api';

export default function BookForm({ book, onSave, onCancel, isEditing = false }) {
  // 📦 État initial cohérent
  // Tous les champs numériques optionnels sont initialisés à null.
  const [formData, setFormData] = useState(() => ({
    title: book?.title || '',
    subtitle: book?.subtitle || '',
    description: book?.description || '',
    summary: book?.summary || '',
    price: book?.price ? parseFloat(book.price) : 0.00,
    original_price: book?.original_price ? parseFloat(book.original_price) : null,
    book_type: book?.book_type || 'physical',
    author_id: book?.author?.id || book?.author_id || '',
    category_id: book?.category?.id || book?.category_id || '',
    published_date: book?.published_date || '',
    isbn: book?.isbn || '',
    pages: book?.pages || null,
    language: book?.language || 'Français',
    publisher: book?.publisher || '',
    copies_total: book?.copies_total || 1,
    min_stock_alert: book?.min_stock_alert || 2,
    is_featured: book?.is_featured || false,
    status: book?.status || 'available',
    cover_image: null,
    sample_pages: null,
    pdf_file: null
  }));

  const [authors, setAuthors] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [imagePreview, setImagePreview] = useState(book?.cover_image || null);
  const [samplePreview, setSamplePreview] = useState(book?.sample_pages || null);

  // 🔄 Récupérer les auteurs et catégories
  const fetchFormData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const [authorsRes, categoriesRes] = await Promise.all([
        fetchWithAuth(`${CATALOG_API_URL}/authors/?ordering=last_name,first_name`),
        fetchWithAuth(`${CATALOG_API_URL}/categories/?ordering=name`)
      ]);
      setAuthors(Array.isArray(authorsRes) ? authorsRes : authorsRes?.results || []);
      setCategories(Array.isArray(categoriesRes) ? categoriesRes : categoriesRes?.results || []);
    } catch (err) {
      console.error('Erreur lors du chargement des données:', err);
      setError(`Impossible de charger les données: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFormData();
  }, [fetchFormData]);

  // 🔄 Mettre à jour formData si le livre change (utile pour édition)
  useEffect(() => {
    if (book) {
      setFormData({
        title: book.title || '',
        subtitle: book.subtitle || '',
        description: book.description || '',
        summary: book.summary || '',
        price: book.price ? parseFloat(book.price) : 0.00,
        original_price: book.original_price ? parseFloat(book.original_price) : null,
        book_type: book.book_type || 'physical',
        author_id: book.author?.id || book.author_id || '',
        category_id: book.category?.id || book.category_id || '',
        published_date: book.published_date || '',
        isbn: book.isbn || '',
        pages: book.pages || null,
        language: book.language || 'Français',
        publisher: book.publisher || '',
        copies_total: book.copies_total || 1,
        min_stock_alert: book.min_stock_alert || 2,
        is_featured: book.is_featured || false,
        status: book.status || 'available',
        // On ne réinitialise pas les champs de fichiers ici pour permettre la mise à jour partielle
        cover_image: null,
        sample_pages: null,
        pdf_file: null
      });
      setImagePreview(book.cover_image || null);
      setSamplePreview(book.sample_pages || null);
    }
  }, [book]);

  // ✏️ Gestion des changements
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => {
      let newValue = value;
      if (type === 'checkbox') {
        newValue = checked;
      } else if (type === 'number') {
        // Pour les champs numériques, convertir en nombre ou null
        newValue = value === '' ? null : parseFloat(value);
      }
      return {
        ...prev,
        [name]: newValue
      };
    });
  };

  // 📁 Gestion des fichiers
  const handleFileChange = (e) => {
    const { name, files } = e.target;
    const file = files[0];
    if (!file) return;

    // Validation de taille pour les PDF (20MB max)
    if (name === 'pdf_file' && file.size > 20 * 1024 * 1024) {
      setError('Le fichier PDF ne doit pas dépasser 20MB');
      return;
    }

    setFormData(prev => ({
      ...prev,
      [name]: file
    }));

    // Prévisualisation des images
    if (name === 'cover_image' || name === 'sample_pages') {
      const reader = new FileReader();
      reader.onload = () => {
        if (name === 'cover_image') {
          setImagePreview(reader.result);
        } else {
          setSamplePreview(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // 💾 Soumission du formulaire
  // 💾 Soumission du formulaire
const handleSubmit = async (e) => {
  e.preventDefault();
  setError(null);

  // 🔍 Validation côté client
  if (!formData.title?.trim()) {
    setError('Le titre est requis.');
    return;
  }
  if (!formData.isbn?.trim()) {
    setError('L\'ISBN est requis.');
    return;
  }
  if (!formData.author_id) {
    setError('Veuillez sélectionner un auteur.');
    return;
  }
  if (formData.book_type === 'physical' && !formData.copies_total) {
    setError('Le nombre d\'exemplaires est requis pour un livre physique.');
    return;
  }
  if (formData.book_type === 'ebook' && !formData.pdf_file && !book?.pdf_file) {
    setError('Un fichier PDF est requis pour les e-books.');
    return;
  }

  try {
    const url = isEditing
      ? `${CATALOG_API_URL}/books/${book.id}/`
      : `${CATALOG_API_URL}/books/`;

    // Préparation des données pour l'envoi (FormData pour les fichiers)
    const formDataToSend = new FormData();

    // Ajout des champs texte et numériques
    Object.keys(formData).forEach(key => {
      // On n'envoie pas les champs de fichiers ici, ils seront gérés séparément
      if (!['cover_image', 'sample_pages', 'pdf_file'].includes(key)) {
        const value = formData[key];

        // Pour les ebooks, on n'envoie PAS les champs liés au stock
        if (formData.book_type === 'ebook' && ['copies_total', 'copies_available', 'min_stock_alert'].includes(key)) {
          return; // Skip ces champs pour les ebooks
        }

        // On n'envoie que les valeurs non-null et non-undefined
        // Pour les champs booléens, on les envoie toujours
        if (value !== null && value !== undefined && value !== '') {
          formDataToSend.append(key, value);
        }
        // Pour le champ booléen is_featured, on s'assure qu'il est toujours envoyé
        if (key === 'is_featured') {
          formDataToSend.append(key, value);
        }
      }
    });

    // Ajout des fichiers uniquement s'ils sont des instances de File
    if (formData.cover_image instanceof File) {
      formDataToSend.append('cover_image', formData.cover_image);
    }
    if (formData.sample_pages instanceof File) {
      formDataToSend.append('sample_pages', formData.sample_pages);
    }
    if (formData.pdf_file instanceof File) {
      formDataToSend.append('pdf_file', formData.pdf_file);
    }

    const savedBook = await fetchWithAuth(url, {
      method: isEditing ? 'PUT' : 'POST',
      body: formDataToSend,
      // NE PAS inclure 'Content-Type'. Le navigateur le définit automatiquement.
    });

    onSave(savedBook); // Appel du callback parent
  } catch (err) {
    console.error('Erreur lors de la sauvegarde:', err);
    setError(err.message || 'Une erreur est survenue lors de la sauvegarde.');
  }
};
  // 🎨 UI: Chargement initial
  if (isLoading && !book) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
        <span className="ml-3 text-gray-600">Chargement des données...</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-h-screen overflow-y-auto p-1">
      {/* Erreurs */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
          <div className="flex">
            <svg className="h-5 w-5 text-red-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div>
              <p className="text-sm font-medium">{error}</p>
              <button
                type="button"
                onClick={fetchFormData}
                className="mt-1 text-xs text-red-600 hover:text-red-800 underline"
              >
                Réessayer le chargement
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Titre */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Titre *</label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            required
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Titre du livre"
          />
        </div>

        {/* Sous-titre */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Sous-titre</label>
          <input
            type="text"
            name="subtitle"
            value={formData.subtitle}
            onChange={handleChange}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Sous-titre (optionnel)"
          />
        </div>

        {/* ISBN */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">ISBN *</label>
          <input
            type="text"
            name="isbn"
            value={formData.isbn}
            onChange={handleChange}
            required
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="ISBN-10 ou ISBN-13"
            pattern="(?:[\dX]{10}|[\d]{13})"
            title="Doit être un ISBN-10 (10 chiffres) ou ISBN-13 (13 chiffres)"
          />
        </div>

        {/* Type de livre */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Type de livre *</label>
          <select
            name="book_type"
            value={formData.book_type}
            onChange={handleChange}
            required
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="physical">Livre physique</option>
            <option value="ebook">E-book (PDF)</option>
          </select>
        </div>

        {/* Auteur */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Auteur *</label>
          <select
            name="author_id"
            value={formData.author_id}
            onChange={handleChange}
            required
            disabled={isLoading && authors.length === 0}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-50"
          >
            <option value="">Sélectionner un auteur</option>
            {authors.map(author => (
              <option key={author.id} value={author.id}>
                {author.full_name || `${author.first_name} ${author.last_name}`}
              </option>
            ))}
          </select>
          {authors.length === 0 && !isLoading && (
            <p className="text-xs text-red-600 mt-1">Aucun auteur. Créez-en un d'abord.</p>
          )}
        </div>

        {/* Catégorie */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie</label>
          <select
            name="category_id"
            value={formData.category_id || ''}
            onChange={handleChange}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Aucune (optionnel)</option>
            {categories.map(category => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        {/* Prix */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Prix (FCFA) *</label>
          <input
            type="number"
            name="price"
            value={formData.price}
            onChange={handleChange}
            min="0"
            step="0.01"
            required
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Prix original */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Prix original (promotion)</label>
          <input
            type="number"
            name="original_price"
            value={formData.original_price !== null ? formData.original_price : ''}
            onChange={handleChange}
            min="0"
            step="0.01"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Date de publication */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date de publication</label>
          <input
            type="date"
            name="published_date"
            value={formData.published_date || ''}
            onChange={handleChange}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Langue */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Langue</label>
          <input
            type="text"
            name="language"
            value={formData.language}
            onChange={handleChange}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Éditeur */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Éditeur</label>
          <input
            type="text"
            name="publisher"
            value={formData.publisher}
            onChange={handleChange}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Pages */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nombre de pages</label>
          <input
            type="number"
            name="pages"
            value={formData.pages !== null ? formData.pages : ''}
            onChange={handleChange}
            min="1"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Copies (physique seulement) */}
        {formData.book_type === 'physical' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Exemplaires *</label>
            <input
              type="number"
              name="copies_total"
              value={formData.copies_total}
              onChange={handleChange}
              min="1"
              required
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        )}

        {/* Alerte stock */}
        {formData.book_type === 'physical' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Alerte stock</label>
            <input
              type="number"
              name="min_stock_alert"
              value={formData.min_stock_alert}
              onChange={handleChange}
              min="1"
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        )}

        {/* Statut */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
          <select
            name="status"
            value={formData.status}
            onChange={handleChange}
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="available">Disponible</option>
            <option value="out_of_stock">Rupture de stock</option>
            <option value="coming_soon">Bientôt disponible</option>
            <option value="discontinued">Non disponible</option>
          </select>
        </div>

        {/* En vedette */}
        <div className="flex items-center">
          <input
            type="checkbox"
            name="is_featured"
            checked={formData.is_featured}
            onChange={handleChange}
            className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
          />
          <label className="ml-2 block text-sm text-gray-700">Mettre en vedette</label>
        </div>
      </div>

      {/* Image de couverture */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Image de couverture
        </label>
        <div className="flex items-center space-x-4">
          {imagePreview && (
            <div className="w-24 h-32 border rounded-md overflow-hidden">
              <img 
                src={imagePreview} 
                alt="Aperçu de la couverture" 
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <div className="flex-1">
            <input
              type="file"
              name="cover_image"
              onChange={handleFileChange}
              accept="image/*"
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">
              Formats acceptés: JPG, PNG, WebP. Taille recommandée: 600x800px.
            </p>
          </div>
        </div>
      </div>

      {/* Pages d'échantillon */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Pages d'échantillon (optionnel)
        </label>
        <div className="flex items-center space-x-4">
          {samplePreview && (
            <div className="w-24 h-32 border rounded-md overflow-hidden">
              <img 
                src={samplePreview} 
                alt="Aperçu des pages d'échantillon" 
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <div className="flex-1">
            <input
              type="file"
              name="sample_pages"
              onChange={handleFileChange}
              accept="image/*"
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">
              Image montrant quelques pages du livre.
            </p>
          </div>
        </div>
      </div>

      {/* Fichier PDF (ebooks seulement) */}
      {formData.book_type === 'ebook' && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Fichier PDF * {book?.pdf_file && !formData.pdf_file && "(déjà uploadé)"}
          </label>
          <input
            type="file"
            name="pdf_file"
            onChange={handleFileChange}
            accept=".pdf"
            className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <p className="text-xs text-gray-500 mt-1">
            Taille maximale: 20MB. Format: PDF seulement.
          </p>
          {book?.pdf_file && !formData.pdf_file && (
            <p className="text-xs text-blue-600 mt-1">
              Fichier actuel: {book.pdf_file.split('/').pop()}
            </p>
          )}
        </div>
      )}

      {/* Résumé court */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Résumé court (max 200 caractères)
        </label>
        <textarea
          name="summary"
          value={formData.summary}
          onChange={handleChange}
          rows="2"
          maxLength="200"
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="Résumé accrocheur..."
        />
        <div className="text-xs text-gray-500 text-right mt-1">
          {formData.summary?.length || 0} / 200
        </div>
      </div>

      {/* Description complète */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Description complète</label>
        <textarea
          name="description"
          value={formData.description}
          onChange={handleChange}
          rows="6"
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="Description détaillée du contenu, public cible, etc."
        />
      </div>

      {/* Actions */}
      <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
        <button
          type="button"
          onClick={onCancel}
          className="px-5 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-200"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={isLoading || (formData.book_type === 'physical' && authors.length === 0)}
          className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isLoading ? (
            <span className="flex items-center">
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Enregistrement...
            </span>
          ) : isEditing ? 'Modifier le livre' : 'Créer le livre'}
        </button>
      </div>
    </form>
  );
}