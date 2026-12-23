import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
      <nav
        aria-label="Primary Navigation"
        className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4"
      >
        <Link to="/" className="text-xl font-bold text-emerald-700 tracking-tight">
          ReLoop
        </Link>

        <div className="flex flex-wrap items-center gap-4 text-sm font-medium">
          <Link to="/" className="text-slate-700 hover:text-emerald-700 px-2 py-1 rounded">
            Marketplace
          </Link>
          {user ? (
            <>
              <Link to="/items/new" className="text-slate-700 hover:text-emerald-700 px-2 py-1 rounded">
                List Item
              </Link>
              <Link to="/dashboard" className="text-slate-700 hover:text-emerald-700 px-2 py-1 rounded">
                Dashboard
              </Link>
              <Link to="/profile" className="text-slate-700 hover:text-emerald-700 px-2 py-1 rounded">
                Profile
              </Link>
              {user.role === 'ADMIN' && (
                <Link to="/admin" className="text-amber-700 hover:text-amber-800 px-2 py-1 rounded">
                  Admin
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-1.5 rounded-md"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-slate-700 hover:text-emerald-700 px-2 py-1 rounded">
                Login
              </Link>
              <Link
                to="/register"
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-md"
              >
                Register
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
