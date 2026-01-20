// src/pages/CatalogPage.jsx
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuthContext } from '../contexts/AuthContext';
import { CATALOG_API_URL, CIRCULATION_API_URL, PAYMENTS_API_URL, apiGet, apiPost } from '../services/api';
import PaymentModal from '../components/PaymentModal';
import ReservationModal from '../components/ReservationModal';
import { Link } from 'react-router-dom';

// Liste de couvertures par défaut pour les livres sans image
const DEFAULT_COVERS = [
  'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&h=600&fit=crop',
  'https://images.unsplash.com/photo-1532012197267-da84d127e765?w=400&h=600&fit=crop',
  'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400&h=600&fit=crop',
  'https://images.unsplash.com/photo-1516979187457-637abb203953?w=400&h=600&fit=crop',
  'https://images.unsplash.com/photo-1551029506-0807df4e2031?w=400&h=600&fit=crop'
];

// Composant pour l'affichage en cartes
const CardView = ({ books, getAuthorName, formatPrice, isBookPurchased, isBookLoaned, isBookReserved, getActionButtonText, getActionButtonClass, isActionDisabled, handleReserveClick, getDefaultCover, handleDownloadEbook, downloadingBooks, downloadErrors, getPurchaseInfo }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
    {books.map((book) => {
      const isPurchased = isBookPurchased(book.id);
      const isLoaned = isBookLoaned(book.id);
      const isReserved = isBookReserved(book.id);
      const userStatus = isPurchased ? 'Acheté' : isLoaned ? 'Emprunté' : isReserved ? 'Réservé' : null;
      
      const isEbook = book.book_type === 'ebook';
      const purchaseInfo = isEbook ? getPurchaseInfo(book.id) : null;
      const isDownloadable = isEbook && isPurchased && purchaseInfo && 
                            (purchaseInfo.can_download || 
                              (purchaseInfo.status === 'paid' && 
                              (purchaseInfo.downloads_remaining === undefined || purchaseInfo.downloads_remaining > 0)));

      return (
        <div key={book.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6 hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border border-gray-200 dark:border-gray-700 group relative">
          
          {userStatus && (
            <div className="absolute top-4 right-4 bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 px-2 py-1 rounded-full text-xs font-medium">
              {userStatus}
            </div>
          )}

          <div className="mb-4 h-48 bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg flex items-center justify-center overflow-hidden">
            <img
              src={book.cover_image || getDefaultCover(book.id)}
              alt={book.title}
              className="h-40 w-32 object-cover rounded shadow-md transition-transform duration-300 group-hover:scale-105"
              onError={(e) => {
                e.target.src = getDefaultCover(book.id);
              }}
            />
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white line-clamp-2">
              <Link
                to={`/book/${book.id}`}
                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                {book.title || 'Titre inconnu'}
              </Link>
            </h3>

            <p className="text-gray-600 dark:text-gray-400 text-sm">
              <span className="font-medium">Auteur:</span>{' '}
              {getAuthorName(book)}
            </p>

            <div className="flex items-center justify-between">
              <span className="text-lg font-bold text-blue-600 dark:text-blue-400">
                {formatPrice(book.price)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                book.is_available 
                  ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' 
                  : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
              }`}>
                {book.is_available ? 'Disponible' : 'Indisponible'}
              </span>

              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
                {book.book_type === 'ebook' ? 'E-book' : 'Physique'}
              </span>
            </div>

            {isDownloadable ? (
              <div className="space-y-2">
                <button
                  onClick={() => handleDownloadEbook(book)}
                  disabled={downloadingBooks[book.id]}
                  className={`w-full py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 ${
                    downloadingBooks[book.id] 
                      ? 'bg-gray-400 cursor-not-allowed text-white' 
                      : 'bg-green-600 hover:bg-green-700 text-white'
                  }`}
                >
                  {downloadingBooks[book.id] ? (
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
                {downloadErrors[book.id] && (
                  <p className="text-red-600 dark:text-red-400 text-xs text-center">
                    {downloadErrors[book.id]}
                  </p>
                )}
              </div>
            ) : (
              <button
                onClick={() => handleReserveClick(book)}
                disabled={isActionDisabled(book)}
                className={`w-full py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 ${
                  getActionButtonClass(book)
                } ${isActionDisabled(book) ? 'cursor-not-allowed' : ''}`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
                {getActionButtonText(book)}
              </button>
            )}
          </div>
        </div>
      );
    })}
  </div>
);

// Composant pour l'affichage en liste
const ListView = ({ books, getAuthorName, formatPrice, isBookPurchased, isBookLoaned, isBookReserved, getActionButtonText, getActionButtonClass, isActionDisabled, handleReserveClick, getDefaultCover, handleDownloadEbook, downloadingBooks, downloadErrors, getPurchaseInfo }) => (
  <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md border border-gray-200 dark:border-gray-700 overflow-hidden">
    {books.map((book, index) => {
      const isPurchased = isBookPurchased(book.id);
      const isLoaned = isBookLoaned(book.id);
      const isReserved = isBookReserved(book.id);
      const userStatus = isPurchased ? 'Acheté' : isLoaned ? 'Emprunté' : isReserved ? 'Réservé' : null;
      
      const isEbook = book.book_type === 'ebook';
      const purchaseInfo = isEbook ? getPurchaseInfo(book.id) : null;
      const isDownloadable = isEbook && isPurchased && purchaseInfo && 
                            (purchaseInfo.can_download || 
                              (purchaseInfo.status === 'paid' && 
                              (purchaseInfo.downloads_remaining === undefined || purchaseInfo.downloads_remaining > 0)));

      return (
        <div key={book.id} className={`p-6 ${index !== books.length - 1 ? 'border-b border-gray-200 dark:border-gray-700' : ''} hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors`}>
          <div className="flex gap-4">
            <div className="flex-shrink-0">
              <div className="w-20 h-28 bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg flex items-center justify-center overflow-hidden">
                <img
                  src={book.cover_image || getDefaultCover(book.id)}
                  alt={book.title}
                  className="w-16 h-24 object-cover rounded shadow-md"
                  onError={(e) => {
                    e.target.src = getDefaultCover(book.id);
                  }}
                />
              </div>
            </div>
            
            <div className="flex-grow">
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                <div className="flex-grow">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
                      <Link
                        to={`/book/${book.id}`}
                        className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                      >
                        {book.title || 'Titre inconnu'}
                      </Link>
                    </h3>
                    {userStatus && (
                      <span className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 px-2 py-1 rounded-full text-xs font-medium ml-2 flex-shrink-0">
                        {userStatus}
                      </span>
                    )}
                  </div>
                  
                  <p className="text-gray-600 dark:text-gray-400 mb-2">
                    <span className="font-medium">Auteur:</span> {getAuthorName(book)}
                  </p>
                  
                  <div className="flex flex-wrap gap-2 mb-3">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      book.is_available 
                        ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' 
                        : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                    }`}>
                      {book.is_available ? 'Disponible' : 'Indisponible'}
                    </span>
                    
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
                      {book.book_type === 'ebook' ? 'E-book' : 'Physique'}
                    </span>
                    
                    <span className="text-lg font-bold text-blue-600 dark:text-blue-400">
                      {formatPrice(book.price)}
                    </span>
                  </div>
                </div>
                
                <div className="flex-shrink-0 w-full lg:w-48">
                  {isDownloadable ? (
                    <div className="space-y-2">
                      <button
                        onClick={() => handleDownloadEbook(book)}
                        disabled={downloadingBooks[book.id]}
                        className={`w-full py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 ${
                          downloadingBooks[book.id] 
                            ? 'bg-gray-400 cursor-not-allowed text-white' 
                            : 'bg-green-600 hover:bg-green-700 text-white'
                        }`}
                      >
                        {downloadingBooks[book.id] ? (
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
                            Télécharger
                          </>
                        )}
                      </button>
                      {downloadErrors[book.id] && (
                        <p className="text-red-600 dark:text-red-400 text-xs text-center">
                          {downloadErrors[book.id]}
                        </p>
                      )}
                    </div>
                  ) : (
                    <button
                      onClick={() => handleReserveClick(book)}
                      disabled={isActionDisabled(book)}
                      className={`w-full py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 ${
                        getActionButtonClass(book)
                      } ${isActionDisabled(book) ? 'cursor-not-allowed' : ''}`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                      </svg>
                      {getActionButtonText(book)}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    })}
  </div>
);

// Composant pour l'affichage en tableau
const TableView = ({ books, getAuthorName, formatPrice, isBookPurchased, isBookLoaned, isBookReserved, getActionButtonText, getActionButtonClass, isActionDisabled, handleReserveClick, handleDownloadEbook, downloadingBooks, downloadErrors, getPurchaseInfo }) => (
  <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md border border-gray-200 dark:border-gray-700 overflow-hidden">
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Livre</th>
            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Auteur</th>
            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Type</th>
            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Disponibilité</th>
            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Prix</th>
            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
          {books.map((book) => {
            const isPurchased = isBookPurchased(book.id);
            const isLoaned = isBookLoaned(book.id);
            const isReserved = isBookReserved(book.id);
            const userStatus = isPurchased ? 'Acheté' : isLoaned ? 'Emprunté' : isReserved ? 'Réservé' : null;
            
            const isEbook = book.book_type === 'ebook';
            const purchaseInfo = isEbook ? getPurchaseInfo(book.id) : null;
            const isDownloadable = isEbook && isPurchased && purchaseInfo && 
                                  (purchaseInfo.can_download || 
                                    (purchaseInfo.status === 'paid' && 
                                    (purchaseInfo.downloads_remaining === undefined || purchaseInfo.downloads_remaining > 0)));

            return (
              <tr key={book.id} className="hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-14 bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded flex items-center justify-center overflow-hidden flex-shrink-0">
                      <img
                        src={book.cover_image}
                        alt={book.title}
                        className="w-8 h-12 object-cover rounded"
                        onError={(e) => {
                          e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iNDgiIHZpZXdCb3g9IjAgMCAzMiA0OCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjMyIiBoZWlnaHQ9IjQ4IiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik0xMiAxOEgyMFYyNkgxMloiIGZpbGw9IiM5Q0EzQkYiLz4KPHBhdGggZD0iTTggMTBIMjRWMzRINFYxNFYxMFoiIGZpbGw9IiM2QjcxODMiLz4KPC9zdmc+';
                        }}
                      />
                    </div>
                    <div>
                      <Link
                        to={`/book/${book.id}`}
                        className="font-medium text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                      >
                        {book.title}
                      </Link>
                      {userStatus && (
                        <span className="block text-xs text-blue-600 dark:text-blue-400 mt-1">{userStatus}</span>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                  {getAuthorName(book)}
                </td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
                    {book.book_type === 'ebook' ? 'E-book' : 'Physique'}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                    book.is_available 
                      ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' 
                      : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                  }`}>
                    {book.is_available ? 'Disponible' : 'Indisponible'}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm font-semibold text-blue-600 dark:text-blue-400">
                  {formatPrice(book.price)}
                </td>
                <td className="px-6 py-4">
                  {isDownloadable ? (
                    <div className="space-y-1">
                      <button
                        onClick={() => handleDownloadEbook(book)}
                        disabled={downloadingBooks[book.id]}
                        className={`w-full py-2 px-3 rounded-lg transition-colors flex items-center justify-center gap-2 text-xs ${
                          downloadingBooks[book.id] 
                            ? 'bg-gray-400 cursor-not-allowed text-white' 
                            : 'bg-green-600 hover:bg-green-700 text-white'
                        }`}
                      >
                        {downloadingBooks[book.id] ? (
                          <>
                            <svg className="animate-spin -ml-1 mr-1 h-3 w-3 text-white" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Téléch...
                          </>
                        ) : (
                          <>
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                            Télécharger
                          </>
                        )}
                      </button>
                      {downloadErrors[book.id] && (
                        <p className="text-red-600 dark:text-red-400 text-xs">
                          {downloadErrors[book.id]}
                        </p>
                      )}
                    </div>
                  ) : (
                    <button
                      onClick={() => handleReserveClick(book)}
                      disabled={isActionDisabled(book)}
                      className={`w-full py-2 px-3 rounded-lg transition-colors flex items-center justify-center gap-2 text-xs ${
                        getActionButtonClass(book)
                      } ${isActionDisabled(book) ? 'cursor-not-allowed' : ''}`}
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                      </svg>
                      {getActionButtonText(book)}
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  </div>
);

export default function CatalogPage() {
  const [books, setBooks] = useState([]);
  const [userPurchases, setUserPurchases] = useState([]);
  const [userLoans, setUserLoans] = useState([]);
  const [userReservations, setUserReservations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState(null);
  const [selectedBook, setSelectedBook] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showReservationModal, setShowReservationModal] = useState(false);
  const [filters, setFilters] = useState({
    category: '',
    bookType: '',
    availability: '',
    priceRange: '',
    showPurchased: false
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalBooks, setTotalBooks] = useState(0);
  const booksPerPage = 12;
  const [downloadingBooks, setDownloadingBooks] = useState({});
  const [downloadErrors, setDownloadErrors] = useState({});
  const [lastUpdate, setLastUpdate] = useState(Date.now());
  const [viewMode, setViewMode] = useState('cards'); // 'cards', 'list', 'table'
  const { user, isAuthenticated } = useAuthContext();

  // Mémoïsation de la fonction de récupération des données
  const fetchUserData = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      const purchasesData = await apiGet(`${PAYMENTS_API_URL}/my-purchases/`);
      setUserPurchases(Array.isArray(purchasesData) ? purchasesData : []);

      const loansData = await apiGet(`${CIRCULATION_API_URL}/loans/`);
      setUserLoans(Array.isArray(loansData) ? loansData : []);

      const reservationsData = await apiGet(`${CIRCULATION_API_URL}/reservations/`);
      setUserReservations(Array.isArray(reservationsData) ? reservationsData : []);
    } catch (error) {
      console.error('Erreur lors du chargement des données utilisateur:', error);
    }
  }, [isAuthenticated]);

  const fetchBooks = useCallback(async (page = 1) => {
    try {
      setIsLoading(true);
      setError(null);

      // Construire l'URL avec les paramètres de pagination
      const params = new URLSearchParams({
        page: page,
        page_size: booksPerPage
      });

      // Ajouter les filtres de recherche si présents
      if (searchTerm) {
        params.append('search', searchTerm);
      }
      if (filters.category) {
        params.append('category', filters.category);
      }
      if (filters.bookType) {
        params.append('book_type', filters.bookType);
      }
      if (filters.availability) {
        params.append('availability', filters.availability);
      }
      if (filters.priceRange) {
        params.append('price_range', filters.priceRange);
      }

      const booksData = await apiGet(`${CATALOG_API_URL}/books/?${params.toString()}`);
      
      let booksArray = [];
      let totalCount = 0;
      
      if (Array.isArray(booksData)) {
        booksArray = booksData;
        totalCount = booksArray.length;
      } else if (booksData && typeof booksData === 'object') {
        booksArray = booksData.results || [];
        totalCount = booksData.count || booksArray.length;
      }

      // Vérifier la disponibilité en temps réel pour chaque livre
      const booksWithAvailability = await Promise.all(
        booksArray.map(async (book) => {
          try {
            const loansResponse = await apiGet(`${CIRCULATION_API_URL}/loans/`);
            const activeLoans = Array.isArray(loansResponse) 
              ? loansResponse.filter(loan => 
                  loan.book?.id === book.id && !loan.returned_date
                )
              : [];
            
            const reservationsResponse = await apiGet(`${CIRCULATION_API_URL}/reservations/`);
            const activeReservations = Array.isArray(reservationsResponse)
              ? reservationsResponse.filter(res => 
                  res.book?.id === book.id && res.is_active
                )
              : [];

            const isActuallyAvailable = book.copies_available > 0 && 
                                      activeLoans.length < book.copies_available &&
                                      activeReservations.length === 0;

            return {
              ...book,
              is_available: isActuallyAvailable,
              copies_available: Math.max(0, book.copies_available - activeLoans.length)
            };
          } catch (error) {
            console.error(`Erreur lors de la vérification de disponibilité pour le livre ${book.id}:`, error);
            return book;
          }
        })
      );

      setBooks(booksWithAvailability);
      setTotalBooks(totalCount);
      setTotalPages(Math.ceil(totalCount / booksPerPage));
      setCurrentPage(page);
      setLastUpdate(Date.now());
    } catch (error) {
      console.error('Erreur lors du chargement des livres:', error);
      setError(error.message || 'Impossible de charger les livres. Veuillez réessayer plus tard.');
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm, filters]);

  useEffect(() => {
    const loadData = async () => {
      await fetchBooks(currentPage);
      if (isAuthenticated) {
        await fetchUserData();
      }
    };
    loadData();
  }, [fetchBooks, fetchUserData, isAuthenticated, currentPage]);

  // Fonction pour vérifier si un livre est déjà acheté par l'utilisateur
  const isBookPurchased = useCallback((bookId) => {
    return userPurchases.some(purchase => 
      purchase.book?.id === bookId && 
      purchase.status !== 'cancelled' && 
      purchase.status !== 'refunded'
    );
  }, [userPurchases]);

  const getPurchaseInfo = useCallback((bookId) => {
    return userPurchases.find(purchase => 
      purchase.book?.id === bookId && 
      purchase.status !== 'cancelled' && 
      purchase.status !== 'refunded'
    );
  }, [userPurchases]);

  const isBookLoaned = useCallback((bookId) => {
    return userLoans.some(loan => 
      loan.book?.id === bookId && 
      !loan.returned_date
    );
  }, [userLoans]);

  const isBookReserved = useCallback((bookId) => {
    return userReservations.some(reservation => 
      reservation.book?.id === bookId && 
      reservation.is_active
    );
  }, [userReservations]);

  const getDefaultCover = (bookId) => {
    const index = bookId % DEFAULT_COVERS.length;
    return DEFAULT_COVERS[index];
  };

  const handleDownloadEbook = async (book) => {
    if (book.book_type !== 'ebook') {
      alert("Le téléchargement n'est disponible que pour les e-books.");
      return;
    }

    const purchaseInfo = getPurchaseInfo(book.id);
    if (!purchaseInfo) {
      alert("Erreur: Information d'achat introuvable.");
      return;
    }

    if (purchaseInfo.downloads_remaining !== undefined && purchaseInfo.downloads_remaining <= 0) {
      setDownloadErrors(prev => ({ ...prev, [book.id]: "Vous avez atteint la limite de téléchargements pour cet e-book." }));
      return;
    }

    setDownloadingBooks(prev => ({ ...prev, [book.id]: true }));
    setDownloadErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[book.id];
      return newErrors;
    });

    try {
      const downloadUrl = `${CATALOG_API_URL}/books/${book.id}/download-ebook/`;
      const token = localStorage.getItem('access');
      
      if (!token) {
        throw new Error("Token d'authentification manquant");
      }

      const response = await fetch(downloadUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include'
      });

      if (!response.ok) {
        throw new Error(`Erreur ${response.status}: ${response.statusText}`);
      }

      const contentType = response.headers.get('content-type');
      
      if (contentType && contentType.includes('application/pdf')) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        
        const contentDisposition = response.headers.get('content-disposition');
        let filename = `${book.title.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;
        
        if (contentDisposition) {
          const filenameMatch = contentDisposition.match(/filename="?(.+)"?/);
          if (filenameMatch && filenameMatch[1]) {
            filename = filenameMatch[1];
          }
        }
        
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        
        await fetchUserData();
        
      } else {
        try {
          const data = await response.json();
          if (data.redirect_url) {
            window.open(data.redirect_url, '_blank');
          } else {
            throw new Error('Format de réponse inattendu');
          }
        } catch (jsonError) {
          throw new Error('Réponse serveur inattendue');
        }
      }

    } catch (err) {
      console.error("Erreur lors du téléchargement:", err);
      const errorMsg = err.message || "Échec du téléchargement. Veuillez réessayer.";
      setDownloadErrors(prev => ({ ...prev, [book.id]: errorMsg }));
    } finally {
      setDownloadingBooks(prev => ({ ...prev, [book.id]: false }));
    }
  };

  // Filtrage et recherche mémoïsés
  const filteredBooks = useMemo(() => {
    return books.filter(book => {
      const matchesSearch = searchTerm === '' || 
        book.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        book.author_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        book.author?.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        book.author?.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        book.isbn?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        book.category?.name?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory = !filters.category || book.category?.name === filters.category;
      const matchesBookType = !filters.bookType || book.book_type === filters.bookType;
      const matchesAvailability = !filters.availability || 
        (filters.availability === 'available' && book.is_available) ||
        (filters.availability === 'unavailable' && !book.is_available);

      const matchesPriceRange = !filters.priceRange || (
        filters.priceRange === 'free' ? (book.price === 0 || book.price === null) :
        filters.priceRange === 'under10' ? book.price > 0 && book.price <= 10 :
        filters.priceRange === '10-20' ? book.price > 10 && book.price <= 20 :
        filters.priceRange === 'over20' ? book.price > 20 : true
      );

      const matchesPurchaseFilter = filters.showPurchased || 
        (!isBookPurchased(book.id) && !isBookLoaned(book.id) && !isBookReserved(book.id));

      return matchesSearch && matchesCategory && matchesBookType && 
             matchesAvailability && matchesPriceRange && matchesPurchaseFilter;
    });
  }, [books, searchTerm, filters, isBookPurchased, isBookLoaned, isBookReserved, lastUpdate]);

  const categories = useMemo(() => {
    const uniqueCategories = new Set();
    books.forEach(book => {
      if (book.category?.name) {
        uniqueCategories.add(book.category.name);
      }
    });
    return Array.from(uniqueCategories).sort();
  }, [books]);

  const handleReserveClick = async (book) => {
    if (!isAuthenticated) {
      alert('Veuillez vous connecter pour réserver un livre');
      return;
    }

    try {
      setSelectedBook(book);
      if (book.book_type === 'ebook') {
        setShowPaymentModal(true);
      } else {
        setShowReservationModal(true);
      }
    } catch (error) {
      console.error('Erreur lors de la réservation:', error);
      alert('Erreur lors de la réservation. Veuillez réessayer.');
    }
  };

  const handlePaymentSuccess = async () => {
    await fetchBooks(currentPage);
    await fetchUserData();
    setShowPaymentModal(false);
    setSelectedBook(null);
    alert('Achat effectué avec succès ! Le livre a été ajouté à votre bibliothèque.');
  };

  const handleReservationSuccess = async () => {
    await fetchBooks(currentPage);
    await fetchUserData();
    setShowReservationModal(false);
    setSelectedBook(null);
    alert('Réservation effectuée avec succès !');
  };

  const handlePaymentClose = () => {
    setShowPaymentModal(false);
    setSelectedBook(null);
  };

  const handleReservationClose = () => {
    setShowReservationModal(false);
    setSelectedBook(null);
  };

  const getAuthorName = (book) => {
    if (book.author_name) return book.author_name;
    if (book.author?.full_name) return book.author.full_name;
    if (book.author?.first_name || book.author?.last_name) {
      return `${book.author.first_name || ''} ${book.author.last_name || ''}`.trim();
    }
    return 'Auteur inconnu';
  };

  const formatPrice = (price) => {
    if (price === 0 || price === null || price === undefined) return 'Gratuit';
    const numericPrice = typeof price === 'string' ? parseFloat(price) : price;
    if (isNaN(numericPrice)) return 'Gratuit';
    if (numericPrice === 0) return 'Gratuit';
    return `${numericPrice.toFixed(2)} €`;
  };

  const getActionButtonText = (book) => {
    if (isBookPurchased(book.id)) {
      if (book.book_type === 'ebook') {
         return 'Déjà acheté';
      }
      return 'Déjà acheté';
    }
    if (isBookLoaned(book.id)) {
      return 'Déjà emprunté';
    }
    if (isBookReserved(book.id)) {
      return 'Déjà réservé';
    }
    if (book.book_type === 'physical') {
      return book.is_available ? 'Emprunter' : 'Réserver';
    }
    return 'Acheter maintenant';
  };

  const getActionButtonClass = (book) => {
    if (isBookPurchased(book.id) && book.book_type !== 'ebook') {
      return 'bg-gray-400 text-white cursor-not-allowed';
    }
    if (isBookLoaned(book.id) || isBookReserved(book.id)) {
      return 'bg-gray-400 text-white cursor-not-allowed';
    }
    if (book.book_type === 'physical' && !book.is_available) {
      return 'bg-orange-600 hover:bg-orange-700 text-white';
    }
    return 'bg-blue-600 hover:bg-blue-700 text-white';
  };

  const isActionDisabled = (book) => {
    const isPurchased = isBookPurchased(book.id);
    const isLoaned = isBookLoaned(book.id);
    const isReserved = isBookReserved(book.id);
    
    if (isPurchased && book.book_type === 'ebook') {
        return true; 
    }
    
    return isPurchased || isLoaned || isReserved;
  };

  const resetFilters = () => {
    setSearchTerm('');
    setFilters({ 
      category: '', 
      bookType: '', 
      availability: '', 
      priceRange: '',
      showPurchased: false 
    });
    setCurrentPage(1);
  };

  // Fonctions de pagination
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const renderPagination = () => {
    if (totalPages <= 1) return null;

    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    const pages = [];
    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return (
      <div className="flex flex-col items-center gap-4 mt-8">
        <div className="flex items-center gap-2">
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className={`p-2 rounded-lg ${
              currentPage === 1 
                ? 'bg-gray-200 dark:bg-gray-700 text-gray-400 cursor-not-allowed' 
                : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
            }`}
            aria-label="Page précédente"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          {startPage > 1 && (
            <>
              <button
                onClick={() => handlePageChange(1)}
                className="px-3 py-2 rounded-lg bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                1
              </button>
              {startPage > 2 && (
                <span className="px-2 py-2 text-gray-500 dark:text-gray-400">...</span>
              )}
            </>
          )}

          {pages.map(page => (
            <button
              key={page}
              onClick={() => handlePageChange(page)}
              className={`px-3 py-2 rounded-lg ${
                currentPage === page
                  ? 'bg-blue-600 text-white'
                  : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              {page}
            </button>
          ))}

          {endPage < totalPages && (
            <>
              {endPage < totalPages - 1 && (
                <span className="px-2 py-2 text-gray-500 dark:text-gray-400">...</span>
              )}
              <button
                onClick={() => handlePageChange(totalPages)}
                className="px-3 py-2 rounded-lg bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                {totalPages}
              </button>
            </>
          )}

          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className={`p-2 rounded-lg ${
              currentPage === totalPages 
                ? 'bg-gray-200 dark:bg-gray-700 text-gray-400 cursor-not-allowed' 
                : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
            }`}
            aria-label="Page suivante"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        <div className="text-sm text-gray-600 dark:text-gray-400">
          Page {currentPage} sur {totalPages} • {totalBooks} livre{totalBooks !== 1 ? 's' : ''} au total
        </div>
      </div>
    );
  };

  // Rendu conditionnel selon le mode d'affichage
  const renderBooks = () => {
    switch (viewMode) {
      case 'list':
        return (
          <ListView
            books={filteredBooks}
            getAuthorName={getAuthorName}
            formatPrice={formatPrice}
            isBookPurchased={isBookPurchased}
            isBookLoaned={isBookLoaned}
            isBookReserved={isBookReserved}
            getActionButtonText={getActionButtonText}
            getActionButtonClass={getActionButtonClass}
            isActionDisabled={isActionDisabled}
            handleReserveClick={handleReserveClick}
            getDefaultCover={getDefaultCover}
            handleDownloadEbook={handleDownloadEbook}
            downloadingBooks={downloadingBooks}
            downloadErrors={downloadErrors}
            getPurchaseInfo={getPurchaseInfo}
          />
        );
      case 'table':
        return (
          <TableView
            books={filteredBooks}
            getAuthorName={getAuthorName}
            formatPrice={formatPrice}
            isBookPurchased={isBookPurchased}
            isBookLoaned={isBookLoaned}
            isBookReserved={isBookReserved}
            getActionButtonText={getActionButtonText}
            getActionButtonClass={getActionButtonClass}
            isActionDisabled={isActionDisabled}
            handleReserveClick={handleReserveClick}
            handleDownloadEbook={handleDownloadEbook}
            downloadingBooks={downloadingBooks}
            downloadErrors={downloadErrors}
            getPurchaseInfo={getPurchaseInfo}
          />
        );
      default:
        return (
          <CardView
            books={filteredBooks}
            getAuthorName={getAuthorName}
            formatPrice={formatPrice}
            isBookPurchased={isBookPurchased}
            isBookLoaned={isBookLoaned}
            isBookReserved={isBookReserved}
            getActionButtonText={getActionButtonText}
            getActionButtonClass={getActionButtonClass}
            isActionDisabled={isActionDisabled}
            handleReserveClick={handleReserveClick}
            getDefaultCover={getDefaultCover}
            handleDownloadEbook={handleDownloadEbook}
            downloadingBooks={downloadingBooks}
            downloadErrors={downloadErrors}
            getPurchaseInfo={getPurchaseInfo}
          />
        );
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-6 flex justify-center items-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Chargement des livres...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-white mb-2">
            Catalogue des Livres
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            {totalBooks} livre{totalBooks !== 1 ? 's' : ''} trouvé{totalBooks !== 1 ? 's' : ''}
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
          {/* Sélecteur de mode d'affichage */}
          <div className="flex items-center gap-1 bg-white dark:bg-gray-800 rounded-lg border border-gray-300 dark:border-gray-700 p-1">
            <button
              onClick={() => setViewMode('cards')}
              className={`p-2 rounded-md transition-colors ${
                viewMode === 'cards' 
                  ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' 
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
              title="Vue en cartes"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-md transition-colors ${
                viewMode === 'list' 
                  ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' 
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
              title="Vue en liste"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
              </svg>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-2 rounded-md transition-colors ${
                viewMode === 'table' 
                  ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' 
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
              title="Vue en tableau"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </button>
          </div>

          <button
            onClick={() => {
              fetchBooks(currentPage);
              if (isAuthenticated) fetchUserData();
            }}
            className="bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Actualiser
          </button>
        </div>
      </div>

      {/* Filtres et recherche */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 mb-8">
        {/* Barre de recherche */}
        <div className="lg:col-span-2">
          <div className="relative">
            <input
              type="text"
              placeholder="Rechercher un livre, auteur, catégorie ou ISBN..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full p-3 pl-10 border border-gray-300 rounded-lg dark:bg-gray-800 dark:border-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <svg className="w-5 h-5 text-gray-400 absolute left-3 top-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>

        {/* Filtre par catégorie */}
        <select
          value={filters.category}
          onChange={(e) => {
            setFilters(prev => ({ ...prev, category: e.target.value }));
            setCurrentPage(1);
          }}
          className="p-3 border border-gray-300 rounded-lg dark:bg-gray-800 dark:border-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Toutes les catégories</option>
          {categories.map(category => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>

        {/* Filtre par prix */}
        <select
          value={filters.priceRange}
          onChange={(e) => {
            setFilters(prev => ({ ...prev, priceRange: e.target.value }));
            setCurrentPage(1);
          }}
          className="p-3 border border-gray-300 rounded-lg dark:bg-gray-800 dark:border-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Tous les prix</option>
          <option value="free">Gratuit</option>
          <option value="under10">Moins de 10€</option>
          <option value="10-20">10€ - 20€</option>
          <option value="over20">Plus de 20€</option>
        </select>

        {/* Filtre par disponibilité */}
        <select
          value={filters.availability}
          onChange={(e) => {
            setFilters(prev => ({ ...prev, availability: e.target.value }));
            setCurrentPage(1);
          }}
          className="p-3 border border-gray-300 rounded-lg dark:bg-gray-800 dark:border-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Tous les statuts</option>
          <option value="available">Disponible</option>
          <option value="unavailable">Indisponible</option>
        </select>

        {/* Filtre pour afficher/masquer les livres déjà achetés */}
        {isAuthenticated && (
          <label className="flex items-center space-x-2 p-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg">
            <input
              type="checkbox"
              checked={filters.showPurchased}
              onChange={(e) => {
                setFilters(prev => ({ ...prev, showPurchased: e.target.checked }));
                setCurrentPage(1);
              }}
              className="rounded text-blue-600 focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">Afficher les achetés</span>
          </label>
        )}
      </div>

      {/* Bouton de réinitialisation */}
      {(searchTerm || filters.category || filters.availability || filters.priceRange || filters.showPurchased) && (
        <div className="mb-6">
          <button
            onClick={resetFilters}
            className="bg-gray-500 hover:bg-gray-600 text-white py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Réinitialiser les filtres
          </button>
        </div>
      )}

      {/* Liste des livres selon le mode d'affichage */}
      {renderBooks()}

      {/* Pagination */}
      {renderPagination()}

      {filteredBooks.length === 0 && !isLoading && (
        <div className="text-center py-16">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-8 max-w-md mx-auto">
            <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 115.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              {searchTerm || filters.category || filters.availability ? 'Aucun résultat' : 'Aucun livre disponible'}
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mb-4">
              {filters.showPurchased 
                ? 'Vous n\'avez pas encore acheté de livres' 
                : searchTerm || filters.category || filters.availability
                  ? 'Essayez de modifier vos critères de recherche'
                  : 'Le catalogue est vide pour le moment'
              }
            </p>
            {(searchTerm || filters.category || filters.availability || filters.showPurchased) && (
              <button
                onClick={resetFilters}
                className="bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg transition-colors"
              >
                Réinitialiser les filtres
              </button>
            )}
          </div>
        </div>
      )}

      {showPaymentModal && selectedBook && (
        <PaymentModal
          book={selectedBook}
          onClose={handlePaymentClose}
          onSuccess={handlePaymentSuccess}
        />
      )}

      {showReservationModal && selectedBook && (
        <ReservationModal
          book={selectedBook}
          onClose={handleReservationClose}
          onSuccess={handleReservationSuccess}
        />
      )}
    </div>
  );
}