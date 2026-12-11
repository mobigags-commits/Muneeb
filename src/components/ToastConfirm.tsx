import React from 'react';
import { AlertTriangle, CheckCircle, Info, X } from 'lucide-react';

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm Delete',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md bg-red-950 border-2 border-amber-500/60 rounded-2xl p-6 shadow-2xl text-white space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-red-900/80 border border-red-500/50 text-amber-300 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1 flex-1">
            <h3 id="confirm-dialog-title" className="font-serif font-bold text-lg text-amber-100">
              {title}
            </h3>
            <p className="text-xs text-red-200 leading-relaxed">{message}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-red-300 hover:text-white p-1 rounded-lg"
            aria-label="Close confirmation dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-red-800">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-red-900/70 hover:bg-red-900 text-red-100 border border-red-700 cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-500 text-white shadow cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export interface ToastMessage {
  text: string;
  type: 'success' | 'error' | 'info';
}

export const ToastBanner: React.FC<{ toast: ToastMessage | null; onDismiss: () => void }> = ({
  toast,
  onDismiss,
}) => {
  if (!toast) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[110] max-w-sm w-full px-4">
      <div
        role="status"
        className={`flex items-center gap-3 p-3.5 rounded-xl border-2 shadow-2xl text-xs font-semibold ${
          toast.type === 'success'
            ? 'bg-emerald-950 border-emerald-400 text-emerald-100'
            : toast.type === 'error'
            ? 'bg-red-900 border-red-400 text-red-100'
            : 'bg-amber-950 border-amber-400 text-amber-100'
        }`}
      >
        {toast.type === 'success' ? (
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
        ) : toast.type === 'error' ? (
          <AlertTriangle className="w-4 h-4 text-red-300 shrink-0" />
        ) : (
          <Info className="w-4 h-4 text-amber-300 shrink-0" />
        )}
        <span className="flex-1">{toast.text}</span>
        <button
          type="button"
          onClick={onDismiss}
          className="text-white/70 hover:text-white p-0.5"
          aria-label="Dismiss notification"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
