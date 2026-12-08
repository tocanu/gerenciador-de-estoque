import { useEffect } from 'react';
import { CheckCircle2, XCircle, X } from 'lucide-react';

export interface ToastData {
  id: number;
  message: string;
  type: 'success' | 'error';
}

interface ContainerProps {
  toasts: ToastData[];
  onDismiss: (id: number) => void;
}

export function ToastContainer({ toasts, onDismiss }: ContainerProps) {
  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 pointer-events-none"
    >
      {toasts.map(t => (
        <ToastItem key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: ToastData;
  onDismiss: (id: number) => void;
}) {
  useEffect(() => {
    const t = setTimeout(() => onDismiss(toast.id), 3500);
    return () => clearTimeout(t);
  }, [toast.id, onDismiss]);

  const ok = toast.type === 'success';

  return (
    <div
      role="status"
      className={`pointer-events-auto flex items-center gap-3 pl-4 pr-3 py-3 rounded-xl shadow-lg text-sm font-medium border min-w-[240px] max-w-xs
        bg-white dark:bg-slate-800
        ${ok ? 'border-emerald-200 dark:border-emerald-700' : 'border-red-200 dark:border-red-700'}`}
    >
      {ok
        ? <CheckCircle2 size={18} className="text-emerald-500 flex-shrink-0" />
        : <XCircle     size={18} className="text-red-500 flex-shrink-0" />
      }
      <span className="flex-1 text-gray-800 dark:text-slate-100">{toast.message}</span>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Fechar notificação"
        className="text-gray-300 hover:text-gray-500 dark:hover:text-slate-300 transition-colors"
      >
        <X size={14} />
      </button>
    </div>
  );
}
