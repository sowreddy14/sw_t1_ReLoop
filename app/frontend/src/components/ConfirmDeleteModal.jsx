import { useEffect } from 'react';
import { CloseIcon, TrashIcon } from './Icons.jsx';

export default function ConfirmDeleteModal({
  item,
  busy = false,
  onCancel,
  onConfirm,
}) {
  useEffect(() => {
    if (!item) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !busy) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, busy, onCancel]);

  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-listing-title"
      aria-describedby="delete-listing-desc"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200">
            <TrashIcon className="h-5 w-5" />
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            aria-label="Close delete confirmation"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <h2 id="delete-listing-title" className="mt-4 text-lg font-bold text-forest-950">
          Delete listing?
        </h2>
        <p id="delete-listing-desc" className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Are you sure you want to permanently delete{' '}
          <strong className="text-ink">&ldquo;{item.name}&rdquo;</strong>? Any associated requests
          and exchange records for this listing will also be removed.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
          >
            {busy ? 'Deleting...' : 'Confirm delete'}
          </button>
        </div>
      </div>
    </div>
  );
}
