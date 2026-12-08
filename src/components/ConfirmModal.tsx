import { useEffect, useId } from 'react';
import { AlertTriangle } from 'lucide-react';

interface Props {
  productName: string;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmModal({ productName, onConfirm, onClose }: Props) {
  const titleId = useId();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-sm border border-gray-100 dark:border-slate-700"
      >
        <div className="p-6 text-center">
          <div className="mx-auto w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mb-4">
            <AlertTriangle size={22} className="text-red-500" />
          </div>
          <h3 id={titleId} className="text-gray-900 dark:text-white font-bold text-lg mb-1">
            Excluir produto?
          </h3>
          <p className="text-gray-500 dark:text-slate-400 text-sm">
            <span className="font-semibold text-gray-700 dark:text-slate-200">
              {productName}
            </span>{' '}
            será removido permanentemente. Esta ação não pode ser desfeita.
          </p>
        </div>

        <div className="px-6 pb-6 flex gap-3">
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="flex-1 py-2.5 text-sm font-semibold rounded-lg border border-gray-200 dark:border-slate-600 text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 py-2.5 text-sm font-semibold rounded-lg bg-red-500 hover:bg-red-600 active:bg-red-700 text-white transition-colors"
          >
            Sim, excluir
          </button>
        </div>
      </div>
    </div>
  );
}
