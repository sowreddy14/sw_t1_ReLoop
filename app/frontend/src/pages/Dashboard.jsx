import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import client, { getApiErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import {
  ChatIcon,
  CheckCircleIcon,
  LayersIcon,
  LockIcon,
  SearchIcon,
  ServerIcon,
} from '../components/Icons.jsx';

const UPCOMING_MODULES = [
  {
    title: 'Marketplace & Discovery',
    requirement: 'F3',
    description: 'Search and filter available DONATE and SELL listings across hostel blocks.',
    icon: SearchIcon,
  },
  {
    title: 'My Listings & Requests',
    requirement: 'F4 / F5',
    description: 'Post items with Multer image uploads and manage incoming requests.',
    icon: LayersIcon,
  },
  {
    title: 'Atomic Reservations',
    requirement: 'F6',
    description: 'Row-locked PostgreSQL transactions preventing conflicting claims.',
    icon: LockIcon,
  },
  {
    title: 'Private Chat & Completion',
    requirement: 'F7 / F8',
    description: 'Participant-only messaging and two-party COMPLETED handover confirmation.',
    icon: ChatIcon,
  },
];

export default function Dashboard() {
  const { user, updateProfile, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [health, setHealth] = useState({ state: 'checking', label: 'Checking API...' });

  useEffect(() => {
    setName(user?.name || '');
    setEmail(user?.email || '');
  }, [user]);

  useEffect(() => {
    let active = true;
    client
      .get('/health')
      .then((res) => {
        if (active && res.data?.status === 'ok') {
          setHealth({ state: 'ok', label: 'API & DB connected' });
        }
      })
      .catch(() => {
        if (active) {
          setHealth({ state: 'offline', label: 'API unreachable' });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setStatusMessage('');
    setErrorMessage('');

    if (name.trim().length < 2) {
      setErrorMessage('Name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      await updateProfile({ name: name.trim(), email: email.trim() });
      setStatusMessage('Profile updated successfully.');
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err, 'Unable to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const joinedDate = user?.created_at
    ? new Date(user.created_at).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'Recently joined';

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 rounded-3xl bg-forest-950 p-6 text-white shadow-soft sm:flex-row sm:items-center sm:p-8">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-200">
            <CheckCircleIcon className="h-3.5 w-3.5" />
            {user?.role || 'STUDENT'} Account
          </div>
          <h1 className="mt-3 font-display text-3xl font-semibold text-white">
            Welcome, {user?.name || 'Student'}
          </h1>
          <p className="mt-1 text-sm text-emerald-100/80">
            {user?.email} &middot; Member since {joinedDate}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="status"
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              health.state === 'ok'
                ? 'border-emerald-400/30 bg-emerald-400/15 text-emerald-200'
                : health.state === 'offline'
                  ? 'border-amber-300/30 bg-amber-300/15 text-amber-100'
                  : 'border-white/15 bg-white/10 text-emerald-100'
            }`}
          >
            <ServerIcon className="h-4 w-4" />
            {health.label}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
          >
            Sign out
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        {/* Profile editor wired to PUT /api/auth/profile */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card lg:col-span-5">
          <h2 className="text-lg font-bold text-forest-950">Profile Settings</h2>
          <p className="mt-1 text-sm text-slate-600">
            Updates are saved via <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">PUT /api/auth/profile</code>.
          </p>

          {statusMessage && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800"
            >
              {statusMessage}
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-800"
            >
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <div>
              <label htmlFor="profile-name" className="block text-sm font-semibold text-ink">
                Full name
              </label>
              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-ink"
              />
            </div>

            <div>
              <label htmlFor="profile-email" className="block text-sm font-semibold text-ink">
                Email address
              </label>
              <input
                id="profile-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-ink"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-forest-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-forest-800 disabled:opacity-60"
            >
              {saving ? 'Saving changes...' : 'Save profile'}
            </button>
          </form>
        </section>

        {/* Upcoming modules */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-forest-950">Campus Modules</h2>
              <p className="mt-1 text-sm text-slate-600">
                Authentication (F1) and Profile (F2) are active on this branch.
              </p>
            </div>
            <span className="rounded-full bg-forest-50 px-3 py-1 text-xs font-semibold text-forest-800 ring-1 ring-inset ring-forest-200">
              Sprint 1
            </span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {UPCOMING_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.title}
                  className="rounded-xl border border-slate-200/80 bg-canvas p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white text-forest-800 ring-1 ring-inset ring-slate-200">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="rounded bg-slate-200/70 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      {mod.requirement}
                    </span>
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-ink">{mod.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{mod.description}</p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
