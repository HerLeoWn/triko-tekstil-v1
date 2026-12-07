import { useEffect, useRef, useCallback } from 'react';
import { X, ChevronLeft, Loader2 } from 'lucide-react';
import { createPortal } from 'react-dom';

export default function SlideOver({
  isOpen,
  onClose,
  title,
  children,
  width = '720px',
  showCloseButton = true,
  className = '',
  footer,
  headerActions,
}) {
  const panelRef = useRef(null);
  const previousActiveElement = useRef(null);

  // Focus management
  useEffect(() => {
    if (isOpen) {
      previousActiveElement.current = document.activeElement;
      document.body.style.overflow = 'hidden';
      // Focus first focusable element or close button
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

  // Escape key handling
  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape' && isOpen) {
      onClose();
    }
    // Tab trapping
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
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleKeyDown]);

  // Prevent scroll on overlay click
  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!isOpen) return null;

  const panel = (
    <div
      className="fixed inset-0 z-50 flex items-end justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'slideover-title' : undefined}
      aria-describedby={!title ? 'slideover-desc' : undefined}
    >
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm animate-fade-in lg:hidden"
        onClick={handleOverlayClick}
        aria-hidden="true"
      />

      {/* Panel */}
      <aside
        ref={panelRef}
        className={`
          fixed right-0 top-0 h-full w-full w-full bg-surface-alt border-l border-border shadow-lift
          animate-slide-in
          ${className}
        `} style={{ maxWidth: width || "520px" }}
        role="document"
        tabIndex={-1}
      >
        {/* Header */}
        <div className="flex h-16 items-center justify-between px-5 border-b border-border sticky top-0 z-10 bg-surface-alt/95 backdrop-blur">
          <div className="flex items-center gap-3">
            {title && (
              <h2 id="slideover-title" className="text-lg font-semibold text-ink truncate">
                {title}
              </h2>
            )}
            {!title && <span id="slideover-desc" className="sr-only">Kaydırma paneli</span>}
          </div>
          <div className="flex items-center gap-2">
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
                className="p-2 rounded-lg text-ink-muted hover:bg-surface hover:text-ink transition-colors focus-ring lg:hidden"
                aria-label="Kapat"
              >
                <X className="h-5 w-5" />
              </button>
            )}
            <button
              onClick={onClose}
              className="hidden lg:p-2 rounded-lg text-ink-muted hover:bg-surface hover:text-ink transition-colors focus-ring"
              aria-label="Kapat"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 lg:p-6" tabIndex={0}>
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="flex h-auto min-h-[72px] items-center justify-end gap-3 px-5 border-t border-border bg-surface/50 sticky bottom-0">
            {footer}
          </div>
        )}
      </aside>
    </div>
  );

  // Render as portal to body for proper z-index stacking
  return createPortal(panel, document.body);
}

// Convenience wrapper for form slide-overs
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
        <form onSubmit={handleSubmit}>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="btn-ghost"
          >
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