import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext.jsx';
import App from '../App.jsx';
import client, { TOKEN_STORAGE_KEY } from '../api/client.js';

vi.mock('../api/client.js', async () => {
  const actual = await vi.importActual('../api/client.js');
  return {
    ...actual,
    default: {
      get: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
      interceptors: { request: { use: vi.fn() } },
    },
  };
});

function renderAt(route = '/') {
  return render(
    <MemoryRouter
      initialEntries={[route]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>
  );
}

const studentUser = {
  id: 1,
  name: 'Ananya Rao',
  email: 'ananya@apollo.edu',
  role: 'STUDENT',
  created_at: '2026-12-23T00:00:00.000Z',
};

const adminUser = {
  id: 99,
  name: 'Admin User',
  email: 'admin@apollo.edu',
  role: 'ADMIN',
  created_at: '2026-12-23T00:00:00.000Z',
};

describe('ReLoop Frontend (Landing, Auth, Marketplace & Dashboards)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('renders the landing page grounded in README and PRD content', () => {
    renderAt('/');

    expect(
      screen.getByRole('heading', { name: /Give hostel essentials a second semester/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /The Apollo University/i })).toBeInTheDocument();
    expect(screen.getByText(/Harikrishna Reddy Sowreddy/i)).toBeInTheDocument();
    expect(screen.getByText(/Buried Listings/i)).toBeInTheDocument();
    expect(screen.getAllByText(/SELECT \.\.\. FOR UPDATE/i).length).toBeGreaterThan(0);

    const registerLinks = screen.getAllByRole('link', { name: /Create student account/i });
    expect(registerLinks[0]).toHaveAttribute('href', '/register');
    expect(screen.getAllByRole('link', { name: /Browse marketplace/i })[0]).toHaveAttribute(
      'href',
      '/marketplace'
    );
  });

  it('validates login inputs and submits credentials to /auth/login', async () => {
    client.post.mockResolvedValueOnce({
      data: { token: 'jwt-token-123', user: studentUser },
    });
    client.get.mockImplementation((url) => {
      if (url === '/dashboard') {
        return Promise.resolve({
          data: { myListings: [], incomingRequests: [], myRequests: [], myExchanges: [] },
        });
      }
      if (url === '/health') {
        return Promise.resolve({ data: { status: 'ok', database: 'connected' } });
      }
      return Promise.resolve({ data: {} });
    });

    renderAt('/login');

    fireEvent.click(screen.getByRole('button', { name: /^Sign in$/i }));
    expect(await screen.findByText(/Please enter a valid email address/i)).toBeInTheDocument();
    expect(screen.getByText(/Password is required/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: 'ananya@apollo.edu' },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: 'secret123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Sign in$/i }));

    await waitFor(() => {
      expect(client.post).toHaveBeenCalledWith('/auth/login', {
        email: 'ananya@apollo.edu',
        password: 'secret123',
      });
    });

    expect(await screen.findByRole('heading', { name: /Welcome, Ananya Rao/i })).toBeInTheDocument();
  });

  it('switches between login and register tabs and validates registration', async () => {
    client.post.mockRejectedValueOnce({
      response: { data: { error: 'Email is already registered' } },
    });

    renderAt('/login');

    fireEvent.click(screen.getByRole('tab', { name: /Create Account/i }));
    expect(
      await screen.findByRole('heading', { name: /Create your student account/i })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: 'A' } });
    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: 'student@apollo.edu' },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), { target: { value: '123' } });
    fireEvent.change(screen.getByLabelText(/Confirm password/i), { target: { value: '456' } });
    fireEvent.click(screen.getByRole('button', { name: /Create student account/i }));

    expect(await screen.findByText(/Name must be at least 2 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/Password must be at least 6 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/Passwords do not match/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: 'Ravi Kumar' } });
    fireEvent.change(screen.getByLabelText(/^Password$/i), { target: { value: 'strongPass1!' } });
    fireEvent.change(screen.getByLabelText(/Confirm password/i), {
      target: { value: 'strongPass1!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Create student account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/Email is already registered/i);
  });

  it('redirects unauthenticated visitors from /dashboard to /login', async () => {
    renderAt('/dashboard');
    expect(await screen.findByRole('heading', { name: /Sign in to ReLoop/i })).toBeInTheDocument();
  });

  it('loads marketplace items and filters via /items query params', async () => {
    client.get.mockResolvedValue({
      data: {
        items: [
          {
            id: 10,
            name: 'LED Study Desk Lamp',
            description: 'Adjustable brightness desk lamp.',
            category: 'Room Essentials',
            condition: 'Good',
            listing_type: 'SELL',
            price: 350,
            pickup_location: 'Block B Lobby',
            status: 'AVAILABLE',
            owner_name: 'Ravi Kumar',
          },
        ],
      },
    });

    renderAt('/marketplace');

    expect(await screen.findByText('LED Study Desk Lamp')).toBeInTheDocument();
    expect(screen.getByText('₹350')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Filter by listing type/i), {
      target: { value: 'SELL' },
    });

    await waitFor(() => {
      expect(client.get).toHaveBeenCalledWith('/items', {
        params: { status: 'AVAILABLE', listingType: 'SELL' },
      });
    });
  });

  it('validates SELL price and creates a listing in ItemForm', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-token-123');
    client.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: studentUser } });
      if (url === '/items/42') {
        return Promise.resolve({
          data: {
            item: {
              id: 42,
              owner_id: 1,
              name: 'Desk Kettle',
              description: 'Clean 1.5L kettle.',
              category: 'Room Essentials',
              condition: 'Like New',
              listing_type: 'SELL',
              price: 450,
              pickup_location: 'Block A',
              status: 'AVAILABLE',
              owner_name: 'Ananya Rao',
              created_at: '2026-12-23T00:00:00.000Z',
            },
          },
        });
      }
      return Promise.resolve({ data: {} });
    });
    client.post.mockResolvedValueOnce({ data: { item: { id: 42 } } });

    renderAt('/items/new');

    expect(
      await screen.findByRole('heading', { name: /List a hostel essential/i })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Item name/i), { target: { value: 'Desk Kettle' } });
    fireEvent.change(screen.getByLabelText(/Description/i), {
      target: { value: 'Clean 1.5L kettle.' },
    });
    fireEvent.change(screen.getByLabelText(/Pickup location/i), { target: { value: 'Block A' } });
    fireEvent.click(screen.getByRole('button', { name: /SELL \(Fixed\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /Publish listing/i }));

    expect(
      await screen.findByText(/Selling listings require a price greater than 0/i)
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Price/i), { target: { value: '450' } });
    fireEvent.click(screen.getByRole('button', { name: /Publish listing/i }));

    await waitFor(() => {
      expect(client.post).toHaveBeenCalledWith('/items', {
        name: 'Desk Kettle',
        description: 'Clean 1.5L kettle.',
        category: 'Textbooks',
        condition: 'Good',
        listingType: 'SELL',
        price: 450,
        pickupLocation: 'Block A',
        college: null,
        imageUrl: null,
      });
    });

    expect(await screen.findByRole('heading', { name: 'Desk Kettle' })).toBeInTheDocument();
  });

  it('supports student dashboard incoming request acceptance and exchange handover', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-token-123');
    client.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: studentUser } });
      if (url === '/health') return Promise.resolve({ data: { status: 'ok' } });
      if (url === '/dashboard') {
        return Promise.resolve({
          data: {
            myListings: [
              {
                id: 5,
                name: 'DSA Textbook',
                category: 'Textbooks',
                condition: 'Good',
                listing_type: 'DONATE',
                price: 0,
                pickup_location: 'Block A',
                status: 'AVAILABLE',
              },
            ],
            incomingRequests: [
              {
                id: 11,
                item_id: 5,
                item_name: 'DSA Textbook',
                listing_type: 'DONATE',
                status: 'PENDING',
                requester_name: 'Kiran Patel',
                requester_email: 'kiran@apollo.edu',
                message: 'Can pick up today.',
                created_at: '2026-12-23T00:00:00.000Z',
              },
            ],
            myRequests: [],
            myExchanges: [
              {
                id: 21,
                item_id: 5,
                item_name: 'DSA Textbook',
                owner_id: 1,
                requester_id: 2,
                owner_name: 'Ananya Rao',
                requester_name: 'Kiran Patel',
                pickup_location: 'Block A',
                owner_handed_over: false,
                requester_confirmed: false,
                status: 'IN_PROGRESS',
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });
    client.post.mockResolvedValue({ data: { message: 'ok' } });

    renderAt('/dashboard');

    expect(await screen.findByText('DSA Textbook')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Incoming Requests/i }));
    expect(await screen.findByText(/Kiran Patel/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Accept$/i }));
    await waitFor(() => {
      expect(client.post).toHaveBeenCalledWith('/requests/11/accept');
    });

    fireEvent.click(screen.getByRole('tab', { name: /My Exchanges/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Mark Handed Over/i }));
    await waitFor(() => {
      expect(client.post).toHaveBeenCalledWith('/exchanges/21/handover');
    });
  });

  it('guards /admin for students and renders stats/moderation for admins', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-admin-token');
    client.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: adminUser } });
      if (url === '/admin/stats') {
        return Promise.resolve({
          data: { stats: { totalUsers: 12, totalItems: 8, completedExchanges: 3 } },
        });
      }
      if (url === '/admin/users') {
        return Promise.resolve({
          data: { users: [studentUser, adminUser] },
        });
      }
      if (url === '/admin/items') {
        return Promise.resolve({
          data: {
            items: [
              {
                id: 77,
                name: 'Spam Listing',
                category: 'Other',
                listing_type: 'SELL',
                status: 'AVAILABLE',
                price: 999,
                owner_name: 'Ananya Rao',
                owner_email: 'ananya@apollo.edu',
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });
    client.delete.mockResolvedValueOnce({ data: { message: 'Removed' } });

    renderAt('/admin');

    expect(await screen.findByRole('heading', { name: /Platform Oversight/i })).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('Spam Listing')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Remove$/i }));
    await waitFor(() => {
      expect(client.delete).toHaveBeenCalledWith('/admin/items/77');
    });
  });

  it('validates image file uploads and supports preview and removal in ItemForm', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-token-123');
    client.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: studentUser } });
      return Promise.resolve({ data: {} });
    });

    const originalCreate = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn(() => 'blob:mock-preview');
    URL.revokeObjectURL = vi.fn();

    try {
      renderAt('/items/new');
      expect(
        await screen.findByRole('heading', { name: /List a hostel essential/i })
      ).toBeInTheDocument();

      const fileInput = screen.getByLabelText(/Upload item image/i);

      // Invalid file type
      const pdfFile = new File(['hello'], 'notes.pdf', { type: 'application/pdf' });
      fireEvent.change(fileInput, { target: { files: [pdfFile] } });
      expect(await screen.findByRole('alert')).toHaveTextContent(/Unsupported file type/i);

      // Oversized file (> 5 MB)
      const largeFile = new File([new Uint8Array(6 * 1024 * 1024)], 'big.png', {
        type: 'image/png',
      });
      fireEvent.change(fileInput, { target: { files: [largeFile] } });
      expect(await screen.findByRole('alert')).toHaveTextContent(/5 MB or smaller/i);

      // Valid PNG file
      const validFile = new File(['pngdata'], 'lamp.png', { type: 'image/png' });
      fireEvent.change(fileInput, { target: { files: [validFile] } });

      expect(await screen.findByText('lamp.png')).toBeInTheDocument();
      expect(screen.getByAltText(/Preview of lamp\.png/i)).toHaveAttribute(
        'src',
        'blob:mock-preview'
      );

      // Remove photo
      fireEvent.click(screen.getByRole('button', { name: /Remove/i }));
      expect(screen.queryByText('lamp.png')).not.toBeInTheDocument();
    } finally {
      URL.createObjectURL = originalCreate;
      URL.revokeObjectURL = originalRevoke;
    }
  });

  it('validates image URL format and shows live URL preview in ItemForm', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-token-123');
    client.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: studentUser } });
      return Promise.resolve({ data: {} });
    });

    renderAt('/items/new');
    expect(
      await screen.findByRole('heading', { name: /List a hostel essential/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Image URL/i }));

    fireEvent.change(screen.getByLabelText(/Item name/i), { target: { value: 'Study Lamp' } });
    fireEvent.change(screen.getByLabelText(/Description/i), {
      target: { value: 'Warm light study lamp.' },
    });
    fireEvent.change(screen.getByLabelText(/Pickup location/i), { target: { value: 'Block B' } });
    fireEvent.change(screen.getByLabelText(/Image URL/i), { target: { value: 'not-a-url' } });
    fireEvent.click(screen.getByRole('button', { name: /Publish listing/i }));

    expect(
      await screen.findByText(/Please enter a valid http:\/\/ or https:\/\/ image URL/i)
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Image URL/i), {
      target: { value: 'https://example.com/lamp.jpg' },
    });
    expect(await screen.findByAltText(/Listing photo preview/i)).toHaveAttribute(
      'src',
      'https://example.com/lamp.jpg'
    );
  });

  it('redirects unauthenticated visitors from /my-listings to /login', async () => {
    renderAt('/my-listings');
    expect(await screen.findByRole('heading', { name: /Sign in to ReLoop/i })).toBeInTheDocument();
  });

  it('loads My Listings, filters, edits via modal with validation, and deletes with confirmation', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-token-123');
    client.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: studentUser } });
      if (url === '/items/my') {
        return Promise.resolve({
          data: {
            items: [
              {
                id: 31,
                owner_id: 1,
                name: 'Physics Textbook',
                description: 'First year physics book in neat condition.',
                category: 'Textbooks',
                condition: 'Good',
                listing_type: 'DONATE',
                price: 0,
                pickup_location: 'Block A',
                image_url: 'https://example.com/physics.jpg',
                status: 'AVAILABLE',
                created_at: '2026-12-23T00:00:00.000Z',
              },
              {
                id: 32,
                owner_id: 1,
                name: 'Electric Kettle',
                description: 'Works well, 1.5L capacity.',
                category: 'Room Essentials',
                condition: 'Like New',
                listing_type: 'SELL',
                price: 400,
                pickup_location: 'Block C',
                image_url: null,
                status: 'RESERVED',
                created_at: '2026-12-24T00:00:00.000Z',
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    client.put.mockResolvedValueOnce({
      data: {
        item: {
          id: 31,
          owner_id: 1,
          name: 'Physics Textbook Vol 2',
          description: 'First year physics book in neat condition.',
          category: 'Textbooks',
          condition: 'Good',
          listing_type: 'SELL',
          price: 200,
          pickup_location: 'Block B',
          image_url: 'https://example.com/physics.jpg',
          status: 'AVAILABLE',
          created_at: '2026-12-23T00:00:00.000Z',
        },
      },
    });
    client.delete.mockResolvedValueOnce({ data: { message: 'Listing deleted' } });

    renderAt('/my-listings');

    expect(await screen.findByText('Physics Textbook')).toBeInTheDocument();
    expect(screen.getByText('Electric Kettle')).toBeInTheDocument();

    // Filter by RESERVED status card
    fireEvent.click(screen.getByRole('button', { name: /Reserved/i }));
    expect(screen.queryByText('Physics Textbook')).not.toBeInTheDocument();
    expect(screen.getByText('Electric Kettle')).toBeInTheDocument();

    // Reset back to All via status select
    fireEvent.change(screen.getByLabelText(/Filter my listings by status/i), {
      target: { value: 'ALL' },
    });
    expect(screen.getByText('Physics Textbook')).toBeInTheDocument();

    // Open Edit modal on Physics Textbook
    const editButtons = screen.getAllByRole('button', { name: /^Edit$/i });
    fireEvent.click(editButtons[0]);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    // Switch to SELL with price 0 to verify validation
    fireEvent.click(screen.getByRole('button', { name: /SELL \(Fixed\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save changes/i }));
    expect(
      await screen.findByText(/Selling listings require a price greater than 0/i)
    ).toBeInTheDocument();

    // Fill valid values and save
    fireEvent.change(screen.getByLabelText(/Item name/i), {
      target: { value: 'Physics Textbook Vol 2' },
    });
    fireEvent.change(screen.getByLabelText(/Price/i), { target: { value: '200' } });
    fireEvent.change(screen.getByLabelText(/Pickup location/i), { target: { value: 'Block B' } });
    fireEvent.click(screen.getByRole('button', { name: /Save changes/i }));

    await waitFor(() => {
      expect(client.put).toHaveBeenCalledWith('/items/31', {
        name: 'Physics Textbook Vol 2',
        description: 'First year physics book in neat condition.',
        category: 'Textbooks',
        condition: 'Good',
        listingType: 'SELL',
        price: 200,
        pickupLocation: 'Block B',
        college: null,
        imageUrl: 'https://example.com/physics.jpg',
      });
    });

    expect(await screen.findByText('Physics Textbook Vol 2')).toBeInTheDocument();

    // Open Delete confirmation modal and cancel first
    const deleteButtons = screen.getAllByRole('button', { name: /^Delete$/i });
    fireEvent.click(deleteButtons[0]);
    expect(await screen.findByRole('heading', { name: /Delete listing\?/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Cancel$/i }));
    expect(screen.getByText('Physics Textbook Vol 2')).toBeInTheDocument();

    // Open Delete confirmation modal again and confirm
    fireEvent.click(screen.getAllByRole('button', { name: /^Delete$/i })[0]);
    fireEvent.click(await screen.findByRole('button', { name: /Confirm delete/i }));

    await waitFor(() => {
      expect(client.delete).toHaveBeenCalledWith('/items/31');
    });

    expect(screen.queryByText('Physics Textbook Vol 2')).not.toBeInTheDocument();
  });

  it('supports college filter, category pills, and ItemCard sorting on Marketplace', async () => {
    client.get.mockResolvedValue({
      data: {
        items: [
          {
            id: 51,
            name: 'Expensive Fan',
            description: 'Table fan.',
            category: 'Room Essentials',
            condition: 'Good',
            listing_type: 'SELL',
            price: 600,
            pickup_location: 'Block A',
            college: 'The Apollo University',
            status: 'AVAILABLE',
            owner_name: 'Riya',
            created_at: '2026-12-25T00:00:00.000Z',
          },
          {
            id: 52,
            name: 'Budget Hangers',
            description: 'Set of 10 hangers.',
            category: 'Room Essentials',
            condition: 'New',
            listing_type: 'SELL',
            price: 100,
            pickup_location: 'Block B',
            college: 'The Apollo University',
            status: 'AVAILABLE',
            owner_name: 'Arjun',
            created_at: '2026-12-26T00:00:00.000Z',
          },
        ],
      },
    });

    renderAt('/marketplace');

    expect(await screen.findByText('Expensive Fan')).toBeInTheDocument();
    expect(screen.getAllByText('The Apollo University').length).toBeGreaterThan(0);

    // Quick category pill filter
    fireEvent.click(screen.getByRole('button', { name: 'Room Essentials' }));
    await waitFor(() => {
      expect(client.get).toHaveBeenCalledWith('/items', {
        params: { status: 'AVAILABLE', category: 'Room Essentials' },
      });
    });

    // College filter + apply search
    fireEvent.change(screen.getByLabelText(/Filter by college or hostel/i), {
      target: { value: 'Apollo' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Apply search/i }));
    await waitFor(() => {
      expect(client.get).toHaveBeenCalledWith('/items', {
        params: { status: 'AVAILABLE', category: 'Room Essentials', college: 'Apollo' },
      });
    });

    // Sort by price ascending puts Budget Hangers before Expensive Fan
    fireEvent.change(screen.getByLabelText(/Sort listings/i), {
      target: { value: 'price_asc' },
    });
    const headings = screen.getAllByRole('heading', { level: 2 });
    expect(headings[0]).toHaveTextContent('Budget Hangers');
    expect(headings[1]).toHaveTextContent('Expensive Fan');
  });

  it('displays Item Details with college metadata, related items, and request submission', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-token-123');
    client.get.mockImplementation((url) => {
      if (url === '/auth/me') return Promise.resolve({ data: { user: studentUser } });
      if (url === '/items/88') {
        return Promise.resolve({
          data: {
            item: {
              id: 88,
              owner_id: 2,
              name: 'Calculus Textbook',
              description: 'Clean copy with minimal notes.',
              category: 'Textbooks',
              condition: 'Like New',
              listing_type: 'DONATE',
              price: 0,
              pickup_location: 'Central Library',
              college: 'The Apollo University',
              status: 'AVAILABLE',
              owner_name: 'Kiran Patel',
              created_at: '2026-12-27T00:00:00.000Z',
            },
          },
        });
      }
      if (url === '/items') {
        return Promise.resolve({
          data: {
            items: [
              {
                id: 88,
                name: 'Calculus Textbook',
                category: 'Textbooks',
                condition: 'Like New',
                listing_type: 'DONATE',
                price: 0,
                pickup_location: 'Central Library',
                status: 'AVAILABLE',
              },
              {
                id: 89,
                name: 'Linear Algebra Notes',
                description: 'Printed semester notes.',
                category: 'Textbooks',
                condition: 'Good',
                listing_type: 'DONATE',
                price: 0,
                pickup_location: 'Block A',
                status: 'AVAILABLE',
                owner_name: 'Meera',
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });
    client.post.mockResolvedValueOnce({ data: { request: { id: 99 } } });

    renderAt('/items/88');

    expect(
      await screen.findByRole('heading', { name: 'Calculus Textbook' })
    ).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /Breadcrumb/i })).toBeInTheDocument();
    expect(screen.getAllByText('The Apollo University').length).toBeGreaterThan(0);

    // Related listing excludes current item and shows sibling
    expect(await screen.findByText('Linear Algebra Notes')).toBeInTheDocument();

    // Submit pickup request
    fireEvent.change(screen.getByLabelText(/Message \(optional\)/i), {
      target: { value: 'Can collect tomorrow morning.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send request/i }));

    await waitFor(() => {
      expect(client.post).toHaveBeenCalledWith('/requests', {
        itemId: 88,
        message: 'Can collect tomorrow morning.',
      });
    });
    expect(await screen.findByRole('status')).toHaveTextContent(/Request sent!/i);
  });
});
