// src/pages/AdminStatsPage.jsx
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthContext } from '../contexts/AuthContext';
import { DASHBOARD_API_URL, apiGet } from '../services/api';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

// Enregistrer les composants de Chart.js
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

export default function AdminStatsPage() {
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const chartRef = useRef();

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const statsData = await apiGet(`${DASHBOARD_API_URL}/admin-stats/`);
      setStats(statsData);
    } catch (error) {
      console.error('Erreur:', error);
      setError(error.message || 'Impossible de charger les statistiques');
    } finally {
      setIsLoading(false);
    }
  };

  const exportToExcel = () => {
    if (!stats) return;

    const worksheet = XLSX.utils.json_to_sheet([
      { Catégorie: 'Utilisateurs totaux', Valeur: stats.total_users },
      { Catégorie: 'Lecteurs', Valeur: stats.reader_count },
      { Catégorie: 'Bibliothécaires', Valeur: stats.librarian_count },
      { Catégorie: 'Administrateurs', Valeur: stats.admin_count },
      { Catégorie: 'Livres totaux', Valeur: stats.total_books },
      { Catégorie: 'Livres disponibles', Valeur: stats.available_books },
      { Catégorie: 'Livres empruntés', Valeur: stats.borrowed_books },
      { Catégorie: 'Emprunts totaux', Valeur: stats.total_loans },
      { Catégorie: 'Revenus totaux (€)', Valeur: stats.total_revenue }
    ]);

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Statistiques');
    XLSX.writeFile(workbook, 'statistiques-admin.xlsx');
  };

  const exportToPDF = () => {
    if (!stats) return;

    const doc = new jsPDF();
    
    // Titre
    doc.setFontSize(20);
    doc.text('Statistiques Administrateur', 14, 22);
    doc.setFontSize(12);
    doc.text(`Généré le: ${new Date().toLocaleDateString('fr-FR')}`, 14, 30);

    // Données
    const tableData = [
      ['Utilisateurs totaux', stats.total_users],
      ['Lecteurs', stats.reader_count],
      ['Bibliothécaires', stats.librarian_count],
      ['Administrateurs', stats.admin_count],
      ['Livres totaux', stats.total_books],
      ['Livres disponibles', stats.available_books],
      ['Livres empruntés', stats.borrowed_books],
      ['Emprunts totaux', stats.total_loans],
      ['Revenus totaux (€)', `${stats.total_revenue}€`]
    ];

    // Utilisation correcte de autoTable
    autoTable(doc, {
      startY: 40,
      head: [['Catégorie', 'Valeur']],
      body: tableData,
      theme: 'grid',
      styles: { fontSize: 10 },
      headStyles: { fillColor: [41, 128, 185] }
    });

    doc.save('statistiques-admin.pdf');
  };

  const navigateToUsers = () => {
    navigate('/users');
  };

  const navigateToBooks = () => {
    navigate('/book-management');
  };

  const navigateToLoans = () => {
    navigate('/loans');
  };

  const navigateToPayments = () => {
    navigate('/overdue-loans');
  };

  // Données pour le graphique à barres (Livres)
  const booksChartData = {
    labels: ['Disponibles', 'Empruntés'],
    datasets: [
      {
        label: 'Nombre de livres',
        data: [stats?.available_books || 0, stats?.borrowed_books || 0],
        backgroundColor: ['#10B981', '#F59E0B'],
        borderColor: ['#10B981', '#F59E0B'],
        borderWidth: 1,
      },
    ],
  };

  const booksChartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'Répartition des livres',
      },
    },
  };

  // Données pour le graphique circulaire (Utilisateurs)
  const usersChartData = {
    labels: ['Lecteurs', 'Bibliothécaires', 'Administrateurs'],
    datasets: [
      {
        data: [
          stats?.reader_count || 0,
          stats?.librarian_count || 0,
          stats?.admin_count || 0,
        ],
        backgroundColor: ['#3B82F6', '#10B981', '#8B5CF6'],
        borderColor: ['#3B82F6', '#10B981', '#8B5CF6'],
        borderWidth: 1,
      },
    ],
  };

  const usersChartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'Répartition des utilisateurs',
      },
    },
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-6 flex justify-center items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-6 flex flex-col items-center justify-center">
        <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 text-red-700 dark:text-red-300 px-4 py-3 rounded mb-4">
          <p>{error}</p>
        </div>
        <button
          onClick={fetchStats}
          className="bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg transition-colors"
        >
          Réessayer
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-white mb-4 md:mb-0">
          Statistiques Administrateur
        </h1>
        
        <div className="flex space-x-2">
          <button
            onClick={exportToExcel}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Excel
          </button>
          <button
            onClick={exportToPDF}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            PDF
          </button>
        </div>
      </div>

      {stats && (
        <>
          {/* Cartes de statistiques */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div 
              className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 cursor-pointer hover:shadow-lg transition-shadow"
              onClick={navigateToUsers}
            >
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-2 flex items-center">
                Utilisateurs
                <svg className="w-4 h-4 ml-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </h3>
              <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">{stats.total_users}</p>
              <div className="grid grid-cols-3 gap-2 mt-3 text-xs">
                <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded dark:bg-blue-900 dark:text-blue-300">
                  {stats.reader_count} lecteurs
                </span>
                <span className="bg-green-100 text-green-800 px-2 py-1 rounded dark:bg-green-900 dark:text-green-300">
                  {stats.librarian_count} biblio.
                </span>
                <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded dark:bg-purple-900 dark:text-purple-300">
                  {stats.admin_count} admins
                </span>
              </div>
            </div>

            <div 
              className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 cursor-pointer hover:shadow-lg transition-shadow"
              onClick={navigateToBooks}
            >
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-2 flex items-center">
                Livres
                <svg className="w-4 h-4 ml-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </h3>
              <p className="text-3xl font-bold text-green-600 dark:text-green-400">{stats.total_books}</p>
              <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
                <span className="bg-green-100 text-green-800 px-2 py-1 rounded dark:bg-green-900 dark:text-green-300">
                  {stats.available_books} disponibles
                </span>
                <span className="bg-yellow-100 text-yellow-800 px-2 py-1 rounded dark:bg-yellow-900 dark:text-yellow-300">
                  {stats.borrowed_books} empruntés
                </span>
              </div>
            </div>

            <div 
              className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 cursor-pointer hover:shadow-lg transition-shadow"
              onClick={navigateToLoans}
            >
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-2 flex items-center">
                Emprunts
                <svg className="w-4 h-4 ml-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </h3>
              <p className="text-3xl font-bold text-purple-600 dark:text-purple-400">{stats.total_loans}</p>
            </div>

            <div 
              className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 cursor-pointer hover:shadow-lg transition-shadow"
              onClick={navigateToPayments}
            >
              <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-2 flex items-center">
                Revenus
                <svg className="w-4 h-4 ml-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </h3>
              <p className="text-3xl font-bold text-orange-600 dark:text-orange-400">{stats.total_revenue}€</p>
            </div>
          </div>

          {/* Graphiques */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <Bar data={booksChartData} options={booksChartOptions} />
            </div>
            
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
              <Doughnut data={usersChartData} options={usersChartOptions} />
            </div>
          </div>

          {/* Tableau détaillé */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">
              Détails des statistiques
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Utilisateurs totaux:</span>
                  <span className="font-semibold">{stats.total_users}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Lecteurs:</span>
                  <span className="font-semibold">{stats.reader_count}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Bibliothécaires:</span>
                  <span className="font-semibold">{stats.librarian_count}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Administrateurs:</span>
                  <span className="font-semibold">{stats.admin_count}</span>
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Livres totaux:</span>
                  <span className="font-semibold">{stats.total_books}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Livres disponibles:</span>
                  <span className="font-semibold">{stats.available_books}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Livres empruntés:</span>
                  <span className="font-semibold">{stats.borrowed_books}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Revenus totaux:</span>
                  <span className="font-semibold">{stats.total_revenue}€</span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}