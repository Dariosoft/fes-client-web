import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LeftOverlaySidebar } from './LeftOverlaySidebar';

function renderSidebar(
  isOpen: boolean,
  onClose = vi.fn(),
  side?: 'left' | 'right',
  isSuspended = false,
) {
  return render(
    <LeftOverlaySidebar
      isOpen={isOpen}
      onClose={onClose}
      label="Menú de cuenta"
      side={side}
      isSuspended={isSuspended}
    >
      <button type="button">Primera opción</button>
      <button type="button">Segunda opción</button>
    </LeftOverlaySidebar>,
  );
}

describe('LeftOverlaySidebar', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.style.overflow = '';
  });

  it('keeps the dialog hidden and inert while closed on the left by default', () => {
    const { container } = renderSidebar(false);
    const dialog = container.querySelector('[role="dialog"]');

    expect(dialog).not.toBeNull();
    expect(dialog).toHaveClass('sidebar-panel', 'sidebar-panel-left', 'border-r-2', 'border-primary');
    expect(dialog).not.toHaveClass('sidebar-panel-right', 'sidebar-panel-open', 'border-l-2');
    expect(container.querySelector('[data-sidebar-overlay="true"]')).toHaveClass('bg-black/50');
    expect(container.querySelector('[data-sidebar-overlay="true"]')).toHaveClass(
      'sidebar-overlay',
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('supports sliding in from the right side', () => {
    const { container } = renderSidebar(true, vi.fn(), 'right');
    const dialog = screen.getByRole('dialog', { name: 'Menú de cuenta' });

    expect(dialog).toHaveClass(
      'sidebar-panel',
      'sidebar-panel-right',
      'sidebar-panel-open',
      'border-l-2',
      'border-primary',
    );
    expect(dialog).not.toHaveClass('sidebar-panel-left', 'border-r-2');
    expect(container.querySelector('[data-sidebar-overlay="true"]')).toHaveClass(
      'sidebar-overlay-open',
    );
  });

  it('renders a visible, truncated title and keeps an optional footer outside the scroll area', () => {
    const title = 'Reserva en Una tienda con un nombre extremadamente largo';
    render(
      <LeftOverlaySidebar
        isOpen
        onClose={vi.fn()}
        label="Carrito"
        title={title}
        footer={<button type="button">Continuar la compra</button>}
      >
        <p>Contenido del listado</p>
      </LeftOverlaySidebar>,
    );

    const dialog = screen.getByRole('dialog', { name: title });
    const heading = within(dialog).getByRole('heading', { name: title });

    expect(heading).toHaveAttribute('title', title);
    expect(heading).toHaveClass('truncate', 'min-w-0', 'flex-1');

    const footerButton = within(dialog).getByRole('button', { name: 'Continuar la compra' });
    const scrollArea = within(dialog).getByText('Contenido del listado').parentElement;

    expect(scrollArea).toHaveClass('overflow-y-auto');
    expect(scrollArea?.contains(footerButton)).toBe(false);
    expect(footerButton.parentElement).toHaveClass('shrink-0', 'border-t', 'border-separator/60');
  });

  it('renders configurable content inside an accessible dialog when open', () => {
    renderSidebar(true);

    const dialog = screen.getByRole('dialog', { name: 'Menú de cuenta' });

    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('button', { name: 'Primera opción' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Segunda opción' })).toBeInTheDocument();
  });

  it('closes with the close button, the overlay and Escape', () => {
    const onClose = vi.fn();
    const { container } = renderSidebar(true, onClose);

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar menú' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    const overlay = container.querySelector('[data-sidebar-overlay="true"]');
    expect(overlay).not.toBeNull();
    fireEvent.click(overlay as Element);
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('locks body scroll, focuses the panel and restores focus when closing', () => {
    document.body.style.overflow = 'clip';
    const trigger = document.createElement('button');
    document.body.append(trigger);
    trigger.focus();

    const { rerender } = renderSidebar(true);

    expect(document.body.style.overflow).toBe('hidden');
    expect(screen.getByRole('button', { name: 'Cerrar menú' })).toHaveFocus();

    rerender(
      <LeftOverlaySidebar isOpen={false} onClose={vi.fn()} label="Menú de cuenta">
        <button type="button">Primera opción</button>
      </LeftOverlaySidebar>,
    );

    expect(document.body.style.overflow).toBe('clip');
    expect(trigger).toHaveFocus();
    trigger.remove();
  });

  it('keeps keyboard focus inside the sidebar', () => {
    renderSidebar(true);
    const closeButton = screen.getByRole('button', { name: 'Cerrar menú' });
    const firstOption = screen.getByRole('button', { name: 'Primera opción' });
    const lastOption = screen.getByRole('button', { name: 'Segunda opción' });

    closeButton.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(lastOption).toHaveFocus();

    lastOption.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(closeButton).toHaveFocus();

    firstOption.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(firstOption).toHaveFocus();
  });

  it('blocks closing, focus trap and accessibility while suspended', () => {
    const onClose = vi.fn();
    const { container } = renderSidebar(true, onClose, 'right', true);
    const dialog = container.querySelector('[role="dialog"]');
    const closeButton = screen.getByRole('button', { name: 'Cerrar menú', hidden: true });
    const lastOption = screen.getByRole('button', { name: 'Segunda opción', hidden: true });

    expect(dialog).toHaveAttribute('aria-hidden', 'true');
    expect(dialog).toHaveAttribute('inert');
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.firstElementChild).toHaveAttribute('inert');

    fireEvent.click(container.querySelector('[data-sidebar-overlay="true"]') as Element);
    fireEvent.click(closeButton);
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(onClose).not.toHaveBeenCalled();

    closeButton.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(closeButton).toHaveFocus();

    lastOption.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(lastOption).toHaveFocus();
  });

  it('does not restore focus while suspended when closing', () => {
    const trigger = document.createElement('button');
    document.body.append(trigger);
    trigger.focus();

    const { rerender } = renderSidebar(true, vi.fn(), 'right', false);
    expect(screen.getByRole('button', { name: 'Cerrar menú' })).toHaveFocus();

    rerender(
      <LeftOverlaySidebar
        isOpen={false}
        onClose={vi.fn()}
        label="Menú de cuenta"
        side="right"
        isSuspended
      >
        <button type="button">Primera opción</button>
      </LeftOverlaySidebar>,
    );

    expect(trigger).not.toHaveFocus();
    trigger.remove();
  });

  it('resumes normal behavior after unsuspending without duplicating listeners', () => {
    const onClose = vi.fn();
    const { rerender } = renderSidebar(true, onClose, 'right', true);

    rerender(
      <LeftOverlaySidebar
        isOpen
        onClose={onClose}
        label="Menú de cuenta"
        side="right"
        isSuspended={false}
      >
        <button type="button">Primera opción</button>
        <button type="button">Segunda opción</button>
      </LeftOverlaySidebar>,
    );

    const closeButton = screen.getByRole('button', { name: 'Cerrar menú' });
    const lastOption = screen.getByRole('button', { name: 'Segunda opción' });

    expect(screen.getByRole('dialog', { name: 'Menú de cuenta' })).not.toHaveAttribute(
      'aria-hidden',
    );
    expect(screen.getByRole('dialog', { name: 'Menú de cuenta' })).not.toHaveAttribute(
      'inert',
    );

    lastOption.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(closeButton).toHaveFocus();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('toggles the open transition classes when opening and closing', () => {
    const { rerender, container } = renderSidebar(true);
    const getDialog = () => container.querySelector('[role="dialog"]');
    const getOverlay = () => container.querySelector('[data-sidebar-overlay="true"]');

    expect(getDialog()).toHaveClass(
      'sidebar-panel',
      'sidebar-panel-left',
      'sidebar-panel-open',
    );
    expect(getOverlay()).toHaveClass('sidebar-overlay', 'sidebar-overlay-open');

    rerender(
      <LeftOverlaySidebar isOpen={false} onClose={vi.fn()} label="Menú de cuenta">
        <button type="button">Primera opción</button>
      </LeftOverlaySidebar>,
    );

    expect(getDialog()).toHaveClass('sidebar-panel');
    expect(getDialog()).not.toHaveClass('sidebar-panel-open');
    expect(getOverlay()).toHaveClass('sidebar-overlay');
    expect(getOverlay()).not.toHaveClass('sidebar-overlay-open');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
