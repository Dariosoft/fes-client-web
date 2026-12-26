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

  it('applies custom category colors when present', () => {
    render(
      <PublicationCategoryPill
        category={{
          id: 'cat-1',
          name: 'Calzado',
          backgroundColor: '#123456',
          borderColor: '#abcdef',
        }}
      />,
    );

    const pill = screen.getByText('Calzado');
    expect(pill.style.backgroundColor).toBe('rgb(18, 52, 86)');
    expect(pill.style.borderColor).toBe('rgb(171, 205, 239)');
    expect(pill.style.color).toBe('rgb(255, 255, 255)');
  });

  it('uses the client app background when category colors are disabled', () => {
    render(
      <PublicationCategoryPill
        category={{
          id: 'cat-1',
          name: 'Calzado',
          backgroundColor: '#123456',
          borderColor: '#abcdef',
          backgroundColorEnabled: false,
          borderColorEnabled: false,
        }}
      />,
    );

    const pill = screen.getByText('Calzado');
    expect(pill.style.backgroundColor).toBe('var(--color-background)');
    expect(pill.style.borderColor).toBe('transparent');
    expect(pill.style.color).toBe('var(--color-foreground)');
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
