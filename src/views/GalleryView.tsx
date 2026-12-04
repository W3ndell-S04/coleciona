import React, { useState } from 'react';
import { Grid, Search, Filter, Eye } from 'lucide-react';
import { useCollection } from '../context/CollectionContext';
import { CollectionItem } from '../types';
import { DEFAULT_FALLBACK_PHOTO, sanitizeHttpUrl } from '../utils/urlValidator';

export const GalleryView: React.FC = () => {
  const { items, categories, setViewingItem, setIsDetailOpen } = useCollection();
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [search, setSearch] = useState('');

  const filtered = items.filter((i) => {
    const catMatch = selectedCat === 'all' || i.category_id === selectedCat;
    const searchMatch =
      !search.trim() ||
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.internal_code.toLowerCase().includes(search.toLowerCase());
    return catMatch && searchMatch;
  });

  const handleOpen = (item: CollectionItem) => {
    setViewingItem(item);
    setIsDetailOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight flex items-center gap-2">
            <Grid className="w-5 h-5 text-pink-500" />
            Galeria Visual de Fotos (Pinterest Style)
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Visualização fotográfica imersiva em grade masonry do seu acervo
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar fotos..."
              className="pl-8 pr-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none"
            />
          </div>

          <select
            value={selectedCat}
            onChange={(e) => setSelectedCat(e.target.value)}
            className="px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs font-bold text-zinc-800 dark:text-zinc-200 focus:outline-none"
          >
            <option value="all">Todas as Fotos ({items.length})</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Masonry Columns (RF32) */}
      {filtered.length > 0 ? (
        <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              onClick={() => handleOpen(item)}
              className="relative group rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-800 cursor-pointer shadow-md hover:shadow-2xl transition-all duration-300 break-inside-avoid"
            >
              <img
                src={sanitizeHttpUrl(item.main_photo, DEFAULT_FALLBACK_PHOTO)}
                alt={item.name}
                referrerPolicy="no-referrer"
                className="w-full h-auto object-cover group-hover:scale-105 transition-transform duration-500"
              />

              {/* Hover Dark Mask Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-4 flex flex-col justify-end text-white">
                <span className="px-2 py-0.5 rounded bg-indigo-600 text-[10px] font-mono font-bold w-max mb-1">
                  {item.internal_code}
                </span>
                <h4 className="font-bold text-xs leading-snug line-clamp-2">{item.name}</h4>
                <p className="text-[10px] text-zinc-300 mt-1">{item.category_name}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-12 text-center bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl space-y-2">
          <Grid className="w-8 h-8 mx-auto text-zinc-400" />
          <p className="text-xs text-zinc-400">Nenhuma foto encontrada para os filtros selecionados.</p>
        </div>
      )}
    </div>
  );
};
