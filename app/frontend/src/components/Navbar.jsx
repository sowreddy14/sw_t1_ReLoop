import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Recycle,
  Menu,
  X,
  MessageSquare,
  ShieldCheck,
  User,
  LogOut,
  ChevronDown,
  Home,
  Compass,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { chatsAPI } from '../services/endpoints';

export default function Navbar() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const profileRef = useRef(null);

  useEffect(() => {
  setProfileOpen(false);
  setMobileOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
  if (!profileOpen) return undefined;
  const handleClickOutside = (e) => {
  if (profileRef.current && !profileRef.current.contains(e.target)) {
  setProfileOpen(false);
      }
    };
  const handleEscape = (e) => {
  if (e.key === 'Escape') setProfileOpen(false);
    };
  document.addEventListener('mousedown', handleClickOutside);
  document.addEventListener('keydown', handleEscape);
  return () => {
  document.removeEventListener('mousedown', handleClickOutside);
  document.removeEventListener('keydown', handleEscape);
    };
  }, [profileOpen]);

  const userInitial = user?.name?.trim()?.charAt(0)?.toUpperCase() || 'U';

  const fetchUnreadCount = useCallback(async () => {
  if (!isAuthenticated || isAdmin) {
  setUnreadCount(0);
  return;
    }
  try {
  const res = await chatsAPI.list();
  const convos = res.data?.conversations || [];
  const total = convos.reduce((sum, c) => sum + Number(c.unread_count || 0), 0);
  setUnreadCount(total);
    } catch {
  // Silently ignore background polling errors in navbar
    }
  }, [isAuthenticated, isAdmin]);

  useEffect(() => {
  fetchUnreadCount();
  if (!isAuthenticated || isAdmin) return undefined;

  const interval = setInterval(() => {
  if (document.visibilityState === 'visible') {
  fetchUnreadCount();
      }
    }, 10000);

  const handleUnreadUpdate = (event) => {
  if (typeof event.detail?.totalUnread === 'number') {
  setUnreadCount(event.detail.totalUnread);
      } else {
  fetchUnreadCount();
      }
    };

  window.addEventListener('reloop:unread-updated', handleUnreadUpdate);
  return () => {
  clearInterval(interval);
  window.removeEventListener('reloop:unread-updated', handleUnreadUpdate);
    };
  }, [isAuthenticated, isAdmin, fetchUnreadCount]);

  const badgeLabel = unreadCount > 99 ? '99+': String(unreadCount);

  const handleLogout = () => {
  logout();
  setMobileOpen(false);
  setProfileOpen(false);
  toast.info('You have been logged out.');
  navigate('/');
  };

  const isStudent = isAuthenticated && !isAdmin;

  const handleBrowseItemsClick = (e) => {
    setMobileOpen(false);
    if (!isStudent && location.pathname === '/') {
      e.preventDefault();
      navigate('/#recently-listed', { replace: true });
      const el = document.getElementById('recently-listed');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const handleWhyReLoopClick = (e) => {
  e.preventDefault();
  setMobileOpen(false);
  if (location.pathname === '/') {
  navigate('/#why-reloop', { replace: true });
  const el = document.getElementById('why-reloop');
  if (el) {
  el.scrollIntoView({ behavior: 'smooth'});
  return;
      }
    }
  navigate('/#why-reloop');
  };

  const handleHowItWorksClick = (e) => {
  e.preventDefault();
  setMobileOpen(false);
  if (location.pathname === '/') {
  navigate('/#how-it-works', { replace: true });
  const el = document.getElementById('how-it-works');
  if (el) {
  el.scrollIntoView({ behavior: 'smooth'});
  return;
      }
    }
  navigate('/#how-it-works');
  };

  const isHomeActive =
  location.pathname === '/'&&
  location.hash !== '#how-it-works'&&
  location.hash !== '#recently-listed'&&
  location.hash !== '#why-reloop';
  const isBrowseActive =
  location.pathname === '/marketplace'||
  (location.pathname === '/'&& location.hash === '#recently-listed');
  const isWhyReLoopActive = location.pathname === '/'&& location.hash === '#why-reloop';
  const isHowItWorksActive = location.pathname === '/'&& location.hash === '#how-it-works';

  const linkStyle = (active) =>
    `relative inline-flex items-center gap-1.5 whitespace-nowrap px-3 py-2 text-sm transition duration-200 after:absolute after:bottom-0 after:left-2.5 after:right-2.5 after:h-0.5 after:rounded-full after:transition-all after:duration-200 ${
  active
        ? 'font-semibold text-primary-text after:bg-primary after:opacity-100'
        : 'font-medium text-muted after:bg-transparent after:opacity-0 hover:text-ink'
    }`;

  const navLinkClass = ({ isActive }) => linkStyle(isActive);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-navbar/95 backdrop-blur-md transition-colors duration-200">
      <div className="relative mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          to={isStudent ? '/dashboard' : '/'}
          className="group flex shrink-0 items-center gap-2.5"
          onClick={() => setMobileOpen(false)}
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-btn-primary transition duration-200 group-hover:bg-primary-hover">
            <Recycle className="h-[18px] w-[18px]" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-ink">ReLoop</span>
        </Link>

        {/* Centered Desktop Navigation */}
        <nav
          className="hidden items-center gap-0.5 lg:flex"
          aria-label="Main navigation"
        >
          {isStudent ? (
            <>
              <NavLink to="/dashboard" className={navLinkClass}>
                Home
              </NavLink>
              <NavLink to="/marketplace" className={navLinkClass}>
                Browse Items
              </NavLink>
              <NavLink to="/messages" className={navLinkClass}>
                <span>Messages</span>
                {unreadCount > 0 && (
                  <span
                    className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold leading-none text-white shadow-sm"
                    aria-label={`${unreadCount} unread ${
                      unreadCount === 1 ? 'message' : 'messages'
                    }`}
                  >
                    {badgeLabel}
                  </span>
                )}
              </NavLink>
            </>
          ) : (
            <>
              <Link to="/" className={linkStyle(isHomeActive)}>
                Home
              </Link>

              <NavLink
                to="/marketplace"
                onClick={handleBrowseItemsClick}
                className={() => linkStyle(isBrowseActive)}
              >
                Browse Items
              </NavLink>

              {location.pathname === '/' && (
                <a
                  href="/#why-reloop"
                  onClick={handleWhyReLoopClick}
                  className={linkStyle(isWhyReLoopActive)}
                >
                  Why ReLoop
                </a>
              )}

              <a
                href="/#how-it-works"
                onClick={handleHowItWorksClick}
                className={linkStyle(isHowItWorksActive)}
              >
                How It Works
              </a>

              {isAuthenticated && isAdmin && (
                <NavLink to="/admin" className={navLinkClass}>
                  Admin
                </NavLink>
              )}
            </>
          )}
        </nav>

        {/* Right side: Auth actions */}
        <div className="hidden items-center gap-2 lg:flex">
          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((prev) => !prev)}
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                  className="inline-flex items-center gap-2 rounded-xl border border-line bg-card py-1.5 pl-1.5 pr-2.5 text-sm font-medium text-ink shadow-sm transition duration-200 hover:border-primary/45 hover:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-xs font-bold text-primary-text">
                    {userInitial}
                  </span>
                  <span className="max-w-[110px] truncate">{user?.name}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-muted transition-transform duration-200 ${
                      profileOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {profileOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-line bg-card shadow-card-hover"
                  >
                    <div className="border-b border-line bg-surface/50 px-4 py-3">
                      <p className="truncate text-sm font-bold text-ink">{user?.name}</p>
                      <p className="truncate text-xs text-muted">{user?.email}</p>
                    </div>
                    <div className="p-1.5">
                      <Link
                        to="/profile"
                        role="menuitem"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition hover:bg-surface"
                      >
                        <User className="h-4 w-4 text-primary-text" />
                        My Profile
                      </Link>
                      {isAdmin && (
                        <Link
                          to="/admin"
                          role="menuitem"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition hover:bg-surface"
                        >
                          <ShieldCheck className="h-4 w-4 text-primary-text" />
                          Admin Panel
                        </Link>
                      )}
                      <div className="my-1 border-t border-line" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-red-600 transition hover:bg-red-500/10"
                      >
                        <LogOut className="h-4 w-4" />
                        Log out
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleLogout}
                title="Log out"
                aria-label="Log out"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-card text-muted shadow-sm transition duration-200 hover:border-red-300 hover:bg-red-50 hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-red-500/30"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <>
              <Link to="/login" className="btn-ghost px-3.5 py-2">
  Login
              </Link>
              <Link to="/register" className="btn-primary px-4 py-2 text-sm">
  Signup
              </Link>
            </>
          )}
        </div>

        {/* Mobile / Tablet Controls */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
  type="button"
  className="relative inline-flex items-center justify-center rounded-xl p-2 text-muted hover:bg-surface hover:text-ink"
  onClick={() => setMobileOpen((prev) => !prev)}
  aria-label="Toggle navigation menu"
  aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            {!mobileOpen && unreadCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-white">
                {badgeLabel}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="border-t border-line bg-navbar px-4 pb-4 pt-2 lg:hidden">
          <div className="flex flex-col gap-1">
            {isStudent ? (
              <>
                <NavLink
                  to="/dashboard"
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  <Home className="h-4 w-4" />
                  Home
                </NavLink>
                <NavLink
                  to="/marketplace"
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  <Compass className="h-4 w-4" />
                  Browse Items
                </NavLink>
                <NavLink
                  to="/messages"
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>Messages</span>
                  {unreadCount > 0 && (
                    <span className="ml-auto inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold leading-none text-white">
                      {badgeLabel}
                    </span>
                  )}
                </NavLink>
              </>
            ) : (
              <>
                <Link
                  to="/"
                  className={linkStyle(isHomeActive)}
                  onClick={() => setMobileOpen(false)}
                >
                  <Home className="h-4 w-4" />
                  Home
                </Link>

                <NavLink
                  to="/marketplace"
                  className={() => linkStyle(isBrowseActive)}
                  onClick={handleBrowseItemsClick}
                >
                  <Compass className="h-4 w-4" />
                  Browse Items
                </NavLink>

                {location.pathname === '/' && (
                  <a
                    href="/#why-reloop"
                    onClick={handleWhyReLoopClick}
                    className={linkStyle(isWhyReLoopActive)}
                  >
                    <Sparkles className="h-4 w-4" />
                    Why ReLoop
                  </a>
                )}

                <a
                  href="/#how-it-works"
                  onClick={handleHowItWorksClick}
                  className={linkStyle(isHowItWorksActive)}
                >
                  <HelpCircle className="h-4 w-4" />
                  How It Works
                </a>

                {isAuthenticated && isAdmin && (
                  <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                    <ShieldCheck className="h-4 w-4" />
                    Admin Panel
                  </NavLink>
                )}
              </>
            )}

            <div className="my-2 border-t border-line" />

            {isAuthenticated ? (
              <>
                <NavLink
  to="/profile"
  className={navLinkClass}
  onClick={() => setMobileOpen(false)}
                >
                  <User className="h-4 w-4" />
                  {user?.name} ({user?.role})
                </NavLink>
                <button
  type="button"
  onClick={handleLogout}
  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-500/10"
                >
                  <LogOut className="h-4 w-4" />
  Log out
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
  to="/login"
  className="btn-secondary w-full py-2"
  onClick={() => setMobileOpen(false)}
                >
  Login
                </Link>
                <Link
  to="/register"
  className="btn-primary w-full py-2"
  onClick={() => setMobileOpen(false)}
                >
  Signup
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
