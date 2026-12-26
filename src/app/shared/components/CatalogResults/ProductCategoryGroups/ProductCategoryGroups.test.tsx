import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithCart } from '../../../../../test/render-with-cart';
import type { PublicShop } from '../../../api/account/types';
import type { Publication, PublicationCategory } from '../../../api/catalog/types';
import type { CatalogLocation } from '../../../lib/catalog-location/catalog-location';
import { groupProductsByCategory } from '../group-products-by-category/group-products-by-category';
import { ProductCategoryGroups } from './ProductCategoryGroups';

const shopFrom: CatalogLocation = {
  shopSlug: 'seller-1',
  name: '',
  page: 1,
  size: 24,
};

const shopFixture: PublicShop = {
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

function buildProduct(
  id: string,
  name: string,
  category: PublicationCategory | null,
): Publication {
  return {
    id,
    slug: `${id}-slug`,
    publicId: `pub-${id}`,
    name,
    price: 1000,
    currency: 'ARS',
    stock: 1,
    category,
    images: [],
  };
}

function buildGroups() {
  return groupProductsByCategory([
    buildProduct('product-1', 'Zapatillas urbanas', { id: 'cat-calzado', name: 'Calzado' }),
    buildProduct('product-2', 'Billetera', null),
    buildProduct('product-3', 'Bufanda', { id: 'cat-accesorios', name: 'Accesorios' }),
  ]);
}

function LocationProbe() {
  const location = useLocation();

  return <p data-testid="location">{`${location.pathname}${location.search}`}</p>;
}

function renderGroups(groups = buildGroups(), shop: PublicShop | null = shopFixture) {
  return renderWithCart(
    <Routes>
      <Route
        path="/shop/seller-1"
        element={
          <ProductCategoryGroups groups={groups} size={24} from={shopFrom} shop={shop} />
        }
      />
      <Route path="/shop/:shopSlug/publication/:productRef" element={<LocationProbe />} />
    </Routes>,
    { initialEntries: ['/shop/seller-1'] },
  );
}

function buildManyProducts(count: number, category: PublicationCategory): Publication[] {
  return Array.from({ length: count }, (_value, index) =>
    buildProduct(`many-${String(index + 1)}`, `Producto ${String(index + 1)}`, category),
  );
}

const packeryMock = vi.hoisted(() => {
  const instances: Array<{
    element: Element;
    options: Record<string, unknown> | undefined;
    layoutCalls: number;
    destroyCalls: number;
  }> = [];

  class MockPackery {
    element: Element;
    options: Record<string, unknown> | undefined;
    layoutCalls = 0;
    destroyCalls = 0;

    constructor(element: Element, options?: Record<string, unknown>) {
      this.element = element;
      this.options = options;
      instances.push(this);
    }

    layout() {
      this.layoutCalls += 1;
    }

    destroy() {
      this.destroyCalls += 1;
    }
  }

  return { instances, MockPackery };
});

vi.mock('packery', () => ({ default: packeryMock.MockPackery }));

beforeEach(() => {
  packeryMock.instances.length = 0;
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('ProductCategoryGroups', () => {
  it('quick adds a grouped product with the shop and no network', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    renderGroups();

    await user.click(
      screen.getByRole('button', { name: 'Agregar Zapatillas urbanas al carrito' }),
    );

    expect(await screen.findByText('Producto agregado al carrito')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('renders every group section open by default with its header text', () => {
    renderGroups();

    const accesoriosButton = screen.getByRole('button', { name: 'Accesorios' });
    const calzadoButton = screen.getByRole('button', { name: 'Calzado' });
    const uncategorizedButton = screen.getByRole('button', { name: 'Sin categoria' });

    expect(accesoriosButton).toHaveAttribute('aria-expanded', 'true');
    expect(calzadoButton).toHaveAttribute('aria-expanded', 'true');
    expect(uncategorizedButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getAllByRole('region')).toHaveLength(3);
    expect(screen.getByRole('heading', { name: 'Bufanda' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Zapatillas urbanas' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Billetera' })).toBeVisible();
  });

  it('collapses and expands only the toggled group while keeping its products', async () => {
    const user = userEvent.setup();
    renderGroups();

    const accesoriosButton = screen.getByRole('button', { name: 'Accesorios' });
    const calzadoButton = screen.getByRole('button', { name: 'Calzado' });
    const panel = document.getElementById(accesoriosButton.getAttribute('aria-controls') ?? '');

    await user.click(accesoriosButton);

    expect(accesoriosButton).toHaveAttribute('aria-expanded', 'false');
    expect(panel).toHaveAttribute('aria-hidden', 'true');
    expect(panel).toHaveAttribute('inert');
    expect(
      within(panel as HTMLElement).getByRole('heading', { name: 'Bufanda', hidden: true }),
    ).toBeInTheDocument();
    expect(calzadoButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('heading', { name: 'Zapatillas urbanas' })).toBeVisible();

    await user.click(accesoriosButton);

    expect(accesoriosButton).toHaveAttribute('aria-expanded', 'true');
    expect(panel).not.toHaveAttribute('aria-hidden');
    expect(panel).not.toHaveAttribute('inert');
    expect(screen.getByRole('heading', { name: 'Bufanda' })).toBeVisible();
    expect(calzadoButton).toHaveAttribute('aria-expanded', 'true');
  });

  it('toggles a group with Enter and Space and links aria-controls to the panel', async () => {
    const user = userEvent.setup();
    renderGroups();

    const button = screen.getByRole('button', { name: 'Calzado' });
    const panelId = button.getAttribute('aria-controls');
    const panel = document.getElementById(panelId ?? '');

    expect(panel).not.toBeNull();
    expect(panel).toContainElement(screen.getByRole('heading', { name: 'Zapatillas urbanas' }));

    button.focus();
    await user.keyboard('{Enter}');
    expect(button).toHaveAttribute('aria-expanded', 'false');

    await user.keyboard(' ');
    expect(button).toHaveAttribute('aria-expanded', 'true');
  });

  it('applies custom category colors as the section palette with readable text', () => {
    renderGroups(
      groupProductsByCategory([
        buildProduct('product-1', 'Zapatillas urbanas', {
          id: 'cat-calzado',
          name: 'Calzado',
          backgroundColor: '#123456',
          borderColor: '#abcdef',
        }),
      ]),
    );

    const section = screen.getByRole('button', { name: 'Calzado' }).closest('section');
    const panel = document.getElementById(
      screen.getByRole('button', { name: 'Calzado' }).getAttribute('aria-controls') ?? '',
    );

    expect(section?.style.backgroundColor).toBe('rgb(18, 52, 86)');
    expect(section?.style.borderColor).toBe('rgb(171, 205, 239)');
    expect(section?.style.color).toBe('rgb(255, 255, 255)');
    expect(panel?.style.borderColor).toBe('rgb(171, 205, 239)');
  });

  it('uses the client app background when background or border are disabled', () => {
    renderGroups(
      groupProductsByCategory([
        buildProduct('product-1', 'Zapatillas urbanas', {
          id: 'cat-calzado',
          name: 'Calzado',
          backgroundColor: '#123456',
          borderColor: '#abcdef',
          backgroundColorEnabled: false,
          borderColorEnabled: false,
        }),
      ]),
    );

    const button = screen.getByRole('button', { name: 'Calzado' });
    const section = button.closest('section');
    const panel = document.getElementById(button.getAttribute('aria-controls') ?? '');

    expect(section?.style.backgroundColor).toBe('var(--color-background)');
    expect(section?.style.borderColor).toBe('transparent');
    expect(section?.style.color).toBe('var(--color-foreground)');
    expect(panel?.style.borderColor).toBe('transparent');
  });

  it('falls back to white background and the shop border color', () => {
    renderGroups();

    const section = screen.getByRole('button', { name: 'Calzado' }).closest('section');

    expect(section?.style.backgroundColor).toBe('var(--color-card)');
    expect(section?.style.color).toBe('var(--color-card-foreground)');
    expect(section?.style.borderColor).toBe('var(--color-border)');
  });

  it('uses the same default card and border colors for the uncategorized group', () => {
    renderGroups();

    const section = screen
      .getByRole('button', { name: 'Sin categoria' })
      .closest('section');

    expect(section?.style.backgroundColor).toBe('var(--color-card)');
    expect(section?.style.borderColor).toBe('var(--color-border)');
    expect(section?.style.color).toBe('var(--color-card-foreground)');
  });

  it('renders cards without showing their category inside the card', () => {
    renderGroups();

    const card = screen.getByRole('article', { name: 'Zapatillas urbanas' });

    expect(within(card).queryByText('Calzado')).not.toBeInTheDocument();
    expect(screen.getAllByText('Calzado')).toHaveLength(1);
  });

  it('links each card to the nested shop detail', async () => {
    const user = userEvent.setup();
    renderGroups();

    const link = screen.getByRole('link', { name: 'Ver Zapatillas urbanas' });

    expect(link).toHaveAttribute('href', '/shop/seller-1/publication/product-1-slug-pub-product-1');
    await user.click(link);
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/shop/seller-1/publication/product-1-slug-pub-product-1',
    );
  });

  it('renders nothing when there are no groups', () => {
    const { container } = renderGroups([]);

    expect(container).toBeEmptyDOMElement();
  });

  it('marks the collapse icon as decorative', () => {
    const { container } = renderGroups();

    expect(container.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
  });

  it('sizes each category section to the columns its products need', () => {
    renderGroups(
      groupProductsByCategory([
        ...buildManyProducts(7, { id: 'cat-calzado', name: 'Calzado' }),
        buildProduct('single', 'Billetera', { id: 'cat-accesorios', name: 'Accesorios' }),
      ]),
    );

    const accesorios = screen.getByRole('button', { name: 'Accesorios' }).closest('section');
    const calzado = screen.getByRole('button', { name: 'Calzado' }).closest('section');

    expect(accesorios?.style.width).toContain('calc(');
    expect(calzado?.style.width).toContain('calc(');
    expect(accesorios?.style.width).not.toBe(calzado?.style.width);
    if (accesorios === null || calzado === null) {
      throw new Error('Missing category sections');
    }

    expect(within(accesorios).getByRole('list').style.gridTemplateColumns).toBe(
      'repeat(1, 100%)',
    );
    expect(within(calzado).getByRole('list').style.gridTemplateColumns).toBe(
      'repeat(4, calc(100% / 4 - 15px))',
    );
  });

  it('initializes Packery with the grid gap and section items', () => {
    renderGroups();

    const instance = packeryMock.instances.at(-1);

    expect(packeryMock.instances).toHaveLength(1);
    expect(instance?.element).toBeInstanceOf(HTMLElement);
    expect(instance?.options).toEqual({
      itemSelector: '[data-category-group]',
      gutter: 8,
      transitionDuration: '0s',
      layoutInstant: true,
      resize: false,
    });
  });

  it('recalculates category spans when the viewport crosses a breakpoint', () => {
    renderGroups(
      groupProductsByCategory(buildManyProducts(7, { id: 'cat-calzado', name: 'Calzado' })),
    );
    const section = screen.getByRole('button', { name: 'Calzado' }).closest('section');
    const firstInstance = packeryMock.instances.at(-1);
    const wideWidth = section?.style.width;

    expect(wideWidth).toContain('calc(');

    try {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 500 });
      act(() => {
        window.dispatchEvent(new Event('resize'));
      });

      expect(section?.style.width).not.toBe(wideWidth);
      expect(firstInstance?.layoutCalls).toBeGreaterThan(0);
      expect(packeryMock.instances).toHaveLength(2);
      expect(firstInstance?.destroyCalls).toBe(1);
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 });
    }
  });

  it('reloads the layout when a category changes height and destroys Packery on unmount', () => {
    class FakeResizeObserver {
      static instances: FakeResizeObserver[] = [];
      readonly callback: ResizeObserverCallback;
      readonly observed: Element[] = [];

      constructor(callback: ResizeObserverCallback) {
        this.callback = callback;
        FakeResizeObserver.instances.push(this);
      }

      observe(target: Element) {
        this.observed.push(target);
      }

      unobserve() {}

      disconnect() {}
    }

    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    const { unmount } = renderGroups(
      groupProductsByCategory([
        ...buildManyProducts(7, { id: 'cat-calzado', name: 'Calzado' }),
        buildProduct('single', 'Billetera', { id: 'cat-accesorios', name: 'Accesorios' }),
      ]),
    );
    const observer = FakeResizeObserver.instances.find((candidate) =>
      candidate.observed.some((element) => element.matches('[data-category-group]')),
    );
    const instance = packeryMock.instances.at(-1);

    if (observer === undefined) {
      throw new Error('Missing category resize observer');
    }

    expect(observer.observed).toHaveLength(2);

    act(() => {
      observer.callback([], observer);
    });

    expect(instance?.layoutCalls).toBe(1);

    unmount();

    expect(instance?.destroyCalls).toBe(1);
    expect(observer.observed).toHaveLength(2);
  });

  it('splits large categories into collapsible numbered sections', () => {
    renderGroups(
      groupProductsByCategory(buildManyProducts(37, { id: 'cat-calzado', name: 'Calzado' })),
    );

    const firstPart = screen.getByRole('button', { name: 'Calzado (1/2)' });
    const secondPart = screen.getByRole('button', { name: 'Calzado (2/2)' });

    expect(firstPart).toHaveAttribute('aria-expanded', 'true');
    expect(secondPart).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getAllByRole('region')).toHaveLength(2);

    const firstList = document.getElementById(firstPart.getAttribute('aria-controls') ?? '');
    const secondList = document.getElementById(secondPart.getAttribute('aria-controls') ?? '');

    expect(within(firstList as HTMLElement).getAllByRole('listitem')).toHaveLength(19);
    expect(within(secondList as HTMLElement).getAllByRole('listitem')).toHaveLength(18);
    expect(within(firstList as HTMLElement).getByRole('list').style.gridTemplateColumns).toBe(
      'repeat(3, calc(100% / 3 - 13.3333px))',
    );
  });
});
