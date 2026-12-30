import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error';
  text: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;
  const isSuccess = toast.type === 'success';
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border border-slate-200 bg-white p-4 shadow-lg transition-transform duration-200"
    >
      <div className="flex items-start gap-3">
        {isSuccess ? (
          <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
        ) : (
          <AlertCircle className="h-5 w-5 text-red-700 shrink-0 mt-0.5" />
        )}
        <div className="flex-1 text-sm text-slate-800 leading-snug">{toast.text}</div>
        <button
          type="button"
          onClick={onDismiss}
          className="text-slate-400 hover:text-slate-700 p-0.5 shrink-0"
          aria-label="Dismiss notification"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
