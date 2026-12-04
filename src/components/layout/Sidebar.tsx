import React from 'react';
import {
  Boxes,
  LayoutDashboard,
  Box,
  BookOpen,
  BookMarked,
  Heart,
  DollarSign,
  BarChart3,
  Grid,
  Settings,
  FolderPlus,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { useCollection } from '../../context/CollectionContext';
import { useAuth } from '../../context/AuthContext';
import { isSupabaseConfigured } from '../../lib/supabase';
import { ActiveView } from '../../types';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { activeView, setActiveView, items, wishlist, categories, setSelectedCategoryId } = useCollection();
  const { isDemo } = useAuth();

  const handleNav = (view: ActiveView, catId: string | null = null) => {
    setActiveView(view);
    setSelectedCategoryId(catId);
    onClose();
  };

  const figureCount = items.filter((i) => i.category_id === 'cat_figures').length;
  const bookCount = items.filter((i) => i.category_id === 'cat_books').length;
  const mangaCount = items.filter((i) => i.category_id === 'cat_mangas').length;

  const customCategories = categories.filter((c) => c.is_custom);

  const menuItems = [
    {
      id: 'collection' as ActiveView,
      label: 'Minha Coleção',
      icon: Boxes,
      badge: items.length,
      color: 'text-indigo-500',
    },
    {
      id: 'dashboard' as ActiveView,
      label: 'Dashboard',
      icon: LayoutDashboard,
      color: 'text-sky-500',
    },
    {
      id: 'figures' as ActiveView,
      label: 'Action Figures',
      icon: Box,
      badge: figureCount,
      color: 'text-amber-500',
    },
    {
      id: 'books' as ActiveView,
      label: 'Livros',
      icon: BookOpen,
      badge: bookCount,
      color: 'text-emerald-500',
    },
    {
      id: 'mangas' as ActiveView,
      label: 'Mangás',
      icon: BookMarked,
      badge: mangaCount,
      color: 'text-indigo-400',
    },
    {
      id: 'wishlist' as ActiveView,
      label: 'Lista de Desejos',
      icon: Heart,
      badge: wishlist.length,
      color: 'text-rose-500',
    },
    {
      id: 'expenses' as ActiveView,
      label: 'Gastos',
      icon: DollarSign,
      color: 'text-emerald-400',
    },
    {
      id: 'stats' as ActiveView,
      label: 'Estatísticas',
      icon: BarChart3,
      color: 'text-purple-400',
    },
    {
      id: 'gallery' as ActiveView,
      label: 'Galeria',
      icon: Grid,
      color: 'text-pink-400',
    },
    {
      id: 'custom_categories' as ActiveView,
      label: 'Novas Categorias',
      icon: FolderPlus,
      badge: customCategories.length > 0 ? customCategories.length : undefined,
      color: 'text-amber-400',
    },
    {
      id: 'settings' as ActiveView,
      label: 'Configurações',
      icon: Settings,
      color: 'text-zinc-400',
    },
  ];

  return (
    <>
      {/* Mobile Backdrop Overlay (RF13) */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden transition-opacity"
        />
      )}

      {/* Sidebar Navigation Panel (RF11, RF12, RF13) */}
      <aside
        className={`fixed lg:sticky top-0 lg:top-16 left-0 z-40 w-64 h-screen lg:h-[calc(100vh-4rem)] bg-white dark:bg-zinc-950 border-r border-zinc-200/80 dark:border-zinc-800/80 flex flex-col justify-between transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4 space-y-6 overflow-y-auto flex-1">
          {/* Main Navigation Group */}
          <div>
            <span className="px-3 text-[10px] font-black uppercase tracking-widest text-zinc-400 dark:text-zinc-500 block mb-2">
              Navegação
            </span>

            <nav className="space-y-1">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20 font-bold'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-white' : item.color}`} />
                      <span>{item.label}</span>
                    </div>

                    {item.badge !== undefined && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Custom Categories Section (RF48, RF49) */}
          {customCategories.length > 0 && (
            <div>
              <span className="px-3 text-[10px] font-black uppercase tracking-widest text-zinc-400 dark:text-zinc-500 block mb-2">
                Categorias Customizadas
              </span>
              <div className="space-y-1">
                {customCategories.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => handleNav('collection', c.id)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-amber-500" />
                      <span className="truncate">{c.name}</span>
                    </div>
                    <span className="font-mono text-[10px] text-zinc-400">[{c.prefix}]</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Status */}
        <div className="p-4 border-t border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-900/40">
          <div className="p-3 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 flex items-center gap-2 text-xs">
            <Sparkles className={`w-4 h-4 shrink-0 ${isDemo ? 'text-amber-500' : 'text-indigo-500'}`} />
            <div className="min-w-0">
              <span className="font-bold text-zinc-800 dark:text-zinc-200 block truncate">
                {isDemo
                  ? 'Modo Demo (Local)'
                  : isSupabaseConfigured
                    ? 'Nuvem Conectada'
                    : 'Modo Local'}
              </span>
              <span
                className={`text-[10px] font-semibold block truncate ${
                  isDemo
                    ? 'text-amber-600 dark:text-amber-400'
                    : isSupabaseConfigured
                      ? 'text-emerald-500'
                      : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                {isDemo
                  ? 'Sem sincronização em nuvem'
                  : isSupabaseConfigured
                    ? 'Sincronizado'
                    : 'Nuvem não configurada'}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
