import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog';

type DialogProps = {
  isOpen?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
};

function renderDialog({
  isOpen = true,
  onConfirm = vi.fn(),
  onCancel = vi.fn(),
}: DialogProps = {}) {
  return render(
    <ConfirmDialog
      isOpen={isOpen}
      title="¿Eliminar el carrito?"
      message="Se quitará el carrito de Bazar del Sur."
      confirmLabel="Eliminar carrito"
      cancelLabel="Cancelar"
      onConfirm={onConfirm}
      onCancel={onCancel}
    />,
  );
}

describe('ConfirmDialog', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders nothing while closed', () => {
    renderDialog({ isOpen: false });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders an accessible modal dialog with title, description and actions', () => {
    const { container } = renderDialog();
    const dialog = screen.getByRole('dialog', { name: '¿Eliminar el carrito?' });

    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAccessibleDescription('Se quitará el carrito de Bazar del Sur.');
    expect(screen.getByRole('heading', { name: '¿Eliminar el carrito?' })).toHaveAttribute(
      'id',
      dialog.getAttribute('aria-labelledby') ?? '',
    );
    expect(screen.getByText('Se quitará el carrito de Bazar del Sur.')).toHaveAttribute(
      'id',
      dialog.getAttribute('aria-describedby') ?? '',
    );
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveClass('min-h-11');
    expect(screen.getByRole('button', { name: 'Eliminar carrito' })).toHaveClass('min-h-11');
    expect(dialog).toHaveClass('bg-popup', 'text-popup-foreground', 'rounded-2xl');
    expect(dialog).not.toHaveClass('border-2', 'border-border');
    expect(container.firstElementChild).toHaveClass('fixed', 'inset-0', 'z-[80]');
  });

  it('focuses the cancel action when opened', () => {
    renderDialog();

    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
  });

  it('traps Tab and Shift+Tab inside the dialog', () => {
    renderDialog();
    const cancel = screen.getByRole('button', { name: 'Cancelar' });
    const confirm = screen.getByRole('button', { name: 'Eliminar carrito' });

    cancel.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(confirm).toHaveFocus();

    confirm.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(cancel).toHaveFocus();
  });

  it('cancels on Escape and backdrop clicks but not on card clicks', () => {
    const onCancel = vi.fn();
    const { container } = renderDialog({ onCancel });
    const overlay = container.querySelector<HTMLElement>(
      '[data-confirm-overlay="true"]',
    );

    expect(overlay?.tagName).toBe('BUTTON');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);

    if (overlay === null) {
      throw new Error('Missing confirm overlay');
    }
    fireEvent.click(overlay);
    expect(onCancel).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole('dialog'));
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it('calls onConfirm and onCancel from the buttons', async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const user = userEvent.setup();
    renderDialog({ onConfirm, onCancel });

    await user.click(screen.getByRole('button', { name: 'Eliminar carrito' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('restores focus to the trigger when closing if it is still connected', () => {
    const trigger = document.createElement('button');
    document.body.append(trigger);
    trigger.focus();

    const { rerender } = renderDialog();

    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();

    rerender(
      <ConfirmDialog
        isOpen={false}
        title="¿Eliminar el carrito?"
        message="Se quitará el carrito de Bazar del Sur."
        confirmLabel="Eliminar carrito"
        cancelLabel="Cancelar"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(trigger).toHaveFocus();
    trigger.remove();
  });

  it('does not restore focus to a disconnected trigger', () => {
    const trigger = document.createElement('button');
    document.body.append(trigger);
    trigger.focus();

    const { rerender } = renderDialog();
    trigger.remove();

    expect(() =>
      rerender(
        <ConfirmDialog
          isOpen={false}
          title="¿Eliminar el carrito?"
          message="Se quitará el carrito de Bazar del Sur."
          confirmLabel="Eliminar carrito"
          cancelLabel="Cancelar"
          onConfirm={vi.fn()}
          onCancel={vi.fn()}
        />,
      ),
    ).not.toThrow();
  });
});
