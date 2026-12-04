import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { useCollection } from '../../context/CollectionContext';
import { useAuth } from '../../context/AuthContext';
import { WishlistPriority } from '../../types';
import { DEFAULT_FALLBACK_PHOTO, isSafeHttpUrl, sanitizeHttpUrl } from '../../utils/urlValidator';

interface WishlistFormModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WishlistFormModal: React.FC<WishlistFormModalProps> = ({ isOpen, onClose }) => {
  const { categories, addWishlistItem, showToast } = useCollection();
  const { user } = useAuth();

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('cat_figures');
  const [desiredPrice, setDesiredPrice] = useState('');
  const [bestPriceFound, setBestPriceFound] = useState('');
  const [storeName, setStoreName] = useState('');
  const [link, setLink] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [priority, setPriority] = useState<WishlistPriority>('Média');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (link.trim() && !isSafeHttpUrl(link)) {
      showToast('Link Inválido', 'O link da loja deve iniciar com http:// ou https://.', 'warning');
      return;
    }

    if (imageUrl.trim() && !isSafeHttpUrl(imageUrl)) {
      showToast('URL da Imagem Inválida', 'A URL da imagem deve iniciar com http:// ou https://.', 'warning');
      return;
    }

    const selectedCategory = categories.find((c) => c.id === categoryId) || categories[0];
    const parsedDesired = parseFloat(desiredPrice);
    const parsedBest = parseFloat(bestPriceFound);

    addWishlistItem({
      user_id: user?.id || 'demo_visitor',
      name: name.trim(),
      category_id: categoryId,
      category_name: selectedCategory.name,
      desired_price: Number.isFinite(parsedDesired) && parsedDesired >= 0 ? parsedDesired : undefined,
      best_price_found: Number.isFinite(parsedBest) && parsedBest >= 0 ? parsedBest : undefined,
      store_name: storeName.trim(),
      link: sanitizeHttpUrl(link),
      image_url: sanitizeHttpUrl(imageUrl, DEFAULT_FALLBACK_PHOTO),
      priority,
      notes: notes.trim(),
    });

    // Reset
    setName('');
    setDesiredPrice('');
    setBestPriceFound('');
    setStoreName('');
    setLink('');
    setImageUrl('');
    setNotes('');
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Novo Item Desejado" subtitle="Adicione à sua Wishlist" maxWidth="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
            Nome do Item *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Vegeta Majin S.H.Figuarts..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500 font-medium"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Categoria *</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm font-semibold text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Prioridade</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as WishlistPriority)}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm font-semibold text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
            >
              <option value="Alta">Alta 🔥</option>
              <option value="Média">Média ⚡</option>
              <option value="Baixa">Baixa 📌</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Preço Desejado (R$)
            </label>
            <input
              type="number"
              step="0.01"
              value={desiredPrice}
              onChange={(e) => setDesiredPrice(e.target.value)}
              placeholder="0.00"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm font-mono text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Melhor Preço Encontrado (R$)
            </label>
            <input
              type="number"
              step="0.01"
              value={bestPriceFound}
              onChange={(e) => setBestPriceFound(e.target.value)}
              placeholder="0.00"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm font-mono text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Loja Encontrada</label>
            <input
              type="text"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              placeholder="Ex: Amazon, Mercado Livre..."
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">URL da Imagem</label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Link da Loja</label>
          <input
            type="url"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://..."
            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Observações</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Aguardar cupom de desconto, pré-venda..."
            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-zinc-100 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-zinc-700 dark:text-zinc-300 text-xs font-semibold"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/20"
          >
            Adicionar à Wishlist
          </button>
        </div>
      </form>
    </Modal>
  );
};
