// src/services/authService.js
import axios from "axios";
import { AUTH_API_URL } from "./api"; // Importer depuis api.js

// --- Gestion token ---
const getAccessToken = () => localStorage.getItem("access");
const getRefreshToken = () => localStorage.getItem("refresh");
const setAccessToken = (token) => localStorage.setItem("access", token);
export { getAccessToken }; 

// --- Refresh access token ---
export const refreshAccessToken = async () => {
  const refresh = getRefreshToken();
  if (!refresh) throw new Error("No refresh token available");

  const res = await axios.post(`${AUTH_API_URL}/refresh/`, { refresh });
  if (res.data.access) {
    setAccessToken(res.data.access);
    return res.data.access;
  }
  throw new Error("Unable to refresh token");
};

// --- Wrapper pour requête avec refresh automatique ---
export const authRequest = async (callback) => {
  try {
    return await callback();
  } catch (err) {
    if (err.status === 401 || (err instanceof Response && err.status === 401)) {
      try {
        await refreshAccessToken();
        return await callback(); // Retry with new access token
      } catch {
        throw new Error("Session expirée, veuillez vous reconnecter");
      }
    }
    throw err;
  }
};

// --- Auth / Register ---
export const login = async (username, password) => {
  const res = await axios.post(`${AUTH_API_URL}/login/`, { username, password });
  if (res.data.access) {
    setAccessToken(res.data.access);
    localStorage.setItem("refresh", res.data.refresh);
  }
  return res.data;
};

export const logout = () => {
  localStorage.removeItem("access");
  localStorage.removeItem("refresh");
};

export const register = async (userData) => {
  const res = await axios.post(`${AUTH_API_URL}/register/`, userData);
  return res.data;
};

// --- Profil ---
export const getMe = async () =>
  authRequest(() => {
    const token = getAccessToken();
    return axios
      .get(`${AUTH_API_URL}/me/`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.data);
  });

export const updateProfile = async (data) =>
  authRequest(() => {
    const token = getAccessToken();
    return axios
      .patch(`${AUTH_API_URL}/me/`, data, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.data);
  });

export const changePassword = async ({ old_password, new_password }) =>
  authRequest(() => {
    const token = getAccessToken();
    return axios
      .post(
        `${AUTH_API_URL}/change-password/`,
        { old_password, new_password },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      .then((res) => res.data);
  });

// --- Password reset ---
export const requestPasswordReset = async (email) =>
  axios.post(`${AUTH_API_URL}/reset-password-request/`, { email }).then((res) => res.data);

export const confirmPasswordReset = async ({ uid, token, new_password }) =>
  axios
    .post(`${AUTH_API_URL}/reset-password-confirm/`, {
      uid: encodeURIComponent(uid),
      token,
      new_password,
    })
    .then((res) => res.data);

// --- Vérification de l'authentification ---
export const isAuthenticated = () => {
  const token = getAccessToken();
  if (!token) return false;

  try {
    const payload = JSON.parse(atob(token.split('.')[1])); // Décodage JWT
    const exp = payload.exp;
    return Date.now() < exp * 1000; // Vérifie si le token n'est pas expiré
  } catch (e) {
    console.error("Token invalide", e);
    return false;
  }
};

// Ajoute cette fonction pour vérifier et rediriger automatiquement
export const checkAuthAndRedirect = () => {
  const token = getAccessToken();
  if (token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const exp = payload.exp;
      return Date.now() < exp * 1000;
    } catch (e) {
      console.error("Token invalide", e);
      return false;
    }
  }
  return false;
};