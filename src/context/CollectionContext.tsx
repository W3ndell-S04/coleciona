import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { defaultCategories, seedCollectionItems, seedWishlistItems } from '../data/seedData';
import {
  ActiveView,
  Category,
  CollectionItem,
  ToastMessage,
  WishlistItem,
} from '../types';
import { generateNextInternalCode, getStoredCounters, saveCounters } from '../utils/codeGenerator';
import { useAuth } from './AuthContext';
import {
  fetchItemsFromSupabase,
  saveItemToSupabase,
  deleteItemFromSupabase,
  fetchWishlistFromSupabase,
  saveWishlistItemToSupabase,
  deleteWishlistItemFromSupabase,
  fetchCategoriesFromSupabase,
  saveCategoryToSupabase,
  deleteCategoryFromSupabase,
} from '../lib/supabase';

interface CollectionContextType {
  // Navigation & View
  activeView: ActiveView;
  setActiveView: (view: ActiveView) => void;
  selectedCategoryId: string | null;
  setSelectedCategoryId: (catId: string | null) => void;

  // Search & Filters
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filterStatus: string;
  setFilterStatus: (status: string) => void;
  filterAcquisition: string;
  setFilterAcquisition: (acquisition: string) => void;
  sortBy: string;
  setSortBy: (sort: string) => void;

  // Data Collections
  items: CollectionItem[];
  wishlist: WishlistItem[];
  categories: Category[];

  // Item CRUD
  addItem: (item: Omit<CollectionItem, 'id' | 'internal_code' | 'created_at' | 'updated_at'>) => CollectionItem;
  updateItem: (id: string, updates: Partial<CollectionItem>) => void;
  deleteItem: (id: string) => void;
  duplicateItem: (id: string) => CollectionItem | null;

  // Wishlist CRUD
  addWishlistItem: (item: Omit<WishlistItem, 'id' | 'created_at'>) => WishlistItem;
  deleteWishlistItem: (id: string) => void;
  convertWishlistToCollection: (wishlistId: string) => void;

  // Custom Category CRUD
  addCategory: (category: Omit<Category, 'id'>) => Category;
  deleteCategory: (id: string) => void;

  // Modals & Active Triggers
  isItemFormOpen: boolean;
  setIsItemFormOpen: (open: boolean) => void;
  editingItem: CollectionItem | null;
  setEditingItem: (item: CollectionItem | null) => void;
  preselectedCategoryId: string | undefined;

  isDetailOpen: boolean;
  setIsDetailOpen: (open: boolean) => void;
  viewingItem: CollectionItem | null;
  setViewingItem: (item: CollectionItem | null) => void;

  isCameraScannerOpen: boolean;
  setIsCameraScannerOpen: (open: boolean) => void;

  isLabelPrintOpen: boolean;
  setIsLabelPrintOpen: (open: boolean) => void;
  labelPrintItem: CollectionItem | null;
  setLabelPrintItem: (item: CollectionItem | null) => void;

  // Bulk / Import / Reset
  importBackupData: (
    newItems: CollectionItem[],
    newWishlist?: WishlistItem[],
    newCategories?: Category[],
    mode?: 'replace' | 'merge'
  ) => void;
  resetToSeedData: () => void;

  // Toast feedback
  toasts: ToastMessage[];
  showToast: (title: string, message?: string, type?: ToastMessage['type']) => void;
  removeToast: (id: string) => void;

  // Filtered Items (Computed)
  filteredItems: CollectionItem[];
}

const getItemsKey = (userId: string) => `coleciona_items_${userId}_v2`;
const getWishlistKey = (userId: string) => `coleciona_wishlist_${userId}_v2`;
const getCategoriesKey = (userId: string) => `coleciona_categories_${userId}_v2`;

const CollectionContext = createContext<CollectionContextType | undefined>(undefined);

