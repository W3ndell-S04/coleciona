import React, { useState } from 'react';
import {
  Grid,
  List,
  Filter,
  Plus,
  ArrowUpDown,
  SearchX,
  Sparkles,
  DollarSign,
  Box,
  Layers,
} from 'lucide-react';
import { useCollection } from '../context/CollectionContext';
import { ItemCard } from '../components/items/ItemCard';

export const MyCollection: React.FC = () => {
  const {
    filteredItems,
    items,
    categories,
    selectedCategoryId,
    setSelectedCategoryId,
    filterStatus,
    setFilterStatus,
    filterAcquisition,
    setFilterAcquisition,
    sortBy,
    setSortBy,
    searchQuery,
    setSearchQuery,
    setIsItemFormOpen,
    setEditingItem,
  } = useCollection();

  const [viewLayout, setViewLayout] = useState<'grid' | 'compact'>('grid');

  const selectedCategoryObj = categories.find((c) => c.id === selectedCategoryId);

  const totalValue = filteredItems.reduce(
    (acc, i) => acc + (i.acquisition_mode === 'Comprado' ? i.purchase_price || 0 : i.current_value || 0),
    0
  );

  const handleCreateItem = () => {
    setEditingItem(null);
    setIsItemFormOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
              {selectedCategoryObj ? selectedCategoryObj.name : 'Minha Coleção Completa'}
            </h2>
            {selectedCategoryObj && (
              <span className="px-2.5 py-0.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-mono text-xs font-bold border border-indigo-500/20">
                PREFIXO: {selectedCategoryObj.prefix}
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            {filteredItems.length} {filteredItems.length === 1 ? 'item cadastrado' : 'itens cadastrados'} nesta visualização
          </p>
        </div>

        {/* Quick Stats Summary */}
        <div className="flex items-center gap-4 bg-zinc-50 dark:bg-zinc-800/50 px-4 py-3 rounded-2xl border border-zinc-200/60 dark:border-zinc-800">
          <div>
            <span className="text-[10px] text-zinc-400 uppercase font-bold block">Valor nesta visualização</span>
            <span className="text-base font-black text-emerald-600 dark:text-emerald-400 font-mono">
              R$ {totalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="h-8 w-px bg-zinc-200 dark:bg-zinc-700" />

          <button
            onClick={handleCreateItem}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/20 flex items-center gap-2 transition-all"
          >
            <Plus className="w-4 h-4" />
            Adicionar Item
          </button>
        </div>
      </div>

      {/* Control Bar: Categories Filter Chips, Status, Acquisition, Layout Switcher */}
      <div className="p-4 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl space-y-4 shadow-sm">
        {/* Category Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedCategoryId(null)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
              selectedCategoryId === null
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-md'
                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200'
            }`}
          >
            Todas Categorias ({items.length})
          </button>

          {categories.map((cat) => {
            const count = items.filter((i) => i.category_id === cat.id).length;
            const isSel = selectedCategoryId === cat.id;

            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-2 ${
                  isSel
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200'
                }`}
              >
                <span>{cat.name}</span>
                <span
                  className={`px-1.5 py-0.2 rounded font-mono text-[10px] ${
                    isSel ? 'bg-white/20 text-white' : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Filters & Sorting Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Status Filter */}
            <div className="flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-800 px-3 py-1.5 rounded-xl">
              <Filter className="w-3.5 h-3.5 text-zinc-400" />
              <span className="text-zinc-500 font-semibold">Status:</span>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="bg-transparent text-zinc-900 dark:text-zinc-100 font-bold focus:outline-none"
              >
                <option value="all">Todos</option>
                <option value="Novo">Novo</option>
                <option value="Usado">Usado</option>
                <option value="Lacrado">Lacrado</option>
                <option value="Aberto">Aberto</option>
              </select>
            </div>

            {/* Acquisition Filter */}
            <div className="flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-800 px-3 py-1.5 rounded-xl">
              <span className="text-zinc-500 font-semibold">Aquisição:</span>
              <select
                value={filterAcquisition}
                onChange={(e) => setFilterAcquisition(e.target.value)}
                className="bg-transparent text-zinc-900 dark:text-zinc-100 font-bold focus:outline-none"
              >
                <option value="all">Todas</option>
                <option value="Comprado">Comprados</option>
                <option value="Presente">Presentes</option>
                <option value="Troca">Trocas</option>
                <option value="Outro">Outro</option>
              </select>
            </div>

            {/* Sort Options */}
            <div className="flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-800 px-3 py-1.5 rounded-xl">
              <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400" />
              <span className="text-zinc-500 font-semibold">Ordenar:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-transparent text-zinc-900 dark:text-zinc-100 font-bold focus:outline-none"
              >
                <option value="date_desc">Mais Recentes</option>
                <option value="date_asc">Mais Antigos</option>
                <option value="name_asc">Nome (A-Z)</option>
                <option value="code_asc">Código Interno</option>
                <option value="price_desc">Maior Valor</option>
                <option value="price_asc">Menor Valor</option>
              </select>
            </div>
          </div>

          {/* View Toggle */}
          <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl">
            <button
              onClick={() => setViewLayout('grid')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewLayout === 'grid'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-sm font-bold'
                  : 'text-zinc-400 hover:text-zinc-600'
              }`}
              title="Grade Expandida"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewLayout('compact')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewLayout === 'compact'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-sm font-bold'
                  : 'text-zinc-400 hover:text-zinc-600'
              }`}
              title="Lista Compacta"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Collection Grid / Items Display */}
      {filteredItems.length > 0 ? (
        <div
          className={`grid gap-5 ${
            viewLayout === 'grid'
              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
              : 'grid-cols-1 sm:grid-cols-2'
          }`}
        >
          {filteredItems.map((item) => (
            <ItemCard key={item.id} item={item} viewMode={viewLayout} />
          ))}
        </div>
      ) : (
        /* Illustrated Empty State (RNF11) */
        <div className="p-12 text-center bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl space-y-4 max-w-md mx-auto my-8">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
            <SearchX className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Nenhum item encontrado
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
              {searchQuery
                ? `Nenhum resultado para a busca "${searchQuery}". Tente outros termos.`
                : 'Você ainda não possui itens cadastrados nesta categoria ou com estes filtros.'}
            </p>
          </div>
          <button
            onClick={handleCreateItem}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/20 inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Cadastrar Novo Item
          </button>
        </div>
      )}
    </div>
  );
};
