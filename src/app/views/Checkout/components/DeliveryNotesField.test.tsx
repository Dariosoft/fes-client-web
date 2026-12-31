import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DeliveryNotesField } from './DeliveryNotesField';

describe('DeliveryNotesField', () => {
  it('renders an optional labelled notes field and propagates changes', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();

    render(<DeliveryNotesField value="" onChange={onChange} />);

    const field = screen.getByLabelText('Observaciones (opcional)');

    expect(field).toHaveAccessibleDescription(/No se guardan en tu dirección/);
    await user.type(field, 'Entregar tarde');
    expect(onChange).toHaveBeenCalled();
  });
});
