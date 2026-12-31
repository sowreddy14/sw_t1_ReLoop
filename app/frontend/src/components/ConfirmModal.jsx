import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel ='Confirm',
  cancelLabel ='Cancel',
  variant ='danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div
  className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
  role="dialog"
  aria-modal="true"
  aria-labelledby="confirm-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-line bg-card p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
  variant === 'danger'
                  ? 'bg-red-100 text-red-600'
                  : 'bg-primary-soft text-primary-text'
              }`}
            >
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 id="confirm-modal-title" className="text-base font-bold text-ink">
                {title}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{message}</p>
            </div>
          </div>
          <button
  type="button"
  onClick={onCancel}
  disabled={loading}
  className="rounded-lg p-1 text-muted hover:bg-surface hover:text-ink"
  aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
  type="button"
  onClick={onCancel}
  disabled={loading}
  className="btn-secondary py-2"
          >
            {cancelLabel}
          </button>
          <button
  type="button"
  onClick={onConfirm}
  disabled={loading}
  className={variant === 'danger' ? 'btn-danger py-2': 'btn-primary py-2'}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