export const CollectionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isDemo } = useAuth();
  const userId = user?.id || '';
  const canSyncRemote = Boolean(user && !isDemo && !user.is_demo);

  // Navigation
  const [activeView, setActiveView] = useState<ActiveView>('collection');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterAcquisition, setFilterAcquisition] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('date_desc');

  // Collections state (Demo uses ephemeral in-memory seed data; Authenticated users use user-scoped storage + Supabase)
  const [items, setItems] = useState<CollectionItem[]>(() => {
    if (isDemo || !userId) {
      return seedCollectionItems.map((item) => ({ ...item, user_id: userId || 'demo_visitor' }));
    }
    try {
      const saved = localStorage.getItem(getItemsKey(userId));
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore parse errors
    }
    return [];
  });

  const [wishlist, setWishlist] = useState<WishlistItem[]>(() => {
    if (isDemo || !userId) {
      return seedWishlistItems.map((w) => ({ ...w, user_id: userId || 'demo_visitor' }));
    }
    try {
      const saved = localStorage.getItem(getWishlistKey(userId));
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore parse errors
    }
    return [];
  });

  const [categories, setCategories] = useState<Category[]>(() => {
    if (isDemo || !userId) {
      return defaultCategories;
    }
    try {
      const saved = localStorage.getItem(getCategoriesKey(userId));
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore parse errors
    }
    return defaultCategories;
  });

  // Modals
  const [isItemFormOpen, setIsItemFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CollectionItem | null>(null);
  const [preselectedCategoryId, setPreselectedCategoryId] = useState<string | undefined>(undefined);

  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [viewingItem, setViewingItem] = useState<CollectionItem | null>(null);

  const [isCameraScannerOpen, setIsCameraScannerOpen] = useState(false);

  const [isLabelPrintOpen, setIsLabelPrintOpen] = useState(false);
  const [labelPrintItem, setLabelPrintItem] = useState<CollectionItem | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Initial load from Supabase ONLY for authenticated non-demo users
  useEffect(() => {
    if (!canSyncRemote || !userId) return;

    let isCancelled = false;

    async function syncWithSupabase() {
      const [dbItems, dbWishlist, dbCategories] = await Promise.all([
        fetchItemsFromSupabase(userId),
        fetchWishlistFromSupabase(userId),
        fetchCategoriesFromSupabase(userId),
      ]);

      if (isCancelled) return;

      if (dbItems) {
        setItems(dbItems);
      }
      if (dbWishlist) {
        setWishlist(dbWishlist);
      }
      if (dbCategories) {
        setCategories((prev) => {
          const map = new Map<string, Category>();
          defaultCategories.forEach((c) => map.set(c.id, c));
          prev.filter((c) => c.user_id === userId).forEach((c) => map.set(c.id, c));
          dbCategories.forEach((c) => map.set(c.id, c));
          return Array.from(map.values());
        });
      }
    }

    syncWithSupabase();

    return () => {
      isCancelled = true;
    };
  }, [canSyncRemote, userId]);

  // Auto-open item detail if URL search parameters contain ?item=CODE or ?code=CODE
  useEffect(() => {
    if (items.length === 0) return;
    const urlParams = new URLSearchParams(window.location.search);
    const codeParam = urlParams.get('item') || urlParams.get('code') || urlParams.get('id');
    if (codeParam) {
      const clean = codeParam.trim().toLowerCase();
      const matched = items.find(
        (i) =>
          i.internal_code.toLowerCase() === clean ||
          i.id.toLowerCase() === clean ||
          (i.tombamento_code && i.tombamento_code.toLowerCase() === clean) ||
          (i.isbn && i.isbn.replace(/[^0-9]/g, '') === clean.replace(/[^0-9]/g, ''))
      );
      if (matched) {
        setViewingItem(matched);
        setIsDetailOpen(true);
      }
    }
  }, [items]);

  // Persist State Changes only for authenticated non-demo users
  useEffect(() => {
    if (!canSyncRemote || !userId) return;
    try {
      localStorage.setItem(getItemsKey(userId), JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items, canSyncRemote, userId]);

  useEffect(() => {
    if (!canSyncRemote || !userId) return;
    try {
      localStorage.setItem(getWishlistKey(userId), JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist, canSyncRemote, userId]);

  useEffect(() => {
    if (!canSyncRemote || !userId) return;
    try {
      localStorage.setItem(getCategoriesKey(userId), JSON.stringify(categories));
    } catch {
      // ignore
    }
  }, [categories, canSyncRemote, userId]);

  const showToast = (title: string, message?: string, type: ToastMessage['type'] = 'info') => {
    const id = `toast_${Date.now()}_${Math.random()}`;
    setToasts((prev) => [...prev, { id, title, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const generatePublicId = (): string => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `pub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
  };

  const formatItemSaveError = (
    res: { errorCode?: string; errorMessage?: string },
    internalCode: string
  ): string => {
    const msg = (res.errorMessage || '').toLowerCase();
    if (res.errorCode === '23505' || msg.includes('duplicate key') || msg.includes('internal_code')) {
      return `Conflito de código único (${internalCode}) no banco de dados. Ajuste a restrição UNIQUE da tabela items para (user_id, internal_code) no Supabase.`;
    }
    return res.errorMessage || 'Não foi possível gravar o item no Supabase.';
  };

  // Add Item
  const addItem = (itemData: Omit<CollectionItem, 'id' | 'internal_code' | 'created_at' | 'updated_at'>) => {
    const targetCategory = categories.find((c) => c.id === itemData.category_id);
    const prefix = targetCategory ? targetCategory.prefix : 'AF';
    const previousCounters = getStoredCounters(userId, isDemo);

    const { code } = generateNextInternalCode(
      prefix,
      userId,
      isDemo,
      items.map((i) => i.internal_code)
    );

    const newItem: CollectionItem = {
      ...itemData,
      user_id: userId,
      id: `item_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      public_id: itemData.public_id || generatePublicId(),
      internal_code: code,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setItems((prev) => [newItem, ...prev]);

    if (canSyncRemote) {
      void saveItemToSupabase(newItem, userId).then((res) => {
        if (res.ok) {
          showToast('Item Cadastrado!', `${newItem.name} (${newItem.internal_code}) salvo na nuvem.`, 'success');
        } else {
          saveCounters(previousCounters, userId, isDemo);
          setItems((prev) => prev.filter((i) => i.id !== newItem.id));
          showToast('Erro ao Salvar Item', formatItemSaveError(res, newItem.internal_code), 'error');
        }
      });
    } else {
      showToast('Item Cadastrado!', `${newItem.name} (${newItem.internal_code}) adicionado com sucesso.`, 'success');
    }

    return newItem;
  };

  // Update Item
  const updateItem = (id: string, updates: Partial<CollectionItem>) => {
    const previousItem = items.find((i) => i.id === id);
    if (!previousItem) return;

    const { internal_code: _immutableCode, user_id: _immutableOwner, ...allowedUpdates } = updates;
    const updatedItem: CollectionItem = {
      ...previousItem,
      ...allowedUpdates,
      user_id: userId,
      updated_at: new Date().toISOString(),
    };

    setItems((prev) => prev.map((item) => (item.id === id ? updatedItem : item)));
    if (viewingItem && viewingItem.id === id) {
      setViewingItem(updatedItem);
    }

    if (canSyncRemote) {
      void saveItemToSupabase(updatedItem, userId).then((res) => {
        if (res.ok) {
          showToast('Item Atualizado!', 'As alterações foram salvas na nuvem.', 'success');
        } else {
          setItems((prev) => prev.map((item) => (item.id === id ? previousItem : item)));
          if (viewingItem && viewingItem.id === id) {
            setViewingItem(previousItem);
          }
          showToast('Erro ao Atualizar Item', formatItemSaveError(res, updatedItem.internal_code), 'error');
        }
      });
    } else {
      showToast('Item Atualizado!', 'As alterações foram salvas com sucesso.', 'success');
    }
  };

  // Delete Item
  const deleteItem = (id: string) => {
    const itemIndex = items.findIndex((i) => i.id === id);
    if (itemIndex === -1) return;
    const itemToDelete = items[itemIndex];

    setItems((prev) => prev.filter((i) => i.id !== id));
    if (viewingItem?.id === id) {
      setIsDetailOpen(false);
      setViewingItem(null);
    }

    if (canSyncRemote) {
      void deleteItemFromSupabase(id, userId).then((deleted) => {
        if (deleted) {
          showToast(
            'Item Removido',
            `${itemToDelete.name} (${itemToDelete.internal_code}) foi excluído e o código ficou disponível.`,
            'warning'
          );
        } else {
          setItems((prev) => {
            if (prev.some((i) => i.id === id)) return prev;
            const restored = [...prev];
            restored.splice(Math.min(itemIndex, restored.length), 0, itemToDelete);
            return restored;
          });
          showToast(
            'Erro ao Excluir Item',
            'Não foi possível remover o item do Supabase. Tente novamente.',
            'error'
          );
        }
      });
    } else {
      showToast(
        'Item Removido',
        `${itemToDelete.name} (${itemToDelete.internal_code}) foi excluído da coleção.`,
        'warning'
      );
    }
  };

  // Duplicate Item (RF31)
  const duplicateItem = (id: string): CollectionItem | null => {
    const target = items.find((i) => i.id === id);
    if (!target) return null;

    const targetCat = categories.find((c) => c.id === target.category_id);
    const prefix = targetCat ? targetCat.prefix : 'AF';
    const previousCounters = getStoredCounters(userId, isDemo);
    const { code } = generateNextInternalCode(
      prefix,
      userId,
      isDemo,
      items.map((i) => i.internal_code)
    );

    const duplicated: CollectionItem = {
      ...target,
      user_id: userId,
      id: `item_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      public_id: generatePublicId(),
      internal_code: code,
      tombamento_code: '',
      name: `${target.name} (Cópia)`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setItems((prev) => [duplicated, ...prev]);

    if (canSyncRemote) {
      void saveItemToSupabase(duplicated, userId).then((res) => {
        if (res.ok) {
          showToast('Item Duplicado!', `Novo item salvo com código ${duplicated.internal_code}.`, 'success');
        } else {
          saveCounters(previousCounters, userId, isDemo);
          setItems((prev) => prev.filter((i) => i.id !== duplicated.id));
          showToast('Erro ao Duplicar Item', formatItemSaveError(res, duplicated.internal_code), 'error');
        }
      });
    } else {
      showToast('Item Duplicado!', `Novo item criado com código ${duplicated.internal_code}.`, 'success');
    }

    return duplicated;
  };

  // Wishlist actions
  const addWishlistItem = (itemData: Omit<WishlistItem, 'id' | 'created_at'>) => {
    const newWish: WishlistItem = {
      ...itemData,
      user_id: userId,
      id: `wish_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      created_at: new Date().toISOString(),
    };
    setWishlist((prev) => [newWish, ...prev]);
    if (canSyncRemote) {
      saveWishlistItemToSupabase(newWish, userId);
    }
    showToast('Adicionado à Wishlist!', `${newWish.name} salvo em sua lista de desejos.`, 'success');
    return newWish;
  };

  const deleteWishlistItem = (id: string) => {
    setWishlist((prev) => prev.filter((w) => w.id !== id));
    if (canSyncRemote) {
      deleteWishlistItemFromSupabase(id, userId);
    }
    showToast('Removido da Wishlist', 'Item removido da sua lista de desejos.', 'info');
  };

  // Convert Wishlist Item to Collection Item (RF35, RF36)
  const convertWishlistToCollection = (wishlistId: string) => {
    const wish = wishlist.find((w) => w.id === wishlistId);
    if (!wish) return;

    setEditingItem(null);
    setPreselectedCategoryId(wish.category_id);
    setIsItemFormOpen(true);

    setWishlist((prev) => prev.filter((w) => w.id !== wishlistId));
    if (canSyncRemote) {
      deleteWishlistItemFromSupabase(wishlistId, userId);
    }
    showToast('Convertendo para Coleção', `Preencha os detalhes de aquisição para ${wish.name}.`, 'info');
  };

  // Custom Categories
  const addCategory = (categoryData: Omit<Category, 'id'>) => {
    const cleanName = categoryData.name.trim().slice(0, 40);
    const cleanPrefix = categoryData.prefix.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    const reservedPrefixes = new Set(['AF', 'LV', 'MG']);

    if (!cleanName || !/^[A-Z0-9]{2,4}$/.test(cleanPrefix) || reservedPrefixes.has(cleanPrefix)) {
      showToast('Prefixo Inválido', 'Informe um nome e prefixo alfanumérico único de 2 a 4 caracteres.', 'warning');
      return {
        ...categoryData,
        id: '',
      };
    }

    if (categories.some((c) => c.prefix.toUpperCase() === cleanPrefix)) {
      showToast('Prefixo em Uso', `O prefixo [${cleanPrefix}] já está cadastrado.`, 'warning');
      return {
        ...categoryData,
        id: '',
      };
    }

    const newCat: Category = {
      ...categoryData,
      name: cleanName,
      prefix: cleanPrefix,
      user_id: userId,
      id: `cat_custom_${Date.now()}`,
      is_custom: true,
    };
    setCategories((prev) => [...prev, newCat]);
    if (canSyncRemote) {
      saveCategoryToSupabase(newCat, userId);
    }
    showToast('Nova Categoria Criada', `Categoria "${newCat.name}" com prefixo [${newCat.prefix}] ativada.`, 'success');
    return newCat;
  };

  const deleteCategory = (id: string) => {
    setCategories((prev) => prev.filter((c) => c.id !== id));
    if (canSyncRemote) {
      deleteCategoryFromSupabase(id, userId);
    }
    showToast('Categoria Removida', 'A categoria foi excluída com sucesso.', 'warning');
  };

  // Import Backup / Reset (Restricted to authenticated non-demo users)
  const importBackupData = (
    newItems: CollectionItem[],
    newWishlist?: WishlistItem[],
    newCategories?: Category[],
    mode: 'replace' | 'merge' = 'replace'
  ) => {
    if (!canSyncRemote || !userId) {
      showToast(
        'Acesso Restrito',
        'A importação de backups requer uma conta autenticada.',
        'warning'
      );
      return;
    }

    const scopedItems = (newItems || []).map((item) => ({ ...item, user_id: userId }));
    const scopedWishlist = (newWishlist || []).map((w) => ({ ...w, user_id: userId }));
    const scopedCategories = (newCategories || []).map((c) =>
      c.is_custom ? { ...c, user_id: userId } : c
    );

    if (mode === 'merge') {
      setItems((prev) => [...scopedItems, ...prev]);
    } else {
      setItems(scopedItems);
    }

    if (newWishlist) {
      setWishlist(scopedWishlist);
    }
    if (scopedCategories.length > 0) {
      setCategories(scopedCategories);
    }

    scopedItems.forEach((item) => saveItemToSupabase(item, userId));
    scopedWishlist.forEach((w) => saveWishlistItemToSupabase(w, userId));
    scopedCategories.filter((c) => c.is_custom).forEach((c) => saveCategoryToSupabase(c, userId));

    showToast('Backup Restaurado!', `${scopedItems.length} itens importados para a coleção.`, 'success');
  };

  const resetToSeedData = () => {
    if (!canSyncRemote || !userId) {
      showToast(
        'Ação Restrita',
        'Esta operação destrutiva é reservada para contas autenticadas.',
        'warning'
      );
      return;
    }

    const scopedSeedItems = seedCollectionItems.map((i) => ({ ...i, user_id: userId }));
    const scopedSeedWish = seedWishlistItems.map((w) => ({ ...w, user_id: userId }));

    setItems(scopedSeedItems);
    setWishlist(scopedSeedWish);
    setCategories(defaultCategories);
    localStorage.removeItem(getItemsKey(userId));
    localStorage.removeItem(getWishlistKey(userId));
    localStorage.removeItem(getCategoriesKey(userId));
    showToast('Dados Restaurados', 'Sua coleção voltou aos dados iniciais de demonstração.', 'info');
  };

  // RF06/RF07: Real-time incremental search matching across all fields
  const filteredItems = useMemo(() => {
    let result = [...items];

    // Category view filter
    if (activeView === 'figures') {
      result = result.filter((i) => i.category_id === 'cat_figures');
    } else if (activeView === 'books') {
      result = result.filter((i) => i.category_id === 'cat_books');
    } else if (activeView === 'mangas') {
      result = result.filter((i) => i.category_id === 'cat_mangas');
    } else if (selectedCategoryId) {
      result = result.filter((i) => i.category_id === selectedCategoryId);
    }

    // Status filter
    if (filterStatus !== 'all') {
      result = result.filter((i) => i.status === filterStatus);
    }

    // Acquisition filter
    if (filterAcquisition !== 'all') {
      result = result.filter((i) => i.acquisition_mode === filterAcquisition);
    }

    // Incremental Text Search (RF06, RF07)
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter((i) => {
        const extraMatch = i.attributes_extras
          ? Object.values(i.attributes_extras).some((val) => String(val).toLowerCase().includes(query))
          : false;

        return (
          i.name.toLowerCase().includes(query) ||
          i.internal_code.toLowerCase().includes(query) ||
          (i.tombamento_code && i.tombamento_code.toLowerCase().includes(query)) ||
          i.category_name.toLowerCase().includes(query) ||
          (i.manufacturer && i.manufacturer.toLowerCase().includes(query)) ||
          (i.character && i.character.toLowerCase().includes(query)) ||
          (i.author && i.author.toLowerCase().includes(query)) ||
          (i.publisher && i.publisher.toLowerCase().includes(query)) ||
          (i.isbn && i.isbn.toLowerCase().includes(query)) ||
          (i.collection && i.collection.toLowerCase().includes(query)) ||
          (i.purchase_location && i.purchase_location.toLowerCase().includes(query)) ||
          (i.notes && i.notes.toLowerCase().includes(query)) ||
          extraMatch
        );
      });
    }

    // Sorting
    result.sort((a, b) => {
      if (sortBy === 'date_desc') {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      if (sortBy === 'date_asc') {
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
      if (sortBy === 'name_asc') {
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'code_asc') {
        return a.internal_code.localeCompare(b.internal_code);
      }
      if (sortBy === 'price_desc') {
        return (b.purchase_price || 0) - (a.purchase_price || 0);
      }
      if (sortBy === 'price_asc') {
        return (a.purchase_price || 0) - (b.purchase_price || 0);
      }
      return 0;
    });

    return result;
  }, [items, activeView, selectedCategoryId, filterStatus, filterAcquisition, searchQuery, sortBy]);

  return (
    <CollectionContext.Provider
      value={{
        activeView,
        setActiveView,
        selectedCategoryId,
        setSelectedCategoryId,

        searchQuery,
        setSearchQuery,
        filterStatus,
        setFilterStatus,
        filterAcquisition,
        setFilterAcquisition,
        sortBy,
        setSortBy,

        items,
        wishlist,
        categories,

        addItem,
        updateItem,
        deleteItem,
        duplicateItem,

        addWishlistItem,
        deleteWishlistItem,
        convertWishlistToCollection,

        addCategory,
        deleteCategory,

        isItemFormOpen,
        setIsItemFormOpen,
        editingItem,
        setEditingItem,
        preselectedCategoryId,

        isDetailOpen,
        setIsDetailOpen,
        viewingItem,
        setViewingItem,

        isCameraScannerOpen,
        setIsCameraScannerOpen,

        isLabelPrintOpen,
        setIsLabelPrintOpen,
        labelPrintItem,
        setLabelPrintItem,

        importBackupData,
        resetToSeedData,

        toasts,
        showToast,
        removeToast,

        filteredItems,
      }}
    >
      {children}
    </CollectionContext.Provider>
  );
};

export function useCollection() {
  const context = useContext(CollectionContext);
  if (!context) {
    throw new Error('useCollection must be used within a CollectionProvider');
  }
  return context;
}
