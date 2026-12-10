import { useEffect, useRef, useCallback } from 'react';
import { X, Loader2 } from 'lucide-react';
import { createPortal } from 'react-dom';

export default function SlideOver({
  isOpen,
  onClose,
  title,
  children,
  width = 'min(800px, calc(100vw - 1rem))',
  showCloseButton = true,
  className = '',
  footer,
  headerActions,
}) {
  const panelRef = useRef(null);
  const previousActiveElement = useRef(null);

  useEffect(() => {
    if (isOpen) {
      previousActiveElement.current = document.activeElement;
      document.body.style.overflow = 'hidden';
      setTimeout(() => {
        const focusable = panelRef.current?.querySelector(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        focusable?.focus();
      }, 50);
    } else {
      document.body.style.overflow = '';
      previousActiveElement.current?.focus();
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape' && isOpen) onClose();
    if (e.key === 'Tab' && isOpen && panelRef.current) {
      const focusableElements = panelRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      if (e.shiftKey && document.activeElement === firstElement) {
        e.preventDefault();
        lastElement?.focus();
      } else if (!e.shiftKey && document.activeElement === lastElement) {
        e.preventDefault();
        firstElement?.focus();
      }
    }
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  const panel = (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'slideover-title' : undefined}
      aria-describedby={!title ? 'slideover-desc' : undefined}
    >
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm animate-fade-in"
        onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        aria-hidden="true"
      />

      <aside
        ref={panelRef}
        style={{ '--so-w': width || '560px' }}
        className={`
          relative z-10 flex h-full w-full max-w-full sm:max-w-[var(--so-w)] flex-col bg-surface-alt border-l border-border shadow-lift animate-slide-in
          ${className}
        `}
        role="document"
        tabIndex={-1}
      >
        <div className="flex h-14 sm:h-16 shrink-0 items-center justify-between px-4 sm:px-5 border-b border-border bg-surface-alt/95 backdrop-blur">
          <div className="flex items-center gap-3 min-w-0">
            {title ? (
              <h2 id="slideover-title" className="text-base sm:text-lg font-semibold text-ink truncate">
                {title}
              </h2>
            ) : (
              <span id="slideover-desc" className="sr-only">Kaydırma paneli</span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {headerActions?.map((action, idx) => (
              <button
                key={action.key || idx}
                onClick={action.onClick}
                disabled={action.disabled}
                className={`btn-ghost btn-sm ${action.variant === 'danger' ? 'text-danger hover:bg-danger-soft' : ''}`}
                aria-label={action.label}
              >
                {action.icon && <action.icon className="h-4 w-4" aria-hidden="true" />}
                <span className="hidden sm:inline">{action.label}</span>
              </button>
            ))}
            {showCloseButton && (
              <button
                onClick={onClose}
                className="p-2 rounded-lg text-ink-muted hover:bg-surface hover:text-ink transition-colors focus-ring"
                aria-label="Kapat"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 lg:p-6" tabIndex={0}>
          {children}
        </div>

        {footer && (
          <div className="shrink-0 flex flex-wrap items-center justify-end gap-2 sm:gap-3 px-4 sm:px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] border-t border-border bg-surface">
            {footer}
          </div>
        )}
      </aside>
    </div>
  );

  return createPortal(panel, document.body);
}

export function FormSlideOver({
  isOpen,
  onClose,
  title,
  children,
  onSubmit,
  submitLabel = 'Kaydet',
  submitVariant = 'primary',
  cancelLabel = 'İptal',
  loading = false,
  width = '720px',
  className = '',
}) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit?.(e);
  };

  return (
    <SlideOver
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      width={width}
      className={className}
      footer={
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <button type="button" onClick={onClose} disabled={loading} className="btn-ghost">
            {cancelLabel}
          </button>
          <button
            type="submit"
            disabled={loading}
            className={`btn ${submitVariant === 'danger' ? 'btn-danger' : submitVariant === 'success' ? 'btn-success' : ''}`}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitLabel}
          </button>
        </form>
      }
    >
      {children}
    </SlideOver>
  );
}
