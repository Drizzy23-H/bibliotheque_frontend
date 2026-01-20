// src/App.jsx
import { useState, useEffect, Suspense, lazy } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Sidebar from "./components/Sidebar";
import LoadingSpinner from "./components/LoadingSpinner";
import { AuthProvider } from "./contexts/AuthContext";
import { HomeRoute } from "./components/HomeRoute";
import { ProtectedRoute } from "./components/ProtectedRoute";
import RecommendationsPage from './pages/RecommendationsPage';
const LoansPage = lazy(() => import("./pages/LoansPage"));

import BookDetailPage from './pages/BookDetailPage';
// Chargement paresseux des pages
const LoginPage = lazy(() => import("./pages/LoginPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const ResetPasswordRequestPage = lazy(() => import("./pages/ResetPasswordRequestPage"));
const ResetPasswordConfirmPage = lazy(() => import("./pages/ResetPasswordConfirmPage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const CatalogPage = lazy(() => import("./pages/CatalogPage"));
const MyReservationsPage = lazy(() => import("./pages/MyReservationsPage"));
const UsersPage = lazy(() => import("./pages/UsersPage"));
const OverdueLoansPage = lazy(() => import("./pages/OverdueLoansPage"));
const AdminStatsPage = lazy(() => import("./pages/AdminStatsPage"));
const BookManagementPage = lazy(() => import("./pages/BookManagementPage"));
// Ajouter les imports
const AuthorManagementPage = lazy(() => import("./pages/AuthorManagementPage"));
const CategoryManagementPage = lazy(() => import("./pages/CategoryManagementPage"));

export default function App() {
  const [darkMode, setDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem("theme");
    const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    return savedTheme ? savedTheme === "dark" : systemPrefersDark;
  });

  useEffect(() => {
    const body = document.body;
    if (darkMode) {
      body.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      body.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode]);

  const toggleTheme = () => {
    setDarkMode(!darkMode);
  };

  return (
    <AuthProvider>
      <Router>
        <div className="flex flex-col min-h-screen">
          {/* Navbar sans toggleSidebar */}
          <Navbar toggleTheme={toggleTheme} darkMode={darkMode} />
          
          <div className="flex flex-1 overflow-hidden">
            {/* Sidebar avec scroll indépendant */}
            <div className="h-full overflow-y-auto">
              <Sidebar />
            </div>
            
            {/* Main content avec scroll indépendant */}
            <main className="flex-1 p-4 md:p-6 lg:p-8 page-transition overflow-y-auto">
              <Suspense fallback={<LoadingSpinner />}>
                <Routes>
                  <Route path="/" element={<HomeRoute />} />
                  
                  {/* Routes publiques */}
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/reset-password" element={<ResetPasswordRequestPage />} />
                  <Route path="/reset-password-confirm" element={<ResetPasswordConfirmPage />} />
                  
                  {/* Routes protégées - Accessibles à tous les utilisateurs connectés */}
                  <Route path="/dashboard" element={
                    <ProtectedRoute>
                      <DashboardPage />
                    </ProtectedRoute>
                  } />
                  <Route path="/catalog" element={
                    <ProtectedRoute>
                      <CatalogPage />
                    </ProtectedRoute>
                  } />
                  <Route path="/loans" element={
                    <ProtectedRoute>
                      <LoansPage />
                    </ProtectedRoute>
                  } />
                  <Route path="/my-reservations" element={
                    <ProtectedRoute>
                      <MyReservationsPage />
                    </ProtectedRoute>
                  } />
                  <Route path="/profile" element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  } />
                  {/* Route pour les recommandations */}
                  <Route path="/recommendations" element={
                    <ProtectedRoute>
                      <RecommendationsPage />
                    </ProtectedRoute>
                  } />
                  
                  {/* Routes admin seulement */}
                  <Route path="/users" element={
                    <ProtectedRoute requiredRole="admin">
                      <UsersPage />
                    </ProtectedRoute>
                  } />
                  <Route path="/admin-stats" element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminStatsPage />
                    </ProtectedRoute>
                  } />
                  
                  {/* Routes bibliothécaire et admin */}
                  <Route path="/overdue-loans" element={
                    <ProtectedRoute requiredRole={['librarian', 'admin']}>
                      <OverdueLoansPage />
                    </ProtectedRoute>
                  } />
                  
                  {/* Ajouter les routes */}
                  <Route path="/author-management" element={
                    <ProtectedRoute requiredRole={['librarian', 'admin']}>
                      <AuthorManagementPage />
                    </ProtectedRoute>
                  } />
                  <Route path="/book/:id" element={<BookDetailPage />} />
                  <Route path="/category-management" element={
                    <ProtectedRoute requiredRole={['librarian', 'admin']}>
                      <CategoryManagementPage />
                    </ProtectedRoute>
                  } />
                  {/* Ajouter l'import */}
                  <Route path="/book-management" element={
                    <ProtectedRoute requiredRole={['librarian', 'admin']}>
                      <BookManagementPage />
                    </ProtectedRoute>
                  } />
                  
                  {/* Route 404 */}
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </main>
          </div>

          <Footer />
        </div>
      </Router>
    </AuthProvider>
  );
}

function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center">
      <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-full mb-4">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      </div>
      <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-2">Page non trouvée</h1>
      <p className="text-gray-600 dark:text-gray-400 mb-6">La page que vous recherchez n'existe pas ou a été déplacée.</p>
      <a 
        href="/" 
        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium"
      >
        Retour à l'accueil
      </a>
    </div>
  );
}