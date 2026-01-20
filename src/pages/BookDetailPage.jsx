// src/pages/BookDetailPage.jsx
import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuthContext } from '../contexts/AuthContext';
import { CATALOG_API_URL, CIRCULATION_API_URL, apiGet, apiPost } from '../services/api';
import PaymentModal from '../components/PaymentModal';

export default function BookDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [book, setBook] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [operationType, setOperationType] = useState('reservation');
  const [activeTab, setActiveTab] = useState('details');
  const [stockHistory, setStockHistory] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const { isAuthenticated, user } = useAuthContext();

  // 🔄 Récupérer les détails du livre
  const fetchBookDetails = useCallback(async () => {
    if (!id) return;

    try {
      setIsLoading(true);
      setError(null);
      const bookData = await apiGet(`${CATALOG_API_URL}/books/${id}/`);
      setBook(bookData);
    } catch (err) {
      console.error('Erreur lors du chargement des détails du livre:', err);
      setError(err.message || 'Impossible de charger les détails du livre');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  // 📊 Récupérer l'historique du stock
  const fetchStockHistory = useCallback(async () => {
    if (!id || !isAuthenticated) return;
    
    try {
      setIsLoadingHistory(true);
      const historyData = await apiGet(`${CATALOG_API_URL}/books/stock-history/?book_id=${id}`);
      setStockHistory(historyData.history || []);
    } catch (err) {
      console.error('Erreur lors du chargement de l\'historique:', err);
      setStockHistory([]);
    } finally {
      setIsLoadingHistory(false);
    }
  }, [id, isAuthenticated]);

  useEffect(() => {
    fetchBookDetails();
  }, [fetchBookDetails]);

  // Charger l'historique quand l'onglet est activé
  useEffect(() => {
    if (activeTab === 'history' && isAuthenticated) {
      fetchStockHistory();
    }
  }, [activeTab, isAuthenticated, fetchStockHistory]);

  // 💳 Gestion de la réservation/emprunt
  const handleOperationClick = useCallback((type) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/book/${id}` } });
      return;
    }
    setOperationType(type);
    setShowPaymentModal(true);
  }, [isAuthenticated, navigate, id]);

  const handlePaymentSuccess = useCallback(() => {
    fetchBookDetails();
    setShowPaymentModal(false);
  }, [fetchBookDetails]);

  // 🛠️ Actions administrateur
  const handleEditBook = useCallback(() => {
    navigate('/book-management');
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('openEditBookModal', { detail: book }));
    }, 100);
  }, [navigate, book]);

  const handleDeleteBook = useCallback(async () => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce livre ? Cette action est irréversible.')) {
      try {
        await apiPost(`${CATALOG_API_URL}/books/${id}/delete/`, {});
        navigate('/book-management');
      } catch (err) {
        alert('Erreur lors de la suppression du livre');
      }
    }
  }, [navigate, id]);

  // 📈 Mise à jour du stock
  const handleUpdateStock = useCallback(async (quantity, status, notes = '') => {
    if (!book || !isAuthenticated) return;

    try {
      const response = await apiPost(`${CATALOG_API_URL}/books/${id}/update-stock/`, {
        quantity,
        status: status || undefined,
        notes
      });
      
      alert(response.message || 'Stock mis à jour avec succès');
      fetchBookDetails(); // Recharger les données
      if (activeTab === 'history') {
        fetchStockHistory(); // Recharger l'historique
      }
    } catch (err) {
      alert('Erreur lors de la mise à jour du stock: ' + (err.message || 'Erreur inconnue'));
    }
  }, [book, id, isAuthenticated, fetchBookDetails, fetchStockHistory, activeTab]);

  // 📅 Formatage de date
  const formatDate = useCallback((dateString) => {
    if (!dateString) return 'Non spécifiée';
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }, []);

  const formatDateTime = useCallback((dateString) => {
    if (!dateString) return 'Non spécifiée';
    return new Date(dateString).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }, []);

  // 🎨 UI: Loading
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-6 flex justify-center items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  // 🎨 UI: Erreur
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-6 flex justify-center items-center">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md max-w-md w-full text-center">
          <div className="mx-auto w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Erreur de chargement</h3>
          <p className="text-gray-500 dark:text-gray-400 mb-4">{error}</p>
          <Link 
            to="/catalog" 
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Retour au catalogue
          </Link>
        </div>
      </div>
    );
  }

  // 🎨 UI: Livre non trouvé
  if (!book) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-6 flex justify-center items-center">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-md max-w-md w-full text-center">
          <div className="mx-auto w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Livre non trouvé</h3>
          <p className="text-gray-500 dark:text-gray-400 mb-4">Le livre que vous recherchez n'existe pas ou a été supprimé.</p>
          <Link 
            to="/catalog" 
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Retour au catalogue
          </Link>
        </div>
      </div>
    );
  }

  // Vérifier les rôles
  const isAdminOrLibrarian = user?.role === 'admin' || user?.role === 'librarian';
  const isReader = user?.role === 'reader';

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-6">
      {/* Navigation */}
      <div className="mb-6">
        <Link
          to="/catalog"
          className="inline-flex items-center text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 transition-colors group"
        >
          <svg className="w-5 h-5 mr-2 transform group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Retour au catalogue
        </Link>
      </div>

      {/* Carte principale */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 md:p-8 border border-gray-200 dark:border-gray-700">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Image de couverture */}
          <div className="lg:col-span-1 flex justify-center">
            <div className="w-48 h-64 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 rounded-xl shadow-md flex items-center justify-center p-4 border border-gray-200 dark:border-gray-600">
              {book.cover_image ? (
                <img 
                  src={book.cover_image} 
                  alt={`Couverture de ${book.title}`}
                  className="w-full h-full object-cover rounded-lg"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
                  }}
                />
              ) : (
                <div className="text-center flex flex-col items-center justify-center">
                  <svg className="w-16 h-16 text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Aucune image</p>
                </div>
              )}
            </div>
          </div>

          {/* Détails du livre */}
          <div className="lg:col-span-3">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-4">
              <div>
                <h1 className="text-3xl md:text-4xl font-bold text-gray-800 dark:text-white mb-2">
                  {book.title}
                </h1>
                {book.subtitle && (
                  <p className="text-xl text-gray-600 dark:text-gray-400 mb-4 italic">
                    {book.subtitle}
                  </p>
                )}
              </div>
              
              {/* Boutons d'administration pour les admins/bibliothécaires */}
              {isAdminOrLibrarian && (
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleEditBook}
                    className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium text-sm"
                  >
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    Modifier
                  </button>
                  <button
                    onClick={handleDeleteBook}
                    className="inline-flex items-center px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors font-medium text-sm"
                  >
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Supprimer
                  </button>
                </div>
              )}
            </div>

            {/* Statut visuel */}
            <div className="mb-6 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  book.status === 'available' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                  book.status === 'out_of_stock' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                  book.status === 'coming_soon' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                  'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                }`}>
                  {book.status_display || 'Statut inconnu'}
                </span>
                {book.is_featured && (
                  <span className="px-3 py-1 bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200 rounded-full text-sm font-medium">
                    En vedette
                  </span>
                )}
                <span className="px-3 py-1 bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200 rounded-full text-sm font-medium">
                  {book.book_type === 'physical' ? 'Physique' : 'eBook'}
                </span>
              </div>
            </div>

            {/* Navigation par onglets */}
            <div className="mb-6 border-b border-gray-200 dark:border-gray-700">
              <nav className="flex space-x-8">
                <button
                  onClick={() => setActiveTab('details')}
                  className={`py-2 px-1 border-b-2 font-medium text-sm ${
                    activeTab === 'details'
                      ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                  }`}
                >
                  Détails
                </button>
                {isAdminOrLibrarian && (
                  <button
                    onClick={() => setActiveTab('history')}
                    className={`py-2 px-1 border-b-2 font-medium text-sm ${
                      activeTab === 'history'
                        ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                        : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                    }`}
                  >
                    Historique du stock
                  </button>
                )}
              </nav>
            </div>

            {/* Contenu des onglets */}
            {activeTab === 'details' && (
              <>
                {/* Métadonnées */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <svg className="h-5 w-5 text-gray-500 dark:text-gray-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Auteur</p>
                        <p className="text-gray-800 dark:text-white">
                          {book.author?.full_name || `${book.author?.first_name || ''} ${book.author?.last_name || ''}`.trim() || 'Auteur inconnu'}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-start gap-3">
                      <svg className="h-5 w-5 text-gray-500 dark:text-gray-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                      </svg>
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Catégorie</p>
                        <p className="text-gray-800 dark:text-white">
                          {book.category?.name || 'Non catégorisé'}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-start gap-3">
                      <svg className="h-5 w-5 text-gray-500 dark:text-gray-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Publication</p>
                        <p className="text-gray-800 dark:text-white">{formatDate(book.published_date)}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <svg className="h-5 w-5 text-gray-500 dark:text-gray-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">ISBN</p>
                        <p className="text-gray-800 dark:text-white">{book.isbn || 'Non disponible'}</p>
                      </div>
                    </div>
                    
                    {book.book_type === 'physical' && (
                      <div className="flex items-start gap-3">
                        <svg className="h-5 w-5 text-gray-500 dark:text-gray-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                        </svg>
                        <div>
                          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Stock</p>
                          <p className="text-gray-800 dark:text-white">
                            <span className={book.copies_available > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}>
                              {book.copies_available} disponible{book.copies_available !== 1 ? 's' : ''}
                            </span> sur {book.copies_total} au total
                          </p>
                          {book.copies_available <= book.min_stock_alert && book.copies_available > 0 && (
                            <p className="text-sm text-yellow-600 dark:text-yellow-400 mt-1">
                              ⚠️ Stock bas (alerte à {book.min_stock_alert})
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="flex items-start gap-3">
                      <svg className="h-5 w-5 text-gray-500 dark:text-gray-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905a3.61 3.61 0 01-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                      </svg>
                      <div>
                        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Popularité</p>
                        <p className="text-gray-800 dark:text-white">
                          {book.popularity} emprunt{book.popularity !== 1 ? 's' : ''} • {book.view_count} vue{book.view_count !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Description */}
                {book.description && (
                  <div className="mb-8">
                    <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-3 flex items-center gap-2">
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Description
                    </h2>
                    <div className="prose prose-gray dark:prose-invert max-w-none bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg border border-gray-200 dark:border-gray-600">
                      <p className="text-gray-600 dark:text-gray-400 leading-relaxed whitespace-pre-line">
                        {book.description}
                      </p>
                    </div>
                  </div>
                )}

                {/* Actions - Uniquement pour les lecteurs */}
                {isReader && (
                  <div className="flex flex-wrap gap-4 items-center">
                    {book.status === 'available' ? (
                      <>
                        {book.book_type === 'physical' ? (
                          // Pour les livres physiques disponibles
                          <>
                            <button
                              onClick={() => handleOperationClick('purchase')}
                              className="bg-green-600 hover:bg-green-700 text-white py-3 px-6 md:px-8 rounded-lg transition-all duration-200 transform hover:-translate-y-1 hover:shadow-lg flex items-center gap-2 min-w-[200px] justify-center font-medium"
                            >
                              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                              </svg>
                              Acheter ({new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF' }).format(book.price)})
                            </button>
                          </>
                        ) : (
                          // Pour les ebooks
                          <button
                            onClick={() => handleOperationClick('purchase')}
                            className="bg-green-600 hover:bg-green-700 text-white py-3 px-6 md:px-8 rounded-lg transition-all duration-200 transform hover:-translate-y-1 hover:shadow-lg flex items-center gap-2 min-w-[200px] justify-center font-medium"
                          >
                            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            Télécharger l'eBook ({new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF' }).format(book.price)})
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        {/* Livre non disponible */}
                        <button
                          disabled
                          className="bg-gray-400 text-white py-3 px-6 rounded-lg cursor-not-allowed flex items-center gap-2 min-w-[200px] justify-center font-medium"
                        >
                          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                          </svg>
                          {book.status_display}
                        </button>
                        
                        {book.status === 'out_of_stock' && (
                          <button
                            onClick={() => handleOperationClick('reservation')}
                            className="bg-yellow-600 hover:bg-yellow-700 text-white py-3 px-6 rounded-lg transition-all duration-200 transform hover:-translate-y-1 hover:shadow-lg flex items-center gap-2 min-w-[200px] justify-center font-medium"
                          >
                            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Réserver pour plus tard
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* Message pour les non-connectés */}
                {!isAuthenticated && book.status === 'available' && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-3">
                    Connectez-vous pour emprunter ou acheter ce livre
                  </p>
                )}
              </>
            )}

            {/* Onglet Historique du Stock */}
            {activeTab === 'history' && isAdminOrLibrarian && (
              <div className="space-y-6">
                {/* Actions rapides de gestion de stock */}
                <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                  <h3 className="text-lg font-semibold text-blue-800 dark:text-blue-200 mb-3">
                    Gestion rapide du stock
                  </h3>
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={() => handleUpdateStock(1, 'available', 'Réapprovisionnement rapide')}
                      className="inline-flex items-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors text-sm"
                    >
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                      +1 exemplaire
                    </button>
                    <button
                      onClick={() => handleUpdateStock(5, 'available', 'Réapprovisionnement')}
                      className="inline-flex items-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors text-sm"
                    >
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                      +5 exemplaires
                    </button>
                    <button
                      onClick={() => handleUpdateStock(0, 'out_of_stock', 'Marqué comme rupture')}
                      className="inline-flex items-center px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors text-sm"
                    >
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                      Rupture de stock
                    </button>
                  </div>
                </div>

                {/* Historique des mouvements */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">
                    Historique des mouvements de stock
                  </h3>
                  
                  {isLoadingHistory ? (
                    <div className="flex justify-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
                    </div>
                  ) : stockHistory.length > 0 ? (
                    <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg border border-gray-200 dark:border-gray-600 overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-600">
                          <thead className="bg-gray-100 dark:bg-gray-700">
                            <tr>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                Date
                              </th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                Action
                              </th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                Quantité
                              </th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                Stock
                              </th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                Statut
                              </th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                Effectué par
                              </th>
                            </tr>
                          </thead>
                          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {stockHistory.map((entry, index) => (
                              <tr key={entry.id || index} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                                  {formatDateTime(entry.created_at)}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                    entry.action_type === 'restock' 
                                      ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                      : entry.action_type === 'adjustment'
                                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                                      : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                                  }`}>
                                    {entry.action_type === 'restock' ? 'Réapprovisionnement' :
                                     entry.action_type === 'adjustment' ? 'Ajustement' :
                                     entry.action_type === 'correction' ? 'Correction' : 'Initial'}
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm font-medium">
                                  <span className={entry.quantity_change > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}>
                                    {entry.quantity_change > 0 ? '+' : ''}{entry.quantity_change}
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                                  {entry.previous_quantity} → {entry.new_quantity}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm">
                                  <div className="flex items-center gap-2">
                                    <span className={`px-2 py-1 rounded text-xs ${
                                      entry.previous_status === 'available' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                                      entry.previous_status === 'out_of_stock' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                                      'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                                    }`}>
                                      {entry.previous_status === 'available' ? 'Disponible' :
                                       entry.previous_status === 'out_of_stock' ? 'Rupture' : entry.previous_status}
                                    </span>
                                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                    </svg>
                                    <span className={`px-2 py-1 rounded text-xs ${
                                      entry.new_status === 'available' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                                      entry.new_status === 'out_of_stock' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                                      'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                                    }`}>
                                      {entry.new_status === 'available' ? 'Disponible' :
                                       entry.new_status === 'out_of_stock' ? 'Rupture' : entry.new_status}
                                    </span>
                                  </div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                                  {entry.created_by || 'Système'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 bg-gray-50 dark:bg-gray-700/30 rounded-lg border border-gray-200 dark:border-gray-600">
                      <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">Aucun historique</h3>
                      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        Aucun mouvement de stock n'a été enregistré pour ce livre.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Message pour les admins/bibliothécaires */}
            {isAdminOrLibrarian && activeTab === 'details' && (
              <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <div className="flex items-start gap-3">
                  <svg className="h-5 w-5 text-blue-500 dark:text-blue-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <p className="text-sm font-medium text-blue-800 dark:text-blue-200">Mode administrateur</p>
                    <p className="text-sm text-blue-700 dark:text-blue-300">
                      Vous voyez cette page en tant qu'administrateur. Utilisez l'onglet "Historique du stock" pour gérer les mouvements de stock.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal de paiement */}
      {showPaymentModal && book && (
        <PaymentModal
          book={book}
          operationType={operationType}
          onClose={() => setShowPaymentModal(false)}
          onSuccess={handlePaymentSuccess}
        />
      )}
    </div>
  );
}