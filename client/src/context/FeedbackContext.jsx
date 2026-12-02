import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CircleCheck, CircleX, Info, X } from 'lucide-react';

/**
 * Two small pieces of feedback used across the app:
 *
 *   const toast = useToast();
 *   toast.success('Saved');            a message that slides in and fades away
 *
 *   const confirm = useConfirm();
 *   if (await confirm({ title: 'Delete this?', ... })) { ... }   a yes/no dialog
 */
const ToastContext = createContext(null);
const ConfirmContext = createContext(null);

const TOAST_STYLES = {
  success: { icon: CircleCheck, color: 'text-emerald-600' },
  error: { icon: CircleX, color: 'text-rose-600' },
  info: { icon: Info, color: 'text-brand-500' },
};

function ConfirmDialog({ options, onClose }) {
  const confirmRef = useRef(null);

  useEffect(() => {
    confirmRef.current?.focus();
    const onKey = (event) => { if (event.key === 'Escape') onClose(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(false); }}
    >
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-message" className="animate-pop w-full max-w-md rounded-2xl border border-slate-200 bg-surface p-6 shadow-2xl">
        <div className="flex gap-4">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${options.danger ? 'bg-rose-50 text-rose-600' : 'bg-brand-50 text-brand-500'}`}>
            <AlertTriangle size={20} />
          </span>
          <div className="min-w-0">
            <h2 id="confirm-title" className="text-base font-bold text-slate-900">{options.title}</h2>
            {options.message && <p id="confirm-message" className="mt-1.5 text-sm leading-relaxed text-slate-600">{options.message}</p>}
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => onClose(false)}
            className="rounded-xl border border-slate-200 bg-surface px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            {options.cancelLabel || 'Cancel'}
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={() => onClose(true)}
            className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition ${options.danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-brand-600 hover:bg-brand-500'}`}
          >
            {options.confirmLabel || 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null); // { options, resolve }
  const nextId = useRef(1);

  const dismiss = useCallback((id) => setToasts((current) => current.filter((item) => item.id !== id)), []);

  const show = useCallback((type, message) => {
    const id = nextId.current;
    nextId.current += 1;
    setToasts((current) => [...current.slice(-3), { id, type, message }]);
    setTimeout(() => dismiss(id), type === 'error' ? 6000 : 3500);
  }, [dismiss]);

  const toast = useMemo(() => ({
    success: (message) => show('success', message),
    error: (message) => show('error', message),
    info: (message) => show('info', message),
  }), [show]);

  // Opens the dialog and resolves to true (confirmed) or false (cancelled).
  const confirm = useCallback((options) => new Promise((resolve) => setDialog({ options, resolve })), []);

  const closeDialog = useCallback((answer) => {
    setDialog((current) => {
      current?.resolve(answer);
      return null;
    });
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      <ConfirmContext.Provider value={confirm}>
        {children}

        {dialog && <ConfirmDialog options={dialog.options} onClose={closeDialog} />}

        <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[80] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2">
          {toasts.map((item) => {
            const style = TOAST_STYLES[item.type];
            const Icon = style.icon;
            return (
              <div
                key={item.id}
                role={item.type === 'error' ? 'alert' : 'status'}
                className="animate-fade-up pointer-events-auto flex items-start gap-3 rounded-xl border border-slate-200 bg-surface px-4 py-3 shadow-lg"
              >
                <Icon size={18} className={`mt-0.5 shrink-0 ${style.color}`} />
                <p className="min-w-0 flex-1 text-sm font-medium leading-snug text-slate-800">{item.message}</p>
                <button type="button" onClick={() => dismiss(item.id)} aria-label="Dismiss" className="shrink-0 rounded-md p-0.5 text-slate-400 transition hover:text-slate-700">
                  <X size={15} />
                </button>
              </div>
            );
          })}
        </div>
      </ConfirmContext.Provider>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside FeedbackProvider');
  return context;
}

export function useConfirm() {
  const context = useContext(ConfirmContext);
  if (!context) throw new Error('useConfirm must be used inside FeedbackProvider');
  return context;
}
