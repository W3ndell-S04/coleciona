import React, { useState } from 'react';
import { FolderPlus, Plus, Trash2, Tag, Layers, Sparkles, Check, AlertTriangle } from 'lucide-react';
import { useCollection } from '../context/CollectionContext';
import { Modal } from '../components/common/Modal';
import { Category } from '../types';

export const CustomCategoriesView: React.FC = () => {
  const { categories, addCategory, deleteCategory, items, showToast } = useCollection();

  const [name, setName] = useState('');
  const [prefix, setPrefix] = useState('');
  const [color, setColor] = useState('indigo');
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);

  const RESERVED_PREFIXES = ['AF', 'LV', 'MG'];

  const handlePrefixChange = (raw: string) => {
    const sanitized = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    setPrefix(sanitized);
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPrefix = prefix.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);

    if (!cleanName || !cleanPrefix) {
      showToast('Campos Obrigatórios', 'Preencha o Nome e o Prefixo da nova categoria.', 'warning');
      return;
    }

    if (cleanName.length < 2 || cleanName.length > 40) {
      showToast('Nome Inválido', 'O nome da categoria deve ter entre 2 e 40 caracteres.', 'warning');
      return;
    }

    if (!/^[A-Z0-9]{2,4}$/.test(cleanPrefix)) {
      showToast(
        'Prefixo Inválido',
        'Use de 2 a 4 caracteres alfanuméricos (apenas letras A-Z e números 0-9).',
        'warning'
      );
      return;
    }

    if (RESERVED_PREFIXES.includes(cleanPrefix)) {
      showToast(
        'Prefixo Reservado',
        `O prefixo [${cleanPrefix}] já é reservado para uma categoria padrão do sistema.`,
        'warning'
      );
      return;
    }

    if (categories.some((c) => c.prefix.toUpperCase() === cleanPrefix)) {
      showToast('Prefixo em Uso', `Já existe uma categoria usando o prefixo [${cleanPrefix}].`, 'warning');
      return;
    }

    if (categories.some((c) => c.name.trim().toLowerCase() === cleanName.toLowerCase())) {
      showToast('Categoria Existente', `Já existe uma categoria chamada "${cleanName}".`, 'warning');
      return;
    }

    addCategory({
      name: cleanName,
      prefix: cleanPrefix,
      icon_name: 'FolderPlus',
      color,
      is_custom: true,
    });

    setName('');
    setPrefix('');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight flex items-center gap-2">
            <FolderPlus className="w-5 h-5 text-amber-500" />
            Categorias Personalizadas & Extensíveis
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Crie novas categorias para Cards, HQs, DVDs, Games, Moedas ou Miniaturas com prefixos sequenciais próprios
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Create Category Form */}
        <div className="lg:col-span-5 p-6 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl shadow-sm space-y-4">
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 uppercase tracking-wider border-b pb-3 border-zinc-100 dark:border-zinc-800">
            Cadastrar Nova Categoria
          </h3>

          <form onSubmit={handleCreateCategory} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Nome da Categoria *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={40}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Cards, HQs, Games, Moedas..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1 flex items-center justify-between">
                <span>Prefixo de Código (Ex: HQ, CD, GM) *</span>
                <span className="text-[10px] text-zinc-400">2 a 4 letras/números</span>
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={4}
                pattern="[A-Za-z0-9]{2,4}"
                value={prefix}
                onChange={(e) => handlePrefixChange(e.target.value)}
                placeholder="Ex: HQ"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 text-sm font-mono font-bold text-amber-600 dark:text-amber-400 focus:ring-2 focus:ring-amber-500 focus:outline-none uppercase"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-lg shadow-amber-600/20 flex items-center justify-center gap-2 transition-all"
            >
              <Plus className="w-4 h-4" />
              Ativar Nova Categoria
            </button>
          </form>
        </div>

        {/* Existing Categories List */}
        <div className="lg:col-span-7 p-6 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl shadow-sm space-y-4">
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 uppercase tracking-wider border-b pb-3 border-zinc-100 dark:border-zinc-800">
            Categorias Ativas no Sistema ({categories.length})
          </h3>

          <div className="space-y-3">
            {categories.map((cat) => {
              const count = items.filter((i) => i.category_id === cat.id).length;
              return (
                <div
                  key={cat.id}
                  className="p-4 bg-zinc-50 dark:bg-zinc-800/40 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-mono font-black text-xs">
                      {cat.prefix}
                    </span>
                    <div>
                      <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">{cat.name}</h4>
                      <p className="text-xs text-zinc-400">{count} itens cadastrados</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {cat.is_custom ? (
                      <button
                        onClick={() => setCategoryToDelete(cat)}
                        className="px-3 py-1.5 text-xs font-semibold text-rose-500 hover:text-white bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-600 rounded-xl transition-all border border-rose-200/60 dark:border-rose-900/40 flex items-center gap-1.5"
                        title="Apagar Categoria"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Apagar Categoria</span>
                      </button>
                    ) : (
                      <span className="text-[10px] font-bold text-zinc-400 bg-zinc-200/60 dark:bg-zinc-800 px-2.5 py-1 rounded-lg">
                        Padrão do Sistema
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!categoryToDelete}
        onClose={() => setCategoryToDelete(null)}
        title="Confirmar Exclusão de Categoria"
        subtitle="Confirme se realmente deseja excluir a categoria selecionada."
        maxWidth="sm"
      >
        {categoryToDelete && (
          <div className="space-y-5">
            <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-2xl flex items-start gap-3 text-rose-800 dark:text-rose-200 text-xs">
              <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-sm">Tem certeza que deseja apagar a categoria "{categoryToDelete.name}"?</p>
                <p className="mt-1">
                  {items.filter((i) => i.category_id === categoryToDelete.id).length > 0
                    ? `Atenção: Existem ${items.filter((i) => i.category_id === categoryToDelete.id).length} item(ns) vinculados a esta categoria.`
                    : 'Esta categoria não possui itens vinculados.'}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setCategoryToDelete(null)}
                className="px-5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 font-bold text-xs transition-colors"
              >
                Não
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteCategory(categoryToDelete.id);
                  setCategoryToDelete(null);
                }}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-600/30 transition-all flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                Sim
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
