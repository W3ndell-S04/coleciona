import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from 'lucide-react';
import { useCollection } from '../../context/CollectionContext';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useCollection();

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.9 }}
            transition={{ duration: 0.2 }}
            className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl shadow-xl border backdrop-blur-md ${
              toast.type === 'success'
                ? 'bg-zinc-900/95 border-emerald-500/30 text-emerald-100 dark:bg-zinc-900/95 dark:border-emerald-500/40'
                : toast.type === 'error'
                ? 'bg-zinc-900/95 border-rose-500/30 text-rose-100 dark:bg-zinc-900/95 dark:border-rose-500/40'
                : toast.type === 'warning'
                ? 'bg-zinc-900/95 border-amber-500/30 text-amber-100 dark:bg-zinc-900/95 dark:border-amber-500/40'
                : 'bg-zinc-900/95 border-indigo-500/30 text-indigo-100 dark:bg-zinc-900/95 dark:border-indigo-500/40'
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
              {toast.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-400" />}
              {toast.type === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-400" />}
              {toast.type === 'info' && <Info className="w-5 h-5 text-indigo-400" />}
            </div>

            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-semibold tracking-tight leading-snug">{toast.title}</h4>
              {toast.message && <p className="text-xs text-zinc-300 dark:text-zinc-400 mt-1 leading-relaxed">{toast.message}</p>}
            </div>

            <button
              onClick={() => removeToast(toast.id)}
              className="text-zinc-400 hover:text-white transition-colors p-1 rounded-md"
              aria-label="Fechar notificação"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
