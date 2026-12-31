import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { OrderItem } from '../../../shared/api/orders/types';
import { OrderItemsEditor } from './OrderItemsEditor';

const items: OrderItem[] = [
  {
    productId: 'product-1',
    name: 'Zapatillas urbanas',
    unitPrice: 1000,
    currency: 'ARS',
    quantity: 1,
    stock: 5,
  },
  {
    productId: 'product-2',
    name: 'Billetera',
    unitPrice: 20,
    currency: 'USD',
    quantity: 2,
    stock: 5,
  },
];

function buildProps(overrides: Record<string, unknown> = {}) {
  return {
    items,
    quantityInputs: { 'product-1': '1', 'product-2': '2' },
    quantityErrors: {},
    canRemoveItem: true,
    hasUnsavedChanges: true,
    hasValidationErrors: false,
    isSaving: false,
    saveError: null,
    onQuantityChange: vi.fn(),
    onRemoveItem: vi.fn(),
    onOpenProductPicker: vi.fn(),
    onSaveChanges: vi.fn(),
    ...overrides,
  };
}

describe('OrderItemsEditor', () => {
  it('shows read-only prices, labelled quantity inputs and edit controls', async () => {
    const onQuantityChange = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <OrderItemsEditor {...buildProps({ onQuantityChange })} />,
    );

    expect(screen.getByLabelText('Cantidad de Zapatillas urbanas')).toHaveValue('1');
    expect(screen.getByLabelText('Cantidad de Billetera')).toHaveValue('2');
    expect(screen.getAllByText(/Precio unitario:/)).toHaveLength(2);
    expect(container.querySelectorAll('input')).toHaveLength(2);

    await user.clear(screen.getByLabelText('Cantidad de Zapatillas urbanas'));
    await user.type(screen.getByLabelText('Cantidad de Zapatillas urbanas'), '3');

    expect(onQuantityChange).toHaveBeenCalled();
  });

  it('disables decreasing below 1 and calls the handlers for increase and remove', async () => {
    const onQuantityChange = vi.fn();
    const onRemoveItem = vi.fn();
    const user = userEvent.setup();

    render(
      <OrderItemsEditor
        {...buildProps({ onQuantityChange, onRemoveItem })}
      />,
    );

    expect(
      screen.getByRole('button', { name: 'Reducir cantidad Zapatillas urbanas' }),
    ).toBeDisabled();

    await user.click(
      screen.getByRole('button', { name: 'Aumentar cantidad Zapatillas urbanas' }),
    );
    expect(onQuantityChange).toHaveBeenCalledWith('product-1', '2');

    await user.click(screen.getByRole('button', { name: 'Aumentar cantidad Billetera' }));
    expect(onQuantityChange).toHaveBeenCalledWith('product-2', '3');

    await user.click(screen.getByRole('button', { name: 'Quitar Billetera' }));
    expect(onRemoveItem).toHaveBeenCalledWith('product-2');
  });

  it('disables removing the last item', () => {
    render(<OrderItemsEditor {...buildProps({ canRemoveItem: false })} />);

    expect(screen.getByRole('button', { name: 'Quitar Zapatillas urbanas' })).toBeDisabled();
  });

  it('shows quantity validation errors with aria attributes', () => {
    render(
      <OrderItemsEditor
        {...buildProps({
          quantityInputs: { 'product-1': '0', 'product-2': '2' },
          quantityErrors: {
            'product-1': 'La cantidad debe ser un número entero mayor o igual a 1.',
          },
          hasValidationErrors: true,
        })}
      />,
    );

    const input = screen.getByLabelText('Cantidad de Zapatillas urbanas');

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(
      'La cantidad debe ser un número entero mayor o igual a 1.',
    );
  });

  it('opens the product picker and controls the separate save button', async () => {
    const onOpenProductPicker = vi.fn();
    const onSaveChanges = vi.fn();
    const user = userEvent.setup();

    const { rerender } = render(
      <OrderItemsEditor
        {...buildProps({ onOpenProductPicker, onSaveChanges })}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Agregar productos' }));
    expect(onOpenProductPicker).toHaveBeenCalledOnce();

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(onSaveChanges).toHaveBeenCalledOnce();

    rerender(
      <OrderItemsEditor
        {...buildProps({ hasUnsavedChanges: false })}
      />,
    );
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeDisabled();

    rerender(
      <OrderItemsEditor
        {...buildProps({ hasValidationErrors: true })}
      />,
    );
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeDisabled();

    rerender(
      <OrderItemsEditor
        {...buildProps({ isSaving: true, saveError: 'Error al guardar' })}
      />,
    );
    expect(screen.getByRole('button', { name: 'Guardando cambios…' })).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent('Error al guardar');
  });
});
