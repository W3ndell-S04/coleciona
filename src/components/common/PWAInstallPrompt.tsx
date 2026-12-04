import React, { useState, useEffect } from 'react';
import { Download, Smartphone, Check, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const PWAInstallPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Check if app is already running in standalone mode (PWA installed)
    if (window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone) {
      setIsInstalled(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
    }
    setDeferredPrompt(null);
  };

  if (isInstalled || dismissed) return null;

  return (
    <div className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-2xl p-4 shadow-xl border border-indigo-500/30 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0">
          <Smartphone className="w-5 h-5 text-white" />
        </div>
        <div>
          <h4 className="font-bold text-sm leading-tight">Instalar Aplicativo Coleciona</h4>
          <p className="text-xs text-indigo-100 mt-0.5">
            Adicione o app à sua tela inicial para acesso rápido e uso offline.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
        <button
          onClick={() => setDismissed(true)}
          className="p-2 text-indigo-200 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
          title="Fechar"
        >
          <X className="w-4 h-4" />
        </button>

        {deferredPrompt ? (
          <button
            onClick={handleInstallClick}
            className="px-4 py-2 rounded-xl bg-white text-indigo-600 font-bold text-xs flex items-center gap-1.5 shadow-md hover:bg-indigo-50 transition-all"
          >
            <Download className="w-4 h-4" />
            Instalar PWA
          </button>
        ) : (
          <div className="text-xs font-semibold bg-white/10 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-300" />
            PWA Ativo
          </div>
        )}
      </div>
    </div>
  );
};
