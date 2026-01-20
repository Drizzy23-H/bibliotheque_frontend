// src/pages/BookManagementPage.jsx
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthContext } from '../contexts/AuthContext';
import { CATALOG_API_URL, apiGet, apiDelete, apiPost } from '../services/api';
import { toast } from 'react-toastify';
import BookForm from '../components/BookForm';
import BookDetailModal from '../components/BookDetailModal';
import StockManagementModal from '../components/StockManagementModal';

// Types d'affichage
const VIEW_TYPES = {
  TABLE: 'table',
  CARD: 'card'
};

export default function BookManagementPage() {
  const [books, setBooks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editingBook, setEditingBook] = useState(null);
  const [selectedBook, setSelectedBook] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showStockModal, setShowStockModal] = useState(false);
  const [managingBook, setManagingBook] = useState(null);
  const [viewType, setViewType] = useState(VIEW_TYPES.TABLE);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('-created_at');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  
  const [pagination, setPagination] = useState({
    count: 0,
    next: null,
    previous: null,
    currentPage: 1,
    pageSize: 10
  });

  const { user } = useAuthContext();
  const navigate = useNavigate();

  const isLibrarianOrAdmin = useMemo(() => 
    user?.role === 'librarian' || user?.role === 'admin', 
    [user?.role]
  );

  // 🔄 Construire l'URL de requête
  const buildQueryUrl = useCallback((page = null) => {
    const params = new URLSearchParams();
    
    // Pagination
    params.append('page', page || '1');
    params.append('page_size', pagination.pageSize.toString());
    
    // Tri
    params.append('ordering', sortBy);
    
    // Recherche
    if (searchTerm) {
      params.append('search', searchTerm);
    }
    
    // Filtres
    if (filterType !== 'all') {
      params.append('book_type', filterType);
    }
    
    if (filterStatus !== 'all') {
      params.append('status', filterStatus);
    }
    
    return `${CATALOG_API_URL}/books/?${params.toString()}`;
  }, [searchTerm, sortBy, filterType, filterStatus, pagination.pageSize]);

  // 🔄 Récupérer les livres
  const fetchBooks = useCallback(async (url = null) => {
    try {
      setIsLoading(true);
      setError(null);
      
      const queryUrl = url || buildQueryUrl();
      const response = await apiGet(queryUrl);
      const booksArray = Array.isArray(response) ? response : response.results || [];
      const count = response.count || booksArray.length;
      
      setBooks(booksArray);
      setPagination(prev => ({
        ...prev,
        count,
        next: response.next,
        previous: response.previous,
        currentPage: getCurrentPageFromUrl(queryUrl)
      }));
    } catch (err) {
      console.error('Erreur lors du chargement des livres:', err);
      setError(err.message || 'Impossible de charger les livres');
      toast.error('Erreur lors du chargement des livres');
    } finally {
      setIsLoading(false);
    }
  }, [buildQueryUrl]);

  const getCurrentPageFromUrl = useCallback((url) => {
    if (!url) return 1;
    const match = url.match(/page=(\d+)/);
    return match ? parseInt(match[1], 10) : 1;
  }, []);

  // Effet pour recharger les livres quand les filtres changent
  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  useEffect(() => {
    const handleOpenEditModal = (event) => {
      const bookToEdit = event.detail;
      if (bookToEdit) {
        setEditingBook(bookToEdit);
        setShowCreateForm(true);
      }
    };

    window.addEventListener('openEditBookModal', handleOpenEditModal);
    
    return () => {
      window.removeEventListener('openEditBookModal', handleOpenEditModal);
    };
  }, []);

  // 🆕 Gestion du stock
  const handleManageStock = useCallback((book) => {
    if (book.book_type !== 'physical') {
      toast.warning('La gestion de stock est uniquement pour les livres physiques');
      return;
    }
    setManagingBook(book);
    setShowStockModal(true);
  }, []);

  const handleStockUpdate = useCallback((updatedBook) => {
    setBooks(prev => prev.map(book => 
      book.id === updatedBook.book_id ? { 
        ...book, 
        copies_available: updatedBook.new_stock,
        copies_total: book.copies_total + (updatedBook.new_stock - updatedBook.previous_stock),
        status: updatedBook.new_status,
        last_restocked: updatedBook.last_restocked
      } : book
    ));
    
    toast.success('Stock mis à jour avec succès !');
    setShowStockModal(false);
    setManagingBook(null);
  }, []);

  // ✏️ Gestion des autres actions
  const handleCreateBook = useCallback(() => {
    setEditingBook(null);
    setShowCreateForm(true);
  }, []);

  const handleEditBook = useCallback((book) => {
    setEditingBook(book);
    setShowCreateForm(true);
  }, []);

  const handleViewDetails = useCallback((book) => {
    setSelectedBook(book);
    setShowDetailModal(true);
  }, []);

  const handleSaveBook = useCallback((savedBook) => {
    if (editingBook) {
      setBooks(prev => prev.map(book => book.id === savedBook.id ? savedBook : book));
    } else {
      setBooks(prev => [savedBook, ...prev]);
    }
    toast.success(editingBook ? 'Livre modifié avec succès !' : 'Livre créé avec succès !');
    setEditingBook(null);
    setShowCreateForm(false);
  }, [editingBook]);

  const handleDeleteBook = useCallback(async (bookId, bookTitle) => {
    if (!window.confirm(`Êtes-vous sûr de vouloir supprimer "${bookTitle}" ?`)) return;

    try {
      await apiDelete(`${CATALOG_API_URL}/books/${bookId}/`);
      setBooks(prev => prev.filter(book => book.id !== bookId));
      toast.success('Livre supprimé avec succès !');
    } catch (err) {
      console.error('Erreur lors de la suppression:', err);
      toast.error(err.message || 'Erreur lors de la suppression');
    }
  }, []);

  const handleCancel = useCallback(() => {
    setEditingBook(null);
    setShowCreateForm(false);
  }, []);

  const handlePageChange = useCallback((url) => {
    if (url) {
      fetchBooks(url);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [fetchBooks]);

  // 🆕 Recherche avec debounce
  const handleSearch = useCallback((value) => {
    setSearchTerm(value);
  }, []);

  // 🆕 Réinitialiser les filtres
  const handleResetFilters = useCallback(() => {
    setSearchTerm('');
    setSortBy('-created_at');
    setFilterType('all');
    setFilterStatus('all');
  }, []);

  // 🆕 Impression de la page
  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  // 🆕 Changer la taille de page
  const handlePageSizeChange = useCallback((size) => {
    setPagination(prev => ({ ...prev, pageSize: size }));
  }, []);

  // 🎨 Composant pour l'indicateur de stock faible
  const StockIndicator = useCallback(({ book }) => {
    if (book.book_type !== 'physical') return null;
    
    const isLowStock = book.copies_available <= book.min_stock_alert;
    const isOutOfStock = book.copies_available === 0;
    
    if (isOutOfStock) {
      return (
        <div className="flex items-center gap-1 text-red-600 text-xs">
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
          Rupture
        </div>
      );
    }
    
    if (isLowStock) {
      return (
        <div className="flex items-center gap-1 text-yellow-600 text-xs">
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          Stock faible
        </div>
      );
    }
    
    return null;
  }, []);

  // 🎨 Composant Carte de livre
  const BookCard = useCallback(({ book }) => (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 p-4 hover:shadow-lg transition-shadow">
      <div className="flex justify-between items-start mb-3">
        <div className="flex-1">
          <h3 className="font-semibold text-gray-900 dark:text-white line-clamp-2 mb-1">
            {book.title}
          </h3>
          {book.subtitle && (
            <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-1 mb-2">
              {book.subtitle}
            </p>
          )}
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
            {book.author?.full_name || 'Auteur inconnu'}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-full ${
            book.book_type === 'ebook' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' : 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
          }`}>
            {book.book_type === 'ebook' ? 'E-book' : 'Physique'}
          </span>
          <span className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-full ${
            book.status === 'available' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' :
            book.status === 'out_of_stock' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' :
            book.status === 'coming_soon' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300' :
            'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300'
          }`}>
            {book.status_display || 'Statut inconnu'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-sm mb-3">
        <div>
          <span className="text-gray-500 dark:text-gray-400">Prix:</span>
          <div className="font-medium text-gray-900 dark:text-white">
            {book.price ? `${parseFloat(book.price).toFixed(2)} €` : 'Gratuit'}
            {book.original_price && (
              <div className="text-xs text-gray-500 line-through">
                {parseFloat(book.original_price).toFixed(2)} €
              </div>
            )}
          </div>
        </div>
        <div>
          <span className="text-gray-500 dark:text-gray-400">Stock:</span>
          <div className="font-medium text-gray-900 dark:text-white">
            {book.book_type === 'physical' ? (
              <>
                <span className={book.copies_available <= book.min_stock_alert ? 'text-yellow-600 dark:text-yellow-400' : ''}>
                  {book.copies_available || 0}/{book.copies_total || 0}
                </span>
                <StockIndicator book={book} />
              </>
            ) : (
              'N/A'
            )}
          </div>
        </div>
      </div>

      <div className="flex justify-between items-center pt-3 border-t border-gray-200 dark:border-gray-600">
        <button
          onClick={() => handleViewDetails(book)}
          className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 text-sm flex items-center gap-1"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
          Détails
        </button>

        {isLibrarianOrAdmin && (
          <div className="flex gap-2">
            {book.book_type === 'physical' && (
              <button
                onClick={() => handleManageStock(book)}
                className="text-purple-600 hover:text-purple-800 dark:text-purple-400 dark:hover:text-purple-300 text-sm flex items-center gap-1"
                title="Gérer le stock"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                </svg>
              </button>
            )}
            <button
              onClick={() => handleEditBook(book)}
              className="text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-300 text-sm flex items-center gap-1"
              title="Modifier"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </button>
            <button
              onClick={() => handleDeleteBook(book.id, book.title)}
              className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 text-sm flex items-center gap-1"
              title="Supprimer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  ), [handleViewDetails, handleManageStock, handleEditBook, handleDeleteBook, isLibrarianOrAdmin, StockIndicator]);

  // 🎨 UI: Pagination améliorée
  const renderPagination = useMemo(() => {
    if (pagination.count <= pagination.pageSize) return null;

    const totalPages = Math.ceil(pagination.count / pagination.pageSize);
    const pageNumbers = [];
    
    // Générer les numéros de page
    for (let i = 1; i <= totalPages; i++) {
      if (
        i === 1 ||
        i === totalPages ||
        (i >= pagination.currentPage - 1 && i <= pagination.currentPage + 1)
      ) {
        pageNumbers.push(i);
      } else if (pageNumbers[pageNumbers.length - 1] !== '...') {
        pageNumbers.push('...');
      }
    }

    return (
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6">
        <div className="text-sm text-gray-600 dark:text-gray-400">
          Affichage de {((pagination.currentPage - 1) * pagination.pageSize) + 1} à{' '}
          {Math.min(pagination.currentPage * pagination.pageSize, pagination.count)} sur{' '}
          {pagination.count} livre{pagination.count !== 1 ? 's' : ''}
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={() => handlePageChange(pagination.previous)}
            disabled={!pagination.previous}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm font-medium text-gray-700 dark:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            ← Précédent
          </button>
          
          <div className="flex gap-1">
            {pageNumbers.map((page, index) => (
              page === '...' ? (
                <span key={`ellipsis-${index}`} className="px-3 py-2 text-gray-500">...</span>
              ) : (
                <button
                  key={page}
                  onClick={() => fetchBooks(buildQueryUrl(page))}
                  className={`px-3 py-2 border text-sm font-medium rounded-md transition-colors ${
                    page === pagination.currentPage
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  {page}
                </button>
              )
            ))}
          </div>
          
          <button
            onClick={() => handlePageChange(pagination.next)}
            disabled={!pagination.next}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm font-medium text-gray-700 dark:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            Suivant →
          </button>
        </div>
      </div>
    );
  }, [pagination, handlePageChange, fetchBooks, buildQueryUrl]);

  // 🎨 UI: Chargement
  if (isLoading && books.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-6 flex justify-center items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        <span className="ml-3 text-gray-600">Chargement des livres...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-6 print:bg-white print:p-0">
      {/* En-tête amélioré */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6 print:hidden">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-white print:text-black">
            Gestion du Catalogue
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1 print:text-gray-600">
            {pagination.count} livre{pagination.count !== 1 ? 's' : ''} au total
          </p>
        </div>
        
        <div className="flex flex-wrap gap-3">
          <button
            onClick={handlePrint}
            className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            Imprimer
          </button>
          
          {isLibrarianOrAdmin && (
            <button
              onClick={handleCreateBook}
              disabled={showCreateForm}
              className="bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg transition-colors flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Nouveau Livre
            </button>
          )}
        </div>
      </div>

      {/* Barre de contrôle améliorée */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 p-4 mb-6 print:hidden">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          {/* Recherche */}
          <div className="lg:col-span-2">
            <label htmlFor="search" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Rechercher
            </label>
            <div className="relative">
              <input
                type="text"
                id="search"
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Titre, auteur, ISBN..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
              />
              <svg className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>

          {/* Filtres */}
          <div>
            <label htmlFor="type" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Type
            </label>
            <select
              id="type"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
            >
              <option value="all">Tous les types</option>
              <option value="physical">Physique</option>
              <option value="ebook">E-book</option>
            </select>
          </div>

          <div>
            <label htmlFor="status" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Statut
            </label>
            <select
              id="status"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
            >
              <option value="all">Tous les statuts</option>
              <option value="available">Disponible</option>
              <option value="out_of_stock">Rupture</option>
              <option value="coming_soon">Bientôt</option>
              <option value="discontinued">Indisponible</option>
            </select>
          </div>

          <div>
            <label htmlFor="sort" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Trier par
            </label>
            <select
              id="sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
            >
              <option value="-created_at">Plus récent</option>
              <option value="created_at">Plus ancien</option>
              <option value="title">Titre A-Z</option>
              <option value="-title">Titre Z-A</option>
              <option value="price">Prix croissant</option>
              <option value="-price">Prix décroissant</option>
              <option value="-popularity">Plus populaire</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap justify-between items-center gap-4 mt-4 pt-4 border-t border-gray-200 dark:border-gray-600">
          <div className="flex items-center gap-4">
            {/* Sélecteur de vue */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-700 dark:text-gray-300">Affichage:</span>
              <div className="flex bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
                <button
                  onClick={() => setViewType(VIEW_TYPES.TABLE)}
                  className={`p-2 rounded-md transition-colors ${
                    viewType === VIEW_TYPES.TABLE 
                      ? 'bg-white dark:bg-gray-600 shadow-sm' 
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </button>
                <button
                  onClick={() => setViewType(VIEW_TYPES.CARD)}
                  className={`p-2 rounded-md transition-colors ${
                    viewType === VIEW_TYPES.CARD 
                      ? 'bg-white dark:bg-gray-600 shadow-sm' 
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Sélecteur de taille de page */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-700 dark:text-gray-300">Par page:</span>
              <select
                value={pagination.pageSize}
                onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                className="px-2 py-1 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white text-sm"
              >
                <option value="10">10</option>
                <option value="25">25</option>
                <option value="50">50</option>
                <option value="100">100</option>
              </select>
            </div>
          </div>

          <button
            onClick={handleResetFilters}
            className="text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 flex items-center gap-1"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Réinitialiser
          </button>
        </div>
      </div>

      {/* Erreurs */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded-lg mb-6 print:hidden">
          <div className="flex items-center">
            <svg className="h-5 w-5 text-red-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>{error}</span>
            <button
              onClick={() => fetchBooks()}
              className="ml-4 text-red-600 dark:text-red-400 underline text-sm hover:text-red-800"
            >
              Réessayer
            </button>
          </div>
        </div>
      )}

      {/* Modals (garder le même code) */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 print:hidden">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold text-gray-800 dark:text-white">
                  {editingBook ? 'Modifier le livre' : 'Créer un nouveau livre'}
                </h2>
                <button
                  onClick={handleCancel}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
                  aria-label="Fermer"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <BookForm
                book={editingBook}
                onSave={handleSaveBook}
                onCancel={handleCancel}
                isEditing={!!editingBook}
              />
            </div>
          </div>
        </div>
      )}

      {showStockModal && managingBook && (
        <StockManagementModal
          book={managingBook}
          onSave={handleStockUpdate}
          onClose={() => {
            setShowStockModal(false);
            setManagingBook(null);
          }}
        />
      )}

      {showDetailModal && selectedBook && (
        <BookDetailModal
          book={selectedBook}
          onClose={() => setShowDetailModal(false)}
          onEdit={() => {
            setShowDetailModal(false);
            handleEditBook(selectedBook);
          }}
          onDelete={() => {
            setShowDetailModal(false);
            handleDeleteBook(selectedBook.id, selectedBook.title);
          }}
          isLibrarianOrAdmin={isLibrarianOrAdmin}
        />
      )}

      {/* Contenu principal */}
      {books.length > 0 ? (
        <>
          {/* Affichage Tableau */}
          {viewType === VIEW_TYPES.TABLE && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden border border-gray-200 dark:border-gray-700 print:shadow-none print:border-none">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 dark:bg-gray-700 print:bg-gray-100">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider print:text-black">
                        Livre
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider print:text-black">
                        Auteur
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider print:text-black">
                        Type
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider print:text-black">
                        Prix
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider print:text-black">
                        Stock
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider print:text-black">
                        Statut
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider print:text-black print:hidden">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                    {books.map((book) => (
                      <tr key={book.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors print:hover:bg-white">
                        <td className="px-4 py-4">
                          <div className="min-w-[200px] cursor-pointer print:cursor-default" onClick={() => handleViewDetails(book)}>
                            <div className="text-sm font-medium text-gray-900 dark:text-white line-clamp-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors print:text-black print:hover:text-black">
                              {book.title}
                            </div>
                            {book.subtitle && (
                              <div className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1 print:text-gray-600">
                                {book.subtitle}
                              </div>
                            )}
                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 print:text-gray-600">
                              ISBN: {book.isbn}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-sm text-gray-900 dark:text-white print:text-black">
                            {book.author?.full_name || 'Auteur inconnu'}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <span className="inline-flex items-center px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 print:bg-blue-100 print:text-blue-800">
                            {book.book_type === 'ebook' ? 'E-book' : 'Physique'}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-900 dark:text-white print:text-black">
                          {book.price ? `${parseFloat(book.price).toFixed(2)} €` : 'Gratuit'}
                          {book.original_price && (
                            <div className="text-xs text-gray-500 line-through print:text-gray-600">
                              {parseFloat(book.original_price).toFixed(2)} €
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-col gap-1">
                            {book.book_type === 'physical' ? (
                              <>
                                <div className="text-sm text-gray-900 dark:text-white print:text-black">
                                  <span className={book.copies_available <= book.min_stock_alert ? 'text-yellow-600 dark:text-yellow-400 font-medium print:text-yellow-600' : ''}>
                                    {book.copies_available || 0}/{book.copies_total || 0}
                                  </span>
                                </div>
                                <StockIndicator book={book} />
                              </>
                            ) : (
                              <span className="text-gray-400 text-sm print:text-gray-600">N/A</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <span className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-full ${
                            book.status === 'available' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 print:bg-green-100 print:text-green-800' :
                            book.status === 'out_of_stock' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 print:bg-red-100 print:text-red-800' :
                            book.status === 'coming_soon' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300 print:bg-yellow-100 print:text-yellow-800' :
                            'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300 print:bg-gray-100 print:text-gray-800'
                          }`}>
                            {book.status_display || 'Statut inconnu'}
                          </span>
                        </td>
                        <td className="px-4 py-4 print:hidden">
                          <div className="flex flex-col sm:flex-row gap-2">
                            <button
                              onClick={() => handleViewDetails(book)}
                              className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 text-sm flex items-center gap-1"
                              title="Voir les détails"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                              Détails
                            </button>
                            {isLibrarianOrAdmin && (
                              <>
                                {book.book_type === 'physical' && (
                                  <button
                                    onClick={() => handleManageStock(book)}
                                    className="text-purple-600 hover:text-purple-900 dark:text-purple-400 dark:hover:text-purple-300 text-sm flex items-center gap-1"
                                    title="Gérer le stock"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                                    </svg>
                                    Stock
                                  </button>
                                )}
                                <button
                                  onClick={() => handleEditBook(book)}
                                  className="text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300 text-sm flex items-center gap-1"
                                  title="Modifier"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                  </svg>
                                  Modifier
                                </button>
                                <button
                                  onClick={() => handleDeleteBook(book.id, book.title)}
                                  className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 text-sm flex items-center gap-1"
                                  title="Supprimer"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                  Supprimer
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Affichage Cartes */}
          {viewType === VIEW_TYPES.CARD && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 print:grid-cols-1">
              {books.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          )}
          
          {renderPagination}
        </>
      ) : (
        !showCreateForm && (
          <div className="text-center py-12 print:hidden">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 border border-gray-200 dark:border-gray-700">
              <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                Aucun livre trouvé
              </h3>
              <p className="text-gray-500 dark:text-gray-400 mb-4">
                {searchTerm || filterType !== 'all' || filterStatus !== 'all' 
                  ? 'Aucun livre ne correspond à vos critères de recherche.' 
                  : 'Aucun livre n\'est enregistré dans le catalogue.'}
              </p>
              {(searchTerm || filterType !== 'all' || filterStatus !== 'all') && (
                <button
                  onClick={handleResetFilters}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition-colors"
                >
                  Réinitialiser les filtres
                </button>
              )}
              {isLibrarianOrAdmin && !searchTerm && filterType === 'all' && filterStatus === 'all' && (
                <button
                  onClick={handleCreateBook}
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg transition-colors flex items-center gap-2 mx-auto mt-4"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  Créer votre premier livre
                </button>
              )}
            </div>
          </div>
        )
      )}

      {/* Styles d'impression */}
      <style jsx>{`
        @media print {
          .print\\:hidden {
            display: none !important;
          }
          .print\\:bg-white {
            background: white !important;
          }
          .print\\:p-0 {
            padding: 0 !important;
          }
          .print\\:text-black {
            color: black !important;
          }
          .print\\:text-gray-600 {
            color: #6b7280 !important;
          }
          .print\\:shadow-none {
            box-shadow: none !important;
          }
          .print\\:border-none {
            border: none !important;
          }
          .print\\:bg-gray-100 {
            background: #f3f4f6 !important;
          }
          .print\\:bg-blue-100 {
            background: #dbeafe !important;
          }
          .print\\:text-blue-800 {
            color: #1e40af !important;
          }
          .print\\:bg-green-100 {
            background: #dcfce7 !important;
          }
          .print\\:text-green-800 {
            color: #166534 !important;
          }
          .print\\:bg-red-100 {
            background: #fee2e2 !important;
          }
          .print\\:text-red-800 {
            color: #991b1b !important;
          }
          .print\\:bg-yellow-100 {
            background: #fef3c7 !important;
          }
          .print\\:text-yellow-800 {
            color: #92400e !important;
          }
          .print\\:grid-cols-1 {
            grid-template-columns: 1fr !important;
          }
          .print\\:hover\\:bg-white:hover {
            background: white !important;
          }
          .print\\:hover\\:text-black:hover {
            color: black !important;
          }
          .print\\:cursor-default {
            cursor: default !important;
          }
        }
      `}</style>
    </div>
  );
}