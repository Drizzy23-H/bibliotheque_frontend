// src/components/PaymentModal.jsx
import { useState } from 'react';
import { CIRCULATION_API_URL, apiPost } from '../services/api'; // Assurez-vous que CIRCULATION_API_URL est importé

export default function PaymentModal({ book, onClose, onSuccess, operationType = 'purchase' }) {
  const [paymentMethod, setPaymentMethod] = useState('orange_money');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);

  const handlePayment = async () => {
    // Réinitialiser les erreurs
    setError(null);

    // Validation du numéro de téléphone
    if (!phoneNumber) {
      setError('Veuillez entrer votre numéro de téléphone.');
      return;
    }

    const cleanPhoneNumber = phoneNumber.replace(/\s/g, '');
    if (!/^[0-9]{9,}$/.test(cleanPhoneNumber)) {
      setError('Veuillez entrer un numéro de téléphone valide (9 chiffres minimum).');
      return;
    }

    try {
      setIsProcessing(true);

      // Utiliser l'API synchronisée pour gérer toutes les opérations ensemble
      const result = await apiPost(`${CIRCULATION_API_URL}/synchronized-operation/`, {
        book_id: book.id,
        action_type: operationType, // 'loan', 'reservation', ou 'purchase'
        payment_method: paymentMethod, // Utilise la valeur exacte du modèle Django
        phone_number: cleanPhoneNumber
      });

      if (result) {
        let successMessage = '';
        
        if (operationType === 'loan' && result.loan) {
          successMessage = 'Emprunt effectué avec succès !';
        } else if (operationType === 'reservation' && result.reservation) {
          successMessage = 'Réservation effectuée avec succès !';
        } else if (operationType === 'purchase' && result.purchase) {
          successMessage = 'Achat effectué avec succès !';
        }

        // Ajouter le message de paiement si présent
        if (result.payment) {
          successMessage += ' Paiement confirmé.';
        }

        alert(successMessage);
        onSuccess(); // Ferme le modal et rafraîchit la liste
      } else {
        setError('Échec de l\'opération. Veuillez réessayer.');
      }
    } catch (error) {
      console.error('Erreur lors de l\'opération:', error);

      // Gestion fine des erreurs
      if (error.message.includes('déjà')) {
        setError(
          <>
            Vous avez déjà une opération en cours pour ce livre.
            <br />
            Veuillez consulter vos emprunts/réservations/achats dans votre tableau de bord.
          </>
        );
      } else if (error.message.includes('disponible')) {
        setError('Ce livre n\'est plus disponible. Veuillez choisir un autre livre.');
      } else if (error.message.includes('Livre non trouvé')) {
        setError('Le livre sélectionné n\'existe plus. Veuillez actualiser la page.');
      } else if (error.message.includes('401') || error.message.includes('authentification')) {
        setError('Votre session a expiré. Veuillez vous reconnecter.');
        setTimeout(() => {
          window.location.href = '/login';
        }, 3000);
      } else if (error.message.includes('connexion au serveur')) {
        setError('Erreur de connexion. Vérifiez votre connexion internet et réessayez.');
      } else {
        setError('Une erreur inattendue est survenue. Veuillez réessayer plus tard.');
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const getOperationTitle = () => {
    switch (operationType) {
      case 'loan': return 'Emprunter';
      case 'reservation': return 'Réserver';
      case 'purchase': return 'Acheter';
      default: return 'Payer';
    }
  };

  const getOperationLabel = () => {
    switch (operationType) {
      case 'loan': return 'l\'emprunt';
      case 'reservation': return 'la réservation';
      case 'purchase': return 'l\'achat';
      default: return 'le paiement';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md">
        <h3 className="text-xl font-semibold mb-4 text-gray-800 dark:text-white">
          {getOperationTitle()}: {book.title}
        </h3>
        
        <div className="mb-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
            Auteur: <strong>{book.author_name || 'N/A'}</strong>
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
            Type: <strong>{book.book_type_display || book.book_type}</strong>
          </p>
          {book.price > 0 && (
            <p className="text-lg font-bold text-gray-800 dark:text-white">
              Montant: <strong>{new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF' }).format(book.price)}</strong>
            </p>
          )}
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Méthode de paiement
          </label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-lg dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-blue-500"
            disabled={isProcessing}
          >
            {/* Options mises à jour pour correspondre aux choix du modèle Django */}
            <option value="orange_money">Orange Money</option>
            <option value="airtel_money">Airtel Money</option>
            {/* Ajoutez d'autres options si nécessaire (cash, card) */}
          </select>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Numéro de téléphone ({paymentMethod === 'orange_money' ? 'Orange' : 'Airtel'})
          </label>
          <input
            type="tel"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
            placeholder={paymentMethod === 'orange_money' ? "Ex: 077123456" : "Ex: 075123456"}
            className="w-full p-3 border border-gray-300 rounded-lg dark:bg-gray-700 dark:text-white focus:ring-2 focus:ring-blue-500"
            disabled={isProcessing}
          />
        </div>

        {error && (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-4 rounded">
            <p dangerouslySetInnerHTML={{ __html: error }} />
          </div>
        )}

        <div className="flex justify-end space-x-4">
          <button
            onClick={onClose}
            disabled={isProcessing}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 dark:text-gray-300 dark:border-gray-600 disabled:opacity-50 transition-colors"
          >
            Annuler
          </button>
          <button
            onClick={handlePayment}
            disabled={isProcessing}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              isProcessing
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            {isProcessing ? (
              <span className="flex items-center">
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Traitement...
              </span>
            ) : (
              `${getOperationTitle()} Maintenant`
            )}
          </button>
        </div>
      </div>
    </div>
  );
}