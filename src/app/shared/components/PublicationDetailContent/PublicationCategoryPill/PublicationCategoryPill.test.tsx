import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PublicationCategoryPill } from './PublicationCategoryPill';

describe('PublicationCategoryPill', () => {
  it('renders the exact category name with an accessible label and pill styles', () => {
    render(<PublicationCategoryPill category={{ id: 'cat-1', name: 'Calzado' }} />);

    const pill = screen.getByText('Calzado');

    expect(pill.tagName).toBe('SPAN');
    expect(pill).toHaveAttribute('aria-label', 'Categoría: Calzado');
    expect(pill).toHaveClass(
      'max-w-full',
      'min-w-0',
      'whitespace-normal',
      'break-words',
      'rounded-full',
    );
  });

  it('renders a long category name in full', () => {
    const longName = 'Accesorios para el hogar y la cocina con un nombre muy largo';
    render(<PublicationCategoryPill category={{ id: 'cat-2', name: longName }} />);

    expect(screen.getByText(longName)).toBeInTheDocument();
    expect(screen.getByLabelText(`Categoría: ${longName}`)).toHaveTextContent(longName);
  });

  it('renders nothing when the category is null', () => {
    const { container } = render(<PublicationCategoryPill category={null} />);

    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByLabelText(/Categoría/)).not.toBeInTheDocument();
  });
});
