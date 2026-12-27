import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => dismiss(id), 4200);
  }, [dismiss]);

  const toast = {
    success: (m) => push(m, 'success'),
    error: (m) => push(m, 'error'),
    info: (m) => push(m, 'info'),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 pointer-events-none"
      >
        {toasts.map((t) => {
          const Icon = t.type === 'error' ? AlertCircle : t.type === 'info' ? Info : CheckCircle2;
          const accent =
            t.type === 'error'
              ? 'var(--brick)'
              : t.type === 'info'
              ? 'var(--cobalt)'
              : 'var(--sage)';
          return (
            <div
              key={t.id}
              className="passbook-card pointer-events-auto flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm"
              style={{ borderColor: `color-mix(in srgb, ${accent} 30%, var(--line))` }}
            >
              <Icon className="h-4 w-4 mt-0.5 shrink-0" style={{ color: accent }} />
              <p className="flex-1 text-[var(--ink-primary)] leading-snug">{t.message}</p>
              <button
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
