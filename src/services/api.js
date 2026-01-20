// src/services/api.js
/**
 * Fichier de configuration centralisée pour l'API backend
 * avec gestion avancée des erreurs et re-try automatique
 */

let API_BASE_URL = "http://127.0.0.1:8000/api"; // par défaut en dev

if (window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") {
  // On est en prod
  API_BASE_URL = "https://projet-gestion-bibliothecaire.onrender.com/api";
}

export { API_BASE_URL };

// URLs spécifiques par app
export const AUTH_API_URL = `${API_BASE_URL}/auth`;
export const CATALOG_API_URL = `${API_BASE_URL}/catalog`;
export const CIRCULATION_API_URL = `${API_BASE_URL}/circulation`;
export const PAYMENTS_API_URL = `${API_BASE_URL}/payments`;
export const RECOMMENDATIONS_API_URL = `${API_BASE_URL}/recommendations`;
export const NOTIFICATIONS_API_URL = `${API_BASE_URL}/notifications`;
export const DASHBOARD_API_URL = `${API_BASE_URL}/dashboard`;
export const USERS_API_URL = `${AUTH_API_URL}/users`;

// Fonction utilitaire pour les requêtes avec token
export const getAuthHeaders = () => {
  const token = localStorage.getItem("access");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Fonction pour vérifier si le token est expiré
export const isTokenExpired = () => {
  const token = localStorage.getItem("access");
  if (!token) return true;
  
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const expirationTime = payload.exp * 1000;
    return Date.now() >= expirationTime;
  } catch (error) {
    console.error('Erreur lors de la vérification du token:', error);
    return true;
  }
};

// Fonction pour rafraîchir le token
export const refreshToken = async () => {
  try {
    const refresh = localStorage.getItem("refresh");
    if (!refresh) {
      throw new Error('Aucun refresh token disponible');
    }

    const response = await fetch(`${AUTH_API_URL}/token/refresh/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh })
    });

    if (response.ok) {
      const data = await response.json();
      localStorage.setItem("access", data.access);
      return data.access;
    } else {
      // Déconnexion si le refresh token est invalide
      localStorage.removeItem("access");
      localStorage.removeItem("refresh");
      localStorage.removeItem("user");
      window.location.href = '/login';
      throw new Error('Session expirée, veuillez vous reconnecter');
    }
  } catch (error) {
    console.error('Erreur lors du rafraîchissement du token:', error);
    throw error;
  }
};

// Fonction utilitaire pour les requêtes fetch avec token et gestion d'erreur
export const fetchWithAuth = async (url, options = {}, retryCount = 0) => {
  const maxRetries = 1;
  
  try {
    // Vérifier si le token est expiré
    if (isTokenExpired() && retryCount === 0) {
      console.log('Token expiré, tentative de rafraîchissement...');
      await refreshToken();
    }

    // Récupérer les en-têtes d'authentification
    const authHeaders = getAuthHeaders();

    // Construire les en-têtes par défaut
    // NE PAS ajouter Content-Type: application/json si le body est un FormData
    let defaultHeaders = {
      ...authHeaders,
    };

    // Ajouter Content-Type: application/json SEULEMENT si :
    // - Ce n'est PAS un FormData
    // - ET qu'aucun Content-Type n'est déjà spécifié dans options.headers
    if (!(options.body instanceof FormData) && !options.headers?.['Content-Type'] && !options.headers?.['content-type']) {
      defaultHeaders = {
        ...defaultHeaders,
        "Content-Type": "application/json",
      };
    }

    const config = {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers, // options.headers peut écraser defaultHeaders si nécessaire
      },
    };

    console.log('Envoi requête à:', url, config);

    const response = await fetch(url, config);
    
    // Gestion des erreurs HTTP
    if (!response.ok) {
      // Token expiré ou invalide
      if (response.status === 401 && retryCount < maxRetries) {
        console.log('Token invalide, tentative de rafraîchissement...');
        await refreshToken();
        return fetchWithAuth(url, options, retryCount + 1);
      }
      
      // Tentative d'extraire le message d'erreur
      let errorMessage = `Erreur ${response.status}: ${response.statusText}`;
      
      try {
        const errorData = await response.json();
        if (errorData.detail) {
          errorMessage = errorData.detail;
        } else if (errorData.error) {
          errorMessage = errorData.error;
        } else if (typeof errorData === 'object') {
          errorMessage = JSON.stringify(errorData);
        }
      } catch (parseError) {
        // Si on ne peut pas parser le JSON, on garde le message d'erreur original
        // C'est souvent le cas pour les erreurs 500 ou les réponses non-JSON
      }
      
      throw new Error(errorMessage);
    }

    // Pour les réponses sans contenu (204 No Content)
    if (response.status === 204) {
      return null;
    }

    // Parser la réponse JSON
    try {
      return await response.json();
    } catch (jsonError) {
      console.error('Erreur lors du parsing JSON:', jsonError);
      // Si la réponse n'est pas du JSON, on retourne le texte brut ou null
      // Cela peut arriver pour certaines réponses de succès avec du HTML ou du texte.
      const text = await response.text();
      return text || null;
    }

  } catch (error) {
    console.error('Erreur fetchWithAuth:', error);
    
    // Gestion spécifique des erreurs de réseau
    if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
      throw new Error('Erreur de connexion au serveur. Vérifiez votre connexion internet.');
    }
    
    throw error;
  }
};

// Fonction utilitaire pour les requêtes GET
export const apiGet = (url, options = {}) => {
  return fetchWithAuth(url, { ...options, method: 'GET' });
};

// Fonction utilitaire pour les requêtes POST
export const apiPost = (url, data, isFormData = false, options = {}) => {
  const config = {
    ...options,
    method: 'POST',
  };
  
  if (isFormData) {
    // Pour FormData, ne pas ajouter Content-Type, le navigateur le fera automatiquement
    config.body = data;
  } else {
    config.headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };
    config.body = JSON.stringify(data);
  }
  
  return fetchWithAuth(url, config);
};

// Fonction utilitaire pour les requêtes PUT
export const apiPut = (url, data, isFormData = false, options = {}) => {
  const config = {
    ...options,
    method: 'PUT',
  };
  
  if (isFormData) {
    config.body = data;
  } else {
    config.headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };
    config.body = JSON.stringify(data);
  }
  
  return fetchWithAuth(url, config);
};

// Fonction utilitaire pour les requêtes PATCH
export const apiPatch = (url, data, options = {}) => {
  return fetchWithAuth(url, {
    ...options,
    method: 'PATCH',
    body: JSON.stringify(data),
  });
};

// Fonction utilitaire pour les requêtes DELETE
export const apiDelete = (url, options = {}) => {
  return fetchWithAuth(url, { ...options, method: 'DELETE' });
};

// Fonction pour vérifier la connexion au serveur
export const checkServerConnection = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/health/`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    return response.ok;
  } catch (error) {
    console.error('Serveur inaccessible:', error);
    return false;
  }
};

// Middleware pour intercepter les erreurs d'authentification
export const setupAuthErrorHandling = () => {
  // Intercepter les erreurs globales
  window.addEventListener('unhandledrejection', (event) => {
    if (event.reason?.message?.includes('401') || 
        event.reason?.message?.includes('authentification')) {
      console.log('Erreur d\'authentification détectée, redirection vers login...');
      localStorage.removeItem("access");
      localStorage.removeItem("refresh");
      localStorage.removeItem("user");
      window.location.href = '/login';
    }
  });
};

// Initialiser la gestion des erreurs d'authentification
setupAuthErrorHandling();