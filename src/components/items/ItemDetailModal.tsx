import React from 'react';
import {
  Edit,
  Copy,
  Printer,
  Trash2,
  Share2,
  Download,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { useCollection } from '../../context/CollectionContext';
import { jsPDF } from 'jspdf';
import { ItemTechnicalSheet } from './ItemTechnicalSheet';

export const ItemDetailModal: React.FC = () => {
  const {
    isDetailOpen,
    setIsDetailOpen,
    viewingItem,
    setEditingItem,
    setIsItemFormOpen,
    duplicateItem,
    deleteItem,
    setLabelPrintItem,
    setIsLabelPrintOpen,
    showToast,
  } = useCollection();

  if (!viewingItem) return null;

  const publicIdentifier = viewingItem.public_id || viewingItem.id;
  const publicItemUrl = `${window.location.origin}/public/item/${encodeURIComponent(publicIdentifier)}`;

  const handleEdit = () => {
    setIsDetailOpen(false);
    setEditingItem(viewingItem);
    setIsItemFormOpen(true);
  };

  const handleDuplicate = () => {
    duplicateItem(viewingItem.id);
  };

  const handlePrintLabel = () => {
    setLabelPrintItem(viewingItem);
    setIsLabelPrintOpen(true);
  };

  const handleDelete = () => {
    if (window.confirm(`Tem certeza que deseja excluir "${viewingItem.name}"?`)) {
      deleteItem(viewingItem.id);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: viewingItem.name,
          text: `Confira meu item da coleção COLECIONA: ${viewingItem.name} (${viewingItem.internal_code})`,
          url: publicItemUrl,
        });
      } catch (e) {}
    } else {
      try {
        await navigator.clipboard.writeText(publicItemUrl);
      } catch {
        const textArea = document.createElement('textarea');
        textArea.value = publicItemUrl;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        textArea.remove();
      }
      showToast('Link do item copiado!', 'Você pode compartilhar em qualquer rede.', 'info');
    }
  };

  const exportPDFSummary = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(18);
      doc.text(`Ficha do Item: ${viewingItem.name}`, 14, 20);
      doc.setFontSize(11);
      doc.text(`Código Interno: ${viewingItem.internal_code}`, 14, 30);
      doc.text(`Tombamento: ${viewingItem.tombamento_code || 'N/A'}`, 14, 37);
      doc.text(`Categoria: ${viewingItem.category_name}`, 14, 44);
      doc.text(`Forma de Aquisição: ${viewingItem.acquisition_mode}`, 14, 51);
      doc.text(`Status: ${viewingItem.status}`, 14, 58);
      doc.text(`Data da Compra/Recebimento: ${viewingItem.purchase_date || viewingItem.received_date || 'N/A'}`, 14, 65);
      doc.text(`Valor Pago: R$ ${(viewingItem.purchase_price || 0).toFixed(2)}`, 14, 72);
      doc.text(`Valor Estimado Atual: R$ ${(viewingItem.current_value || 0).toFixed(2)}`, 14, 79);
      doc.text(`Local da Compra: ${viewingItem.purchase_location || 'N/A'}`, 14, 86);
      doc.text(`Observações: ${viewingItem.notes || 'Sem observações'}`, 14, 95);

      doc.save(`coleciona_ficha_${viewingItem.internal_code}.pdf`);
      showToast('PDF Exportado!', `Ficha de ${viewingItem.internal_code} salva com sucesso.`, 'success');
    } catch (e) {
      console.error(e);
      showToast('Erro ao exportar PDF', 'Não foi possível gerar o arquivo.', 'error');
    }
  };

  const headerActions = (
    <div className="flex items-center gap-2">
      <button
        onClick={handlePrintLabel}
        className="p-2 bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
        title="Imprimir Etiqueta"
      >
        <Printer className="w-4 h-4" />
        <span className="hidden sm:inline">Etiqueta</span>
      </button>

      <button
        onClick={exportPDFSummary}
        className="p-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
        title="Exportar PDF"
      >
        <Download className="w-4 h-4" />
        <span className="hidden sm:inline">PDF</span>
      </button>

      <button
        onClick={handleShare}
        className="p-2 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
        title="Compartilhar"
      >
        <Share2 className="w-4 h-4" />
      </button>

      <button
        onClick={handleDuplicate}
        className="p-2 bg-zinc-200 dark:bg-zinc-700 hover:bg-zinc-300 dark:hover:bg-zinc-600 text-zinc-800 dark:text-zinc-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
        title="Duplicar Item"
      >
        <Copy className="w-4 h-4" />
      </button>

      <button
        onClick={handleEdit}
        className="p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow transition-colors"
      >
        <Edit className="w-4 h-4" />
        <span>Editar</span>
      </button>

      <button
        onClick={handleDelete}
        className="p-2 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 rounded-lg text-xs font-semibold transition-colors"
        title="Excluir"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );

  return (
    <Modal
      isOpen={isDetailOpen}
      onClose={() => {
        setIsDetailOpen(false);
      }}
      title={viewingItem.name}
      subtitle={`Ficha técnica • Código único: ${viewingItem.internal_code}`}
      maxWidth="4xl"
    >
      <ItemTechnicalSheet
        item={viewingItem}
        qrUrl={publicItemUrl}
        headerActions={headerActions}
      />
    </Modal>
  );
};
