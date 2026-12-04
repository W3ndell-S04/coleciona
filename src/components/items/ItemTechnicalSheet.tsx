import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ExternalLink, Calendar, DollarSign, MapPin, FileText } from 'lucide-react';
import { PublicCollectionItem } from '../../types';
import { DEFAULT_FALLBACK_PHOTO, sanitizeHttpUrl } from '../../utils/urlValidator';

interface ItemTechnicalSheetProps {
  item: PublicCollectionItem;
  qrUrl: string;
  headerActions?: React.ReactNode;
}

export const ItemTechnicalSheet: React.FC<ItemTechnicalSheetProps> = ({
  item,
  qrUrl,
  headerActions,
}) => {
  const [activePhoto, setActivePhoto] = useState<string | null>(null);

  useEffect(() => {
    setActivePhoto(null);
  }, [item.id]);

  const safeMainPhoto = sanitizeHttpUrl(item.main_photo, DEFAULT_FALLBACK_PHOTO);
  const currentMainPhoto = sanitizeHttpUrl(activePhoto, '') || safeMainPhoto;
  const allPhotos = [
    safeMainPhoto,
    ...(item.photos || []).map((p) => sanitizeHttpUrl(p)).filter(Boolean),
  ].filter((v, i, a) => v && a.indexOf(v) === i);
  const safePurchaseLink = sanitizeHttpUrl(item.purchase_link);

  return (
    <div className="space-y-6">
      {/* Top Header Badges & Optional Admin Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl border border-zinc-200 dark:border-zinc-800">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-mono text-xs font-black rounded-lg shadow">
            {item.internal_code}
          </span>
          {item.tombamento_code && (
            <span className="px-2.5 py-1 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-mono text-xs font-semibold rounded-lg border border-indigo-500/20">
              {item.tombamento_code}
            </span>
          )}
          <span className="px-2.5 py-1 bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-semibold rounded-lg">
            {item.category_name}
          </span>
        </div>

        {headerActions}
      </div>

      {/* Main Grid: Photos + Tech Sheet */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Photos Column */}
        <div className="md:col-span-5 space-y-3">
          <div className="relative rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-800 h-80 shadow-lg">
            <img
              src={currentMainPhoto}
              alt={item.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
          </div>

          {/* Photo Gallery Thumbnails (RF23) */}
          {allPhotos.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {allPhotos.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActivePhoto(img)}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition-all shrink-0 ${
                    currentMainPhoto === img
                      ? 'border-indigo-500 scale-95 shadow-md'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt="Thumbnail"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {/* QR Code Card */}
          <div className="p-4 bg-zinc-50 dark:bg-zinc-800/40 rounded-2xl border border-zinc-200 dark:border-zinc-800 flex items-center gap-4">
            <div className="p-2 bg-white rounded-xl border border-zinc-200 shrink-0">
              <QRCodeSVG value={qrUrl} size={64} />
            </div>
            <div>
              <h5 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">QR Code Único</h5>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                Escaneie este código em outro dispositivo para abrir esta ficha instantaneamente.
              </p>
            </div>
          </div>
        </div>

        {/* Details Column */}
        <div className="md:col-span-7 space-y-5">
          {/* Structured Specifications */}
          <div className="grid grid-cols-2 gap-3">
            {item.character && (
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/30 rounded-xl border border-zinc-200/80 dark:border-zinc-800">
                <span className="text-[10px] text-zinc-400 uppercase font-bold block">Personagem</span>
                <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5 block">
                  {item.character}
                </span>
              </div>
            )}

            {item.manufacturer && (
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/30 rounded-xl border border-zinc-200/80 dark:border-zinc-800">
                <span className="text-[10px] text-zinc-400 uppercase font-bold block">Fabricante</span>
                <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5 block">
                  {item.manufacturer}
                </span>
              </div>
            )}

            {item.author && (
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/30 rounded-xl border border-zinc-200/80 dark:border-zinc-800">
                <span className="text-[10px] text-zinc-400 uppercase font-bold block">Autor</span>
                <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5 block">
                  {item.author}
                </span>
              </div>
            )}

            {item.publisher && (
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/30 rounded-xl border border-zinc-200/80 dark:border-zinc-800">
                <span className="text-[10px] text-zinc-400 uppercase font-bold block">Editora</span>
                <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5 block">
                  {item.publisher}
                </span>
              </div>
            )}

            {item.line && (
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/30 rounded-xl border border-zinc-200/80 dark:border-zinc-800">
                <span className="text-[10px] text-zinc-400 uppercase font-bold block">Linha</span>
                <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5 block">
                  {item.line}
                </span>
              </div>
            )}

            {item.collection && (
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/30 rounded-xl border border-zinc-200/80 dark:border-zinc-800">
                <span className="text-[10px] text-zinc-400 uppercase font-bold block">Coleção</span>
                <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5 block">
                  {item.collection}
                </span>
              </div>
            )}

            {item.volume && (
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/30 rounded-xl border border-zinc-200/80 dark:border-zinc-800">
                <span className="text-[10px] text-zinc-400 uppercase font-bold block">Volume</span>
                <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5 block">
                  {item.volume}
                </span>
              </div>
            )}

            {item.isbn && (
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/30 rounded-xl border border-zinc-200/80 dark:border-zinc-800 font-mono">
                <span className="text-[10px] text-zinc-400 uppercase font-bold block">ISBN</span>
                <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5 block">
                  {item.isbn}
                </span>
              </div>
            )}

            {item.scale && (
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/30 rounded-xl border border-zinc-200/80 dark:border-zinc-800">
                <span className="text-[10px] text-zinc-400 uppercase font-bold block">Escala</span>
                <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5 block">
                  {item.scale}
                </span>
              </div>
            )}

            {item.material && (
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/30 rounded-xl border border-zinc-200/80 dark:border-zinc-800">
                <span className="text-[10px] text-zinc-400 uppercase font-bold block">Material</span>
                <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5 block">
                  {item.material}
                </span>
              </div>
            )}
          </div>

          {/* Financial & Acquisition Panel (RF26, RF27) */}
          <div className="p-4 bg-zinc-900 dark:bg-zinc-950 text-white rounded-2xl border border-zinc-800 space-y-3 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-2.5">
              <span className="text-xs font-semibold text-zinc-400 flex items-center gap-1.5">
                <DollarSign className="w-4 h-4 text-emerald-400" />
                Forma de Aquisição: <strong className="text-white">{item.acquisition_mode}</strong>
              </span>

              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                Status: {item.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-1">
              <div>
                <span className="text-[10px] text-zinc-400 uppercase font-semibold block">Valor Pago</span>
                <span className="text-lg font-black text-emerald-400 font-mono">
                  R$ {(item.purchase_price || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div>
                <span className="text-[10px] text-zinc-400 uppercase font-semibold block">Valor Atual Est.</span>
                <span className="text-lg font-black text-indigo-400 font-mono">
                  R$ {(item.current_value || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs text-zinc-400 pt-2 border-t border-zinc-800/80">
              {(item.purchase_date || item.received_date) && (
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                  <span>Data: {item.purchase_date || item.received_date}</span>
                </div>
              )}

              {item.purchase_location && (
                <div className="flex items-center gap-1.5 truncate">
                  <MapPin className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                  <span className="truncate">{item.purchase_location}</span>
                </div>
              )}
            </div>

            {safePurchaseLink && (
              <div className="pt-2">
                <a
                  href={safePurchaseLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 underline font-medium"
                >
                  Ver link da compra original
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </div>

          {/* Custom Extra Attributes (JSONB) if available */}
          {item.attributes_extras && Object.keys(item.attributes_extras).length > 0 && (
            <div className="p-4 bg-zinc-50 dark:bg-zinc-800/30 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-2">
              <h5 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 uppercase tracking-wider">
                Atributos Personalizados
              </h5>
              <div className="grid grid-cols-2 gap-2 pt-1">
                {Object.entries(item.attributes_extras).map(([k, v]) => (
                  <div key={k} className="text-xs">
                    <span className="text-zinc-400 font-semibold">{k}:</span>{' '}
                    <span className="text-zinc-800 dark:text-zinc-200 font-medium">{String(v)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          {item.notes && (
            <div className="p-4 bg-zinc-50 dark:bg-zinc-800/30 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-1">
              <h5 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-indigo-500" />
                Observações
              </h5>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
                {item.notes}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
