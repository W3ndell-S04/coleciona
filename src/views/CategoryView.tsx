import React from 'react';
import { Box, BookOpen, BookMarked, Plus, Layers, Filter } from 'lucide-react';
import { useCollection } from '../context/CollectionContext';
import { ItemCard } from '../components/items/ItemCard';

interface CategoryViewProps {
  categoryId: string;
  categoryTitle: string;
  iconName: 'Box' | 'BookOpen' | 'BookMarked';
}

export const CategoryView: React.FC<CategoryViewProps> = ({ categoryId, categoryTitle, iconName }) => {
  const { items, setIsItemFormOpen, setEditingItem } = useCollection();

  const categoryItems = items.filter((i) => i.category_id === categoryId);

  const totalSpent = categoryItems
    .filter((i) => i.acquisition_mode === 'Comprado')
    .reduce((acc, i) => acc + (i.purchase_price || 0), 0);

  const IconComponent = iconName === 'Box' ? Box : iconName === 'BookOpen' ? BookOpen : BookMarked;

  const handleAddNew = () => {
    setEditingItem(null);
    setIsItemFormOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Category Banner */}
      <div className="p-6 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-500/20">
            <IconComponent className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
              {categoryTitle}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              {categoryItems.length} {categoryItems.length === 1 ? 'item cadastrado' : 'itens cadastrados'} nesta categoria
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 bg-zinc-50 dark:bg-zinc-800/50 px-4 py-3 rounded-2xl border border-zinc-200 dark:border-zinc-800">
          <div>
            <span className="text-[10px] text-zinc-400 uppercase font-bold block">Investimento da Categoria</span>
            <span className="text-base font-black text-emerald-600 dark:text-emerald-400 font-mono">
              R$ {totalSpent.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
          </div>

          <button
            onClick={handleAddNew}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/20 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Adicionar {categoryTitle.slice(0, -1)}
          </button>
        </div>
      </div>

      {/* Item Grid */}
      {categoryItems.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {categoryItems.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <div className="p-12 text-center bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl space-y-4 max-w-md mx-auto my-8">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-zinc-100 dark:bg-zinc-800 text-zinc-400 flex items-center justify-center">
            <IconComponent className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Nenhum item em {categoryTitle}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              Comece cadastrando seu primeiro item para visualizar nesta seção.
            </p>
          </div>
          <button
            onClick={handleAddNew}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/20"
          >
            Adicionar à coleção
          </button>
        </div>
      )}
    </div>
  );
};
