import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LandingPage from '../pages/LandingPage';
import { itemsAPI } from '../services/endpoints';

vi.mock('../services/endpoints', () => ({
  itemsAPI: {
    list: vi.fn(),
  },
}));

describe('LandingPage', () => {
  it('renders hero, up to 6 items, Why ReLoop?, How It Works, and CTA', async () => {
    itemsAPI.list.mockResolvedValueOnce({
      data: {
        items: [1, 2, 3, 4, 5, 6, 7].map((n) => ({
          id: `item-${n}`,
          title: `Sample Item ${n}`,
          description: 'Clean condition hostel essential.',
          category: 'Textbooks',
          condition: 'Good',
          listing_type: n % 2 === 0 ? 'SELL' : 'DONATE',
          price: n % 2 === 0 ? 200 : 0,
          pickup_location: 'Block A',
          image_url: null,
          status: 'AVAILABLE',
        })),
      },
    });

    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Reuse smarter')).toBeInTheDocument();
    expect(screen.getByText('waste less')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse items/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /list an item/i })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Sample Item 1')).toBeInTheDocument();
      expect(screen.getByText('Sample Item 6')).toBeInTheDocument();
    });
    expect(screen.queryByText('Sample Item 7')).not.toBeInTheDocument();
    expect(screen.getAllByText('View Details')).toHaveLength(6);
    expect(screen.getByRole('link', { name: /view all items/i })).toBeInTheDocument();

    expect(screen.getByText('Why ReLoop?')).toBeInTheDocument();
    expect(screen.getByText('Donate for Free')).toBeInTheDocument();
    expect(screen.getByText('Affordable Shopping')).toBeInTheDocument();
    expect(screen.getByText('Student Community')).toBeInTheDocument();
    expect(screen.getByText('Easy Communication')).toBeInTheDocument();

    expect(screen.getByText('How It Works')).toBeInTheDocument();
    expect(screen.getByText('Explore')).toBeInTheDocument();
    expect(screen.getByText('Request')).toBeInTheDocument();
    expect(screen.getByText('Connect')).toBeInTheDocument();

    expect(screen.getByText('Have Something You No Longer Need?')).toBeInTheDocument();
  });

  it('shows retry error banner when API call fails', async () => {
    itemsAPI.list.mockRejectedValueOnce(new Error('Network unavailable'));

    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
    });
  });

  it('shows a clean empty state when no listings are returned', async () => {
    itemsAPI.list.mockResolvedValueOnce({ data: { items: [] } });

    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('No available listings yet')).toBeInTheDocument();
    });
  });
});
