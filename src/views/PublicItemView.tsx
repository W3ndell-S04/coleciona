import React, { useEffect, useState } from 'react';
import { QrCode } from 'lucide-react';
import { PublicCollectionItem } from '../types';
import { fetchPublicItemFromSupabase } from '../lib/supabase';
import { ItemTechnicalSheet } from '../components/items/ItemTechnicalSheet';

interface PublicItemViewProps {
  publicId: string;
}

export const PublicItemView: React.FC<PublicItemViewProps> = ({ publicId }) => {
  const [item, setItem] = useState<PublicCollectionItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadItem = async () => {
      setIsLoading(true);
      setNotFound(false);
      const data = await fetchPublicItemFromSupabase(publicId);
      if (!isMounted) return;
      if (data) {
        setItem(data);
        document.title = `${data.name} • Ficha Técnica • COLECIONA`;
      } else {
        setNotFound(true);
      }
      setIsLoading(false);
    };

    loadItem();

    return () => {
      isMounted = false;
    };
  }, [publicId]);

  const publicUrl = `${window.location.origin}/public/item/${encodeURIComponent(publicId)}`;

  return (
    <div className="dark min-h-screen bg-zinc-950 text-zinc-100 py-4 px-3 sm:py-8 sm:px-6">
      {isLoading ? (
        <div className="max-w-4xl mx-auto bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-12 flex flex-col items-center justify-center gap-4 min-h-[320px]">
          <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
          <p className="text-xs font-semibold text-zinc-400">Carregando ficha técnica do colecionável...</p>
        </div>
      ) : notFound || !item ? (
        <div className="max-w-lg mx-auto mt-12 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-400">
            <QrCode className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-zinc-100">Ficha técnica não encontrada</h1>
          <p className="text-xs text-zinc-400 leading-relaxed">
            O colecionável associado a este QR Code não está disponível ou o identificador é inválido.
          </p>
        </div>
      ) : (
        <div className="max-w-4xl mx-auto bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">
          {/* Header replicating Modal dark theme */}
          <div className="px-6 py-5 border-b border-zinc-800">
            <h1 className="text-lg font-bold text-zinc-100 tracking-tight">{item.name}</h1>
            <p className="text-xs text-zinc-400 mt-1">
              Ficha técnica • Código único: {item.internal_code}
            </p>
          </div>

          {/* Body */}
          <div className="p-6">
            <ItemTechnicalSheet item={item} qrUrl={publicUrl} />
          </div>
        </div>
      )}
    </div>
  );
};
