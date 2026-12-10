import { useEffect, useRef } from 'react';

export function Modal({ title, onClose, onSave, children }) {
  const latest = useRef({ onClose, onSave });
  latest.current = { onClose, onSave };
  const kilit = useRef(false);

  const kaydet = () => {
    if (kilit.current) return;
    kilit.current = true;
    latest.current.onSave();
    setTimeout(() => { kilit.current = false; }, 800);
  };

  useEffect(() => {
    const k = (e) => {
      if (e.key === 'Escape') latest.current.onClose();
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) kaydet();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-w-full sm:max-w-3xl w-full max-h-[92dvh] flex-col rounded-t-2xl bg-surface-alt shadow-lift sm:mx-auto sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <span className="font-semibold text-ink">{title}</span>
          <span className="hidden text-[11px] text-ink-muted sm:block">Ctrl+Enter kaydet · Esc kapat</span>
        </div>
        <div className="overflow-y-auto p-4">{children}</div>
        <div className="flex justify-end gap-2 border-t border-border px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] px-2 sm:px-6">
          <button type="button" className="btn-ghost" onClick={onClose}>Vazgeç</button>
          <button type="button" className="btn" onClick={kaydet}>Kaydet</button>
        </div>
      </div>
    </div>
  );
}
