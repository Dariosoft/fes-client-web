import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LeftOverlaySidebar } from './LeftOverlaySidebar';

function renderSidebar(isOpen: boolean, onClose = vi.fn()) {
  return render(
    <LeftOverlaySidebar isOpen={isOpen} onClose={onClose} label="Menú de cuenta">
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

  it('keeps the dialog hidden and inert while closed', () => {
    const { container } = renderSidebar(false);
    const dialog = container.querySelector('[role="dialog"]');

    expect(dialog).not.toBeNull();
    expect(dialog).toHaveClass('sidebar-panel');
    expect(dialog).not.toHaveClass('sidebar-panel-open');
    expect(container.querySelector('[data-sidebar-overlay="true"]')).toHaveClass(
      'sidebar-overlay',
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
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

  it('toggles the open transition classes when opening and closing', () => {
    const { rerender, container } = renderSidebar(true);
    const getDialog = () => container.querySelector('[role="dialog"]');
    const getOverlay = () => container.querySelector('[data-sidebar-overlay="true"]');

    expect(getDialog()).toHaveClass('sidebar-panel', 'sidebar-panel-open');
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
