import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ProductImage } from '../../api/catalog/types';
import { ProductImageCarousel } from './ProductImageCarousel';

const images: ProductImage[] = [
  { id: 'image-1', url: 'https://cdn.fes.test/front.webp' },
  { id: 'image-2', url: 'https://cdn.fes.test/back.webp' },
  { id: 'image-3', url: 'https://cdn.fes.test/detail.webp' },
];

describe('ProductImageCarousel', () => {
  it('shows a single image without controls', () => {
    render(<ProductImageCarousel images={[images[0]]} productName="Mate" />);

    expect(screen.getByRole('img', { name: 'Mate' })).toHaveAttribute(
      'src',
      'https://cdn.fes.test/front.webp',
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByText('1 / 1')).not.toBeInTheDocument();
  });

  it('covers the frame by default and supports contain fit for detail galleries', () => {
    const { rerender } = render(
      <ProductImageCarousel images={[images[0]]} productName="Mate" />,
    );

    expect(screen.getByRole('img', { name: 'Mate' })).toHaveClass('object-cover');

    rerender(<ProductImageCarousel images={[images[0]]} productName="Mate" fit="contain" />);

    expect(screen.getByRole('img', { name: 'Mate' })).toHaveClass('object-contain');
  });

  it('starts on the first image and reports the position at the bottom right by default', () => {
    render(<ProductImageCarousel images={images} productName="Mate" />);

    expect(screen.getByRole('img', { name: 'Mate — 1' })).toHaveAttribute(
      'src',
      'https://cdn.fes.test/front.webp',
    );

    const position = screen.getByText('1 / 3');

    expect(position).toBeInTheDocument();
    expect(position).toHaveClass('right-1', 'bottom-1');
    expect(position).not.toHaveClass('top-1', 'left-1');
  });

  it('supports placing the position at the top left for catalog cards', () => {
    render(
      <ProductImageCarousel
        images={images}
        productName="Mate"
        counterPosition="top-left"
      />,
    );

    const position = screen.getByText('1 / 3');

    expect(position).toHaveClass('top-1', 'left-1');
    expect(position).not.toHaveClass('right-1', 'bottom-1');
  });

  it('keeps navigation controls at a minimum 44px touch target', () => {
    render(<ProductImageCarousel images={images} productName="Mate" />);

    expect(screen.getByRole('button', { name: 'Foto anterior' })).toHaveClass('size-11');
    expect(screen.getByRole('button', { name: 'Foto siguiente' })).toHaveClass('size-11');
  });

  it('advances and wraps around with the next and previous controls', () => {
    render(<ProductImageCarousel images={images} productName="Mate" />);

    fireEvent.click(screen.getByRole('button', { name: 'Foto siguiente' }));
    expect(screen.getByRole('img', { name: 'Mate — 2' })).toHaveAttribute(
      'src',
      'https://cdn.fes.test/back.webp',
    );
    expect(screen.getByText('2 / 3')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Foto siguiente' }));
    fireEvent.click(screen.getByRole('button', { name: 'Foto siguiente' }));
    expect(screen.getByText('1 / 3')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Foto anterior' }));
    expect(screen.getByRole('img', { name: 'Mate — 3' })).toHaveAttribute(
      'src',
      'https://cdn.fes.test/detail.webp',
    );
  });
});
