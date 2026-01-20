// src/components/ReservationModal.jsx
import { useState, useEffect } from 'react';
import { CIRCULATION_API_URL, apiPost } from '../services/api';

export default function ReservationModal({ book, onClose, onSuccess }) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('orange_money');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [estimatedReturnDate, setEstimatedReturnDate] = useState('');
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [infoMessage, setInfoMessage] = useState('');

  const actionType = book.is_available ? 'loan' : 'reservation';
  const actionTitle = actionType === 'loan' ? 'Emprunter' : 'Réserver';
  const actionMessage = actionType === 'loan' ? 'emprunt' : 'réservation';

  // Calcul de la date de retour par défaut (14 jours)
  const getDefaultReturnDate = () => {
    const date = new Date();
    date.setDate(date.getDate() + 14);
    return date.toISOString().split('T')[0];
  };

  // Initialiser la date de retour
  useEffect(() => {
    setEstimatedReturnDate(getDefaultReturnDate());
  }, []);

  const handleOperation = async () => {
    setError(null);

    // Validation de la date de retour pour les livres physiques
    if (book.book_type === 'physical' && actionType === 'loan') {
      if (!estimatedReturnDate) {
        setError('Veuillez sélectionner une date de retour estimée.');
        return;
      }

      const selectedDate = new Date(estimatedReturnDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (selectedDate <= today) {
        setError('La date de retour doit être dans le futur.');
        return;
      }
    }

    let cleanPhoneNumber = '';

    // Vérification pour les opérations payantes
    const requiresPayment = book.price > 0;
    
    if (requiresPayment) {
      if (!phoneNumber) {
        setError(`Veuillez entrer votre numéro de téléphone pour le ${actionMessage}.`);
        return;
      }

      cleanPhoneNumber = phoneNumber.replace(/\s/g, '');
      if (!/^[0-9]{9,}$/.test(cleanPhoneNumber)) {
        setError('Veuillez entrer un numéro de téléphone valide (9 chiffres minimum).');
        return;
      }
    }

    try {
      setIsProcessing(true);

      const requestData = {
        book_id: book.id,
        action_type: actionType,
      };

      // Ajouter la date de retour estimée pour les livres physiques
      if (book.book_type === 'physical' && actionType === 'loan' && estimatedReturnDate) {
        requestData.estimated_return_date = estimatedReturnDate;
      }

      if (requiresPayment) {
        requestData.payment_method = paymentMethod;
        requestData.phone_number = cleanPhoneNumber;
      }

      const result = await apiPost(`${CIRCULATION_API_URL}/synchronized-operation/`, requestData);

      if (result) {
        let successMessage = '';
        if (actionType === 'loan' && result.loan) {
          successMessage = 'Emprunt effectué avec succès !';
          if (book.book_type === 'physical') {
            successMessage += ` Date de retour estimée : ${new Date(estimatedReturnDate).toLocaleDateString('fr-FR')}`;
          }
        } else if (actionType === 'reservation' && result.reservation) {
          successMessage = 'Réservation effectuée avec succès !';
        } else {
          throw new Error("Réponse inattendue du serveur");
        }

        if (result.payment && requiresPayment) {
          successMessage += ' Paiement confirmé.';
        }
        
        // Afficher le message de succès dans une alerte simple
        alert(successMessage);
        onSuccess();
      } else {
        throw new Error("Réponse inattendue du serveur");
      }
    } catch (error) {
      console.error(`Erreur lors de l'${actionMessage}:`, error);
      
      // CORRECTION : Gestion spécifique de l'erreur "déjà emprunté"
      if (error.message.includes('déjà emprunté') || error.message.includes('non_field_errors')) {
        // Fermer le modal de réservation et afficher le modal d'information
        setInfoMessage(`
          Vous avez déjà une opération en cours pour ce livre.
          
          📚 Consultez vos ${actionType === 'loan' ? 'emprunts' : 'réservations'} 
          dans votre tableau de bord pour plus de détails.
        `);
        setShowInfoModal(true);
      } else {
        handleError(error);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleError = (error) => {
    if (error.message.includes('déjà acheté') || error.message.includes('Vous avez déjà acheté')) {
      setError(
        <>
          Vous avez déjà effectué une opération pour ce livre.
          <br />
          Veuillez consulter vos {actionType === 'loan' ? 'emprunts' : 'réservations'} 
          dans votre tableau de bord.
        </>
      );
    } else if (error.message.includes('déjà')) {
      setError(
        <>
          Vous avez déjà une opération en cours pour ce livre.
          <br />
          Veuillez consulter vos {actionType === 'loan' ? 'emprunts' : 'réservations'}.
        </>
      );
    } else if (error.message.includes('disponible')) {
      setError(error.message);
    } else if (error.message.includes('401') || error.message.includes('authentification')) {
      setError('Votre session a expiré. Veuillez vous reconnecter.');
      setTimeout(() => {
        window.location.href = '/login';
      }, 3000);
    } else if (error.message.includes('connexion au serveur')) {
      setError('Erreur de connexion. Vérifiez votre connexion internet et réessayez.');
    } else {
      setError(error.message || `Une erreur est survenue lors de l'${actionMessage}. Veuillez réessayer.`);
    }
  };

  const handleCloseInfoModal = () => {
    setShowInfoModal(false);
    onClose(); // Fermer aussi le modal de réservation
  };

  const getMinDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  const getMaxDate = () => {
    const maxDate = new Date();
    maxDate.setMonth(maxDate.getMonth() + 3); // 3 mois maximum
    return maxDate.toISOString().split('T')[0];
  };

  return (
    <>
      {/* Modal de réservation principal */}
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md mx-auto">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-semibold text-gray-800 dark:text-white">
              {actionTitle}: {book.title}
            </h3>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Informations du livre */}
          <div className="mb-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <div className="space-y-2">
              <p className="text-sm">
                <span className="text-gray-600 dark:text-gray-400">Auteur:</span>{' '}
                <strong className="text-gray-800 dark:text-white">{book.author_name || 'N/A'}</strong>
              </p>
              <p className="text-sm">
                <span className="text-gray-600 dark:text-gray-400">Type:</span>{' '}
                <strong className="text-gray-800 dark:text-white">{book.book_type_display || book.book_type}</strong>
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {actionType === 'loan'
                  ? (book.book_type === 'physical'
                      ? 'Profitez de votre livre pendant la période sélectionnée.'
                      : 'Livre électronique - Téléchargement immédiat.')
                  : (book.book_type === 'physical'
                      ? 'Vous serez notifié lorsque le livre sera disponible.'
                      : 'Réservation de livre électronique.')}
              </p>
            </div>
            
            {/* Prix */}
            {book.price > 0 && (
              <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-600">
                <p className="text-lg font-bold text-gray-800 dark:text-white">
                  {new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF' }).format(book.price)}
                </p>
              </div>
            )}
          </div>

          {/* Date de retour estimée pour les livres physiques */}
          {book.book_type === 'physical' && actionType === 'loan' && (
            <div className="mb-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                📅 Date de retour estimée
              </label>
              <input
                type="date"
                value={estimatedReturnDate}
                onChange={(e) => setEstimatedReturnDate(e.target.value)}
                min={getMinDate()}
                max={getMaxDate()}
                className="w-full p-3 border border-gray-300 rounded-lg dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-blue-500"
                disabled={isProcessing}
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Sélectionnez la date à laquelle vous prévoyez de retourner le livre.
              </p>
            </div>
          )}

          {/* Formulaire de paiement conditionnel */}
          {book.price > 0 && (
            <div className="mb-4 p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
              <h4 className="font-medium text-gray-800 dark:text-white mb-3">
                💳 Détails de paiement
              </h4>

              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Méthode de paiement
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-lg dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-orange-500"
                    disabled={isProcessing}
                  >
                    <option value="orange_money">Orange Money</option>
                    <option value="airtel_money">Airtel Money</option>
                    <option value="cash">Paiement en espèces</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Numéro de téléphone {paymentMethod !== 'cash' && `(${paymentMethod === 'orange_money' ? 'Orange' : 'Airtel'})`}
                  </label>
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                    placeholder={
                      paymentMethod === 'cash' 
                        ? "Numéro pour confirmation" 
                        : paymentMethod === 'orange_money' 
                          ? "Ex: 077123456" 
                          : "Ex: 075123456"
                    }
                    className="w-full p-3 border border-gray-300 rounded-lg dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-orange-500"
                    disabled={isProcessing}
                  />
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-4 p-4 bg-red-100 border-l-4 border-red-500 text-red-700 rounded-lg">
              <p className="text-sm">{error}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end space-x-3">
            <button
              onClick={onClose}
              disabled={isProcessing}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 dark:text-gray-300 dark:border-gray-600 disabled:opacity-50 transition-colors"
            >
              Annuler
            </button>
            <button
              onClick={handleOperation}
              disabled={isProcessing}
              className={`px-6 py-2 rounded-lg font-medium transition-colors flex items-center ${
                isProcessing
                  ? 'bg-gray-400 cursor-not-allowed text-white'
                  : actionType === 'loan' 
                     ? 'bg-green-600 hover:bg-green-700 text-white'
                     : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
            >
              {isProcessing ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Traitement...
                </>
              ) : (
                `${actionTitle}`
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Modal d'information pour les erreurs spécifiques */}
      {showInfoModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md mx-auto">
            <div className="text-center">
              {/* Icône d'information */}
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 dark:bg-blue-900/30 mb-4">
                <svg className="h-6 w-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>

              <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-2">
                Opération déjà effectuée
              </h3>
              
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-6 whitespace-pre-line">
                {infoMessage}
              </div>

              <div className="flex justify-center space-x-3">
                <button
                  onClick={handleCloseInfoModal}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium"
                >
                  Compris
                </button>
                <button
                  onClick={() => {
                    setShowInfoModal(false);
                    window.location.href = '/my-reservations';
                  }}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 dark:text-gray-300 dark:border-gray-600 transition-colors"
                >
                  Voir mes emprunts
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}