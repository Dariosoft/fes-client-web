import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PublicShop } from '../../../api/account/types';
import { CART_STORAGE_KEY, CART_STORAGE_VERSION } from '../../../lib/cart/cart-constants';
import type { CartItem, ShopCart } from '../../../lib/cart/cart-types';
import { renderWithCart } from '../../../../../test/render-with-cart';
import { useCart } from '../hooks/use-cart/use-cart';
import { ShopCartItem } from './ShopCartItem';

const shop: PublicShop = {
  sellerAccountId: 'seller-1',
  slug: 'bazar-del-sur',
  publicId: 'b7k2m9',
  name: 'Bazar del Sur',
  description: null,
  headerBackground: '#f8f6f3',
  background: '#3f3a35',
  primary: '#5b544e',
  highlight: '#bd7228',
  card: '#d9d3cd',
  logo: null,
};

const baseItem: CartItem = {
  productId: 'product-1',
  name: 'Zapatillas urbanas',
  unitPrice: 45999.5,
  currency: 'ARS',
  quantity: 2,
  stock: 5,
};

function buildCart(items: CartItem[] = [baseItem]): ShopCart {
  return {
    sellerAccountId: 'seller-1',
    shopSlug: 'bazar-del-sur-b7k2m9',
    shopName: 'Bazar del Sur',
    items,
    updatedAt: Date.now(),
  };
}

function storeCart(cart: ShopCart): Record<string, string> {
  return {
    [CART_STORAGE_KEY]: JSON.stringify({ version: CART_STORAGE_VERSION, carts: [cart] }),
  };
}

function quantityValue(productName = 'Zapatillas urbanas') {
  const group = screen.getByRole('group', { name: `Cantidad de ${productName}` });

  return within(group).getByText(/^\d+$/);
}

function renderStaticItem(
  item: CartItem,
  onRemoveRequest = vi.fn(),
) {
  return renderWithCart(
    <ul>
      <ShopCartItem
        sellerAccountId="seller-1"
        item={item}
        onRemoveRequest={onRemoveRequest}
      />
    </ul>,
  );
}

function CartItemHost({ onRemoveRequest }: { onRemoveRequest: (item: CartItem) => void }) {
  const { activeCart } = useCart();
  const item = activeCart?.items[0];

  if (item === undefined) {
    return <p>empty</p>;
  }

  return (
    <ul>
      <ShopCartItem
        sellerAccountId="seller-1"
        item={item}
        onRemoveRequest={onRemoveRequest}
      />
    </ul>
  );
}

function renderHost(onRemoveRequest = vi.fn()) {
  return renderWithCart(<CartItemHost onRemoveRequest={onRemoveRequest} />, {
    initialEntries: ['/shop/bazar-del-sur-b7k2m9'],
    currentShop: shop,
    initialStorage: storeCart(buildCart()),
  });
}

describe('ShopCartItem', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('shows the product name, quantity, unit price and line total', () => {
    renderStaticItem(baseItem);

    expect(screen.getByText('Zapatillas urbanas')).toBeInTheDocument();
    expect(quantityValue()).toHaveTextContent('2');
    expect(screen.getByText(/Precio unitario:\s\$\s45\.999,50/)).toBeInTheDocument();
    expect(screen.getByText(/Total de la línea:\s\$\s91\.999,00/)).toBeInTheDocument();
  });

  it('disables decrease at one and enables increase below stock', () => {
    renderStaticItem({ ...baseItem, quantity: 1, stock: 5 });

    expect(
      screen.getByRole('button', { name: 'Reducir cantidad de Zapatillas urbanas' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Aumentar cantidad de Zapatillas urbanas' }),
    ).toBeEnabled();
  });

  it('disables increase at the stock limit and with zero stock', () => {
    const { rerender } = renderStaticItem({ ...baseItem, quantity: 2, stock: 2 });

    expect(
      screen.getByRole('button', { name: 'Aumentar cantidad de Zapatillas urbanas' }),
    ).toBeDisabled();

    rerender(
      <ul>
        <ShopCartItem
          sellerAccountId="seller-1"
          item={{ ...baseItem, quantity: 1, stock: 0 }}
          onRemoveRequest={vi.fn()}
        />
      </ul>,
    );

    expect(
      screen.getByRole('button', { name: 'Aumentar cantidad de Zapatillas urbanas' }),
    ).toBeDisabled();
  });

  it('keeps increase enabled when stock is null', () => {
    renderStaticItem({ ...baseItem, quantity: 10, stock: null });

    expect(
      screen.getByRole('button', { name: 'Aumentar cantidad de Zapatillas urbanas' }),
    ).toBeEnabled();
  });

  it('increments and decrements through the cart without network calls', () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    renderHost();

    fireEvent.click(
      screen.getByRole('button', { name: 'Aumentar cantidad de Zapatillas urbanas' }),
    );
    expect(quantityValue()).toHaveTextContent('3');

    fireEvent.click(
      screen.getByRole('button', { name: 'Reducir cantidad de Zapatillas urbanas' }),
    );
    expect(quantityValue()).toHaveTextContent('2');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('requests confirmation from the X button without removing the item', () => {
    const onRemoveRequest = vi.fn();
    renderHost(onRemoveRequest);

    const removeButton = screen.getByRole('button', {
      name: 'Quitar Zapatillas urbanas del carrito',
    });

    expect(removeButton).toHaveClass('size-11');

    fireEvent.click(removeButton);

    expect(onRemoveRequest).toHaveBeenCalledWith(baseItem);
    expect(quantityValue()).toHaveTextContent('2');
  });

  it('styles the quantity controls as borderless primary typography around the value', () => {
    renderStaticItem({ ...baseItem, quantity: 1, stock: 5 });

    const decrease = screen.getByRole('button', {
      name: 'Reducir cantidad de Zapatillas urbanas',
    });
    const increase = screen.getByRole('button', {
      name: 'Aumentar cantidad de Zapatillas urbanas',
    });

    for (const button of [decrease, increase]) {
      expect(button).toHaveClass(
        'size-6',
        'bg-primary',
        'text-on-primary',
        'font-display',
        'font-bold',
      );
      expect(button).not.toHaveClass('border-2', 'border-border', 'bg-card');
    }

    const item = screen.getByText('Zapatillas urbanas').closest('li');

    expect(item).toHaveClass('py-3');
    expect(item).not.toHaveClass('rounded-2xl', 'border-2', 'bg-background');
    expect(decrease).toHaveClass('active:scale-90');
    expect(increase).toHaveClass('active:scale-90');
    expect(quantityValue()).toHaveClass('shop-cart-quantity-pop');
  });
});
