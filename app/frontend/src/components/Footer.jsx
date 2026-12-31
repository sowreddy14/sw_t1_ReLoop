import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Recycle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Footer() {
  const { isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleHowItWorksClick = (e) => {
    e.preventDefault();
    if (location.pathname === '/') {
      const el = document.getElementById('how-it-works');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    navigate('/#how-it-works');
  };

  return (
    <footer className="mt-auto border-t border-line bg-navbar transition-colors duration-200">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-sm">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-white shadow-btn-primary">
                <Recycle className="h-4 w-4" />
              </div>
              <span className="font-display text-base font-bold tracking-tight text-ink">
                ReLoop
              </span>
            </Link>
            <p className="mt-2.5 text-sm leading-relaxed text-muted">
              A student marketplace making campus reuse affordable, organized, and sustainable.
            </p>
          </div>

          <nav
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-muted"
            aria-label="Footer navigation"
          >
            <Link to="/marketplace" className="transition hover:text-primary-text">
              Browse Items
            </Link>
            <a
              href="/#how-it-works"
              onClick={handleHowItWorksClick}
              className="transition hover:text-primary-text"
            >
              How It Works
            </a>
            {isAuthenticated ? (
              <Link
                to={isAdmin ? '/admin' : '/dashboard'}
                className="transition hover:text-primary-text"
              >
                {isAdmin ? 'Admin Panel' : 'Dashboard'}
              </Link>
            ) : (
              <>
                <Link to="/login" className="transition hover:text-primary-text">
                  Login
                </Link>
                <Link to="/register" className="transition hover:text-primary-text">
                  Signup
                </Link>
              </>
            )}
          </nav>
        </div>

        <div className="mt-6 border-t border-line pt-5 text-xs text-muted">
          © {new Date().getFullYear()} ReLoop. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
