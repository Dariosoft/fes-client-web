import { describe, expect, it } from 'vitest';
import {
  EMPTY_NEW_ADDRESS,
  toAddressSnapshot,
  validateCheckoutAddress,
  validateNewAddress,
  type NewAddressValues,
} from './checkout-validation';

const savedAddress = {
  id: 'address-1',
  label: ' Casa ',
  street: ' Av. Siempre Viva ',
  number: ' 742 ',
  locality: ' Springfield ',
  postalCode: ' 1234 ',
  province: ' Buenos Aires ',
};

const validValues: NewAddressValues = {
  label: ' Trabajo ',
  street: ' Calle 1 ',
  number: ' 10 ',
  locality: ' Centro ',
  postalCode: ' 5000 ',
  province: ' Córdoba ',
};

describe('checkout-validation', () => {
  it('accepts a saved address and builds its snapshot', () => {
    const result = validateCheckoutAddress({ mode: 'saved', address: savedAddress });

    expect(result).toMatchObject({
      valid: true,
      error: null,
      address: {
        label: 'Casa',
        street: 'Av. Siempre Viva',
        number: '742',
        locality: 'Springfield',
        postalCode: '1234',
        province: 'Buenos Aires',
      },
      createAddress: null,
    });
    expect(toAddressSnapshot({ ...savedAddress, label: null })).not.toHaveProperty('label');
  });

  it('blocks a saved selection when no address is selected', () => {
    expect(validateCheckoutAddress({ mode: 'saved', address: null })).toMatchObject({
      valid: false,
      error: 'Seleccioná una dirección de entrega.',
      address: null,
      createAddress: null,
    });
  });

  it('reports missing new address fields in Spanish', () => {
    const result = validateCheckoutAddress({
      mode: 'new',
      values: { ...EMPTY_NEW_ADDRESS, street: '  ', locality: 'Centro' },
    });

    expect(result.valid).toBe(false);
    expect(result.error).toBe('Completá los campos obligatorios de la dirección.');
    expect(result.fieldErrors).toEqual({
      street: 'Ingresá la calle.',
      number: 'Ingresá el número.',
      postalCode: 'Ingresá el código postal.',
      province: 'Ingresá la provincia.',
    });
    expect(result.address).toBeNull();
  });

  it('accepts a complete new address, trims values and omits an empty label', () => {
    const withLabel = validateNewAddress(validValues);

    expect(withLabel.errors).toEqual({});
    expect(withLabel.request).toEqual({
      label: 'Trabajo',
      street: 'Calle 1',
      number: '10',
      locality: 'Centro',
      postalCode: '5000',
      province: 'Córdoba',
    });

    const withoutLabel = validateCheckoutAddress({
      mode: 'new',
      values: { ...validValues, label: '   ' },
    });

    expect(withoutLabel.valid).toBe(true);
    expect(withoutLabel.createAddress).not.toHaveProperty('label');
    expect(withoutLabel.address).not.toHaveProperty('label');
    expect(withoutLabel.address).toMatchObject({
      street: 'Calle 1',
      number: '10',
      locality: 'Centro',
      postalCode: '5000',
      province: 'Córdoba',
    });
  });

  it('never includes delivery notes in the address request', () => {
    const result = validateCheckoutAddress({
      mode: 'new',
      values: { ...validValues, deliveryNotes: 'Entregar tarde' } as NewAddressValues,
    });

    expect(result.createAddress).not.toHaveProperty('deliveryNotes');
  });
});
