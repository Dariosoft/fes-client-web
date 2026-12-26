import { X } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import './LeftOverlaySidebar.css';

type LeftOverlaySidebarProps = {
  isOpen: boolean;
  onClose: () => void;
  label: string;
  title?: string;
  closeLabel?: string;
  side?: 'left' | 'right';
  isSuspended?: boolean;
  footer?: ReactNode;
  children: ReactNode;
};

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function LeftOverlaySidebar({
  isOpen,
  onClose,
  label,
  title,
  closeLabel = 'Cerrar menú',
  side = 'left',
  isSuspended = false,
  footer,
  children,
}: LeftOverlaySidebarProps) {
  const labelId = useId();
  const panelRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  const isSuspendedRef = useRef(isSuspended);

  useLayoutEffect(() => {
    onCloseRef.current = onClose;
    isSuspendedRef.current = isSuspended;
  }, [onClose, isSuspended]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousActive =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    if (!isSuspendedRef.current) {
      closeButtonRef.current?.focus();
    }

    return () => {
      document.body.style.overflow = previousOverflow;

      if (
        !isSuspendedRef.current &&
        previousActive !== null &&
        previousActive.isConnected
      ) {
        previousActive.focus();
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (isSuspendedRef.current) {
        return;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== 'Tab' || panelRef.current === null) {
        return;
      }

      const panel = panelRef.current;
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((element) => element.tabIndex !== -1);

      if (focusable.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !panel.contains(active)) {
          event.preventDefault();
          last.focus();
        }
        return;
      }

      if (active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  function handleClose() {
    if (isSuspended) {
      return;
    }

    onClose();
  }

  return (
    <div
      className={`fixed inset-0 z-[70] ${isOpen ? '' : 'pointer-events-none'}`}
      aria-hidden={!isOpen || isSuspended}
      inert={!isOpen || isSuspended}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        data-sidebar-overlay="true"
        onClick={handleClose}
        className={`sidebar-overlay absolute inset-0 cursor-default bg-black/50 focus-visible:outline-none ${
          isOpen ? 'sidebar-overlay-open' : ''
        }`}
      />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelId}
        aria-hidden={isSuspended ? true : undefined}
        inert={isSuspended}
        tabIndex={-1}
        className={`sidebar-panel sidebar-panel-${side} ${side === 'left' ? 'border-r-2' : 'border-l-2'} relative flex h-dvh w-80 max-w-[85vw] flex-col border-primary bg-popup text-popup-foreground shadow-2xl ${
          isOpen ? 'sidebar-panel-open' : ''
        }`}
      >
        <div className="flex items-center gap-2 px-2 py-1">
          {title !== undefined ? (
            <h2
              id={labelId}
              title={title}
              className="min-w-0 flex-1 truncate px-2 font-display text-base font-bold text-popup-foreground"
            >
              {title}
            </h2>
          ) : (
            <h2 id={labelId} className="sr-only">
              {label}
            </h2>
          )}
          <button
            ref={closeButtonRef}
            type="button"
            aria-label={closeLabel}
            onClick={handleClose}
            className="ml-auto inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-transparent text-popup-foreground transition-colors duration-200 ease-out hover:bg-popup-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-4">{children}</div>
        {footer ? (
          <div className="shrink-0 border-t border-separator/60 px-4 pt-3 pb-4">{footer}</div>
        ) : null}
      </aside>
    </div>
  );
}
