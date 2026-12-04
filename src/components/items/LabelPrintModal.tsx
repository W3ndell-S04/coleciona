import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, Download, Copy, Check } from 'lucide-react';
import { Modal } from '../common/Modal';
import { useCollection } from '../../context/CollectionContext';
import { jsPDF } from 'jspdf';
import { escapeHtml } from '../../utils/urlValidator';

export const LabelPrintModal: React.FC = () => {
  const { isLabelPrintOpen, setIsLabelPrintOpen, labelPrintItem, showToast } = useCollection();
  const [copied, setCopied] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  if (!labelPrintItem) return null;

  const publicIdentifier = labelPrintItem.public_id || labelPrintItem.id;
  const qrValue = `${window.location.origin}/public/item/${encodeURIComponent(publicIdentifier)}`;

  const buildSafeEscapedLabelHtml = (qrSvgMarkup: string): string => {
    const safeCode = escapeHtml(labelPrintItem.internal_code);
    const safeName = escapeHtml(labelPrintItem.name);
    const safeSubtitle = escapeHtml(
      labelPrintItem.manufacturer || labelPrintItem.author || labelPrintItem.category_name
    );
    const safeTombamento = labelPrintItem.tombamento_code
      ? `<div class="tomb">${escapeHtml(labelPrintItem.tombamento_code)}</div>`
      : '';
    const safeStatus = escapeHtml(labelPrintItem.status);
    const safeDate = escapeHtml(new Date().toLocaleDateString('pt-BR'));

    return `<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <title>Etiqueta - ${safeCode}</title>
    <style>
      @page { size: 100mm 60mm; margin: 0; }
      * {
        box-sizing: border-box;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      html, body {
        margin: 0;
        padding: 0;
        min-height: 100vh;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        background: #f4f4f5;
        color: #18181b;
      }
      body {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 20px;
        padding: 24px;
      }
      .print-toolbar {
        display: flex;
        align-items: center;
        gap: 12px;
        background: #ffffff;
        border: 1px solid #e4e4e7;
        border-radius: 12px;
        padding: 10px 16px;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.06);
      }
      .print-hint {
        font-size: 13px;
        color: #52525b;
        font-weight: 500;
      }
      .print-btn {
        appearance: none;
        border: 0;
        background: #4f46e5;
        color: #ffffff;
        font-size: 13px;
        font-weight: 700;
        padding: 8px 16px;
        border-radius: 8px;
        cursor: pointer;
      }
      .print-btn:hover {
        background: #4338ca;
      }
      .sheet {
        background: #ffffff;
        padding: 4mm;
        border-radius: 12px;
        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.12);
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .label-wrapper {
        width: 90mm;
        height: 52mm;
        border: 2px solid #18181b;
        border-radius: 10px;
        padding: 12px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        background: #ffffff;
      }
      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1px solid #e4e4e7;
        padding-bottom: 6px;
      }
      .brand {
        font-size: 10px;
        font-weight: 900;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: #27272a;
      }
      .code-badge {
        padding: 2px 8px;
        background: #18181b;
        color: #ffffff;
        font-family: monospace;
        font-size: 11px;
        font-weight: 900;
        border-radius: 4px;
      }
      .main {
        display: flex;
        align-items: center;
        gap: 12px;
        margin: 6px 0;
      }
      .qr-box {
        padding: 4px;
        border: 1px solid #e4e4e7;
        border-radius: 8px;
        background: #ffffff;
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .meta { min-width: 0; flex: 1; }
      .item-name {
        margin: 0;
        font-size: 12px;
        font-weight: 700;
        color: #18181b;
        line-height: 1.3;
        overflow: hidden;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
      }
      .item-sub {
        margin: 4px 0 0;
        font-size: 10px;
        color: #52525b;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .tomb {
        display: inline-block;
        margin-top: 4px;
        font-family: monospace;
        font-size: 9px;
        color: #4338ca;
        background: #eef2ff;
        padding: 2px 6px;
        border-radius: 4px;
        font-weight: 700;
        border: 1px solid #c7d2fe;
      }
      .footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-top: 1px solid #e4e4e7;
        padding-top: 6px;
        font-family: monospace;
        font-size: 9px;
        color: #71717a;
      }
      @media print {
        html, body {
          width: 100mm;
          height: 60mm;
          min-height: 0;
          padding: 0;
          background: #ffffff;
        }
        .print-toolbar {
          display: none !important;
        }
        .sheet {
          padding: 4mm;
          border-radius: 0;
          box-shadow: none;
        }
      }
    </style>
  </head>
  <body>
    <div class="print-toolbar">
      <span class="print-hint">Etiqueta <strong>${safeCode}</strong> pronta para impressão</span>
      <button type="button" class="print-btn" onclick="window.print()">Imprimir Etiqueta</button>
    </div>
    <div class="sheet">
      <div class="label-wrapper">
        <div class="header">
          <span class="brand">COLECIONA VAULT</span>
          <span class="code-badge">${safeCode}</span>
        </div>
        <div class="main">
          <div class="qr-box">${qrSvgMarkup}</div>
          <div class="meta">
            <h4 class="item-name">${safeName}</h4>
            <p class="item-sub">${safeSubtitle}</p>
            ${safeTombamento}
          </div>
        </div>
        <div class="footer">
          <span>Status: ${safeStatus}</span>
          <span>${safeDate}</span>
        </div>
      </div>
    </div>
    <script>
      window.addEventListener('load', function () {
        setTimeout(function () {
          window.print();
        }, 250);
      });
    </script>
  </body>
</html>`;
  };

  const handlePrint = () => {
    const svgElement = document.querySelector('#printable-label-area svg');
    setIsPrinting(true);

    try {
      const qrSvgMarkup = svgElement ? new XMLSerializer().serializeToString(svgElement) : '';
      const safeHtml = buildSafeEscapedLabelHtml(qrSvgMarkup);
      const blob = new Blob([safeHtml], { type: 'text/html;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);

      const tabLink = document.createElement('a');
      tabLink.href = blobUrl;
      tabLink.target = '_blank';
      tabLink.rel = 'noopener noreferrer';
      tabLink.style.display = 'none';
      document.body.appendChild(tabLink);
      tabLink.click();
      tabLink.remove();

      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
      showToast(
        'Etiqueta Aberta em Nova Guia',
        `A etiqueta de ${labelPrintItem.internal_code} foi aberta pronta para impressão.`,
        'info'
      );
    } catch (e) {
      console.error('Erro ao abrir guia de impressão da etiqueta:', e);
      showToast(
        'Erro ao abrir guia de impressão',
        'Verifique se o navegador bloqueou novas guias ou use Baixar PDF.',
        'error'
      );
    } finally {
      setTimeout(() => setIsPrinting(false), 400);
    }
  };

  const handleDownloadPDF = () => {
    try {
      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: [100, 60],
      });

      // Border & Background
      doc.setDrawColor(20, 20, 20);
      doc.setLineWidth(0.6);
      doc.roundedRect(3, 3, 94, 54, 2, 2, 'S');

      // Top Header
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(30, 30, 30);
      doc.text('COLECIONA VAULT', 6, 8.5);

      // Code Pill
      doc.setFillColor(24, 24, 27);
      doc.roundedRect(66, 5, 25, 5.5, 1, 1, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('courier', 'bold');
      doc.setFontSize(7.5);
      doc.text(labelPrintItem.internal_code, 68, 8.8);

      // Line
      doc.setDrawColor(220, 220, 220);
      doc.line(6, 12, 94, 12);

      // Item Name
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      const splitTitle = doc.splitTextToSize(labelPrintItem.name, 55);
      doc.text(splitTitle, 6, 18);

      // Subtitle / Manufacturer
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      const subtitle = labelPrintItem.manufacturer || labelPrintItem.author || labelPrintItem.category_name;
      doc.text(subtitle, 6, 27);

      if (labelPrintItem.tombamento_code) {
        doc.setFont('courier', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(67, 56, 202);
        doc.text(`Tombamento: ${labelPrintItem.tombamento_code}`, 6, 33);
      }

      // Convert SVG QR to Image on Canvas
      const svgElement = document.querySelector('#printable-label-area svg');
      if (svgElement) {
        const xml = new XMLSerializer().serializeToString(svgElement);
        const svg64 = btoa(unescape(encodeURIComponent(xml)));
        const image64 = 'data:image/svg+xml;base64,' + svg64;

        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = 300;
          canvas.height = 300;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, 300, 300);
            ctx.drawImage(img, 0, 0, 300, 300);
            const imgData = canvas.toDataURL('image/png');
            doc.addImage(imgData, 'PNG', 66, 15, 25, 25);

            // Footer
            doc.setDrawColor(220, 220, 220);
            doc.line(6, 46, 94, 46);
            doc.setFont('courier', 'normal');
            doc.setFontSize(6.5);
            doc.setTextColor(100, 116, 139);
            doc.text(`Status: ${labelPrintItem.status}`, 6, 50.5);
            doc.text(new Date().toLocaleDateString('pt-BR'), 72, 50.5);

            doc.save(`etiqueta_${labelPrintItem.internal_code}.pdf`);
            showToast('Etiqueta PDF Salva!', 'Sua etiqueta está pronta para ser impressa.', 'success');
          }
        };
        img.src = image64;
        return;
      }

      doc.save(`etiqueta_${labelPrintItem.internal_code}.pdf`);
      showToast('Etiqueta PDF Salva!', 'Sua etiqueta está pronta para ser impressa.', 'success');
    } catch (err) {
      console.error('Erro ao gerar PDF da etiqueta:', err);
      showToast('Erro ao exportar PDF', 'Tente novamente.', 'error');
    }
  };

  const copyQRUrl = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(qrValue);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = qrValue;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        textArea.style.top = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        textArea.remove();
      }
      setCopied(true);
      showToast('Link do QR Code Copiado!', qrValue, 'info');
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Erro ao copiar link:', err);
      showToast('Erro ao copiar link', 'Não foi possível copiar automaticamente.', 'error');
    }
  };

  return (
    <Modal
      isOpen={isLabelPrintOpen}
      onClose={() => setIsLabelPrintOpen(false)}
      title="Etiqueta do Item & QR Code"
      subtitle="Visualização pronta para impressão de etiqueta e identificador físico"
      maxWidth="md"
    >
      <div className="space-y-6">
        {/* Physical Sticker Preview */}
        <div className="flex justify-center py-4">
          <div
            id="printable-label-area"
            className="w-80 h-48 bg-white border-2 border-zinc-900 rounded-xl p-4 flex flex-col justify-between shadow-2xl text-black font-sans relative overflow-hidden"
          >
            {/* Header / Brand */}
            <div className="flex items-center justify-between border-b pb-2 border-zinc-200">
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-800">
                COLECIONA VAULT
              </span>
              <span className="px-2 py-0.5 bg-zinc-900 text-white font-mono text-[11px] font-black rounded">
                {labelPrintItem.internal_code}
              </span>
            </div>

            {/* Main Content */}
            <div className="flex items-center gap-3 my-1">
              <div className="bg-white p-1 rounded-lg border border-zinc-200 shrink-0">
                <QRCodeSVG value={qrValue} size={72} level="M" />
              </div>

              <div className="min-w-0 flex-1">
                <h4 className="font-bold text-xs leading-snug line-clamp-2 text-zinc-900">
                  {labelPrintItem.name}
                </h4>
                <p className="text-[10px] text-zinc-600 mt-1 truncate">
                  {labelPrintItem.manufacturer || labelPrintItem.author || labelPrintItem.category_name}
                </p>
                {labelPrintItem.tombamento_code && (
                  <span className="inline-block mt-1 font-mono text-[9px] text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded font-bold border border-indigo-200">
                    {labelPrintItem.tombamento_code}
                  </span>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="pt-2 border-t border-zinc-200 flex items-center justify-between text-[9px] text-zinc-500 font-mono">
              <span>Status: {labelPrintItem.status}</span>
              <span>{new Date().toLocaleDateString('pt-BR')}</span>
            </div>
          </div>
        </div>

        {/* Info Box */}
        <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl text-xs text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
          <span className="truncate pr-2 font-mono text-[11px] text-zinc-600 dark:text-zinc-300">{qrValue}</span>
          <button
            onClick={copyQRUrl}
            className={`px-3 py-1.5 border rounded-lg font-bold text-xs transition-all shrink-0 flex items-center gap-1.5 ${
              copied
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400'
                : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span>Copiado!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-indigo-500" />
                <span>Copiar Link</span>
              </>
            )}
          </button>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <button
            onClick={() => setIsLabelPrintOpen(false)}
            className="px-4 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-zinc-700 dark:text-zinc-300 font-semibold text-xs transition-colors"
          >
            Fechar
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPDF}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-2 shadow-md shadow-emerald-600/20 transition-all"
              title="Baixar Etiqueta em PDF"
            >
              <Download className="w-4 h-4" />
              <span>Baixar PDF</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              disabled={isPrinting}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center gap-2 shadow-lg shadow-indigo-600/20 transition-all disabled:opacity-60"
            >
              <Printer className="w-4 h-4" />
              <span>{isPrinting ? 'Imprimindo...' : 'Imprimir Etiqueta'}</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
