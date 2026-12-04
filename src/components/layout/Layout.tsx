import React, { useState } from 'react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { useCollection } from '../../context/CollectionContext';
import { useAuth } from '../../context/AuthContext';
import { ToastContainer } from '../common/Toast';
import { ItemFormModal } from '../items/ItemFormModal';
import { ItemDetailModal } from '../items/ItemDetailModal';
import { LabelPrintModal } from '../items/LabelPrintModal';
import { CameraScannerModal } from '../common/CameraScannerModal';
import { Sparkles, LogIn } from 'lucide-react';

// Views
import { MyCollection } from '../../views/MyCollection';
import { Dashboard } from '../../views/Dashboard';
import { CategoryView } from '../../views/CategoryView';
import { WishlistView } from '../../views/WishlistView';
import { ExpensesView } from '../../views/ExpensesView';
import { StatsView } from '../../views/StatsView';
import { GalleryView } from '../../views/GalleryView';
import { CustomCategoriesView } from '../../views/CustomCategoriesView';
import { SettingsView } from '../../views/SettingsView';

export const Layout: React.FC = () => {
  const { activeView } = useCollection();
  const { isDemo, logout } = useAuth();

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const renderCurrentView = () => {
    switch (activeView) {
      case 'collection':
        return <MyCollection />;
      case 'dashboard':
        return <Dashboard />;
      case 'figures':
        return <CategoryView categoryId="cat_figures" categoryTitle="Action Figures" iconName="Box" />;
      case 'books':
        return <CategoryView categoryId="cat_books" categoryTitle="Livros" iconName="BookOpen" />;
      case 'mangas':
        return <CategoryView categoryId="cat_mangas" categoryTitle="Mangás" iconName="BookMarked" />;
      case 'wishlist':
        return <WishlistView />;
      case 'expenses':
        return <ExpensesView />;
      case 'stats':
        return <StatsView />;
      case 'gallery':
        return <GalleryView />;
      case 'custom_categories':
        return <CustomCategoriesView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <MyCollection />;
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 transition-colors font-sans flex flex-col antialiased">
      {/* Top Sticky Header */}
      <Header onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)} />

      {/* Demo Mode Isolation Notice */}
      {isDemo && (
        <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-2 text-xs text-amber-800 dark:text-amber-200">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
              <span>
                <strong>Modo Visitante / Demo:</strong> Os dados são temporários e locais. Sincronização em nuvem e ações administrativas estão desabilitadas.
              </span>
            </div>
            <button
              type="button"
              onClick={() => void logout()}
              className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-[11px] flex items-center gap-1.5 transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              Entrar com Conta Real
            </button>
          </div>
        </div>
      )}

      {/* Main Body Content with Responsive Sidebar */}
      <div className="flex-1 max-w-7xl w-full mx-auto flex">
        {/* Sidebar Navigation */}
        <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

        {/* View Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0">
          {renderCurrentView()}
        </main>
      </div>

      {/* Global Modals & Notifications */}
      <ToastContainer />
      <ItemFormModal />
      <ItemDetailModal />
      <LabelPrintModal />
      <CameraScannerModal />
    </div>
  );
};
