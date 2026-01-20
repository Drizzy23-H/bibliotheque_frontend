// src/pages/HomePage.jsx
import { useAuthContext } from "../contexts/AuthContext";
import { useRecommendations } from "../hooks/useRecommendations";
import { useState, useEffect } from "react";

export default function HomePage() {
  const { isAuthenticated, user } = useAuthContext();
  const { recommendations, loading } = useRecommendations();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Animation d'entrée
    setIsVisible(true);
  }, []);

  // Images d'illustration (vous pouvez les remplacer par vos propres assets)
  const libraryImage = "https://images.unsplash.com/photo-1507842217343-583bb7270b66?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80";
  const booksImage = "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80";
  const readingImage = "https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1000&q=80";

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 transition-all duration-500">
      <div className="p-6 md:p-8 max-w-6xl mx-auto">
        {/* En-tête avec animation */}
        <div className={`flex justify-between items-center mb-8 transition-all duration-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-xl shadow-sm">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600">
              Bibliothèque Virtuelle
            </h1>
          </div>
        </div>

        {/* Hero Section avec image et animation */}
        <div className={`flex flex-col md:flex-row items-center justify-between mb-12 p-6 rounded-2xl bg-white dark:bg-gray-800 shadow-lg transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <div className="md:w-1/2 mb-6 md:mb-0">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-800 dark:text-gray-100 mb-4 leading-tight">
              Bienvenue dans votre <span className="text-blue-600">Bibliothèque</span> Moderne
            </h1>
            <p className="text-lg text-gray-600 dark:text-gray-300 mb-6 leading-relaxed">
              Découvrez un univers littéraire riche avec notre système de gestion de bibliothèque intuitive et performante.
            </p>
            {!isAuthenticated && (
              <div className="flex gap-4 animate-pulse">
                <a href="/register" className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all duration-300 font-medium shadow-md hover:shadow-lg transform hover:-translate-y-1">
                  Commencer maintenant
                </a>
                <a href="/login" className="px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-all duration-300 font-medium">
                  Se connecter
                </a>
              </div>
            )}
          </div>
          <div className="md:w-1/2">
            <img 
              src={libraryImage} 
              alt="Bibliothèque moderne" 
              className="w-full h-64 md:h-80 object-cover rounded-xl shadow-lg transform hover:scale-105 transition-transform duration-500"
            />
          </div>
        </div>

        {/* Afficher les recommandations si connecté avec animation */}
        {isAuthenticated && (
          <div className={`mb-12 bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-lg transition-all duration-1000 delay-200 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
            <h2 className="text-2xl font-semibold text-gray-800 dark:text-gray-100 mb-6 flex items-center gap-2">
              <span className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </span>
              Bonjour {user?.username}, voici vos recommandations personnalisées
            </h2>
            
            {loading ? (
              <div className="flex justify-center items-center py-8">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
              </div>
            ) : recommendations.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {recommendations.map((book, index) => (
                  <div 
                    key={book.id} 
                    className="bg-gray-50 dark:bg-gray-700 p-4 rounded-xl shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1"
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <div className="h-40 bg-gray-200 dark:bg-gray-600 rounded-lg mb-4 overflow-hidden">
                      <img 
                        src={book.image || booksImage} 
                        alt={book.title} 
                        className="w-full h-full object-cover transition-transform duration-500 hover:scale-110"
                      />
                    </div>
                    <h3 className="font-semibold text-gray-800 dark:text-gray-100 mb-2 line-clamp-1">{book.title}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">{book.author?.name}</p>
                    <div className="flex justify-between items-center mt-3">
                      <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs rounded-full">
                        {book.category?.name}
                      </span>
                      <span className="text-yellow-500 flex items-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                        {book.rating || "4.5"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="mx-auto w-24 h-24 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mb-4">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <p className="text-gray-600 dark:text-gray-300">Aucune recommandation disponible pour le moment.</p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Explorez notre catalogue pour découvrir de nouveaux livres!</p>
              </div>
            )}
          </div>
        )}

        {/* Sections de fonctionnalités avec animations */}
        <div className={`grid grid-cols-1 md:grid-cols-2 gap-8 mb-12 transition-all duration-1000 delay-300 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 p-6 rounded-2xl border border-blue-100 dark:border-blue-800/30 shadow-md hover:shadow-lg transition-all duration-300 group">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-blue-100 dark:bg-blue-800/40 rounded-xl group-hover:scale-110 transition-transform duration-300">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100">Catalogue Exhaustif</h2>
            </div>
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              Explorez notre vaste collection de milliers de livres, magazines et ressources numériques soigneusement sélectionnés.
            </p>
            <img 
              src={booksImage} 
              alt="Collection de livres" 
              className="w-full h-40 object-cover rounded-lg mt-4 shadow-md group-hover:scale-105 transition-transform duration-500"
            />
          </div>

          <div className="bg-gradient-to-br from-green-50 to-teal-50 dark:from-green-900/20 dark:to-teal-900/20 p-6 rounded-2xl border border-green-100 dark:border-green-800/30 shadow-md hover:shadow-lg transition-all duration-300 group">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-green-100 dark:bg-green-800/40 rounded-xl group-hover:scale-110 transition-transform duration-300">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-green-600 dark:text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-100">Espace Personnel</h2>
            </div>
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              Gérez facilement vos emprunts, réservations, historiques de lecture et préférences depuis votre espace dédié.
            </p>
            <img 
              src={readingImage} 
              alt="Personne lisant un livre" 
              className="w-full h-40 object-cover rounded-lg mt-4 shadow-md group-hover:scale-105 transition-transform duration-500"
            />
          </div>
        </div>

        {/* Call-to-action pour les non-authentifiés avec animation */}
        {!isAuthenticated && (
          <div className={`text-center py-10 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-2xl shadow-lg transition-all duration-1000 delay-500 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
            <h2 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-gray-100 mb-4">
              Prêt à explorer notre univers littéraire ?
            </h2>
            <p className="text-gray-600 dark:text-gray-300 mb-6 max-w-2xl mx-auto">
              Rejoignez notre communauté de lecteurs passionnés et accédez à des milliers de ressources gratuitement.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a href="/register" className="px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-xl transition-all duration-300 font-medium shadow-lg hover:shadow-xl transform hover:-translate-y-1">
                Créer un compte gratuit
              </a>
              <a href="/login" className="px-8 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-gray-800 rounded-xl transition-all duration-300 font-medium">
                Se connecter
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}