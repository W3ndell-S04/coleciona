import React, { useEffect, useState, useRef } from 'react';
import { Plus, Trash2, Upload, Lock, HelpCircle, Check, Image as ImageIcon, Camera, Loader2 } from 'lucide-react';
import { Modal } from '../common/Modal';
import { useCollection } from '../../context/CollectionContext';
import { useAuth } from '../../context/AuthContext';
import { AcquisitionMode, ItemStatus } from '../../types';
import { uploadPhotoToSupabase } from '../../lib/supabase';
import { DEFAULT_FALLBACK_PHOTO, isSafeHttpUrl, sanitizeHttpUrl } from '../../utils/urlValidator';
import { peekNextInternalCode } from '../../utils/codeGenerator';

export const ItemFormModal: React.FC = () => {
  const {
    isItemFormOpen,
    setIsItemFormOpen,
    editingItem,
    setEditingItem,
    categories,
    items,
    addItem,
    updateItem,
    preselectedCategoryId,
    showToast,
  } = useCollection();
  const { user, isDemo } = useAuth();

  // Form State
  const [categoryId, setCategoryId] = useState<string>('cat_figures');
  const [name, setName] = useState('');
  const [tombamentoCode, setTombamentoCode] = useState('');
  
  // Specific fields
  const [character, setCharacter] = useState('');
  const [author, setAuthor] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [publisher, setPublisher] = useState('');
  const [line, setLine] = useState('');
  const [collection, setCollection] = useState('');
  const [volume, setVolume] = useState('');
  const [isbn, setIsbn] = useState('');
  const [scale, setScale] = useState('');
  const [material, setMaterial] = useState('');

  // Acquisition details
  const [acquisitionMode, setAcquisitionMode] = useState<AcquisitionMode>('Comprado');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().slice(0, 10));
  const [purchasePrice, setPurchasePrice] = useState<string>('0');
  const [currentValue, setCurrentValue] = useState<string>('0');
  const [purchaseLocation, setPurchaseLocation] = useState('');
  const [purchaseLink, setPurchaseLink] = useState('');
  const [receivedDate, setReceivedDate] = useState('');

  // Status & Media
  const [status, setStatus] = useState<ItemStatus>('Novo');
  const [notes, setNotes] = useState('');
  const [mainPhoto, setMainPhoto] = useState('');
  const [additionalPhotos, setAdditionalPhotos] = useState<string[]>([]);
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const galleryFileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, isGallery: boolean = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (isDemo || !user || user.is_demo) {
      showToast(
        'Upload Indisponível no Modo Demo',
        'Entre com uma conta autenticada para enviar fotos para a nuvem.',
        'warning'
      );
      e.target.value = '';
      return;
    }

    try {
      setIsUploadingPhoto(true);
      showToast('Enviando para a nuvem...', 'Fazendo upload seguro da imagem.', 'info');
      const publicUrl = await uploadPhotoToSupabase(file, isGallery ? 'galeria' : 'item', user.id);

      if (isGallery) {
        setAdditionalPhotos((prev) => [...prev, publicUrl]);
      } else {
        setMainPhoto(publicUrl);
      }
      showToast('Upload Concluído!', 'Imagem salva com segurança na sua conta.', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao enviar a foto.';
      showToast('Erro no Upload', msg, 'warning');
    } finally {
      setIsUploadingPhoto(false);
      e.target.value = '';
    }
  };

  // Custom Extra Attributes (JSONB)
  const [customAttributes, setCustomAttributes] = useState<Record<string, any>>({});

  // Auto Code Preview for creation
  const [previewCode, setPreviewCode] = useState('');

  const selectedCategory = categories.find((c) => c.id === categoryId) || categories[0];

  useEffect(() => {
    if (editingItem) {
      setCategoryId(editingItem.category_id);
      setName(editingItem.name);
      setTombamentoCode(editingItem.tombamento_code || '');
      setCharacter(editingItem.character || '');
      setAuthor(editingItem.author || '');
      setManufacturer(editingItem.manufacturer || '');
      setPublisher(editingItem.publisher || '');
      setLine(editingItem.line || '');
      setCollection(editingItem.collection || '');
      setVolume(editingItem.volume || '');
      setIsbn(editingItem.isbn || '');
      setScale(editingItem.scale || '');
      setMaterial(editingItem.material || '');

      setAcquisitionMode(editingItem.acquisition_mode);
      setPurchaseDate(editingItem.purchase_date || '');
      setPurchasePrice(editingItem.purchase_price ? String(editingItem.purchase_price) : '0');
      setCurrentValue(editingItem.current_value ? String(editingItem.current_value) : '0');
      setPurchaseLocation(editingItem.purchase_location || '');
      setPurchaseLink(editingItem.purchase_link || '');
      setReceivedDate(editingItem.received_date || '');

      setStatus(editingItem.status);
      setNotes(editingItem.notes || '');
      setMainPhoto(editingItem.main_photo);
      setAdditionalPhotos(editingItem.photos || []);
      setCustomAttributes(editingItem.attributes_extras || {});
      setPreviewCode(editingItem.internal_code);
    } else {
      // Reset
      const targetCatId = preselectedCategoryId || categories[0]?.id || 'cat_figures';
      setCategoryId(targetCatId);
      setName('');
      setTombamentoCode('');
      setCharacter('');
      setAuthor('');
      setManufacturer('');
      setPublisher('');
      setLine('');
      setCollection('');
      setVolume('');
      setIsbn('');
      setScale('');
      setMaterial('');

      setAcquisitionMode('Comprado');
      setPurchaseDate(new Date().toISOString().slice(0, 10));
      setPurchasePrice('0');
      setCurrentValue('0');
      setPurchaseLocation('');
      setPurchaseLink('');
      setReceivedDate('');

      setStatus('Novo');
      setNotes('');
      setMainPhoto('https://images.unsplash.com/photo-1608889825205-eebdb9fc5806?w=800&q=80');
      setAdditionalPhotos([]);
      setCustomAttributes({});
    }
  }, [editingItem, isItemFormOpen, preselectedCategoryId]);

  // Update preview code when category or items change during creation
  useEffect(() => {
    if (!editingItem && selectedCategory) {
      const targetCat = categories.find((c) => c.id === categoryId);
      const prefix = targetCat ? targetCat.prefix : 'AF';
      const { code } = peekNextInternalCode(
        prefix,
        items.map((i) => i.internal_code)
      );
      setPreviewCode(`${code} (Automático)`);
    }
  }, [categoryId, editingItem, categories, items]);

  const handleAddPhoto = () => {
    const trimmed = newPhotoUrl.trim();
    if (!trimmed) return;
    if (!isSafeHttpUrl(trimmed)) {
      showToast('URL Inválida', 'Informe uma URL válida iniciada por http:// ou https://.', 'warning');
      return;
    }
    setAdditionalPhotos([...additionalPhotos, sanitizeHttpUrl(trimmed)]);
    setNewPhotoUrl('');
  };

  const handleRemovePhoto = (idx: number) => {
    setAdditionalPhotos(additionalPhotos.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      showToast('Campo Obrigatório', 'Por favor, informe o Nome do item.', 'warning');
      return;
    }

    if (purchaseLink.trim() && !isSafeHttpUrl(purchaseLink)) {
      showToast('Link de Compra Inválido', 'O link da compra deve iniciar com http:// ou https://.', 'warning');
      return;
    }

    if (mainPhoto.trim() && !isSafeHttpUrl(mainPhoto)) {
      showToast('URL da Foto Inválida', 'A URL da foto principal deve iniciar com http:// ou https://.', 'warning');
      return;
    }

    const safePurchaseLink = sanitizeHttpUrl(purchaseLink);
    const safeMainPhoto = sanitizeHttpUrl(mainPhoto, DEFAULT_FALLBACK_PHOTO);
    const safeAdditionalPhotos = additionalPhotos.map((p) => sanitizeHttpUrl(p)).filter(Boolean);

    const price = Math.max(0, parseFloat(purchasePrice) || 0);
    const estVal = Math.max(0, parseFloat(currentValue) || price);

    if (editingItem) {
      updateItem(editingItem.id, {
        category_id: categoryId,
        category_name: selectedCategory.name,
        name: name.trim(),
        tombamento_code: tombamentoCode.trim(),
        character: character.trim(),
        author: author.trim(),
        manufacturer: manufacturer.trim(),
        publisher: publisher.trim(),
        line: line.trim(),
        collection: collection.trim(),
        volume: volume.trim(),
        isbn: isbn.trim(),
        scale: scale.trim(),
        material: material.trim(),
        acquisition_mode: acquisitionMode,
        purchase_date: purchaseDate,
        purchase_price: price,
        current_value: estVal,
        purchase_location: purchaseLocation.trim(),
        purchase_link: safePurchaseLink,
        received_date: receivedDate,
        status,
        notes: notes.trim(),
        main_photo: safeMainPhoto,
        photos: safeAdditionalPhotos,
        attributes_extras: customAttributes,
      });
    } else {
      addItem({
        user_id: user?.id || 'demo_visitor',
        category_id: categoryId,
        category_name: selectedCategory.name,
        name: name.trim(),
        tombamento_code: tombamentoCode.trim(),
        character: character.trim(),
        author: author.trim(),
        manufacturer: manufacturer.trim(),
        publisher: publisher.trim(),
        line: line.trim(),
        collection: collection.trim(),
        volume: volume.trim(),
        isbn: isbn.trim(),
        scale: scale.trim(),
        material: material.trim(),
        acquisition_mode: acquisitionMode,
        purchase_date: purchaseDate,
        purchase_price: price,
        current_value: estVal,
        purchase_location: purchaseLocation.trim(),
        purchase_link: safePurchaseLink,
        received_date: receivedDate,
        status,
        notes: notes.trim(),
        main_photo: safeMainPhoto,
        photos: safeAdditionalPhotos,
        attributes_extras: customAttributes,
      });
    }

    setIsItemFormOpen(false);
    setEditingItem(null);
  };

  // RF25: Dynamic Field Hiding Logic by Category
  const isActionFigure = categoryId === 'cat_figures' || selectedCategory.prefix === 'AF';
  const isBookOrManga = categoryId === 'cat_books' || categoryId === 'cat_mangas' || selectedCategory.prefix === 'LI' || selectedCategory.prefix === 'MG';

  return (
    <Modal
      isOpen={isItemFormOpen}
      onClose={() => {
        setIsItemFormOpen(false);
        setEditingItem(null);
      }}
      title={editingItem ? 'Editar Item da Coleção' : 'Novo Item na Coleção'}
      subtitle={
        editingItem
          ? `Código imutável: ${editingItem.internal_code}`
          : 'Selecione a categoria e preencha a ficha do item'
      }
      maxWidth="3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* RF19 & RF20: Category Selection & Immutable Code Notice */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-zinc-50 dark:bg-zinc-800/40 rounded-2xl border border-zinc-200 dark:border-zinc-800">
          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1.5">
              1. Categoria do Item *
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              disabled={!!editingItem} // Category fixed on editing to protect sequential code integrity
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm font-semibold text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name} [{cat.prefix}]
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase mb-1.5 flex items-center justify-between">
              <span>Código Interno (Auto)</span>
              <span className="text-[10px] text-zinc-400 font-normal flex items-center gap-1">
                <Lock className="w-3 h-3 text-amber-500" /> Imutável após salvar
              </span>
            </label>
            <div className="px-3.5 py-2.5 rounded-xl bg-zinc-200/70 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 text-sm font-mono font-bold text-indigo-600 dark:text-indigo-400 flex items-center justify-between">
              <span>{previewCode}</span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 font-sans font-semibold">
                PREFIXO: {selectedCategory.prefix}
              </span>
            </div>
          </div>
        </div>

        {/* Essential Basic Info */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 uppercase tracking-wider border-b pb-2 border-zinc-100 dark:border-zinc-800">
            2. Identificação do Item
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-8">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Nome do Item *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Spider-Man Mafex No.185 ou Duna Edição Especial..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Código de Tombamento (Editável)
              </label>
              <input
                type="text"
                value={tombamentoCode}
                onChange={(e) => setTombamentoCode(e.target.value)}
                placeholder="Ex: TMB-2024-001"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Dynamic Category Specific Fields (RF25) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 pt-2">
            {isActionFigure && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Personagem</label>
                  <input
                    type="text"
                    value={character}
                    onChange={(e) => setCharacter(e.target.value)}
                    placeholder="Ex: Peter Parker, Son Goku..."
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Fabricante</label>
                  <input
                    type="text"
                    value={manufacturer}
                    onChange={(e) => setManufacturer(e.target.value)}
                    placeholder="Ex: Medicom, Bandai, Hot Toys..."
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Linha / Série</label>
                  <input
                    type="text"
                    value={line}
                    onChange={(e) => setLine(e.target.value)}
                    placeholder="Ex: S.H.Figuarts, Mafex..."
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Escala</label>
                  <input
                    type="text"
                    value={scale}
                    onChange={(e) => setScale(e.target.value)}
                    placeholder="Ex: 1/12, 1/6, Non-scale..."
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Material</label>
                  <input
                    type="text"
                    value={material}
                    onChange={(e) => setMaterial(e.target.value)}
                    placeholder="Ex: PVC / ABS, Diecast..."
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </>
            )}

            {isBookOrManga && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Autor / Criador</label>
                  <input
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="Ex: Frank Herbert, Kentaro Miura..."
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Editora</label>
                  <input
                    type="text"
                    value={publisher}
                    onChange={(e) => setPublisher(e.target.value)}
                    placeholder="Ex: Aleph, Panini, JBC..."
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Volume</label>
                  <input
                    type="text"
                    value={volume}
                    onChange={(e) => setVolume(e.target.value)}
                    placeholder="Ex: Vol. 1, Edição Única..."
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1 font-mono">ISBN</label>
                  <input
                    type="text"
                    value={isbn}
                    onChange={(e) => setIsbn(e.target.value)}
                    placeholder="Ex: 9788576573135"
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm font-mono text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Coleção / Saga</label>
              <input
                type="text"
                value={collection}
                onChange={(e) => setCollection(e.target.value)}
                placeholder="Ex: Marvel, Dragon Ball, Duna..."
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Status do Item</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ItemStatus)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm font-semibold text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Novo">Novo</option>
                <option value="Usado">Usado</option>
                <option value="Lacrado">Lacrado</option>
                <option value="Aberto">Aberto</option>
              </select>
            </div>
          </div>
        </div>

        {/* RF26 & RF27: Acquisition Mode & Financial Details */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 uppercase tracking-wider border-b pb-2 border-zinc-100 dark:border-zinc-800">
            3. Forma de Aquisição & Financeiro *
          </h4>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(['Comprado', 'Presente', 'Troca', 'Outro'] as AcquisitionMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setAcquisitionMode(mode)}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  acquisitionMode === mode
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-md'
                    : 'bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:border-indigo-500'
                }`}
              >
                {acquisitionMode === mode && <Check className="w-3.5 h-3.5" />}
                {mode}
              </button>
            ))}
          </div>

          <div className="p-4 bg-zinc-50 dark:bg-zinc-800/30 rounded-2xl border border-zinc-200 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {acquisitionMode === 'Comprado' ? (
              <>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Valor Pago (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm font-mono font-bold text-emerald-600 dark:text-emerald-400 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Data da Compra
                  </label>
                  <input
                    type="date"
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Local / Loja da Compra
                  </label>
                  <input
                    type="text"
                    value={purchaseLocation}
                    onChange={(e) => setPurchaseLocation(e.target.value)}
                    placeholder="Ex: Amazon, Tokyo Toys..."
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Data de Recebimento
                  </label>
                  <input
                    type="date"
                    value={receivedDate || purchaseDate}
                    onChange={(e) => setReceivedDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Origem / Observação da Aquisição
                  </label>
                  <input
                    type="text"
                    value={purchaseLocation}
                    onChange={(e) => setPurchaseLocation(e.target.value)}
                    placeholder="Ex: Aniversário de 30 anos, Troca em feira..."
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Valor Atual Estimado (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={currentValue}
                onChange={(e) => setCurrentValue(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm font-mono font-bold text-indigo-600 dark:text-indigo-400 focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Link do Produto / Anúncio
              </label>
              <input
                type="url"
                value={purchaseLink}
                onChange={(e) => setPurchaseLink(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Media & Photos (RF23) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b pb-2 border-zinc-100 dark:border-zinc-800">
            <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 uppercase tracking-wider">
              4. Galeria de Fotos
            </h4>
            <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold bg-indigo-50 dark:bg-indigo-950/50 px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-800">
              Storage Ativo
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Foto Principal *
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={mainPhoto}
                onChange={(e) => setMainPhoto(e.target.value)}
                placeholder="https://..."
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
              />
              
              <input
                type="file"
                ref={fileInputRef}
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleFileUpload(e, false)}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingPhoto}
                className="px-3.5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors disabled:opacity-50"
                title="Enviar Foto do Item"
              >
                {isUploadingPhoto ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span className="hidden sm:inline">Enviar Foto</span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Fotos Adicionais (Galeria)
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={newPhotoUrl}
                onChange={(e) => setNewPhotoUrl(e.target.value)}
                placeholder="Cole URL da foto adicional..."
                className="flex-1 px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={handleAddPhoto}
                className="px-3.5 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-semibold"
              >
                Adicionar URL
              </button>

              <input
                type="file"
                ref={galleryFileInputRef}
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleFileUpload(e, true)}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => galleryFileInputRef.current?.click()}
                disabled={isUploadingPhoto}
                className="px-3.5 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors disabled:opacity-50"
                title="Enviar Foto para Galeria"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Upload</span>
              </button>
            </div>

            {additionalPhotos.length > 0 && (
              <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
                {additionalPhotos.map((img, idx) => (
                  <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden border border-zinc-300 dark:border-zinc-700 shrink-0 group">
                    <img
                      src={sanitizeHttpUrl(img, DEFAULT_FALLBACK_PHOTO)}
                      alt="Galeria"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(idx)}
                      className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-rose-400 transition-opacity"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
            Observações / Detalhes de Estado
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Acessórios inclusos, condição da caixa, detalhes de pintura..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Submit Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => {
              setIsItemFormOpen(false);
              setEditingItem(null);
            }}
            className="px-5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-zinc-700 dark:text-zinc-300 text-xs font-semibold transition-colors"
          >
            Cancelar
          </button>

          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/20 transition-all"
          >
            {editingItem ? 'Salvar Alterações' : 'Cadastrar Item'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
