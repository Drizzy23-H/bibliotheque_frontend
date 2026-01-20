// src/pages/RecommendationsPage.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { RECOMMENDATIONS_API_URL, apiGet } from '../services/api';

export default function RecommendationsPage() {
  const [recommendations, setRecommendations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchRecommendations = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const recData = await apiGet(`${RECOMMENDATIONS_API_URL}/`);
        console.log('Full Recommendations API Response:', recData);
        setRecommendations(recData.recommendations || []);
      } catch (err) {
        console.error('Erreur lors du chargement des recommandations:', err);
        setError('Impossible de charger les recommandations. Veuillez réessayer.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchRecommendations();
  }, []);

  const handleBookClick = (bookId) => {
    navigate(`/book/${bookId}`);
  };

  const handleRetry = () => {
    window.location.reload();
  };

  const handleExploreCatalog = () => {
    navigate('/catalog');
  };

  // Fonction pour générer un message de recommandation naturel
  const getRecommendationMessage = (book, index) => {
    const reasons = [
      "Basé sur vos lectures récentes",
      "Même auteur que vos livres préférés",
      "Catégorie similaire à vos intérêts",
      "Populaire parmi les lecteurs similaires",
      "Nouveauté qui pourrait vous plaire"
    ];
    
    if (book.recommendation_reason) {
      return book.recommendation_reason;
    }
    
    return reasons[index % reasons.length];
  };

  // Fonction pour obtenir une couleur de badge basée sur le score de similarité
  const getSimilarityBadge = (score) => {
    if (score >= 0.8) return { text: "Très pertinent", color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" };
    if (score >= 0.6) return { text: "Pertinent", color: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200" };
    if (score >= 0.4) return { text: "Potentiellement intéressant", color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200" };
    return { text: "Suggestion", color: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200" };
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">Chargement de vos recommandations...</h3>
            <p className="text-gray-500 dark:text-gray-400 mt-2">Nous préparons des suggestions personnalisées pour vous</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-6 flex items-center justify-center">
        <div className="bg-white dark:bg-gray-800 p-8 rounded-xl shadow-md max-w-md w-full text-center">
          <div className="mx-auto w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Oups !</h3>
          <p className="text-gray-500 dark:text-gray-400 mb-6">{error}</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={handleRetry}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Réessayer
            </button>
            <button
              onClick={handleExploreCatalog}
              className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md shadow-sm text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Explorer le catalogue
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* En-tête avec statistiques */}
        <div className="mb-8 text-center">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-white">
            Vos recommandations personnalisées
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2 max-w-2xl mx-auto">
            Nous avons sélectionné ces livres spécialement pour vous en fonction de vos goûts de lecture
          </p>
          
          {recommendations.length > 0 && (
            <div className="mt-6 flex flex-wrap justify-center gap-4">
              <div className="bg-blue-50 dark:bg-blue-900/20 px-4 py-2 rounded-lg">
                <span className="text-blue-700 dark:text-blue-300 text-sm font-medium">
                  {recommendations.length} suggestion{recommendations.length > 1 ? 's' : ''} trouvée{recommendations.length > 1 ? 's' : ''}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Contenu principal */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          {recommendations.length > 0 ? (
            <div className="p-6">
              {/* Grille de recommandations */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {recommendations.map((book, index) => {
                  const similarityBadge = book.similarity_score !== undefined 
                    ? getSimilarityBadge(book.similarity_score)
                    : null;
                  
                  return (
                    <div
                      key={book.id}
                      className="group bg-gray-50 dark:bg-gray-700 rounded-lg p-5 transition-all duration-300 hover:shadow-lg hover:scale-[1.02] cursor-pointer border border-gray-200 dark:border-gray-600 h-full flex flex-col"
                      onClick={() => handleBookClick(book.id)}
                    >
                      {/* En-tête de la carte */}
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-semibold text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-2">
                            {book.title}
                          </h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                            par {book.author_name || 'Auteur inconnu'}
                          </p>
                        </div>
                        
                        {/* Badge de pertinence */}
                        {similarityBadge && (
                          <span className={`ml-2 px-2 py-1 rounded-full text-xs font-medium ${similarityBadge.color} flex-shrink-0`}>
                            {similarityBadge.text}
                          </span>
                        )}
                      </div>

                      {/* Image/Placeholder */}
                      <div className="flex-shrink-0 mb-4">
                        <div className="h-32 bg-gradient-to-br from-blue-400 to-purple-500 rounded-lg flex items-center justify-center text-white font-bold text-3xl shadow-md group-hover:shadow-lg transition-shadow">
                          {book.title?.charAt(0) || 'L'}
                        </div>
                      </div>

                      {/* Informations du livre */}
                      <div className="flex-1 flex flex-col">
                        {/* Métadonnées */}
                        <div className="space-y-2 mb-3">
                          {book.category && (
                            <div className="flex items-center text-xs text-gray-500 dark:text-gray-400">
                              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                              </svg>
                              {book.category}
                            </div>
                          )}
                          
                          {book.isbn && (
                            <div className="flex items-center text-xs text-gray-500 dark:text-gray-400">
                              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                              ISBN: {book.isbn}
                            </div>
                          )}
                        </div>

                        {/* Raison de la recommandation */}
                        <div className="mt-auto">
                          <p className="text-xs text-blue-600 dark:text-blue-400 italic bg-blue-50 dark:bg-blue-900/20 px-3 py-2 rounded border border-blue-100 dark:border-blue-800">
                            💡 {getRecommendationMessage(book, index)}
                          </p>
                        </div>
                      </div>

                      {/* Indicateur d'action */}
                      <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-600 flex items-center justify-between">
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          Cliquer pour voir les détails
                        </span>
                        <svg className="w-4 h-4 text-gray-400 group-hover:text-blue-500 transform group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Call-to-action supplémentaire */}
              <div className="mt-8 text-center">
                <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg p-6 border border-blue-100 dark:border-blue-800">
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-2">
                    Vous voulez plus de suggestions ?
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    Explorez notre catalogue complet pour découvrir d'autres livres qui pourraient vous intéresser.
                  </p>
                  <button
                    onClick={handleExploreCatalog}
                    className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                  >
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    Explorer le catalogue complet
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* État vide */
            <div className="text-center py-12 px-6">
              <div className="mx-auto w-24 h-24 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mb-6">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Nous apprenons à vous connaître...
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-md mx-auto">
                Pour vous proposer des recommandations personnalisées, nous avons besoin de mieux comprendre vos goûts littéraires.
                Commencez par explorer notre catalogue et emprunter quelques livres !
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  onClick={handleExploreCatalog}
                  className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  Explorer le catalogue
                </button>
                <button
                  onClick={handleRetry}
                  className="inline-flex items-center px-6 py-3 border border-gray-300 dark:border-gray-600 text-base font-medium rounded-md shadow-sm text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Actualiser les recommandations
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}