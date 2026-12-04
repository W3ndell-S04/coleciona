import React, { useState, useRef, useEffect } from 'react';
import { Camera, Search, Plus, Menu, Vault, User, LogOut, Sun, Moon, Edit3, ChevronDown } from 'lucide-react';
import { useCollection } from '../../context/CollectionContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { EditProfileModal } from '../common/EditProfileModal';
import { sanitizeHttpUrl } from '../../utils/urlValidator';

interface HeaderProps {
  onToggleSidebar: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebar }) => {
  const {
    searchQuery,
    setSearchQuery,
    setIsCameraScannerOpen,
    setIsItemFormOpen,
    setEditingItem,
  } = useCollection();

  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleOpenNewItem = () => {
    setEditingItem(null);
    setIsItemFormOpen(true);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-xl border-b border-zinc-200/80 dark:border-zinc-800/80 transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
        {/* Left: Mobile Menu Toggle + Logo & System Name (RF05) */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            onClick={onToggleSidebar}
            className="lg:hidden p-1.5 sm:p-2 rounded-xl text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            aria-label="Menu Principal"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/30">
              <Vault className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <h1 className="font-extrabold text-sm sm:text-base tracking-tight text-zinc-900 dark:text-zinc-100 leading-none">
                COLECIONA
              </h1>
              <span className="hidden sm:block text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 tracking-widest uppercase">
                Collection Vault
              </span>
            </div>
          </div>
        </div>

        {/* Center: Search Bar & Camera Icon (RF05, RF06, RF08) */}
        <div className="flex-1 min-w-0 max-w-xl mx-1 sm:mx-4">
          <div className="relative flex items-center">
            <Search className="absolute left-3 w-4 h-4 text-zinc-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar..."
              className="w-full pl-9 pr-9 py-1.5 sm:py-2 rounded-2xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all shadow-inner"
            />

            {/* Camera Icon Trigger (RF08) */}
            <button
              onClick={() => setIsCameraScannerOpen(true)}
              className="absolute right-1.5 p-1 sm:p-1.5 rounded-xl text-zinc-500 hover:text-indigo-600 dark:text-zinc-400 dark:hover:text-indigo-400 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-colors"
              title="Abrir Câmera / Escanear Código ou QR Code"
              aria-label="Abrir Leitor de Câmera"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right: Quick Actions & User Profile */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 pr-1 sm:pr-0">
          <button
            onClick={toggleTheme}
            className="p-1.5 sm:p-2 rounded-xl text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            title={theme === 'dark' ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
            aria-label="Alternar Tema"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
          </button>

          <button
            onClick={handleOpenNewItem}
            className="px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Novo Item</span>
          </button>

          {/* User Profile Avatar Dropdown */}
          {user && (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="flex items-center gap-1.5 p-1 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors border border-transparent hover:border-zinc-200 dark:hover:border-zinc-700"
                title="Opções de Perfil"
              >
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-xs font-bold text-zinc-700 dark:text-zinc-200 shadow-sm">
                  {sanitizeHttpUrl(user.avatar_url) ? (
                    <img
                      src={sanitizeHttpUrl(user.avatar_url)}
                      alt={user.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-4 h-4" />
                  )}
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
              </button>

              {isUserMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl shadow-2xl py-2 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-3.5 py-2 border-b border-zinc-100 dark:border-zinc-800/80">
                    <p className="font-bold text-zinc-900 dark:text-zinc-100 truncate">{user.name}</p>
                    {user.username && (
                      <p className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 truncate">
                        @{user.username.replace(/^@/, '')}
                      </p>
                    )}
                    <p className="text-[10px] font-mono text-zinc-400 truncate mt-0.5">{user.email}</p>
                  </div>

                  <div className="p-1 space-y-0.5">
                    {/* Option 1: Editar Perfil */}
                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        setIsEditProfileOpen(true);
                      }}
                      className="w-full px-3 py-2 text-left text-zinc-700 dark:text-zinc-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-xl flex items-center gap-2.5 font-semibold transition-colors"
                    >
                      <Edit3 className="w-4 h-4 text-indigo-500" />
                      <span>Editar Perfil</span>
                    </button>

                    {/* Option 2: Sair */}
                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        logout();
                      }}
                      className="w-full px-3 py-2 text-left text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl flex items-center gap-2.5 font-semibold transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sair</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Edit Profile Modal */}
      <EditProfileModal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
      />
    </header>
  );
};
