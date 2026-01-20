// src/pages/ProfilePage.jsx
import { useState, useEffect } from "react";
import { AUTH_API_URL, apiGet, apiPatch, apiPost } from "../services/api";

export default function ProfilePage() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editData, setEditData] = useState({ 
    first_name: "", 
    last_name: "",
    email: "" // Ajout de l'email pour modification
  });
  const [message, setMessage] = useState("");
  const [passwordData, setPasswordData] = useState({ 
    old_password: "", 
    new_password: "",
    confirm_password: "" // Ajout de la confirmation
  });
  const [passwordMsg, setPasswordMsg] = useState("");
  const [activeTab, setActiveTab] = useState("profile");
  const [isSaving, setIsSaving] = useState(false); // État pour le chargement
  const [isChangingPassword, setIsChangingPassword] = useState(false); // État pour le changement de mot de passe

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const data = await apiGet(`${AUTH_API_URL}/me/`);
        setUser(data);
        setEditData({ 
          first_name: data.first_name || "", 
          last_name: data.last_name || "",
          email: data.email || ""
        });
      } catch (err) {
        setError(err.message || "⚠️ Vous n'êtes pas connecté ou le token est invalide.");
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setEditData(prev => ({ ...prev, [name]: value }));
    
    // Effacer les messages lors de la modification
    if (message) setMessage("");
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({ ...prev, [name]: value }));
    
    // Effacer les messages lors de la modification
    if (passwordMsg) setPasswordMsg("");
  };

  const handleSaveProfile = async () => {
    // Validation simple
    if (!editData.first_name.trim() || !editData.last_name.trim()) {
      setMessage("❌ Veuillez remplir tous les champs obligatoires.");
      setTimeout(() => setMessage(""), 3000);
      return;
    }

    setIsSaving(true);
    try {
      const updated = await apiPatch(`${AUTH_API_URL}/me/`, editData);
      setUser(updated);
      setMessage("✅ Profil mis à jour avec succès !");
      
      // Email de confirmation sera envoyé par le backend
    } catch (err) {
      setMessage(err.message || "❌ Impossible de mettre à jour le profil.");
    } finally {
      setIsSaving(false);
      setTimeout(() => setMessage(""), 3000);
    }
  };

  const handlePasswordChangeSubmit = async () => {
    // Validation du mot de passe
    if (!passwordData.old_password || !passwordData.new_password || !passwordData.confirm_password) {
      setPasswordMsg("❌ Veuillez remplir tous les champs.");
      setTimeout(() => setPasswordMsg(""), 3000);
      return;
    }
    
    if (passwordData.new_password !== passwordData.confirm_password) {
      setPasswordMsg("❌ Les nouveaux mots de passe ne correspondent pas.");
      setTimeout(() => setPasswordMsg(""), 3000);
      return;
    }
    
    if (passwordData.new_password.length < 8) {
      setPasswordMsg("❌ Le mot de passe doit contenir au moins 8 caractères.");
      setTimeout(() => setPasswordMsg(""), 3000);
      return;
    }

    setIsChangingPassword(true);
    try {
      await apiPost(`${AUTH_API_URL}/change-password/`, {
        old_password: passwordData.old_password,
        new_password: passwordData.new_password
      });
      setPasswordMsg("✅ Mot de passe mis à jour avec succès !");
      setPasswordData({ old_password: "", new_password: "", confirm_password: "" });
      
      // Email de confirmation sera envoyé par le backend
    } catch (err) {
      setPasswordMsg(err.message || "❌ Erreur lors du changement de mot de passe.");
    } finally {
      setIsChangingPassword(false);
      setTimeout(() => setPasswordMsg(""), 3000);
    }
  };

  if (loading) return (
    <div className="flex justify-center items-center min-h-[80vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
    </div>
  );
  
  if (error) return (
    <div className="flex justify-center items-center min-h-[80vh]">
      <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 text-red-700 dark:text-red-300 px-4 py-3 rounded-lg max-w-md">
        <p>{error}</p>
        <button 
          onClick={() => window.location.href = "/login"}
          className="mt-3 bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
        >
          Se connecter
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-[80vh] p-4 md:p-6 bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl md:text-3xl font-bold mb-6 text-gray-800 dark:text-gray-100 flex items-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          Mon profil
        </h1>

        {/* Navigation par onglets */}
        <div className="flex border-b border-gray-300 dark:border-gray-700 mb-6">
          <button
            className={`py-2 px-4 font-medium text-sm md:text-base transition-colors duration-200 ${
              activeTab === "profile" 
                ? "text-blue-600 dark:text-blue-400 border-b-2 border-blue-500" 
                : "text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
            }`}
            onClick={() => setActiveTab("profile")}
          >
            Informations personnelles
          </button>
          <button
            className={`py-2 px-4 font-medium text-sm md:text-base transition-colors duration-200 ${
              activeTab === "security" 
                ? "text-blue-600 dark:text-blue-400 border-b-2 border-blue-500" 
                : "text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
            }`}
            onClick={() => setActiveTab("security")}
          >
            Sécurité
          </button>
        </div>

        {/* Contenu des onglets */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden transition-colors duration-300">
          {/* Onglet Profil */}
          {activeTab === "profile" && (
            <div className="p-6">
              <h2 className="text-xl font-semibold mb-6 text-gray-800 dark:text-gray-100 flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
                </svg>
                Informations du compte
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                {["username", "email", "role"].map((field) => (
                  <div key={field} className="flex flex-col">
                    <label className="mb-1 text-sm text-gray-600 dark:text-gray-400 font-medium">
                      {field.replace("_", " ").toUpperCase()}
                    </label>
                    <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100">
                      {user[field] || "Non défini"}
                    </div>
                  </div>
                ))}
                
                {["date_joined", "last_login"].map((field) => (
                  <div key={field} className="flex flex-col">
                    <label className="mb-1 text-sm text-gray-600 dark:text-gray-400 font-medium">
                      {field.replace("_", " ").toUpperCase()}
                    </label>
                    <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100">
                      {user[field] ? new Date(user[field]).toLocaleString() : "Jamais"}
                    </div>
                  </div>
                ))}
              </div>

              <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-gray-100 border-b pb-2 border-gray-200 dark:border-gray-700">
                Informations personnelles
              </h3>
              
              <div className="space-y-4 mb-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {["first_name", "last_name"].map((field) => (
                    <div key={field} className="flex flex-col">
                      <label className="mb-1 text-sm text-gray-600 dark:text-gray-400 font-medium">
                        {field.replace("_", " ").toUpperCase()} *
                      </label>
                      <input
                        type="text"
                        name={field}
                        value={editData[field]}
                        onChange={handleChange}
                        className="p-3 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300"
                        placeholder={`Votre ${field.replace("_", " ")}`}
                      />
                    </div>
                  ))}
                </div>
                
                <div className="flex flex-col">
                  <label className="mb-1 text-sm text-gray-600 dark:text-gray-400 font-medium">
                    EMAIL *
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={editData.email}
                    onChange={handleChange}
                    className="p-3 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300"
                    placeholder="Votre adresse email"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={handleSaveProfile}
                  disabled={isSaving}
                  className={`flex items-center justify-center py-2 px-6 rounded-lg shadow transition-all duration-300 font-medium ${
                    isSaving
                      ? "bg-gray-400 cursor-not-allowed text-white"
                      : "bg-blue-600 hover:bg-blue-700 text-white"
                  }`}
                >
                  {isSaving ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Enregistrement...
                    </>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Enregistrer les modifications
                    </>
                  )}
                </button>
              </div>
              
              {message && (
                <div className={`mt-4 p-3 rounded-lg flex items-center ${
                  message.includes("✅") 
                    ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300" 
                    : "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300"
                }`}>
                  <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 mr-2 ${
                    message.includes("✅") ? "text-green-500" : "text-red-500"
                  }`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    {message.includes("✅") ? (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    ) : (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    )}
                  </svg>
                  {message}
                </div>
              )}
            </div>
          )}

          {/* Onglet Sécurité */}
          {activeTab === "security" && (
            <div className="p-6">
              <h2 className="text-xl font-semibold mb-6 text-gray-800 dark:text-gray-100 flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                Sécurité du compte
              </h2>
              
              <div className="space-y-4 max-w-md">
                {["old_password", "new_password", "confirm_password"].map((field) => (
                  <div key={field} className="flex flex-col">
                    <label className="mb-1 text-sm text-gray-600 dark:text-gray-400 font-medium">
                      {field.replace("_", " ").toUpperCase()} *
                    </label>
                    <input
                      type="password"
                      name={field}
                      value={passwordData[field]}
                      onChange={handlePasswordChange}
                      className="p-3 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300"
                      placeholder={`Entrez votre ${field.replace("_", " ")}`}
                    />
                  </div>
                ))}
                
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mt-4">
                  <h4 className="font-medium text-blue-800 dark:text-blue-200 flex items-center">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Conseils de sécurité
                  </h4>
                  <ul className="mt-2 text-sm text-blue-700 dark:text-blue-300 list-disc list-inside space-y-1">
                    <li>Utilisez au moins 8 caractères</li>
                    <li>Combinez lettres, chiffres et symboles</li>
                    <li>Évitez les mots courants ou personnels</li>
                  </ul>
                </div>
                
                <button
                  onClick={handlePasswordChangeSubmit}
                  disabled={
                    !passwordData.old_password || 
                    !passwordData.new_password || 
                    !passwordData.confirm_password ||
                    isChangingPassword
                  }
                  className={`mt-2 flex items-center justify-center py-2 px-6 rounded-lg shadow transition-all duration-300 font-medium w-full ${
                    !passwordData.old_password || 
                    !passwordData.new_password || 
                    !passwordData.confirm_password ||
                    isChangingPassword
                      ? "bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed"
                      : "bg-blue-600 hover:bg-blue-700 text-white"
                  }`}
                >
                  {isChangingPassword ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Mise à jour...
                    </>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                      </svg>
                      Mettre à jour le mot de passe
                    </>
                  )}
                </button>
              </div>
              
              {passwordMsg && (
                <div className={`mt-4 p-3 rounded-lg flex items-center ${
                  passwordMsg.includes("✅") 
                    ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300" 
                    : "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300"
                }`}>
                  <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 mr-2 ${
                    passwordMsg.includes("✅") ? "text-green-500" : "text-red-500"
                  }`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    {passwordMsg.includes("✅") ? (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    ) : (
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    )}
                  </svg>
                  {passwordMsg}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}