import { useState, useEffect } from 'react';
import { useAuthContext } from '../contexts/AuthContext';
import { DASHBOARD_API_URL, CIRCULATION_API_URL, apiGet, apiPost } from '../services/api';
import { toast } from 'react-toastify';

export default function OverdueLoansPage() {
  const [overdueLoans, setOverdueLoans] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [penaltyAmount, setPenaltyAmount] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const { user } = useAuthContext();

  const isAdmin = user?.role === 'admin' || user?.role === 'librarian';

  useEffect(() => {
    fetchOverdueLoans();
  }, []);

  const fetchOverdueLoans = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const loansData = await apiGet(`${DASHBOARD_API_URL}/overdue-loans/`);
      setOverdueLoans(Array.isArray(loansData) ? loansData : []);
    } catch (err) {
      console.error('Erreur:', err);
      setError(err.message || 'Impossible de charger les retards');
    } finally {
      setIsLoading(false);
    }
  };

  const calculatePenalty = (loan) => {
    // 0.50€ par jour de retard, maximum 20€
    const basePenalty = Math.min(loan.days_overdue * 0.50, 20.00);
    return basePenalty.toFixed(2);
  };

  const handleApplyPenalty = async (loanId) => {
    if (!penaltyAmount || isNaN(penaltyAmount) || penaltyAmount <= 0) {
      toast.error('Veuillez saisir un montant valide');
      return;
    }

    try {
      setIsProcessing(true);
      
      // Appel API pour appliquer la pénalité
      await apiPost(`${CIRCULATION_API_URL}/loans/${loanId}/apply_penalty/`, {
        penalty_amount: parseFloat(penaltyAmount)
      });
      
      toast.success('Pénalité appliquée avec succès !');
      setSelectedLoan(null);
      setPenaltyAmount('');
      fetchOverdueLoans(); // Recharger les données
    } catch (err) {
      console.error('Erreur:', err);
      toast.error(err.message || 'Erreur lors de l\'application de la pénalité');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMarkAsReturned = async (loanId) => {
    if (!window.confirm('Marquer ce livre comme retourné ?')) return;

    try {
      setIsProcessing(true);
      
      await apiPost(`${CIRCULATION_API_URL}/loans/${loanId}/return_book/`, {});
      
      toast.success('Livre marqué comme retourné !');
      fetchOverdueLoans();
    } catch (err) {
      console.error('Erreur:', err);
      toast.error(err.message || 'Erreur lors du retour');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSendReminder = async (loan) => {
    try {
      setIsProcessing(true);
      
      await apiPost(`${CIRCULATION_API_URL}/loans/${loan.id}/send_reminder/`, {});
      
      toast.success(`Rappel envoyé à ${loan.user_name} !`);
    } catch (err) {
      console.error('Erreur:', err);
      toast.error(err.message || 'Erreur lors de l\'envoi du rappel');
    } finally {
      setIsProcessing(false);
    }
  };

  const getSeverityColor = (daysOverdue) => {
    if (daysOverdue > 30) return 'bg-red-500';
    if (daysOverdue > 15) return 'bg-orange-500';
    return 'bg-yellow-500';
  };

  const getSeverityText = (daysOverdue) => {
    if (daysOverdue > 30) return 'Critique';
    if (daysOverdue > 15) return 'Élevé';
    return 'Modéré';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 p-4 md:p-6 flex justify-center items-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Chargement des retards...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 p-4 md:p-6">
      {/* En-tête */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-800 dark:text-white mb-2">
            📚 Emprunts en Retard
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Gestion des retards et pénalités
          </p>
        </div>
        
        <div className="flex items-center gap-4 mt-4 md:mt-0">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md px-4 py-3">
            <div className="text-2xl font-bold text-red-600">{overdueLoans.length}</div>
            <div className="text-sm text-gray-500 dark:text-gray-400">Retards</div>
          </div>
          
          <button
            onClick={fetchOverdueLoans}
            className="p-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            title="Actualiser"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>
      </div>

      {/* Statistiques rapides */}
      {overdueLoans.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
            <div className="flex items-center">
              <div className="w-3 h-3 bg-red-500 rounded-full mr-3"></div>
              <div>
                <div className="text-2xl font-bold text-gray-800 dark:text-white">
                  {overdueLoans.filter(loan => loan.days_overdue > 30).length}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Critiques</div>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
            <div className="flex items-center">
              <div className="w-3 h-3 bg-orange-500 rounded-full mr-3"></div>
              <div>
                <div className="text-2xl font-bold text-gray-800 dark:text-white">
                  {overdueLoans.filter(loan => loan.days_overdue > 15 && loan.days_overdue <= 30).length}
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400">Élevés</div>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
            <div className="text-2xl font-bold text-gray-800 dark:text-white">
              {formatCurrency(overdueLoans.reduce((total, loan) => total + (loan.estimated_penalty || 0), 0))}
            </div>
            <div className="text-sm text-gray-500 dark:text-gray-400">Pénalités totales estimées</div>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 text-red-700 dark:text-red-300 px-4 py-3 rounded-lg mb-6">
          <div className="flex items-center">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </div>
        </div>
      )}

      {/* Liste des retards */}
      <div className="grid gap-6">
        {overdueLoans.map((loan) => (
          <div key={loan.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border-l-4 border-red-500 hover:shadow-xl transition-shadow">
            <div className="p-6">
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                {/* Informations principales */}
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="text-xl font-semibold text-gray-800 dark:text-white">
                      {loan.book_title}
                    </h3>
                    <div className={`px-3 py-1 rounded-full text-white text-sm font-medium ${getSeverityColor(loan.days_overdue)}`}>
                      {getSeverityText(loan.days_overdue)}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                    <div className="flex items-center">
                      <svg className="w-4 h-4 text-gray-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <span className="text-gray-600 dark:text-gray-400">Emprunteur:</span>
                      <span className="ml-2 font-medium text-gray-800 dark:text-gray-200">{loan.user_name}</span>
                    </div>
                    
                    <div className="flex items-center">
                      <svg className="w-4 h-4 text-gray-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      <span className="text-gray-600 dark:text-gray-400">Email:</span>
                      <span className="ml-2 font-medium text-gray-800 dark:text-gray-200">{loan.user_email}</span>
                    </div>
                    
                    <div className="flex items-center">
                      <svg className="w-4 h-4 text-gray-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span className="text-gray-600 dark:text-gray-400">Retour prévu:</span>
                      <span className="ml-2 font-medium text-gray-800 dark:text-gray-200">{formatDate(loan.due_date)}</span>
                    </div>
                    
                    <div className="flex items-center">
                      <svg className="w-4 h-4 text-red-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="text-gray-600 dark:text-gray-400">Jours de retard:</span>
                      <span className="ml-2 font-bold text-red-600 dark:text-red-400">{loan.days_overdue} jours</span>
                    </div>
                    
                    <div className="flex items-center">
                      <svg className="w-4 h-4 text-yellow-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                      </svg>
                      <span className="text-gray-600 dark:text-gray-400">Pénalité estimée:</span>
                      <span className="ml-2 font-bold text-yellow-600 dark:text-yellow-400">
                        {formatCurrency(loan.estimated_penalty || calculatePenalty(loan))}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actions admin */}
                {isAdmin && (
                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => setSelectedLoan(loan)}
                      className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors text-sm font-medium flex items-center"
                    >
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1" />
                      </svg>
                      Appliquer pénalité
                    </button>
                    
                    <button
                      onClick={() => handleSendReminder(loan)}
                      disabled={isProcessing}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium flex items-center"
                    >
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                      </svg>
                      Envoyer rappel
                    </button>
                    
                    <button
                      onClick={() => handleMarkAsReturned(loan.id)}
                      disabled={isProcessing}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium flex items-center"
                    >
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Marquer retourné
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* État vide */}
      {overdueLoans.length === 0 && !error && (
        <div className="text-center py-16">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg p-12 max-w-md mx-auto">
            <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-10 h-10 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-gray-800 dark:text-white mb-3">
              Aucun retard !
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Tous les emprunts sont à jour. Excellente gestion !
            </p>
            <button
              onClick={fetchOverdueLoans}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              Actualiser
            </button>
          </div>
        </div>
      )}

      {/* Modal d'application de pénalité */}
      {selectedLoan && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-md">
            <h3 className="text-xl font-semibold text-gray-800 dark:text-white mb-4">
              Appliquer une pénalité
            </h3>
            
            <div className="mb-4">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                Pour {selectedLoan.user_name} - {selectedLoan.book_title}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {selectedLoan.days_overdue} jours de retard - Pénalité estimée: {formatCurrency(calculatePenalty(selectedLoan))}
              </p>
            </div>
            
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Montant de la pénalité (€)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={penaltyAmount}
                onChange={(e) => setPenaltyAmount(e.target.value)}
                placeholder={calculatePenalty(selectedLoan)}
                className="w-full p-3 border border-gray-300 rounded-lg dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-yellow-500"
              />
            </div>
            
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setSelectedLoan(null);
                  setPenaltyAmount('');
                }}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 dark:text-gray-300 dark:border-gray-600"
              >
                Annuler
              </button>
              <button
                onClick={() => handleApplyPenalty(selectedLoan.id)}
                disabled={isProcessing}
                className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors disabled:opacity-50"
              >
                {isProcessing ? 'Application...' : 'Appliquer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}