// src/pages/LoansPage.jsx
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuthContext } from '../contexts/AuthContext';
import { CIRCULATION_API_URL, apiGet, apiPost } from '../services/api';
import { toast } from 'react-toastify';

export default function LoansPage() {
  const [activeTab, setActiveTab] = useState('loans');
  const [loans, setLoans] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [stats, setStats] = useState({});
  const [selectedItem, setSelectedItem] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const { user } = useAuthContext();

  // 🔄 Fonction centralisée de rafraîchissement
  const refreshData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const [loansData, reservationsData, statsData] = await Promise.all([
        apiGet(`${CIRCULATION_API_URL}/loans/`),
        apiGet(`${CIRCULATION_API_URL}/reservations/`),
        apiGet(`${CIRCULATION_API_URL}/loans/user_stats/`)
      ]);

      // CORRECTION : Gérer la pagination pour les emprunts
      const loansArray = Array.isArray(loansData) 
        ? loansData 
        : (loansData.results || []);
      
      // CORRECTION : Gérer la pagination pour les réservations
      const reservationsArray = Array.isArray(reservationsData)
        ? reservationsData
        : (reservationsData.results || []);

      setLoans(loansArray);
      setReservations(reservationsArray);
      setStats(statsData || {});
    } catch (err) {
      console.error('Erreur lors du chargement des données:', err);
      toast.error('Erreur lors du chargement des données');
      setError(err.message || 'Impossible de charger les données');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 📥 Chargement initial + rechargement à chaque changement d'onglet
  useEffect(() => {
    refreshData();
  }, [activeTab, refreshData]);

  // 📤 Retour de livre
  const handleReturnBook = useCallback(async (loanId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir marquer ce livre comme retourné ?')) return;

    try {
      await apiPost(`${CIRCULATION_API_URL}/loans/${loanId}/return_book/`, {});
      toast.success('Livre retourné avec succès !');
      refreshData();
    } catch (err) {
      console.error('Erreur:', err);
      toast.error(err.message || 'Erreur lors du retour');
    }
  }, [refreshData]);

  // 🔄 Convertir une réservation en emprunt
  const handleConvertToLoan = useCallback(async (reservationId) => {
    if (!window.confirm('Convertir cette réservation en emprunt ?')) return;

    try {
      await apiPost(`${CIRCULATION_API_URL}/reservations/${reservationId}/convert_to_loan/`, {});
      toast.success('Réservation convertie en emprunt avec succès !');
      refreshData();
    } catch (err) {
      console.error('Erreur:', err);
      toast.error(err.message || 'Erreur lors de la conversion');
    }
  }, [refreshData]);

  // 🚫 Annuler une réservation
  const handleCancelReservation = useCallback(async (reservationId) => {
    if (!window.confirm('Annuler cette réservation ?')) return;

    try {
      await apiPost(`${CIRCULATION_API_URL}/reservations/${reservationId}/cancel/`, {});
      toast.success('Réservation annulée avec succès !');
      refreshData();
    } catch (err) {
      console.error('Erreur:', err);
      toast.error(err.message || 'Erreur lors de l\'annulation');
    }
  }, [refreshData]);

  // 🎯 Fonction de tri
  const handleSort = useCallback((key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  }, []);

  // 🔍 Filtrage et tri des emprunts
  const filteredLoans = useMemo(() => {
    let result = loans.filter(loan => {
      switch (filter) {
        case 'active': return !loan.returned_date;
        case 'overdue': return loan.is_overdue && !loan.returned_date;
        case 'returned': return !!loan.returned_date;
        default: return true;
      }
    });

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(loan =>
        (loan.book_title || '').toLowerCase().includes(term) ||
        (loan.author_name || '').toLowerCase().includes(term) ||
        (loan.user_name || '').toLowerCase().includes(term) ||
        (loan.user?.first_name || '').toLowerCase().includes(term) ||
        (loan.user?.last_name || '').toLowerCase().includes(term) ||
        (loan.user?.email || '').toLowerCase().includes(term)
      );
    }

    if (sortConfig.key) {
      result.sort((a, b) => {
        let aValue, bValue;

        switch (sortConfig.key) {
          case 'book':
            aValue = a.book_title || '';
            bValue = b.book_title || '';
            break;
          case 'user':
            aValue = a.user_name || `${a.user?.first_name} ${a.user?.last_name}`.toLowerCase() || '';
            bValue = b.user_name || `${b.user?.first_name} ${b.user?.last_name}`.toLowerCase() || '';
            break;
          case 'start_date':
            aValue = new Date(a.start_date || 0);
            bValue = new Date(b.start_date || 0);
            break;
          case 'due_date':
            aValue = new Date(a.due_date || 0);
            bValue = new Date(b.due_date || 0);
            break;
          case 'status':
            aValue = a.returned_date ? 2 : a.is_overdue ? 1 : 0;
            bValue = b.returned_date ? 2 : b.is_overdue ? 1 : 0;
            break;
          default:
            aValue = a[sortConfig.key];
            bValue = b[sortConfig.key];
        }

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return result;
  }, [loans, filter, searchTerm, sortConfig]);

  // 🔍 Filtrage et tri des réservations
  const filteredReservations = useMemo(() => {
    let result = reservations.filter(reservation => {
      switch (filter) {
        case 'active': return reservation.is_active;
        case 'cancelled': return !reservation.is_active;
        default: return true;
      }
    });

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(reservation =>
        (reservation.book?.title || '').toLowerCase().includes(term) ||
        (reservation.book?.author_name || '').toLowerCase().includes(term) ||
        (reservation.user?.first_name || '').toLowerCase().includes(term) ||
        (reservation.user?.last_name || '').toLowerCase().includes(term) ||
        (reservation.user?.email || '').toLowerCase().includes(term)
      );
    }

    if (sortConfig.key) {
      result.sort((a, b) => {
        let aValue, bValue;

        switch (sortConfig.key) {
          case 'book':
            aValue = a.book?.title || '';
            bValue = b.book?.title || '';
            break;
          case 'user':
            aValue = `${a.user?.first_name} ${a.user?.last_name}`.toLowerCase() || '';
            bValue = `${b.user?.first_name} ${b.user?.last_name}`.toLowerCase() || '';
            break;
          case 'reserved_at':
            aValue = new Date(a.reserved_at || 0);
            bValue = new Date(b.reserved_at || 0);
            break;
          case 'status':
            aValue = a.is_active ? 1 : 0;
            bValue = b.is_active ? 1 : 0;
            break;
          default:
            aValue = a[sortConfig.key];
            bValue = b[sortConfig.key];
        }

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return result;
  }, [reservations, filter, searchTerm, sortConfig]);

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

  // ℹ️ Affichage des détails
  const showDetails = useCallback((item, type) => {
    setSelectedItem({ ...item, type });
  }, []);

  const closeDetails = useCallback(() => {
    setSelectedItem(null);
  }, []);

  // 🧮 Calcul des statistiques locales (fallback)
  const computedStats = useMemo(() => {
    const activeLoansCount = loans.filter(loan => !loan.returned_date).length;
    const overdueLoansCount = loans.filter(loan => loan.is_overdue && !loan.returned_date).length;
    const activeReservationsCount = reservations.filter(res => res.is_active).length;

    return {
      active_loans: stats.active_loans ?? activeLoansCount,
      overdue_loans: stats.overdue_loans ?? overdueLoansCount,
      total_loans: stats.total_loans ?? loans.length,
      total_reservations: stats.total_reservations ?? activeReservationsCount
    };
  }, [stats, loans, reservations]);

  // 🎨 UI: Loading
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-6 flex justify-center items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  // 🎨 UI: Erreur critique
  if (error && loans.length === 0 && reservations.length === 0) {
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
              <DetailsContent item={selectedItem} formatDate={formatDate} />
            </div>
          </div>
        </div>
      )}

      {/* En-tête */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-white mb-4 md:mb-0">
          Gestion Circulation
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

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="p-2 border border-gray-300 rounded-lg dark:bg-gray-800 dark:border-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Tous</option>
            {activeTab === 'loans' ? (
              <>
                <option value="active">Actifs</option>
                <option value="overdue">En retard</option>
                <option value="returned">Retournés</option>
              </>
            ) : (
              <>
                <option value="active">Actives</option>
                <option value="cancelled">Annulées</option>
              </>
            )}
          </select>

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

      {/* Avertissement mineur */}
      {error && (
        <div className="bg-yellow-100 dark:bg-yellow-900/30 border border-yellow-400 text-yellow-700 dark:text-yellow-300 px-4 py-3 rounded mb-4">
          <p>Certaines données peuvent être incomplètes: {error}</p>
        </div>
      )}

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow text-center">
          <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-1">Emprunts actifs</h3>
          <p className="text-2xl font-bold text-blue-600">{computedStats.active_loans}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow text-center">
          <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-1">Emprunts en retard</h3>
          <p className="text-2xl font-bold text-red-600">{computedStats.overdue_loans}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow text-center">
          <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-1">Total emprunts</h3>
          <p className="text-2xl font-bold text-green-600">{computedStats.total_loans}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow text-center">
          <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-1">Réservations actives</h3>
          <p className="text-2xl font-bold text-purple-600">{computedStats.total_reservations}</p>
        </div>
      </div>

      {/* Onglets */}
      <div className="mb-6 border-b border-gray-200 dark:border-gray-700">
        <nav className="flex space-x-8">
          <button
            onClick={() => setActiveTab('loans')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'loans'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            Emprunts ({loans.length})
          </button>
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
        </nav>
      </div>

      {/* Contenu */}
      {activeTab === 'loans' ? (
        <LoansTab 
          loans={filteredLoans} 
          onReturnBook={handleReturnBook}
          onShowDetails={showDetails}
          filter={filter}
          searchTerm={searchTerm}
          sortConfig={sortConfig}
          onSort={handleSort}
        />
      ) : (
        <ReservationsTab 
          reservations={filteredReservations} 
          onConvertToLoan={handleConvertToLoan}
          onCancelReservation={handleCancelReservation}
          onShowDetails={showDetails}
          filter={filter}
          searchTerm={searchTerm}
          sortConfig={sortConfig}
          onSort={handleSort}
        />
      )}
    </div>
  );
}

// Composant Emprunts optimisé
function LoansTab({ loans, onReturnBook, onShowDetails, filter, searchTerm, sortConfig, onSort }) {
  const SortableHeader = ({ children, sortKey, currentSort }) => (
    <th 
      className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
      onClick={() => onSort(sortKey)}
    >
      <div className="flex items-center">
        {children}
        {currentSort.key === sortKey && (
          <span className="ml-1">
            {currentSort.direction === 'asc' ? '↑' : '↓'}
          </span>
        )}
      </div>
    </th>
  );

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
      <div className="p-4 bg-gray-50 dark:bg-gray-700 flex justify-between items-center">
        <p className="text-sm text-gray-600 dark:text-gray-300">
          {loans.length} résultat{loans.length !== 1 ? 's' : ''} 
          {searchTerm && ` pour "${searchTerm}"`}
          {filter !== 'all' && ` (filtre: ${filter})`}
        </p>
        {loans.length > 0 && (
          <button
            onClick={() => window.print()}
            className="px-3 py-1 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm"
          >
            Imprimer
          </button>
        )}
      </div>
      
      {loans.length === 0 ? (
        <div className="p-8 text-center">
          <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
          <p className="text-gray-500 dark:text-gray-400">
            {filter === 'all' ? 'Aucun emprunt trouvé' : `Aucun emprunt ${filter}`}
            {searchTerm && ` pour "${searchTerm}"`}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <SortableHeader sortKey="book" currentSort={sortConfig}>Livre</SortableHeader>
                <SortableHeader sortKey="user" currentSort={sortConfig}>Utilisateur</SortableHeader>
                <SortableHeader sortKey="start_date" currentSort={sortConfig}>Date d'emprunt</SortableHeader>
                <SortableHeader sortKey="due_date" currentSort={sortConfig}>Date de retour</SortableHeader>
                <SortableHeader sortKey="status" currentSort={sortConfig}>Statut</SortableHeader>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {loans.map((loan) => (
                <LoanRow 
                  key={loan.id} 
                  loan={loan} 
                  onReturnBook={onReturnBook}
                  onShowDetails={onShowDetails}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// Composant ligne d'emprunt séparé pour meilleure performance
function LoanRow({ loan, onReturnBook, onShowDetails }) {
  return (
    <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
      <td className="px-6 py-4 whitespace-nowrap">
        <div 
          className="text-sm font-medium text-gray-900 dark:text-white cursor-pointer hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          onClick={() => onShowDetails(loan, 'loan')}
        >
          {loan.book_title || 'Livre inconnu'}
        </div>
        <div className="text-sm text-gray-500 dark:text-gray-400">
          {loan.author_name || 'Auteur inconnu'}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-sm text-gray-900 dark:text-white">
          {loan.user_name || `${loan.user?.first_name} ${loan.user?.last_name}` || 'Utilisateur inconnu'}
        </div>
        <div className="text-sm text-gray-500 dark:text-gray-400">
          {loan.user?.email || 'Email non disponible'}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
        {loan.start_date ? new Date(loan.start_date).toLocaleDateString('fr-FR') : 'N/A'}
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
        {loan.due_date ? new Date(loan.due_date).toLocaleDateString('fr-FR') : 'N/A'}
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
          loan.returned_date 
            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
            : loan.is_overdue
            ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
            : 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
        }`}>
          {loan.returned_date ? 'Retourné' : loan.is_overdue ? 'En retard' : 'Actif'}
        </span>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
        <button
          onClick={() => onShowDetails(loan, 'loan')}
          className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-300 px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded-md transition-colors"
          title="Voir détails"
        >
          👁️
        </button>
        {!loan.returned_date && (
          <button
            onClick={() => onReturnBook(loan.id)}
            className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 px-2 py-1 bg-blue-50 dark:bg-blue-900/30 rounded-md transition-colors"
            title="Retourner le livre"
          >
            ↪️
          </button>
        )}
      </td>
    </tr>
  );
}


// Composant Réservations optimisé
function ReservationsTab({ reservations, onConvertToLoan, onCancelReservation, onShowDetails, filter, searchTerm, sortConfig, onSort }) {
  const SortableHeader = ({ children, sortKey, currentSort }) => (
    <th 
      className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
      onClick={() => onSort(sortKey)}
    >
      <div className="flex items-center">
        {children}
        {currentSort.key === sortKey && (
          <span className="ml-1">
            {currentSort.direction === 'asc' ? '↑' : '↓'}
          </span>
        )}
      </div>
    </th>
  );

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
      <div className="p-4 bg-gray-50 dark:bg-gray-700 flex justify-between items-center">
        <p className="text-sm text-gray-600 dark:text-gray-300">
          {reservations.length} résultat{reservations.length !== 1 ? 's' : ''} 
          {searchTerm && ` pour "${searchTerm}"`}
          {filter !== 'all' && ` (filtre: ${filter})`}
        </p>
        {reservations.length > 0 && (
          <button
            onClick={() => window.print()}
            className="px-3 py-1 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm"
          >
            Imprimer
          </button>
        )}
      </div>
      
      {reservations.length === 0 ? (
        <div className="p-8 text-center">
          <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
          <p className="text-gray-500 dark:text-gray-400">
            {filter === 'all' ? 'Aucune réservation trouvée' : `Aucune réservation ${filter}`}
            {searchTerm && ` pour "${searchTerm}"`}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <SortableHeader sortKey="book" currentSort={sortConfig}>Livre</SortableHeader>
                <SortableHeader sortKey="user" currentSort={sortConfig}>Utilisateur</SortableHeader>
                <SortableHeader sortKey="reserved_at" currentSort={sortConfig}>Date de réservation</SortableHeader>
                <SortableHeader sortKey="status" currentSort={sortConfig}>Statut</SortableHeader>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {reservations.map((reservation) => (
                <ReservationRow 
                  key={reservation.id} 
                  reservation={reservation} 
                  onConvertToLoan={onConvertToLoan}
                  onCancelReservation={onCancelReservation}
                  onShowDetails={onShowDetails}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// Composant ligne de réservation séparé
function ReservationRow({ reservation, onConvertToLoan, onCancelReservation, onShowDetails }) {
  return (
    <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
      <td className="px-6 py-4 whitespace-nowrap">
        <div 
          className="text-sm font-medium text-gray-900 dark:text-white cursor-pointer hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          onClick={() => onShowDetails(reservation, 'reservation')}
        >
          {reservation.book?.title || 'Livre inconnu'}
        </div>
        <div className="text-sm text-gray-500 dark:text-gray-400">
          {reservation.book?.author_name || 'Auteur inconnu'}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="text-sm text-gray-900 dark:text-white">
          {reservation.user?.first_name} {reservation.user?.last_name}
        </div>
        <div className="text-sm text-gray-500 dark:text-gray-400">
          {reservation.user?.email}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
        {reservation.reserved_at ? new Date(reservation.reserved_at).toLocaleDateString('fr-FR') : 'N/A'}
      </td>
      <td className="px-6 py-4 whitespace-nowrap">
        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
          reservation.is_active
            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
            : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
        }`}>
          {reservation.is_active ? 'Active' : 'Annulée'}
        </span>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
        <button
          onClick={() => onShowDetails(reservation, 'reservation')}
          className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-300 px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded-md transition-colors"
          title="Voir détails"
        >
          👁️
        </button>
        {reservation.is_active && (
          <>
            <button
              onClick={() => onConvertToLoan(reservation.id)}
              className="text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300 px-2 py-1 bg-green-50 dark:bg-green-900/30 rounded-md transition-colors"
              title="Convertir en emprunt"
            >
              🔄
            </button>
            <button
              onClick={() => onCancelReservation(reservation.id)}
              className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 px-2 py-1 bg-red-50 dark:bg-red-900/30 rounded-md transition-colors"
              title="Annuler la réservation"
            >
              ❌
            </button>
          </>
        )}
      </td>
    </tr>
  );
}

// Composant Détails optimisé
function DetailsContent({ item, formatDate }) {
  const isLoan = item.type === 'loan';
  const book = item.book || {};
  const user = item.user || {};
  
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
            <p className="text-gray-800 dark:text-white">
              {book.is_available ? 'Disponible' : 'Indisponible'}
            </p>
          </div>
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
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Nom d'utilisateur</p>
            <p className="text-gray-800 dark:text-white">{user.username || 'N/A'}</p>
          </div>
        </div>
      </div>

      <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-2">
          {isLoan ? 'Détails de l\'emprunt' : 'Détails de la réservation'}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {isLoan ? (
            <>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">ID</p>
                <p className="text-gray-800 dark:text-white">{item.id || 'N/A'}</p>
              </div>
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
                <p className="text-sm text-gray-500 dark:text-gray-400">ID</p>
                <p className="text-gray-800 dark:text-white">{item.id || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Date de réservation</p>
                <p className="text-gray-800 dark:text-white">{formatDate(item.reserved_at)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Statut</p>
                <p className="text-gray-800 dark:text-white">
                  {item.is_active ? 'Active' : 'Annulée/Terminée'}
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}