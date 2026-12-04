import React, { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { Camera, RefreshCw, ScanLine, X, Search, Plus } from 'lucide-react';
import { useCollection } from '../../context/CollectionContext';
import { Modal } from './Modal';

export const CameraScannerModal: React.FC = () => {
  const {
    isCameraScannerOpen,
    setIsCameraScannerOpen,
    items,
    setViewingItem,
    setIsDetailOpen,
    setIsItemFormOpen,
    setEditingItem,
    showToast,
  } = useCollection();

  const [manualCode, setManualCode] = useState('');
  const [scanStatus, setScanStatus] = useState<'idle' | 'scanning' | 'found' | 'not_found'>('scanning');
  const [lastScannedCode, setLastScannedCode] = useState<string | null>(null);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  useEffect(() => {
    if (!isCameraScannerOpen) {
      if (scannerRef.current) {
        try {
          scannerRef.current.clear();
        } catch (e) {}
        scannerRef.current = null;
      }
      setScanStatus('scanning');
      setLastScannedCode(null);
      return;
    }

    // Initialize scanner
    const timer = setTimeout(() => {
      try {
        const scanner = new Html5QrcodeScanner(
          'reader',
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            formatsToSupport: [
              Html5QrcodeSupportedFormats.QR_CODE,
              Html5QrcodeSupportedFormats.EAN_13,
              Html5QrcodeSupportedFormats.EAN_8,
              Html5QrcodeSupportedFormats.CODE_128,
              Html5QrcodeSupportedFormats.UPC_A,
            ],
          },
          /* verbose= */ false
        );

        scanner.render(
          (decodedText) => {
            handleCodeScanned(decodedText);
            try {
              scanner.clear();
            } catch (e) {}
          },
          (errorMessage) => {
            // silent scan errors
          }
        );

        scannerRef.current = scanner;
      } catch (err) {
        console.error('Error starting html5-qrcode scanner', err);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      if (scannerRef.current) {
        try {
          scannerRef.current.clear();
        } catch (e) {}
        scannerRef.current = null;
      }
    };
  }, [isCameraScannerOpen]);

  const extractCodeFromScannedText = (scannedText: string): string => {
    const text = scannedText.trim();
    if (!text) return '';

    // 1. If scanned text is a full URL e.g. https://.../public/item/:public_id or /?item=AF000001
    try {
      if (text.startsWith('http://') || text.startsWith('https://')) {
        const url = new URL(text);
        const publicMatch = url.pathname.match(/^\/public\/item\/([a-zA-Z0-9_-]+)\/?$/);
        if (publicMatch && publicMatch[1]) {
          return decodeURIComponent(publicMatch[1]).trim();
        }
        const itemParam = url.searchParams.get('item') || url.searchParams.get('code') || url.searchParams.get('id');
        if (itemParam) return itemParam.trim();
      }
    } catch (e) {}

    // 2. If scanned text contains key=value format e.g. item=AF000001 or code=AF000001
    const match = text.match(/(?:item|code|id)=([a-zA-Z0-9_-]+)/i);
    if (match && match[1]) {
      return match[1].trim();
    }

    // 3. Otherwise return trimmed raw text
    return text;
  };

  const handleCodeScanned = (rawCode: string) => {
    const cleanCode = extractCodeFromScannedText(rawCode);
    setLastScannedCode(cleanCode);

    // Look for matching item by public_id, internal_code, id, tombamento_code, or isbn
    const matchedItem = items.find((item) => {
      const c = cleanCode.toLowerCase();
      const raw = rawCode.trim().toLowerCase();
      return (
        (item.public_id && (item.public_id.toLowerCase() === c || item.public_id.toLowerCase() === raw)) ||
        item.internal_code.toLowerCase() === c ||
        item.internal_code.toLowerCase() === raw ||
        item.id.toLowerCase() === c ||
        item.id.toLowerCase() === raw ||
        (item.tombamento_code && (item.tombamento_code.toLowerCase() === c || item.tombamento_code.toLowerCase() === raw)) ||
        (item.isbn && item.isbn.replace(/[^0-9]/g, '') === cleanCode.replace(/[^0-9]/g, ''))
      );
    });

    if (matchedItem) {
      setScanStatus('found');
      showToast('Código Reconhecido!', `Item encontrado: ${matchedItem.name}`, 'success');
      setTimeout(() => {
        setIsCameraScannerOpen(false);
        setViewingItem(matchedItem);
        setIsDetailOpen(true);
      }, 300);
    } else {
      setScanStatus('not_found');
      showToast('Item não encontrado', `Nenhum item cadastrado com o código "${cleanCode}"`, 'warning');
    }
  };

  const handleManualSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualCode.trim()) {
      handleCodeScanned(manualCode.trim());
    }
  };

  const handleCreateNewFromScanned = () => {
    setIsCameraScannerOpen(false);
    setEditingItem(null);
    setIsItemFormOpen(true);
  };

  return (
    <Modal
      isOpen={isCameraScannerOpen}
      onClose={() => setIsCameraScannerOpen(false)}
      title="Leitor de Código & Tombamento"
      subtitle="Aproxime o QR Code, Código de Barras ou Tombamento para abrir a ficha instantaneamente"
      maxWidth="lg"
    >
      <div className="space-y-5">
        {/* Camera Scanner Viewport */}
        <div className="relative rounded-2xl overflow-hidden bg-black border border-zinc-800 min-h-[300px] flex flex-col items-center justify-center">
          <div id="reader" className="w-full text-white" />

          {scanStatus === 'not_found' && (
            <div className="absolute inset-0 bg-zinc-950/90 backdrop-blur-md p-6 flex flex-col items-center justify-center text-center space-y-4 z-20">
              <div className="w-14 h-14 rounded-full bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20">
                <ScanLine className="w-7 h-7" />
              </div>
              <div>
                <h4 className="text-base font-bold text-white">Código não encontrado na coleção</h4>
                <p className="text-xs text-zinc-400 mt-1">
                  Código lido: <span className="font-mono text-amber-300 font-semibold">{lastScannedCode}</span>
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 w-full max-w-xs pt-2">
                <button
                  onClick={handleCreateNewFromScanned}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg transition-all"
                >
                  <Plus className="w-4 h-4" />
                  Cadastrar Item
                </button>
                <button
                  onClick={() => setScanStatus('scanning')}
                  className="py-2.5 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold text-xs flex items-center justify-center gap-2 transition-all"
                >
                  <RefreshCw className="w-4 h-4" />
                  Escanear Outro
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Quick Test Barcode Buttons / Simulated Scanner fallback for desktop testing */}
        <div className="p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-indigo-500" />
              Digitar Código Manualmente:
            </span>
          </div>

          <form onSubmit={handleManualSearch} className="flex gap-2">
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="Ex: AF000001 ou TMB-2024-001..."
              className="flex-1 px-3.5 py-2 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-sm text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition-colors"
            >
              Buscar
            </button>
          </form>

          {/* Quick test chips */}
          <div className="pt-1">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-1.5">Exemplos rápidos da sua coleção:</p>
            <div className="flex flex-wrap gap-1.5">
              {items.slice(0, 4).map((i) => (
                <button
                  key={i.id}
                  onClick={() => handleCodeScanned(i.internal_code)}
                  className="px-2.5 py-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md text-[11px] font-mono text-zinc-700 dark:text-zinc-300 hover:border-indigo-500 transition-colors"
                >
                  {i.internal_code}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
