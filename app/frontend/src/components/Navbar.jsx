import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { CloseIcon, MenuIcon, ReLoopMark } from './Icons.jsx';

const NAV_LINKS = [
  { label: 'Marketplace', to: '/marketplace' },
  { label: 'How It Works', href: '/#how-it-works' },
  { label: 'Features', href: '/#features' },
  { label: 'Architecture', href: '/#architecture' },
];

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/');
  };

  const handleAnchorClick = (e, href) => {
    setMenuOpen(false);
    if (location.pathname === '/' && href.startsWith('/#')) {
      e.preventDefault();
      const targetId = href.slice(2);
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-canvas/90 backdrop-blur-md">
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8"
      >
        <Link
          to="/"
          onClick={() => setMenuOpen(false)}
          className="flex items-center gap-2.5 rounded-lg text-ink transition-opacity hover:opacity-90"
        >
          <ReLoopMark className="h-8 w-8 shrink-0" />
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold tracking-tight text-forest-950">ReLoop</span>
            <span className="hidden rounded-full bg-forest-50 px-2 py-0.5 text-[11px] font-semibold text-forest-800 ring-1 ring-inset ring-forest-200 sm:inline-block">
              v2.0
            </span>
          </div>
        </Link>

        <div className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((item) =>
            item.to ? (
              <Link
                key={item.to}
                to={item.to}
                className="text-sm font-medium text-slate-600 transition-colors hover:text-forest-800"
              >
                {item.label}
              </Link>
            ) : (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleAnchorClick(e, item.href)}
                className="text-sm font-medium text-slate-600 transition-colors hover:text-forest-800"
              >
                {item.label}
              </a>
            )
          )}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated ? (
            <>
              <Link
                to="/my-listings"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-forest-50 hover:text-forest-900"
              >
                My Listings
              </Link>
              <Link
                to="/items/new"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-forest-800 transition-colors hover:bg-forest-50"
              >
                + List item
              </Link>
              {user?.role === 'ADMIN' && (
                <Link
                  to="/admin"
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-forest-50 hover:text-forest-900"
                >
                  Admin
                </Link>
              )}
              <Link
                to="/dashboard"
                className="rounded-lg px-3.5 py-2 text-sm font-semibold text-forest-900 transition-colors hover:bg-forest-50"
              >
                {user?.name?.split(' ')[0] || 'Dashboard'}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-forest-50 hover:text-forest-900"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-forest-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-forest-800"
              >
                Get started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-menu"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
      </nav>

      {menuOpen && (
        <div
          id="mobile-nav-menu"
          className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 shadow-lg md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) =>
              item.to ? (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-forest-50 hover:text-forest-900"
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => handleAnchorClick(e, item.href)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-forest-50 hover:text-forest-900"
                >
                  {item.label}
                </a>
              )
            )}
          </div>

          <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
            {isAuthenticated ? (
              <>
                <Link
                  to="/items/new"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg bg-forest-900 px-3 py-2.5 text-center text-sm font-semibold text-white"
                >
                  + List an item
                </Link>
                <Link
                  to="/my-listings"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg border border-slate-300 px-3 py-2.5 text-center text-sm font-semibold text-slate-700"
                >
                  My Listings
                </Link>
                {user?.role === 'ADMIN' && (
                  <Link
                    to="/admin"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-lg border border-slate-300 px-3 py-2.5 text-center text-sm font-semibold text-slate-700"
                  >
                    Admin Panel
                  </Link>
                )}
                <Link
                  to="/dashboard"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg bg-forest-50 px-3 py-2.5 text-center text-sm font-semibold text-forest-900"
                >
                  Dashboard ({user?.name})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg border border-slate-300 px-3 py-2.5 text-center text-sm font-semibold text-slate-700"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg border border-slate-300 px-3 py-2.5 text-center text-sm font-semibold text-slate-700"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg bg-forest-900 px-3 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
