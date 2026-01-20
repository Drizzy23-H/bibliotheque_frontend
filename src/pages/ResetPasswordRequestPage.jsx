// src/pages/ResetPasswordRequestPage.jsx
import { useState } from "react";
// Note: Nous n'importons plus apiPost car nous utiliserons fetch directement

export default function ResetPasswordRequestPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setIsLoading(true);

    // Validation basique de l'email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Veuillez entrer une adresse email valide.");
      setIsLoading(false);
      return;
    }

    try {
      // Utilisation de fetch directement pour l'endpoint public
      // Assurez-vous que AUTH_API_URL est correctement défini dans vos imports
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'}/api/auth/reset-password-request/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // NE PAS inclure Authorization ici
        },
        body: JSON.stringify({ email: email })
      });

      if (response.ok) {
        // Succès - Afficher le message standard (ne révèle pas si l'email existe)
        setMessage("✅ Si un compte existe avec cet email, un lien de réinitialisation a été envoyé.");
      } else {
        // Gérer les erreurs HTTP
        let errorMessage = "❌ Une erreur est survenue. Veuillez réessayer.";
        try {
          const errorData = await response.json();
          if (errorData.detail) {
            // Utiliser le message détaillé du backend si disponible
            errorMessage = `❌ ${errorData.detail}`;
          }
        } catch (parseError) {
          // Si le parsing JSON échoue, utiliser le message générique
        }
        setError(errorMessage);
      }
    } catch (err) {
      console.error("Erreur réseau lors de l'envoi de l'email:", err);
      setError("❌ Impossible de contacter le serveur. Vérifiez votre connexion internet et réessayez.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900 px-4">
      <div className="w-full max-w-md p-8 bg-white dark:bg-gray-800 rounded-xl shadow-md">
        <h2 className="text-2xl font-bold text-center text-gray-800 dark:text-gray-100 mb-6">
          🔄 Réinitialiser le mot de passe
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Adresse email :
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Entrez votre adresse email"
            />
          </div>

          {error && (
            <div className="p-3 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-md">
              {error}
            </div>
          )}

          {message && (
            <div className="p-3 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-md">
              {message}
            </div>
          )}

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-semibold flex items-center justify-center"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Envoi en cours...
              </>
            ) : (
              "Envoyer le lien"
            )}
          </button>
        </form>

        <p className="mt-4 text-sm text-gray-600 dark:text-gray-400 text-center">
          Vous recevrez un email avec un lien pour réinitialiser votre mot de passe.
        </p>
      </div>
    </div>
  );
}