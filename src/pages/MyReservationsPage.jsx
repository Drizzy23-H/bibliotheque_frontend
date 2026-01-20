// src/pages/MyReservationsPage.jsx
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuthContext } from '../contexts/AuthContext';
import { CIRCULATION_API_URL, PAYMENTS_API_URL, apiGet, apiPost } from '../services/api';
import { toast } from 'react-toastify';

export default function MyReservationsPage() {
  const [activeTab, setActiveTab] = useState('reservations');
  const [reservations, setReservations] = useState([]);
  const [loans, setLoans] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [stats, setStats] = useState({});
  const [selectedItem, setSelectedItem] = useState(null);
  const { user } = useAuthContext();

  // 🔄 Fonction centralisée de rafraîchissement - CORRECTION COMPLÈTE
  const refreshData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const [reservationsData, loansData, statsData, purchasesData] = await Promise.all([
        apiGet(`${CIRCULATION_API_URL}/reservations/`),
        apiGet(`${CIRCULATION_API_URL}/loans/`),
        apiGet(`${CIRCULATION_API_URL}/loans/user_stats/`),
        apiGet(`${PAYMENTS_API_URL}/purchases/`)
      ]);

      // CORRECTION : Gérer la pagination et filtrer par utilisateur
      const reservationsArray = Array.isArray(reservationsData) 
        ? reservationsData 
        : (reservationsData.results || []);
      
      const loansArray = Array.isArray(loansData) 
        ? loansData 
        : (loansData.results || []);

      const purchasesArray = Array.isArray(purchasesData)
        ? purchasesData
        : (purchasesData.results || []);

      // CORRECTION : Filtrer par utilisateur connecté avec comparaison robuste
      const userReservations = reservationsArray.filter(res => {
        // Gérer différentes structures de données
        const userId = res.user?.id || res.user;
        return String(userId) === String(user?.id);
      });
      
      const userLoans = loansArray.filter(loan => {
        const userId = loan.user?.id || loan.user;
        return String(userId) === String(user?.id);
      });

      const userPurchases = purchasesArray.filter(purchase => {
        const userId = purchase.user?.id || purchase.user;
        return String(userId) === String(user?.id);
      });

      console.log('Données chargées:', {
        reservationsTotal: reservationsArray.length,
        reservationsFiltrees: userReservations.length,
        loansTotal: loansArray.length,
        loansFiltres: userLoans.length,
        userId: user?.id
      });

      setReservations(userReservations);
      setLoans(userLoans);
      setStats(statsData || {});
      setPurchases(userPurchases);
    } catch (err) {
      console.error('Erreur lors du chargement des données:', err);
      setError(err.message || 'Impossible de charger les données');
      toast.error('Erreur lors du chargement des données');
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  // 📥 Chargement initial
  useEffect(() => {
    if (user?.id) {
      refreshData();
    }
  }, [activeTab, refreshData, user?.id]);

  // 🚫 Annulation de réservation
  const handleCancelReservation = async (reservationId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir annuler cette réservation ?')) return;

    try {
      await apiPost(`${CIRCULATION_API_URL}/reservations/${reservationId}/cancel/`, {});
      toast.success('Réservation annulée avec succès !');
      refreshData();
    } catch (err) {
      console.error('Erreur:', err);
      toast.error(err.message || 'Erreur lors de l\'annulation');
    }
  };

  // 📤 Retour de livre
  const handleReturnBook = async (loanId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir marquer ce livre comme retourné ?')) return;

    try {
      await apiPost(`${CIRCULATION_API_URL}/loans/${loanId}/return_book/`, {});
      toast.success('Livre retourné avec succès !');
      refreshData();
    } catch (err) {
      console.error('Erreur:', err);
      toast.error(err.message || 'Erreur lors du retour');
    }
  };

  // 📥 Téléchargement d'ebook
  const handleDownloadEbook = async (purchaseId) => {
    try {
      const response = await apiGet(`${PAYMENTS_API_URL}/purchases/${purchaseId}/download/`);
      
      if (response?.download_url) {
        window.open(response.download_url, '_blank');
        toast.info('Téléchargement démarré !');
      } else {
        throw new Error("URL de téléchargement non trouvée.");
      }
    } catch (err) {
      console.error("Erreur lors du téléchargement:", err);
      toast.error(err.message || "Échec du téléchargement. Veuillez réessayer.");
    }
  };

  // 🔍 Recherche côté client
  const filteredReservations = useMemo(() => {
    if (!searchTerm) return reservations;
    const term = searchTerm.toLowerCase();
    return reservations.filter(res =>
      (res.book?.title || res.book_title || '').toLowerCase().includes(term) ||
      (res.book?.author_name || res.author_name || '').toLowerCase().includes(term) ||
      (res.status || '').toLowerCase().includes(term)
    );
  }, [reservations, searchTerm]);

  const filteredLoans = useMemo(() => {
    if (!searchTerm) return loans;
    const term = searchTerm.toLowerCase();
    return loans.filter(loan =>
      (loan.book?.title || loan.book_title || '').toLowerCase().includes(term) ||
      (loan.book?.author_name || loan.author_name || '').toLowerCase().includes(term) ||
      (loan.status || '').toLowerCase().includes(term)
    );
  }, [loans, searchTerm]);

  // 🧠 Map pour accéder rapidement aux achats
  const purchaseMap = useMemo(() => {
    const map = new Map();
    purchases.forEach(purchase => {
      if (purchase.book?.id) {
        map.set(purchase.book.id, purchase);
      }
    });
    return map;
  }, [purchases]);

  // 📅 Formatage de date
  const formatDate = useCallback((dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }, []);

  // ⏳ Calcul des jours restants
  const getDaysRemaining = useCallback((dueDate) => {
    if (!dueDate) return null;
    const today = new Date();
    const due = new Date(dueDate);
    const diffTime = due - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  }, []);

  // ℹ️ Affichage des détails
  const showDetails = (item, type) => {
    const bookId = item.book?.id;
    const relatedPurchase = bookId ? purchaseMap.get(bookId) : null;
    setSelectedItem({ ...item, type, purchase: relatedPurchase });
  };

  const closeDetails = () => {
    setSelectedItem(null);
  };

  // 🧮 Calculs pour les stats locales
  const activeReservations = useMemo(() => filteredReservations.filter(r => r.is_active), [filteredReservations]);
  const activeLoans = useMemo(() => filteredLoans.filter(l => !l.returned_date), [filteredLoans]);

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
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-6 flex flex-col items-center justify-center">
        <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 text-red-700 dark:text-red-300 px-4 py-3 rounded mb-4">
          <p>{error}</p>
        </div>
        <button
          onClick={refreshData}
          className="bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg transition-colors"
        >
          Réessayer
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-6">
      {/* Modal de détails */}
      {selectedItem && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-800 dark:text-white">
                  Détails {selectedItem.type === 'loan' ? "d'emprunt" : "de réservation"}
                </h2>
                <button
                  onClick={closeDetails}
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <DetailsContent 
                item={selectedItem} 
                formatDate={formatDate} 
                getDaysRemaining={getDaysRemaining} 
                onDownloadEbook={handleDownloadEbook}
              />
            </div>
          </div>
        </div>
      )}

      {/* En-tête */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-white mb-4 md:mb-0">
          Mes Réservations et Emprunts
        </h1>

        <div className="flex flex-col md:flex-row gap-2">
          <div className="relative">
            <input
              type="text"
              placeholder="Rechercher..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="p-2 pl-10 border border-gray-300 rounded-lg dark:bg-gray-800 dark:border-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 w-full md:w-64"
            />
            <svg className="absolute left-3 top-3 h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          <button
            onClick={refreshData}
            className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center"
            title="Actualiser"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </div>

      {/* Debug info - à retirer en production */}
      {process.env.NODE_ENV === 'development' && (
        <div className="mb-4 p-3 bg-yellow-50 dark:bg-yellow-900/30 rounded-lg">
          <p className="text-sm text-yellow-800 dark:text-yellow-200">
            Debug: {reservations.length} réservations, {loans.length} emprunts, User ID: {user?.id}
          </p>
        </div>
      )}

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow text-center">
          <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-1">Réservations actives</h3>
          <p className="text-2xl font-bold text-blue-600">{activeReservations.length}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow text-center">
          <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-1">Emprunts en cours</h3>
          <p className="text-2xl font-bold text-green-600">{activeLoans.length}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow text-center">
          <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-1">Historique total</h3>
          <p className="text-2xl font-bold text-purple-600">{reservations.length + loans.length}</p>
        </div>
      </div>

      {/* Onglets */}
      <div className="mb-6 border-b border-gray-200 dark:border-gray-700">
        <nav className="flex space-x-8">
          <button
            onClick={() => setActiveTab('reservations')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'reservations'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            Réservations ({reservations.length})
          </button>
          <button
            onClick={() => setActiveTab('loans')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'loans'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            Mes Emprunts ({loans.length})
          </button>
        </nav>
      </div>

      {/* Résultats de recherche */}
      {searchTerm && (
        <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
          <p className="text-sm text-blue-800 dark:text-blue-200">
            {activeTab === 'reservations'
              ? `${filteredReservations.length} résultat${filteredReservations.length !== 1 ? 's' : ''} pour "${searchTerm}"`
              : `${filteredLoans.length} résultat${filteredLoans.length !== 1 ? 's' : ''} pour "${searchTerm}"`
            }
          </p>
        </div>
      )}

      {/* Contenu dynamique */}
      {activeTab === 'reservations' ? (
        <ReservationsContent
          reservations={filteredReservations}
          onCancelReservation={handleCancelReservation}
          formatDate={formatDate}
          onShowDetails={showDetails}
          onDownloadEbook={handleDownloadEbook}
          purchaseMap={purchaseMap}
        />
      ) : (
        <LoansContent
          loans={filteredLoans}
          onReturnBook={handleReturnBook}
          formatDate={formatDate}
          getDaysRemaining={getDaysRemaining}
          onShowDetails={showDetails}
          onDownloadEbook={handleDownloadEbook}
          purchaseMap={purchaseMap}
        />
      )}
    </div>
  );
}

// Composant pour le contenu des réservations
function ReservationsContent({ reservations, onCancelReservation, formatDate, onShowDetails, onDownloadEbook, purchaseMap }) {
  const activeReservations = useMemo(() => reservations.filter(r => r.is_active), [reservations]);
  const cancelledReservations = useMemo(() => reservations.filter(r => !r.is_active), [reservations]);

  if (reservations.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8">
          <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Aucune réservation</h3>
          <p className="text-gray-500 dark:text-gray-400 mb-4">Vous n'avez aucune réservation.</p>
          <a href="/catalog" className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
            Explorer le catalogue
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {activeReservations.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-4">Réservations actives ({activeReservations.length})</h2>
          <div className="grid gap-4">
            {activeReservations.map((reservation) => (
              <ReservationCard
                key={reservation.id}
                reservation={reservation}
                onCancel={onCancelReservation}
                formatDate={formatDate}
                onShowDetails={onShowDetails}
                onDownloadEbook={onDownloadEbook}
                purchaseMap={purchaseMap}
              />
            ))}
          </div>
        </div>
      )}

      {cancelledReservations.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-4">Réservations terminées ({cancelledReservations.length})</h2>
          <div className="grid gap-4">
            {cancelledReservations.map((reservation) => (
              <ReservationCard
                key={reservation.id}
                reservation={reservation}
                formatDate={formatDate}
                onShowDetails={onShowDetails}
                onDownloadEbook={onDownloadEbook}
                purchaseMap={purchaseMap}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Composant pour le contenu des emprunts
function LoansContent({ loans, onReturnBook, formatDate, getDaysRemaining, onShowDetails, onDownloadEbook, purchaseMap }) {
  const activeLoans = useMemo(() => loans.filter(l => !l.returned_date), [loans]);
  const returnedLoans = useMemo(() => loans.filter(l => l.returned_date), [loans]);

  if (loans.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8">
          <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Aucun emprunt</h3>
          <p className="text-gray-500 dark:text-gray-400 mb-4">Vous n'avez aucun emprunt en cours.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {activeLoans.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-4">Emprunts en cours ({activeLoans.length})</h2>
          <div className="grid gap-4">
            {activeLoans.map((loan) => (
              <LoanCard
                key={loan.id}
                loan={loan}
                onReturn={onReturnBook}
                formatDate={formatDate}
                getDaysRemaining={getDaysRemaining}
                onShowDetails={onShowDetails}
                onDownloadEbook={onDownloadEbook}
                purchaseMap={purchaseMap}
              />
            ))}
          </div>
        </div>
      )}

      {returnedLoans.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-4">Emprunts retournés ({returnedLoans.length})</h2>
          <div className="grid gap-4">
            {returnedLoans.map((loan) => (
              <LoanCard
                key={loan.id}
                loan={loan}
                formatDate={formatDate}
                getDaysRemaining={getDaysRemaining}  
                onShowDetails={onShowDetails}
                onDownloadEbook={onDownloadEbook}
                purchaseMap={purchaseMap}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Carte de réservation
function ReservationCard({ reservation, onCancel, formatDate, onShowDetails, onDownloadEbook, purchaseMap }) {
  const book = reservation.book || {};
  const bookId = book.id;
  const relatedPurchase = bookId ? purchaseMap.get(bookId) : null;
  const isEbook = book.book_type === 'ebook';
  const isPurchased = Boolean(relatedPurchase);
  const canDownload = isEbook && isPurchased && relatedPurchase?.can_download;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <h3 className="text-xl font-semibold text-gray-800 dark:text-white">{book.title || 'Titre inconnu'}</h3>
          <p className="text-gray-600 dark:text-gray-400">par {book.author_name || 'Auteur inconnu'}</p>
          {book.price !== undefined && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Prix: <span className="font-medium">{new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF' }).format(book.price)}</span>
            </p>
          )}
        </div>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
          reservation.is_active
            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
            : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
        }`}>
          {reservation.is_active ? 'Active' : 'Terminée'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400">Date de réservation</p>
          <p className="text-gray-800 dark:text-gray-200">{formatDate(reservation.reserved_at)}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400">Statut</p>
          <p className="text-gray-800 dark:text-gray-200">{reservation.is_active ? 'En attente' : 'Terminée'}</p>
        </div>
        {isEbook && (
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Statut d'achat</p>
            <p className={`text-sm font-medium ${isPurchased ? 'text-green-600 dark:text-green-400' : 'text-yellow-600 dark:text-yellow-400'}`}>
              {isPurchased ? 'Acheté' : 'Non acheté'}
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => onShowDetails(reservation, 'reservation')}
          className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
        >
          Voir détails
        </button>
        {reservation.is_active && onCancel && (
          <button
            onClick={() => onCancel(reservation.id)}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            Annuler
          </button>
        )}
        {canDownload && (
          <button
            onClick={() => onDownloadEbook(relatedPurchase.id)}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Télécharger
          </button>
        )}
        {isEbook && isPurchased && !canDownload && relatedPurchase?.status === 'paid' && (
           <span className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg text-sm">
            Téléchargements épuisés
          </span>
        )}
      </div>
    </div>
  );
}

// Carte d'emprunt
function LoanCard({ loan, onReturn, formatDate, getDaysRemaining, onShowDetails, onDownloadEbook, purchaseMap }) {
  const book = loan.book || {};
  const bookId = book.id;
  const relatedPurchase = bookId ? purchaseMap.get(bookId) : null;
  const isEbook = book.book_type === 'ebook';
  const isPurchased = Boolean(relatedPurchase);
  const canDownload = isEbook && isPurchased && relatedPurchase?.can_download;

  const daysRemaining = getDaysRemaining(loan.due_date);
  const isOverdue = loan.is_overdue;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <h3 className="text-xl font-semibold text-gray-800 dark:text-white">{book.title || 'Titre inconnu'}</h3>
          <p className="text-gray-600 dark:text-gray-400">par {book.author_name || 'Auteur inconnu'}</p>
          {book.price !== undefined && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Prix: <span className="font-medium">{new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF' }).format(book.price)}</span>
            </p>
          )}
        </div>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
          loan.returned_date
            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
            : isOverdue
            ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
            : 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300'
        }`}>
          {loan.returned_date ? 'Retourné' : isOverdue ? 'En retard' : 'En cours'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400">Date d'emprunt</p>
          <p className="text-gray-800 dark:text-gray-200">{formatDate(loan.start_date)}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400">Date de retour prévue</p>
          <p className="text-gray-800 dark:text-gray-200">
            {formatDate(loan.due_date)}
            {daysRemaining !== null && !loan.returned_date && (
              <span className={`ml-2 text-sm ${
                isOverdue ? 'text-red-600' : daysRemaining <= 3 ? 'text-yellow-600' : 'text-green-600'
              }`}>
                ({isOverdue ? `+${Math.abs(daysRemaining)} jours de retard` : `${daysRemaining} jours restants`})
              </span>
            )}
          </p>
        </div>
        {isEbook && (
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Statut d'achat</p>
            <p className={`text-sm font-medium ${isPurchased ? 'text-green-600 dark:text-green-400' : 'text-yellow-600 dark:text-yellow-400'}`}>
              {isPurchased ? 'Acheté' : 'Non acheté'}
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => onShowDetails(loan, 'loan')}
          className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
        >
          Voir détails
        </button>
        {!loan.returned_date && onReturn && (
          <button
            onClick={() => onReturn(loan.id)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Retourner
          </button>
        )}
        {canDownload && (
          <button
            onClick={() => onDownloadEbook(relatedPurchase.id)}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Télécharger
          </button>
        )}
        {isEbook && isPurchased && !canDownload && relatedPurchase?.status === 'paid' && (
           <span className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg text-sm">
            Téléchargements épuisés
          </span>
        )}
      </div>
    </div>
  );
}

// Composant pour le contenu des détails
function DetailsContent({ item, formatDate, getDaysRemaining, onDownloadEbook }) {
  const isLoan = item.type === 'loan';
  const book = item.book || {};
  const user = item.user || {};
  const relatedPurchase = item.purchase;
  const isEbook = book.book_type === 'ebook';
  const isPurchased = Boolean(relatedPurchase);
  const canDownload = isEbook && isPurchased && relatedPurchase?.can_download;

  return (
    <div className="space-y-4">
      <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-2">Informations du livre</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Titre</p>
            <p className="text-gray-800 dark:text-white">{book.title || 'N/A'}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Auteur</p>
            <p className="text-gray-800 dark:text-white">{book.author_name || 'N/A'}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">ISBN</p>
            <p className="text-gray-800 dark:text-white">{book.isbn || 'N/A'}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Disponibilité</p>
            <p className="text-gray-800 dark:text-white">{book.is_available ? 'Disponible' : 'Indisponible'}</p>
          </div>
          {book.price !== undefined && (
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Prix</p>
              <p className="text-gray-800 dark:text-white">{new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF' }).format(book.price)}</p>
            </div>
          )}
        </div>
      </div>

      <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-2">Informations utilisateur</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Nom complet</p>
            <p className="text-gray-800 dark:text-white">{user.full_name || `${user.first_name} ${user.last_name}` || 'N/A'}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Email</p>
            <p className="text-gray-800 dark:text-white">{user.email || 'N/A'}</p>
          </div>
        </div>
      </div>

      {isEbook && relatedPurchase && (
        <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-2">Informations d'achat</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Date d'achat</p>
              <p className="text-gray-800 dark:text-white">{formatDate(relatedPurchase.purchase_date)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Montant payé</p>
              <p className="text-gray-800 dark:text-white">{new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF' }).format(relatedPurchase.amount)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Statut de l'achat</p>
              <p className="text-gray-800 dark:text-white">{relatedPurchase.status_display || relatedPurchase.status}</p>
            </div>
            {relatedPurchase.status === 'paid' && (
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Téléchargements restants</p>
                <p className="text-gray-800 dark:text-white">{5 - (relatedPurchase.download_count || 0)} / 5</p>
              </div>
            )}
          </div>
          {canDownload && (
            <div className="mt-4">
              <button
                onClick={() => onDownloadEbook(relatedPurchase.id)}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Télécharger l'E-book
              </button>
            </div>
          )}
          {!canDownload && relatedPurchase.status === 'paid' && (
            <div className="mt-4">
              <span className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg text-sm">
                Limite de téléchargements atteinte
              </span>
            </div>
          )}
        </div>
      )}

      <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-2">
          {isLoan ? 'Détails de l\'emprunt' : 'Détails de la réservation'}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {isLoan ? (
            <>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Date d'emprunt</p>
                <p className="text-gray-800 dark:text-white">{formatDate(item.start_date)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Date de retour prévue</p>
                <p className="text-gray-800 dark:text-white">{formatDate(item.due_date)}</p>
              </div>
              {item.returned_date && (
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Date de retour effectif</p>
                  <p className="text-gray-800 dark:text-white">{formatDate(item.returned_date)}</p>
                </div>
              )}
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Pénalité</p>
                <p className="text-gray-800 dark:text-white">{item.penalty || '0.00'} €</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Statut</p>
                <p className="text-gray-800 dark:text-white">
                  {item.returned_date ? 'Retourné' : item.is_overdue ? 'En retard' : 'Actif'}
                </p>
              </div>
            </>
          ) : (
            <>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Date de réservation</p>
                <p className="text-gray-800 dark:text-white">{formatDate(item.reserved_at)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Statut</p>
                <p className="text-gray-800 dark:text-white">{item.is_active ? 'Active' : 'Annulée/Terminée'}</p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}