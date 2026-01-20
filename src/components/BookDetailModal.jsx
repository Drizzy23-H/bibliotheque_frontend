// src/components/BookDetailModal.jsx
import { useState } from 'react';
import { apiGet } from '../services/api'; // Assurez-vous que le chemin est correct

export default function BookDetailModal({ book, onClose, onEdit, onDelete, isLibrarianOrAdmin, userPurchaseStatus, onPurchaseOrReserve }) {
  const [imageError, setImageError] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(null);

  const formatDate = (dateString) => {
    if (!dateString) return 'Non spécifiée';
    return new Date(dateString).toLocaleDateString('fr-FR');
  };

  const getAuthorName = () => {
    if (book.author_name) return book.author_name;
    if (book.author?.full_name) return book.author.full_name;
    if (book.author?.first_name && book.author?.last_name) {
      return `${book.author.first_name} ${book.author.last_name}`;
    }
    return 'Auteur inconnu';
  };

  const getCategoryName = () => {
    if (book.category_name) return book.category_name;
    if (book.category?.name) return book.category.name;
    return 'Non catégorisé';
  };

  const getBookStatus = () => {
    if (book.book_type === 'ebook') {
      return book.status === 'available' ? 'Disponible' : 'Indisponible';
    }
    if (book.copies_available === 0) return 'Rupture de stock';
    if (book.copies_available <= book.min_stock_alert) return 'Stock bas';
    return 'Disponible';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Disponible': return 'bg-green-100 text-green-800';
      case 'Stock bas': return 'bg-yellow-100 text-yellow-800';
      case 'Rupture de stock': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handleDownload = async () => {
    // --- Logique de téléchargement ---
    if (book.book_type !== 'ebook') {
       alert("Le téléchargement n'est disponible que pour les e-books.");
       return;
    }
    // --- FIN Logique de téléchargement ---
    
    // --- NOUVEAU : Téléchargement gratuit si déjà acheté ---
    // La vérification userPurchaseStatus?.is_purchased est faite dans le rendu
    // pour afficher le bouton. Ici, on suppose que l'utilisateur a le droit de télécharger.
    // --- FIN NOUVEAU ---
    
    if (userPurchaseStatus?.is_purchased && userPurchaseStatus?.downloads_remaining <= 0) {
       alert("Vous avez atteint la limite de téléchargements pour cet e-book.");
       return;
    }

    setIsDownloading(true);
    setDownloadError(null);
    try {
       // --- NOUVEAU : Utiliser l'ID d'achat de userPurchaseStatus si disponible ---
       // Assurez-vous que userPurchaseStatus contient purchase_id.
       // Sinon, vous devrez le passer ou le récupérer autrement.
       const purchaseId = userPurchaseStatus?.purchase_id;
       if (!purchaseId) {
          throw new Error("ID d'achat non trouvé.");
       }
       // Remplacez par l'URL réelle de votre endpoint de téléchargement
       // En supposant que l'endpoint est /api/payments/purchases/{id}/download/
       // et que PAYMENTS_API_URL est défini dans api.js
       // import { PAYMENTS_API_URL } from '../services/api';
       const downloadUrl = `${process.env.PAYMENTS_API_URL || '/api/payments'}/purchases/${purchaseId}/download/`;
       const response = await apiGet(downloadUrl);

       if (response?.download_url) {
          window.open(response.download_url, '_blank');
          alert('Téléchargement démarré !');
          // Optionnel : Rafraîchir userPurchaseStatus si nécessaire via un callback
          // ou mettre à jour un état local pour décrémenter downloads_remaining
       } else {
          throw new Error("URL de téléchargement non trouvée.");
       }
    } catch (err) {
       console.error("Erreur lors du téléchargement:", err);
       setDownloadError("Échec du téléchargement. Veuillez réessayer.");
       alert("Échec du téléchargement. Veuillez réessayer.");
    } finally {
       setIsDownloading(false);
    }
  };

  const handlePurchaseOrReserve = (actionType) => {
    // Vérifications existantes
    if (userPurchaseStatus?.is_purchased) {
        alert("Vous avez déjà acheté ce livre. Consultez vos achats.");
        return;
    }
    if (userPurchaseStatus?.is_reserved) {
        alert("Vous avez déjà réservé ce livre. Consultez vos réservations.");
        return;
    }
    // Appel du callback parent
    onPurchaseOrReserve(actionType);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
                {book.title}
              </h2>
              {book.subtitle && (
                <p className="text-gray-600 dark:text-gray-400 mt-1">
                  {book.subtitle}
                </p>
              )}
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-1"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Content */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Image */}
            <div className="lg:col-span-1">
              <div className="bg-gray-100 dark:bg-gray-700 rounded-lg p-4 flex items-center justify-center h-64">
                {book.cover_image && !imageError ? (
                  <img
                    src={book.cover_image}
                    alt={book.title}
                    className="h-full w-full object-contain rounded"
                    onError={() => setImageError(true)}
                  />
                ) : (
                  <div className="text-center text-gray-500 dark:text-gray-400">
                    <svg className="w-16 h-16 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <p>Aucune image</p>
                  </div>
                )}
              </div>
            </div>

            {/* Details */}
            <div className="lg:col-span-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Auteur</label>
                    <p className="text-gray-900 dark:text-white">{getAuthorName()}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Catégorie</label>
                    <p className="text-gray-900 dark:text-white">{getCategoryName()}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600 dark:text-gray-400">ISBN</label>
                    <p className="text-gray-900 dark:text-white">{book.isbn || 'Non disponible'}</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Type</label>
                    <p className="text-gray-900 dark:text-white">
                      {book.book_type === 'ebook' ? 'E-book' : 'Livre physique'}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Date de publication</label>
                    <p className="text-gray-900 dark:text-white">{formatDate(book.published_date)}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600 dark:text-gray-400">Statut</label>
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(getBookStatus())}`}>
                      {getBookStatus()}
                    </span>
                  </div>
                </div>
              </div>

              {book.description && (
                <div className="mb-6">
                  <label className="text-sm font-medium text-gray-600 dark:text-gray-400 block mb-2">Description</label>
                  <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed">
                    {book.description}
                  </p>
                </div>
              )}

              {/* Stock info for physical books */}
              {book.book_type === 'physical' && (
                <div className="mb-6">
                  <label className="text-sm font-medium text-gray-600 dark:text-gray-400 block mb-2">Stock</label>
                  <div className="flex items-center gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-gray-900 dark:text-white">
                        {book.copies_available || 0}
                      </div>
                      <div className="text-xs text-gray-600 dark:text-gray-400">Disponibles</div>
                    </div>
                    <div className="text-gray-400">/</div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-gray-900 dark:text-white">
                        {book.copies_total || 0}
                      </div>
                      <div className="text-xs text-gray-600 dark:text-gray-400">Total</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-gray-900 dark:text-white">
                        {book.min_stock_alert || 2}
                      </div>
                      <div className="text-xs text-gray-600 dark:text-gray-400">Alerte</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Download/Reserve/Purchase Info */}
              {!isLibrarianOrAdmin && (
                 <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                   {book.book_type === 'ebook' ? (
                     <>
                       {/* --- NOUVEAU : Section Téléchargement gratuit --- */}
                       {userPurchaseStatus?.is_purchased ? (
                         <div>
                           <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                             Vous avez déjà acheté cet e-book.
                             {userPurchaseStatus?.downloads_remaining !== undefined && (
                               <span className="font-medium">
                                 {` Téléchargements restants : ${userPurchaseStatus.downloads_remaining}`}
                               </span>
                             )}
                           </p>
                           <button
                             onClick={handleDownload} // Utilise la même fonction handleDownload
                             disabled={isDownloading || (userPurchaseStatus?.downloads_remaining !== undefined && userPurchaseStatus.downloads_remaining <= 0)}
                             className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
                               isDownloading || (userPurchaseStatus?.downloads_remaining !== undefined && userPurchaseStatus.downloads_remaining <= 0)
                                 ? 'bg-gray-400 cursor-not-allowed text-white'
                                 : 'bg-green-600 hover:bg-green-700 text-white'
                             }`}
                           >
                             {isDownloading ? (
                               <>
                                 <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                                   <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                   <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                 </svg>
                                 Téléchargement...
                               </>
                             ) : (
                               <>
                                 <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                 </svg>
                                 Télécharger gratuitement
                               </>
                             )}
                           </button>
                           {downloadError && (
                             <p className="text-red-600 dark:text-red-400 text-sm mt-2">{downloadError}</p>
                           )}
                         </div>
                       ) : (
                         <div>
                           <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                             Achetez cet e-book pour le télécharger.
                           </p>
                           <button
                             onClick={() => handlePurchaseOrReserve('purchase')}
                             className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
                           >
                             <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                             </svg>
                             Acheter l'E-book ({new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF' }).format(book.price)})
                           </button>
                         </div>
                       )}
                       {/* --- FIN NOUVEAU --- */}
                     </>
                   ) : (
                     // Livre Physique (logique existante)
                     <>
                       {userPurchaseStatus?.is_purchased ? (
                         <p className="text-sm text-gray-700 dark:text-gray-300">
                           Vous avez déjà acheté ce livre physique. Veuillez le récupérer à la bibliothèque.
                           {userPurchaseStatus?.pickup_code && (
                             <span className="font-medium block mt-1">
                               Code de retrait : <strong>{userPurchaseStatus.pickup_code}</strong>
                             </span>
                           )}
                         </p>
                       ) : userPurchaseStatus?.is_reserved ? (
                         <p className="text-sm text-gray-700 dark:text-gray-300">
                           Vous avez déjà réservé ce livre. Vous serez notifié lorsqu'il sera disponible.
                         </p>
                       ) : book.is_available ? (
                         <div>
                           <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                             Ce livre physique est disponible. Vous pouvez l'acheter.
                           </p>
                           <button
                             onClick={() => handlePurchaseOrReserve('purchase')}
                             className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
                           >
                             <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                             </svg>
                             Acheter ({new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF' }).format(book.price)})
                           </button>
                         </div>
                       ) : (
                         <div>
                           <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                             Ce livre physique n'est pas disponible. Vous pouvez le réserver.
                           </p>
                           <button
                             onClick={() => handlePurchaseOrReserve('reservation')}
                             className="bg-yellow-600 hover:bg-yellow-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
                           >
                             <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                             </svg>
                             Réserver
                           </button>
                         </div>
                       )}
                     </>
                   )}
                 </div>
               )}

              {/* Actions for Librarians/Admins */}
              {isLibrarianOrAdmin && (
                <div className="flex gap-3">
                  <button
                    onClick={onEdit}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    Modifier
                  </button>
                  <button
                    onClick={onDelete}
                    className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Supprimer
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}