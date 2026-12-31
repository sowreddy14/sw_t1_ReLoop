import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import ItemCard from '../components/ItemCard';
import { formatPrice } from '../utils/format';

describe('formatPrice', () => {
  it('returns Free for donate listings', () => {
    expect(formatPrice('DONATE', 0)).toBe('Free');
  });

  it('formats INR price for sell listings', () => {
    expect(formatPrice('SELL', 250)).toContain('250');
  });
});

describe('StatusBadge', () => {
  it('renders readable labels for item and exchange statuses', () => {
    const { rerender } = render(<StatusBadge value="AVAILABLE" />);
    expect(screen.getByText('Available')).toBeInTheDocument();

    rerender(<StatusBadge value="HANDED_OVER" />);
    expect(screen.getByText('Handed Over')).toBeInTheDocument();
  });
});

describe('ItemCard', () => {
  it('renders item title, category, condition, college and Free badge', () => {
    const item = {
      id: 'item-1',
      title: 'Engineering Mathematics Book',
      description: 'BS Grewal clean copy for semester 2.',
      category: 'Textbooks',
      condition: 'Like New',
      listing_type: 'DONATE',
      price: 0,
      college_name: 'The Apollo University',
      image_url: null,
      status: 'AVAILABLE',
    };

    render(
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<ItemCard item={item} />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Engineering Mathematics Book')).toBeInTheDocument();
    expect(screen.getByText('Textbooks')).toBeInTheDocument();
    expect(screen.getByText('Free')).toBeInTheDocument();
    expect(screen.getByText('The Apollo University')).toBeInTheDocument();
    expect(screen.getByText('Like New')).toBeInTheDocument();
  });
});
