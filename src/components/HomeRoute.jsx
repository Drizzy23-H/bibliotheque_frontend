// src/components/HomeRoute.jsx
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthContext } from "../contexts/AuthContext";
import HomePage from "../pages/HomePage";
import LoadingSpinner from "./LoadingSpinner";

export const HomeRoute = () => {
  const { isAuthenticated, loading } = useAuthContext();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate("/dashboard");
    }
  }, [isAuthenticated, loading, navigate]);

  if (loading) {
    return <LoadingSpinner />;
  }

  // Si authentifié, on ne rend rien car la redirection est gérée par useEffect
  if (isAuthenticated) {
    return null;
  }

  // Si non authentifié, afficher la page d'accueil
  return <HomePage />;
};