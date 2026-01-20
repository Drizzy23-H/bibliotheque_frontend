// src/components/StockManagementModal.jsx
import { useState, useCallback } from 'react';
import { CATALOG_API_URL, apiPost } from '../services/api';
import { toast } from 'react-toastify';

const BOOK_STATUS_OPTIONS = [
  { value: 'available', label: 'Disponible', color: 'text-green-600' },
  { value: 'out_of_stock', label: 'Rupture de stock', color: 'text-red-600' },
  { value: 'coming_soon', label: 'Bientôt disponible', color: 'text-yellow-600' },
  { value: 'discontinued', label: 'Non disponible', color: 'text-gray-600' },
];

export default function StockManagementModal({ book, onSave, onClose }) {
  const [formData, setFormData] = useState({
    quantity: 1,
    status: book.status || 'available',
    notes: ''
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    
    if (formData.quantity < 1) {
      toast.error('La quantité doit être au moins 1');
      return;
    }

    setIsLoading(true);
    
    try {
      const response = await apiPost(`${CATALOG_API_URL}/books/${book.id}/update-stock/`, formData);
      onSave(response);
    } catch (error) {
      console.error('Erreur lors de la mise à jour du stock:', error);
      toast.error(error.message || 'Erreur lors de la mise à jour du stock');
    } finally {
      setIsLoading(false);
    }
  }, [formData, book.id, onSave]);

  const handleInputChange = useCallback((field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  }, []);

  const getStockStatusColor = useCallback((available, minAlert) => {
    if (available === 0) return 'text-red-600';
    if (available <= minAlert) return 'text-yellow-600';
    return 'text-green-600';
  }, []);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full">
        <div className="p-6">
          {/* En-tête */}
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-gray-800 dark:text-white">
              Gérer le stock
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
              aria-label="Fermer"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Informations du livre */}
          <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <h3 className="font-medium text-gray-800 dark:text-white mb-2">{book.title}</h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <span className="text-gray-600 dark:text-gray-400">Stock actuel:</span>
                <span className={`ml-2 font-medium ${getStockStatusColor(book.copies_available, book.min_stock_alert)}`}>
                  {book.copies_available || 0}/{book.copies_total || 0}
                </span>
              </div>
              <div>
                <span className="text-gray-600 dark:text-gray-400">Alerte à:</span>
                <span className="ml-2 font-medium">{book.min_stock_alert || 2}</span>
              </div>
              <div>
                <span className="text-gray-600 dark:text-gray-400">Statut:</span>
                <span className="ml-2 font-medium capitalize">{book.status_display || book.status}</span>
              </div>
              <div>
                <span className="text-gray-600 dark:text-gray-400">Type:</span>
                <span className="ml-2 font-medium">{book.book_type === 'ebook' ? 'E-book' : 'Physique'}</span>
              </div>
            </div>
          </div>

          {/* Formulaire */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Quantité */}
            <div>
              <label htmlFor="quantity" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Quantité à ajouter *
              </label>
              <input
                type="number"
                id="quantity"
                min="1"
                max="1000"
                value={formData.quantity}
                onChange={(e) => handleInputChange('quantity', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                required
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Nouveau stock: {book.copies_available + formData.quantity}
              </p>
            </div>

            {/* Statut */}
            <div>
              <label htmlFor="status" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Statut
              </label>
              <select
                id="status"
                value={formData.status}
                onChange={(e) => handleInputChange('status', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
              >
                {BOOK_STATUS_OPTIONS.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Notes */}
            <div>
              <label htmlFor="notes" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Notes (optionnel)
              </label>
              <textarea
                id="notes"
                rows="3"
                value={formData.notes}
                onChange={(e) => handleInputChange('notes', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                placeholder="Raison du réapprovisionnement, fournisseur, etc."
              />
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded-md shadow-sm hover:bg-gray-50 dark:hover:bg-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 flex items-center gap-2"
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div>
                    Mise à jour...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Mettre à jour
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}