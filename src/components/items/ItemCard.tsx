import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  MoreVertical,
  Eye,
  Edit,
  Copy,
  Printer,
  Trash2,
  Tag,
  DollarSign,
  Gift,
  Repeat,
  HelpCircle,
  QrCode,
  Box,
  BookOpen,
  BookMarked,
} from 'lucide-react';
import { CollectionItem } from '../../types';
import { useCollection } from '../../context/CollectionContext';
import { DEFAULT_FALLBACK_PHOTO, sanitizeHttpUrl } from '../../utils/urlValidator';

interface ItemCardProps {
  item: CollectionItem;
  viewMode?: 'grid' | 'compact' | 'masonry';
}

export const ItemCard: React.FC<ItemCardProps> = ({ item, viewMode = 'grid' }) => {
  const {
    setViewingItem,
    setIsDetailOpen,
    setEditingItem,
    setIsItemFormOpen,
    duplicateItem,
    deleteItem,
    setLabelPrintItem,
    setIsLabelPrintOpen,
  } = useCollection();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const getAcquisitionBadge = (mode: string) => {
    switch (mode) {
      case 'Comprado':
        return { label: 'Comprado', icon: DollarSign, color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' };
      case 'Presente':
        return { label: 'Presente', icon: Gift, color: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20' };
      case 'Troca':
        return { label: 'Troca', icon: Repeat, color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' };
      default:
        return { label: 'Outro', icon: HelpCircle, color: 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20' };
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Lacrado':
        return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20';
      case 'Novo':
        return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
      case 'Usado':
        return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20';
      default:
        return 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20';
    }
  };

  const acq = getAcquisitionBadge(item.acquisition_mode);
  const AcqIcon = acq.icon;

  const handleOpenDetail = () => {
    setViewingItem(item);
    setIsDetailOpen(true);
  };

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsMenuOpen(false);
    setEditingItem(item);
    setIsItemFormOpen(true);
  };

  const handleDuplicate = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsMenuOpen(false);
    duplicateItem(item.id);
  };

  const handlePrintLabel = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsMenuOpen(false);
    setLabelPrintItem(item);
    setIsLabelPrintOpen(true);
  };

  const handleDeleteConfirmed = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowDeleteConfirm(false);
    deleteItem(item.id);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -3 }}
      onClick={handleOpenDetail}
      className={`group relative bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer flex flex-col ${
        viewMode === 'compact' ? 'flex-row items-center p-3 gap-4' : ''
      }`}
    >
      {/* Photo Container */}
      <div
        className={`relative overflow-hidden bg-zinc-100 dark:bg-zinc-950 ${
          viewMode === 'compact' ? 'w-20 h-20 rounded-xl shrink-0' : 'w-full h-56'
        }`}
      >
        <img
          src={sanitizeHttpUrl(item.main_photo, DEFAULT_FALLBACK_PHOTO)}
          alt={item.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
        />

        {/* Top Floating Badges */}
        {viewMode !== 'compact' && (
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
            {/* Internal Code Badge (Immutable) */}
            <span className="px-2.5 py-1 rounded-lg bg-zinc-950/80 backdrop-blur-md text-white text-[11px] font-mono font-bold tracking-wider border border-white/10 shadow-lg">
              {item.internal_code}
            </span>

            {/* Acquisition Badge */}
            <span className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border backdrop-blur-md flex items-center gap-1 ${acq.color}`}>
              <AcqIcon className="w-3 h-3" />
              {acq.label}
            </span>
          </div>
        )}
      </div>

      {/* Content Area */}
      <div className={`p-4 flex-1 flex flex-col justify-between ${viewMode === 'compact' ? 'p-0' : ''}`}>
        <div>
          {/* Category & Status Row */}
          <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400 mb-1.5">
            <span className="font-semibold text-indigo-600 dark:text-indigo-400 tracking-tight uppercase text-[10px]">
              {item.category_name}
            </span>

            <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${getStatusBadge(item.status)}`}>
              {item.status}
            </span>
          </div>

          {/* Title */}
          <h3 className="font-bold text-zinc-900 dark:text-zinc-100 text-sm leading-snug line-clamp-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
            {item.name}
          </h3>

          {/* Subtitle / Creator */}
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-1">
            {item.manufacturer || item.author || item.publisher || item.character || '—'}
          </p>
        </div>

        {/* Footer Metrics */}
        <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between">
          <div>
            {item.acquisition_mode === 'Comprado' ? (
              <div>
                <span className="text-[10px] text-zinc-400 uppercase font-semibold block">Valor Pago</span>
                <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100 font-mono">
                  R$ {(item.purchase_price || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
            ) : (
              <div>
                <span className="text-[10px] text-zinc-400 uppercase font-semibold block">Valor Est.</span>
                <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                  R$ {(item.current_value || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
            )}
          </div>

          {/* Action Menu Trigger */}
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsMenuOpen(!isMenuOpen);
              }}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              aria-label="Opções do item"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {/* Dropdown Menu */}
            {isMenuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 bottom-full mb-2 w-44 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-2xl py-1.5 z-30 text-xs text-zinc-700 dark:text-zinc-200"
              >
                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    handleOpenDetail();
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2.5 font-medium"
                >
                  <Eye className="w-3.5 h-3.5 text-indigo-500" />
                  Ver Ficha Completa
                </button>

                <button
                  onClick={handleEdit}
                  className="w-full px-3 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2.5 font-medium"
                >
                  <Edit className="w-3.5 h-3.5 text-blue-500" />
                  Editar Item
                </button>

                <button
                  onClick={handleDuplicate}
                  className="w-full px-3 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2.5 font-medium"
                >
                  <Copy className="w-3.5 h-3.5 text-emerald-500" />
                  Duplicar
                </button>

                <button
                  onClick={handlePrintLabel}
                  className="w-full px-3 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2.5 font-medium"
                >
                  <Printer className="w-3.5 h-3.5 text-amber-500" />
                  Imprimir Etiqueta
                </button>

                <div className="my-1 border-t border-zinc-100 dark:border-zinc-800" />

                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    setShowDeleteConfirm(true);
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center gap-2.5 font-medium"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Excluir Item
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Modal for Deletion (RF30) */}
      {showDeleteConfirm && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <h4 className="text-base font-bold text-zinc-900 dark:text-zinc-100">Excluir este item?</h4>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Tem certeza que deseja remover <span className="font-semibold text-zinc-900 dark:text-zinc-200">"{item.name}"</span> ({item.internal_code})? Esta ação não poderá ser desfeita.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-zinc-700 dark:text-zinc-300 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteConfirmed}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-lg shadow-rose-600/20"
              >
                Sim, Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};
