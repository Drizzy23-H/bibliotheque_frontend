export default function Footer() {
  return (
    <footer className="w-full py-6 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 text-center text-gray-600 dark:text-gray-300 transition-colors duration-300">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm">
            © {new Date().getFullYear()} Bibliothèque. Tous droits réservés.
          </p>
          <div className="flex items-center justify-center gap-2 text-sm">
            <span>Développé par</span>
            <span className="font-medium text-blue-600 dark:text-blue-400">Ben</span>
          </div>
        </div>
        
        {/* Lien vers le haut de page */}
        <div className="mt-4 flex justify-center">
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors"
            aria-label="Retour en haut de la page"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
            </svg>
            Haut de page
          </button>
        </div>
      </div>
    </footer>
  );
}