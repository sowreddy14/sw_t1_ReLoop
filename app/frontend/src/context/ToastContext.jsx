import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
  setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
  (message, type ='success', duration = 4000) => {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  setToasts((prev) => [...prev, { id, message, type }]);
  if (duration > 0) {
  setTimeout(() => removeToast(id), duration);
      }
    },
  [removeToast]
  );

  const toast = {
  success: (msg) => showToast(msg,'success'),
  error: (msg) => showToast(msg,'error', 5500),
  info: (msg) => showToast(msg,'info'),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
  className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
  aria-live="polite"
      >
        {toasts.map((t) => {
  const styles =
  t.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-900'
              : t.type === 'info'
                ? 'border-blue-200 bg-blue-50 text-blue-900'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900';
  const Icon =
  t.type === 'error' ? AlertCircle : t.type === 'info' ? Info : CheckCircle2;
  return (
            <div
  key={t.id}
  className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-lg ${styles}`}
            >
              <Icon className="mt-0.5 h-5 w-5 shrink-0" />
              <p className="flex-1 text-sm font-medium">{t.message}</p>
              <button
  type="button"
  onClick={() => removeToast(t.id)}
  className="rounded-lg p-0.5 opacity-70 transition hover:opacity-100"
  aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
  throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
