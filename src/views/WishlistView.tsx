import React, { useState } from 'react';
import {
  Heart,
  Plus,
  Trash2,
  ExternalLink,
  ShoppingBag,
  Sparkles,
  ArrowRight,
  Flame,
  Tag,
  Store,
} from 'lucide-react';
import { useCollection } from '../context/CollectionContext';
import { WishlistFormModal } from '../components/items/WishlistFormModal';
import { DEFAULT_FALLBACK_PHOTO, sanitizeHttpUrl } from '../utils/urlValidator';

export const WishlistView: React.FC = () => {
  const { wishlist, deleteWishlistItem, convertWishlistToCollection } = useCollection();
  const [isWishModalOpen, setIsWishModalOpen] = useState(false);

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'Alta':
        return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20';
      case 'Média':
        return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20';
      default:
        return 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20';
    }
  };

  const totalDesiredVal = wishlist.reduce((acc, w) => acc + (w.best_price_found || w.desired_price || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center border border-rose-500/20">
            <Heart className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">
              Lista de Desejos (Wishlist)
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              Mapeamento de próximas compras, pré-vendas e prioridades da coleção
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 bg-zinc-50 dark:bg-zinc-800/50 px-4 py-3 rounded-2xl border border-zinc-200 dark:border-zinc-800">
          <div>
            <span className="text-[10px] text-zinc-400 uppercase font-bold block">Valor Mapeado</span>
            <span className="text-base font-black text-rose-600 dark:text-rose-400 font-mono">
              R$ {totalDesiredVal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
          </div>

          <button
            onClick={() => setIsWishModalOpen(true)}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-rose-600/20 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Adicionar à Wishlist
          </button>
        </div>
      </div>

      {/* Wishlist Cards Grid */}
      {wishlist.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {wishlist.map((item) => {
            const safeImageUrl = sanitizeHttpUrl(item.image_url, DEFAULT_FALLBACK_PHOTO);
            const safeStoreLink = sanitizeHttpUrl(item.link);
            return (
            <div
              key={item.id}
              className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between group"
            >
              <div>
                {/* Image & Priority Header */}
                <div className="relative h-48 bg-zinc-950 overflow-hidden">
                  <img
                    src={safeImageUrl}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-lg bg-zinc-950/80 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-wider">
                      {item.category_name}
                    </span>

                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border backdrop-blur-md ${getPriorityBadge(item.priority)}`}>
                      Prioridade {item.priority}
                    </span>
                  </div>
                </div>

                {/* Content */}
                <div className="p-4 space-y-3">
                  <h3 className="font-bold text-zinc-900 dark:text-zinc-100 text-sm leading-snug line-clamp-2">
                    {item.name}
                  </h3>

                  <div className="grid grid-cols-2 gap-2 p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl text-xs font-mono">
                    <div>
                      <span className="text-[10px] text-zinc-400 uppercase font-semibold block font-sans">Preço Alvo</span>
                      <span className="font-bold text-zinc-700 dark:text-zinc-300">
                        R$ {(item.desired_price || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-zinc-400 uppercase font-semibold block font-sans">Melhor Oferta</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        R$ {(item.best_price_found || item.desired_price || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>

                  {(item.store_name || safeStoreLink) && (
                    <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 pt-1">
                      {item.store_name && (
                        <span className="flex items-center gap-1.5 font-medium">
                          <Store className="w-3.5 h-3.5 text-zinc-400" />
                          {item.store_name}
                        </span>
                      )}

                      {safeStoreLink && (
                        <a
                          href={safeStoreLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-indigo-500 hover:underline flex items-center gap-1 font-semibold text-[11px]"
                        >
                          Ir para loja
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  )}

                  {item.notes && (
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 italic line-clamp-2 pt-1 border-t border-zinc-100 dark:border-zinc-800">
                      "{item.notes}"
                    </p>
                  )}
                </div>
              </div>

              {/* Actions: Convert to Collection (RF35, RF36) */}
              <div className="p-4 pt-0 flex items-center justify-between gap-2">
                <button
                  onClick={() => convertWishlistToCollection(item.id)}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-indigo-600/20 transition-all"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Adicionar à Coleção
                </button>

                <button
                  onClick={() => deleteWishlistItem(item.id)}
                  className="p-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-rose-500/10 text-zinc-400 hover:text-rose-500 transition-colors"
                  title="Excluir da Wishlist"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            );
          })}
        </div>
      ) : (
        <div className="p-12 text-center bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl space-y-4 max-w-md mx-auto my-8">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
            <Heart className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Sua Wishlist está vazia
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              Cadastre itens que você deseja adquirir no futuro para acompanhar preços e promoções.
            </p>
          </div>
          <button
            onClick={() => setIsWishModalOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-600/20"
          >
            Criar Primeiro Item Desejado
          </button>
        </div>
      )}

      {/* Modal Form */}
      <WishlistFormModal isOpen={isWishModalOpen} onClose={() => setIsWishModalOpen(false)} />
    </div>
  );
};
