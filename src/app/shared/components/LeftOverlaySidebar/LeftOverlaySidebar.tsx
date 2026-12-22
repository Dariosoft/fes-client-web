import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import './LeftOverlaySidebar.css';

type LeftOverlaySidebarProps = {
  isOpen: boolean;
  onClose: () => void;
  label: string;
  closeLabel?: string;
  children: ReactNode;
};

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function LeftOverlaySidebar({
  isOpen,
  onClose,
  label,
  closeLabel = 'Cerrar menú',
  children,
}: LeftOverlaySidebarProps) {
  const labelId = useId();
  const panelRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousActive = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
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
      document.body.style.overflow = previousOverflow;
      if (previousActive !== null && previousActive.isConnected) {
        previousActive.focus();
      }
    };
  }, [isOpen, onClose]);

  return (
    <div
      className={`fixed inset-0 z-[70] ${isOpen ? '' : 'pointer-events-none'}`}
      aria-hidden={!isOpen}
      inert={!isOpen}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        data-sidebar-overlay="true"
        onClick={onClose}
        className={`sidebar-overlay absolute inset-0 cursor-default bg-foreground/50 focus-visible:outline-none ${
          isOpen ? 'sidebar-overlay-open' : ''
        }`}
      />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelId}
        tabIndex={-1}
        className={`sidebar-panel relative flex h-dvh w-80 max-w-[85vw] flex-col bg-card text-foreground shadow-2xl ${
          isOpen ? 'sidebar-panel-open' : ''
        }`}
      >
        <div className="flex items-center justify-end px-2 py-1">
          <button
            ref={closeButtonRef}
            type="button"
            aria-label={closeLabel}
            onClick={onClose}
            className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full bg-transparent text-foreground transition-colors duration-200 ease-out hover:bg-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
        <h2 id={labelId} className="sr-only">
          {label}
        </h2>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-4">{children}</div>
      </aside>
    </div>
  );
}
