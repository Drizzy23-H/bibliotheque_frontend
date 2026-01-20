// src/components/BookCard.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiPost } from '../services/api';
import { CIRCULATION_API_URL } from '../services/api';
import PaymentModal from './PaymentModal';
import ReservationModal from './ReservationModal';

export default function BookCard({ book, user, onUpdate }) {
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showReservationModal, setShowReservationModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleBorrow = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await apiPost(`${CIRCULATION_API_URL}/loans/`, {
        book_id: book.id
      });

      if (response) {
        alert('Livre emprunté avec succès !');
        if (onUpdate) onUpdate();
      }
    } catch (error) {
      console.error('Erreur lors de l\'emprunt:', error);
      setError(error.message || 'Erreur lors de l\'emprunt');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAction = () => {
    if (!user) {
      navigate('/login');
      return;
    }

    if (book.book_type === 'physical') {
      if (book.is_available) {
        handleBorrow();
      } else {
        setShowReservationModal(true);
      }
    } else {
      setShowPaymentModal(true);
    }
  };

  const handleReservationSuccess = () => {
    setShowReservationModal(false);
    navigate('/dashboard/reservations');
  };

  const handlePaymentSuccess = () => {
    setShowPaymentModal(false);
    navigate('/dashboard/purchases');
  };

  const getButtonText = () => {
    if (!user) return 'Se connecter pour emprunter';
    
    if (book.book_type === 'physical') {
      return book.is_available 
        ? (isLoading ? 'Emprunt en cours...' : 'Emprunter') 
        : 'Réserver';
    } else {
      return 'Acheter maintenant';
    }
  };

  const getButtonClass = () => {
    const baseClass = "w-full px-4 py-2 rounded-lg font-medium transition-colors ";
    
    if (!user) {
      return baseClass + "bg-gray-300 text-gray-600 cursor-not-allowed";
    }
    
    if (isLoading) {
      return baseClass + "bg-gray-400 text-white cursor-not-allowed";
    }
    
    if (book.book_type === 'physical' && !book.is_available) {
      return baseClass + "bg-orange-600 hover:bg-orange-700 text-white";
    }
    
    return baseClass + "bg-blue-600 hover:bg-blue-700 text-white";
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('fr-FR', { 
      style: 'currency', 
      currency: 'XOF' 
    }).format(price);
  };

  const getAvailabilityText = () => {
    if (book.book_type === 'ebook') {
      return 'Téléchargeable immédiatement';
    }
    
    return book.is_available 
      ? `${book.copies_available} exemplaire(s) disponible(s)` 
      : 'Indisponible - Réservation possible';
  };

  const getAvailabilityClass = () => {
    if (book.book_type === 'ebook') {
      return "text-green-600 bg-green-100";
    }
    
    return book.is_available 
      ? "text-green-600 bg-green-100" 
      : "text-orange-600 bg-orange-100";
  };

  return (
    <>
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
        {/* Image du livre */}
        <div className="h-48 bg-gray-200 dark:bg-gray-700 overflow-hidden">
          {book.cover_image ? (
            <img 
              src={book.cover_image} 
              alt={book.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-600">
              <span className="text-gray-400 dark:text-gray-500 text-4xl">📚</span>
            </div>
          )}
        </div>

        {/* Contenu */}
        <div className="p-4">
          {/* Titre */}
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-2 line-clamp-2">
            {book.title}
          </h3>

          {/* Auteur */}
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
            Par {book.author_name || 'Auteur inconnu'}
          </p>

          {/* Type et disponibilité */}
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium px-2 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
              {book.book_type === 'physical' ? 'Livre physique' : 'E-book'}
            </span>
            <span className={`text-xs font-medium px-2 py-1 rounded-full ${getAvailabilityClass()}`}>
              {getAvailabilityText()}
            </span>
          </div>

          {/* Prix */}
          {book.price > 0 && (
            <div className="mb-3">
              <p className="text-xl font-bold text-gray-800 dark:text-white">
                {formatPrice(book.price)}
              </p>
            </div>
          )}

          {/* Description */}
          {book.description && (
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-3">
              {book.description}
            </p>
          )}

          {/* Métadonnées */}
          <div className="grid grid-cols-2 gap-2 text-xs text-gray-500 dark:text-gray-400 mb-4">
            {book.isbn && (
              <div>
                <span className="font-medium">ISBN:</span> {book.isbn}
              </div>
            )}
            {book.publication_year && (
              <div>
                <span className="font-medium">Année:</span> {book.publication_year}
              </div>
            )}
            {book.publisher && (
              <div className="col-span-2">
                <span className="font-medium">Éditeur:</span> {book.publisher}
              </div>
            )}
          </div>

          {/* Bouton d'action */}
          <button
            onClick={handleAction}
            disabled={isLoading || (!user && book.book_type === 'physical' && !book.is_available)}
            className={getButtonClass()}
          >
            {getButtonText()}
          </button>

          {error && (
            <div className="mt-2 p-2 bg-red-100 border border-red-200 text-red-700 text-sm rounded">
              {error}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {showPaymentModal && (
        <PaymentModal 
          book={book} 
          onClose={() => setShowPaymentModal(false)}
          onSuccess={handlePaymentSuccess}
        />
      )}

      {showReservationModal && (
        <ReservationModal 
          book={book} 
          onClose={() => setShowReservationModal(false)}
          onSuccess={handleReservationSuccess}
        />
      )}
    </>
  );
}