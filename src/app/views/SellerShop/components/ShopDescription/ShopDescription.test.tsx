import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ShopDescription } from './ShopDescription';

describe('ShopDescription', () => {
  it('renders the description as a left-aligned footer', () => {
    render(<ShopDescription description="Artículos para el hogar." />);

    const footer = screen.getByRole('contentinfo');

    expect(footer).toHaveTextContent('Artículos para el hogar.');
    expect(footer).toHaveClass('border-t-2');
    expect(footer).toHaveClass('border-separator/60');
    expect(footer).toHaveClass('px-4');
    expect(footer).toHaveClass('py-3');
    expect(footer).not.toHaveClass('text-center');
  });

  it('renders rich text and removes unsafe content', () => {
    render(
      <ShopDescription
        description={
          '<p class="ql-align-center"><strong>Envíos</strong> a todo el país</p><script>alert(1)</script>'
        }
      />,
    );

    const footer = screen.getByRole('contentinfo');

    expect(screen.getByText('Envíos')).toBeInTheDocument();
    expect(footer.querySelector('p')).toHaveClass('ql-align-center');
    expect(footer.querySelector('script')).toBeNull();
  });

  it('shows a long description complete without truncating it', () => {
    const longDescription = 'Descripción muy larga '.repeat(40).trim();

    render(<ShopDescription description={longDescription} />);

    const paragraph = screen.getByText(longDescription);

    expect(paragraph).toBeInTheDocument();
    expect(paragraph).toHaveClass('break-words');
  });

  it.each([null, '', '   '])('renders nothing for %j', (description) => {
    const { container } = render(<ShopDescription description={description} />);

    expect(container).toBeEmptyDOMElement();
  });
});
