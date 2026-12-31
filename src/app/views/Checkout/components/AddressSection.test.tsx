import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EMPTY_NEW_ADDRESS } from '../lib/checkout-validation/checkout-validation';
import { AddressSection, type AddressSectionProps } from './AddressSection';

const addresses = [
  {
    id: 'address-1',
    label: 'Casa',
    street: 'Av. Siempre Viva',
    number: '742',
    locality: 'Springfield',
    postalCode: '1234',
    province: 'Buenos Aires',
  },
  {
    id: 'address-2',
    label: null,
    street: 'Calle 1',
    number: '10',
    locality: 'Centro',
    postalCode: '5000',
    province: 'Córdoba',
  },
];

function buildProps(overrides: Partial<AddressSectionProps> = {}): AddressSectionProps {
  return {
    addresses,
    status: 'ready',
    onRetry: vi.fn(),
    selectionMode: 'saved',
    selectedAddressId: null,
    onSelectSaved: vi.fn(),
    onSelectNew: vi.fn(),
    newAddressValues: EMPTY_NEW_ADDRESS,
    newAddressErrors: {},
    onNewAddressChange: vi.fn(),
    ...overrides,
  };
}

describe('AddressSection', () => {
  it('shows a loading state', () => {
    render(<AddressSection {...buildProps({ status: 'loading', addresses: [] })} />);

    expect(screen.getByRole('status')).toHaveTextContent('Cargando direcciones');
  });

  it('shows an error with retry', async () => {
    const onRetry = vi.fn();
    const user = userEvent.setup();

    render(
      <AddressSection {...buildProps({ status: 'error', addresses: [], onRetry })} />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'No se pudieron cargar las direcciones',
    );
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('lists saved addresses and selects one', async () => {
    const onSelectSaved = vi.fn();
    const user = userEvent.setup();

    render(<AddressSection {...buildProps({ onSelectSaved })} />);

    expect(
      screen.getByRole('radio', { name: /Casa: Av\. Siempre Viva 742/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Calle 1 10, Centro/ })).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: /Casa: Av\. Siempre Viva 742/ }));

    expect(onSelectSaved).toHaveBeenCalledWith('address-1');
  });

  it('shows the empty invitation and allows selecting a new inline address', async () => {
    const onSelectNew = vi.fn();
    const user = userEvent.setup();

    render(
      <AddressSection
        {...buildProps({
          addresses: [],
          selectionMode: 'saved',
          onSelectNew,
        })}
      />,
    );

    expect(
      screen.getByText('Todavía no tenés direcciones guardadas. Cargá una nueva para continuar.'),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Cargar dirección nueva' }));

    expect(onSelectNew).toHaveBeenCalledOnce();
  });

  it('renders the inline new address form with associated labels and errors', () => {
    render(
      <AddressSection
        {...buildProps({
          selectionMode: 'new',
          newAddressValues: { ...EMPTY_NEW_ADDRESS, street: '' },
          newAddressErrors: { street: 'Ingresá la calle.' },
        })}
      />,
    );

    expect(screen.getByLabelText(/Nombre de la dirección/)).toBeInTheDocument();
    const street = screen.getByLabelText('Calle');

    expect(street).toHaveAttribute('aria-invalid', 'true');
    expect(street).toHaveAccessibleDescription('Ingresá la calle.');
    expect(screen.getByLabelText('Número')).toBeInTheDocument();
    expect(screen.getByLabelText('Localidad')).toBeInTheDocument();
    expect(screen.getByLabelText('Código postal')).toBeInTheDocument();
    expect(screen.getByLabelText('Provincia')).toBeInTheDocument();
  });

  it('propagates new address field changes', async () => {
    const onNewAddressChange = vi.fn();
    const user = userEvent.setup();

    render(
      <AddressSection
        {...buildProps({ selectionMode: 'new', onNewAddressChange })}
      />,
    );

    await user.type(screen.getByLabelText('Localidad'), 'Centro');

    expect(onNewAddressChange).toHaveBeenCalled();
  });
});
