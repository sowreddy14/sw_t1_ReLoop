import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext.jsx';
import App from '../App.jsx';
import client from '../api/client.js';

vi.mock('../api/client.js', async () => {
  const actual = await vi.importActual('../api/client.js');
  return {
    ...actual,
    default: {
      get: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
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

describe('ReLoop Landing & Authentication UI', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('renders the landing page grounded in README and PRD content', () => {
    renderAt('/');

    expect(
      screen.getByRole('heading', { name: /Give hostel essentials a second semester/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /The Apollo University/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Harikrishna Reddy Sowreddy/i)).toBeInTheDocument();
    expect(screen.getByText(/Buried Listings/i)).toBeInTheDocument();
    expect(screen.getAllByText(/SELECT \.\.\. FOR UPDATE/i).length).toBeGreaterThan(0);
    const registerLinks = screen.getAllByRole('link', { name: /Create student account/i });
    expect(registerLinks.length).toBeGreaterThanOrEqual(1);
    expect(registerLinks[0]).toHaveAttribute('href', '/register');
  });

  it('validates login inputs and submits credentials to /auth/login', async () => {
    client.post.mockResolvedValueOnce({
      data: {
        token: 'jwt-token-123',
        user: {
          id: 1,
          name: 'Ananya Rao',
          email: 'ananya@apollo.edu',
          role: 'STUDENT',
          created_at: '2026-12-23T00:00:00.000Z',
        },
      },
    });
    client.get.mockResolvedValueOnce({
      data: { status: 'ok', service: 'reloop-backend', database: 'connected' },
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

    fireEvent.change(screen.getByLabelText(/Full name/i), {
      target: { value: 'A' },
    });
    fireEvent.change(screen.getByLabelText(/Email address/i), {
      target: { value: 'student@apollo.edu' },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: '123' },
    });
    fireEvent.change(screen.getByLabelText(/Confirm password/i), {
      target: { value: '456' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Create student account/i }));

    expect(await screen.findByText(/Name must be at least 2 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/Password must be at least 6 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/Passwords do not match/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Full name/i), {
      target: { value: 'Ravi Kumar' },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: 'strongPass1!' },
    });
    fireEvent.change(screen.getByLabelText(/Confirm password/i), {
      target: { value: 'strongPass1!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Create student account/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/Email is already registered/i);
  });

  it('redirects unauthenticated visitors from /dashboard to /login', async () => {
    renderAt('/dashboard');

    expect(
      await screen.findByRole('heading', { name: /Sign in to ReLoop/i })
    ).toBeInTheDocument();
  });

  it('opens /auth?mode=register directly in create account mode', () => {
    renderAt('/auth?mode=register');

    expect(
      screen.getByRole('heading', { name: /Create your student account/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Create Account/i })).toHaveAttribute(
      'aria-selected',
      'true'
    );
  });
});
