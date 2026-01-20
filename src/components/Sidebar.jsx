// src/components/Sidebar.jsx
import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuthContext } from "../contexts/AuthContext";

const SIDEBAR_COLLAPSED_KEY = "sidebar_collapsed";

export default function Sidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    const saved = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
    return saved === "true";
  });
  const [expandedGroups, setExpandedGroups] = useState({});

  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, logout, user } = useAuthContext();

  // Sauvegarder l'état réduit
  useEffect(() => {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, isCollapsed.toString());
  }, [isCollapsed]);

  // Fermer le sidebar sur mobile quand la taille change
  useEffect(() => {
    if (window.innerWidth >= 768) {
      setIsOpen(false);
    }
  }, []);

  // Fermer le sidebar quand on navigue (mobile)
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const toggleSidebar = () => setIsOpen(!isOpen);
  const toggleCollapse = () => setIsCollapsed(!isCollapsed);

  const toggleGroup = (groupId) => {
    setExpandedGroups(prev => ({
      ...prev,
      [groupId]: !prev[groupId]
    }));
  };

  // Icônes SVG
  const icons = {
    home: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    ),
    dashboard: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
      </svg>
    ),
    loans: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    ),
    profile: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
    ),
    catalog: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
      </svg>
    ),
    reservations: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
      </svg>
    ),
    users: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
      </svg>
    ),
    stats: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
    overdue: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    bookManagement: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    ),
    authorManagement: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
    ),
    categoryManagement: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
      </svg>
    ),
    login: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
      </svg>
    ),
    register: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
      </svg>
    ),
    logout: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
      </svg>
    ),
    expand: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
      </svg>
    ),
    collapse: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
      </svg>
    ),
    close: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
      </svg>
    ),
    menu: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
      </svg>
    ),
    chevronDown: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    ),
    chevronUp: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
      </svg>
    )
  };

  // Groupes de menu pour utilisateurs non connectés
  const publicMenuGroups = [
    {
      id: "public",
      title: "Navigation",
      icon: icons.home,
      items: [
        { path: "/", label: "Accueil", icon: icons.home },
        { path: "/login", label: "Connexion", icon: icons.login },
        { path: "/register", label: "Inscription", icon: icons.register }
      ]
    }
  ];

  // Groupes de menu pour lecteurs
  const readerMenuGroups = [
    {
      id: "navigation",
      title: "Navigation",
      icon: icons.dashboard,
      items: [
        { path: "/dashboard", label: "Tableau de bord", icon: icons.dashboard },
        { path: "/catalog", label: "Catalogue", icon: icons.catalog },
        { path: "/my-reservations", label: "Mes Réservations", icon: icons.reservations },
        // { path: "/loans", label: "Mes Emprunts", icon: icons.loans },
        { path: "/recommendations", label: "Recommandations", icon: icons.catalog }
      ]
    },
    {
      id: "account",
      title: "Mon compte",
      icon: icons.profile,
      items: [
        { path: "/profile", label: "Profil", icon: icons.profile }
      ]
    }
  ];

  // Groupes de menu pour bibliothécaires
  const librarianMenuGroups = [
    {
      id: "circulation",
      title: "Emprunts",
      icon: icons.loans,
      items: [
        { path: "/loans", label: "Tous les Emprunts", icon: icons.loans },
        { path: "/overdue-loans", label: "Emprunts en Retard", icon: icons.overdue }
      ]
    },
    {
      id: "catalogManagement",
      title: "Livres",
      icon: icons.bookManagement,
      items: [
        { path: "/book-management", label: "Gérer les Livres", icon: icons.bookManagement }
      ]
    }
  ];

  // Groupes de menu pour administrateurs
  const adminMenuGroups = [
    {
      id: "administration",
      title: "Administration",
      icon: icons.users,
      items: [
        { path: "/users", label: "Utilisateurs", icon: icons.users },
        { path: "/author-management", label: "Gérer les Auteurs", icon: icons.authorManagement },
        { path: "/category-management", label: "Gérer les Catégories", icon: icons.categoryManagement },
        { path: "/admin-stats", label: "Statistiques", icon: icons.stats }
      ]
    }
  ];

  // Combiner les groupes de menus selon le rôle
  const getMenuGroups = () => {
    if (!isAuthenticated) return publicMenuGroups;
    
    let groups = [...readerMenuGroups];
    
    if (user?.role === 'librarian') {
      groups = [...groups, ...librarianMenuGroups];
    }
    
    if (user?.role === 'admin') {
      groups = [...groups, ...librarianMenuGroups, ...adminMenuGroups];
    }
    
    return groups;
  };

  const menuGroups = getMenuGroups();

  // Fonction pour vérifier si un lien est actif
  const isActiveLink = (path) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

  // Composant pour un groupe de menu
  const MenuGroup = ({ group }) => {
    const isExpanded = expandedGroups[group.id] ?? true;
    const hasMultipleItems = group.items.length > 1;
    
    return (
      <div className="mb-3">
        {!isCollapsed && hasMultipleItems ? (
          <>
            <button 
              className="flex items-center justify-between w-full px-4 py-3 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-all duration-200"
              onClick={() => toggleGroup(group.id)}
            >
              <span className="flex items-center gap-3">
                <span className="text-gray-400">{group.icon}</span>
                <span className="font-medium">{group.title}</span>
              </span>
              <span className={`transform transition-transform duration-200 ${isExpanded ? 'rotate-0' : '-rotate-90'}`}>
                {icons.chevronDown}
              </span>
            </button>
            
            <div className={`overflow-hidden transition-all duration-300 ${isExpanded ? 'max-h-96' : 'max-h-0'}`}>
              <ul className="ml-8 mt-2 flex flex-col gap-1 border-l border-gray-200 dark:border-gray-700 pl-3">
                {group.items.map((item) => (
                  <li key={item.path}>
                    <NavLink item={item} />
                  </li>
                ))}
              </ul>
            </div>
          </>
        ) : (
          <ul className="flex flex-col gap-1">
            {group.items.map((item) => (
              <li key={item.path}>
                <NavLink item={item} showLabel={!isCollapsed} groupTitle={hasMultipleItems ? null : group.title} />
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  // Composant pour un lien de navigation
  const NavLink = ({ item, showLabel = true, groupTitle = null }) => {
    const isActive = isActiveLink(item.path);
    const displayLabel = groupTitle || item.label;
    
    return (
      <Link 
        className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group ${
          isActive
            ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 border-l-2 border-blue-500'
            : 'text-gray-600 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-gray-700'
        } ${showLabel ? 'hover:translate-x-1' : ''}`}
        to={item.path}
        title={displayLabel}
      >
        <span className={`flex-shrink-0 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 group-hover:text-blue-500'}`}>
          {item.icon}
        </span>
        {showLabel && (
          <span className="truncate font-medium">{displayLabel}</span>
        )}
      </Link>
    );
  };

  return (
    <>
      {/* Bouton flottant mobile */}
      <button
        onClick={toggleSidebar}
        className="fixed top-20 left-4 z-50 p-3 bg-blue-600 text-white rounded-full shadow-lg md:hidden transition-all duration-300 hover:scale-110"
        aria-label="Ouvrir le menu"
      >
        {icons.menu}
      </button>

      {/* Overlay mobile */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden animate-fadeIn"
          onClick={toggleSidebar}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`fixed md:relative inset-y-0 left-0 z-50 md:z-auto bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 transition-all duration-300 ${
          isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:translate-x-0'
        } ${isCollapsed ? 'md:w-20' : 'md:w-72'} w-80 md:flex md:flex-col`}
      >
        {/* En-tête */}
        <div className="p-5 flex justify-between items-center border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            {!isCollapsed && (
              <h3 className="text-xl font-bold text-gray-800 dark:text-gray-200">
                Bibliothèque
              </h3>
            )}
          </div>
          
          {/* Boutons de contrôle */}
          <div className="flex items-center gap-2">
            <button 
              onClick={toggleCollapse}
              className="hidden md:flex p-2 rounded-md text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              title={isCollapsed ? "Agrandir" : "Réduire"}
            >
              {isCollapsed ? icons.expand : icons.collapse}
            </button>
            
            <button 
              onClick={toggleSidebar}
              className="md:hidden p-2 rounded-md text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              title="Fermer"
            >
              {icons.close}
            </button>
          </div>
        </div>

        {/* Informations utilisateur */}
        {isAuthenticated && user && !isCollapsed && (
          <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 bg-blue-50 dark:bg-gray-700">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-medium text-lg">
                {user.first_name?.[0] || user.username?.[0] || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-base font-semibold text-gray-800 dark:text-gray-200 truncate">
                  {user.first_name && user.last_name 
                    ? `${user.first_name} ${user.last_name}`
                    : user.username
                  }
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400 capitalize mt-1">
                  {user.role === 'reader' ? 'Lecteur' : user.role === 'librarian' ? 'Bibliothécaire' : 'Administrateur'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-5 px-3">
          {menuGroups.map((group) => (
            <MenuGroup key={group.id} group={group} />
          ))}
          
          {/* Déconnexion */}
          {isAuthenticated && (
            <div className="mt-8 pt-5 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 w-full px-4 py-3 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors duration-200 group"
                title="Déconnexion"
              >
                <span className="flex-shrink-0">
                  {icons.logout}
                </span>
                {!isCollapsed && (
                  <span className="truncate font-medium">Déconnexion</span>
                )}
              </button>
            </div>
          )}
        </nav>

        {/* Footer */}
        {!isCollapsed && (
          <div className="p-5 border-t border-gray-200 dark:border-gray-700">
            <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
              © {new Date().getFullYear()} Bibliothèque
            </p>
          </div>
        )}
      </aside>

      {/* Styles d'animation */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }
      `}</style>
    </>
  );
}