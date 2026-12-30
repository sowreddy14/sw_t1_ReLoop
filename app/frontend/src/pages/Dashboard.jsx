import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import client, { getApiErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ListingTypeBadge, StatusBadge } from '../components/Badges.jsx';
import { CheckCircleIcon, ServerIcon, TagIcon } from '../components/Icons.jsx';
import { formatDate, formatPrice } from '../utils/constants.js';

const TABS = [
  { id: 'listings', label: 'My Listings' },
  { id: 'incoming', label: 'Incoming Requests' },
  { id: 'requests', label: 'My Requests' },
  { id: 'exchanges', label: 'My Exchanges' },
  { id: 'profile', label: 'Profile' },
];

export default function Dashboard() {
  const { user, updateProfile, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('listings');
  const [data, setData] = useState({
    myListings: [],
    incomingRequests: [],
    myRequests: [],
    myExchanges: [],
  });
  const [loading, setLoading] = useState(true);
  const [actionBusyId, setActionBusyId] = useState(null);
  const [banner, setBanner] = useState({ type: '', text: '' });
  const [health, setHealth] = useState({ state: 'checking', label: 'Checking API...' });

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setName(user?.name || '');
    setEmail(user?.email || '');
  }, [user]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await client.get('/dashboard');
      setData({
        myListings: res.data?.myListings || [],
        incomingRequests: res.data?.incomingRequests || [],
        myRequests: res.data?.myRequests || [],
        myExchanges: res.data?.myExchanges || [],
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: getApiErrorMessage(err, 'Unable to load dashboard data.'),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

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

  const runAction = async (busyKey, fn, successText) => {
    setBanner({ type: '', text: '' });
    setActionBusyId(busyKey);
    try {
      await fn();
      setBanner({ type: 'status', text: successText });
      await loadDashboard();
    } catch (err) {
      setBanner({ type: 'error', text: getApiErrorMessage(err) });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setBanner({ type: '', text: '' });
    if (name.trim().length < 2) {
      setBanner({ type: 'error', text: 'Name must be at least 2 characters.' });
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfile({ name: name.trim(), email: email.trim() });
      setBanner({ type: 'status', text: 'Profile updated successfully.' });
    } catch (err) {
      setBanner({ type: 'error', text: getApiErrorMessage(err, 'Unable to update profile.') });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const pendingIncomingCount = data.incomingRequests.filter((r) => r.status === 'PENDING').length;
  const activeExchangesCount = data.myExchanges.filter((e) => e.status === 'IN_PROGRESS').length;

  const summaryCards = [
    { label: 'My Listings', value: data.myListings.length, tab: 'listings' },
    { label: 'Pending Incoming', value: pendingIncomingCount, tab: 'incoming' },
    { label: 'My Requests', value: data.myRequests.length, tab: 'requests' },
    { label: 'Active Exchanges', value: activeExchangesCount, tab: 'exchanges' },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl bg-forest-950 p-6 text-white shadow-soft md:flex-row md:items-center md:p-8">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-200">
            <CheckCircleIcon className="h-3.5 w-3.5" />
            {user?.role || 'STUDENT'} Account
          </div>
          <h1 className="mt-3 font-display text-3xl font-semibold text-white">
            Welcome, {user?.name || 'Student'}
          </h1>
          <p className="mt-1 text-sm text-emerald-100/80">
            {user?.email} &middot; Member since {formatDate(user?.created_at)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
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
          <Link
            to="/items/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-forest-950 transition-colors hover:bg-emerald-300"
          >
            <TagIcon className="h-3.5 w-3.5" />
            New listing
          </Link>
          {user?.role === 'ADMIN' && (
            <Link
              to="/admin"
              className="rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
            >
              Admin panel
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-xl border border-white/25 bg-transparent px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
          >
            Sign out
          </button>
        </div>
      </div>

      {/* Summary metrics */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {summaryCards.map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => setActiveTab(card.tab)}
            className={`rounded-2xl border p-5 text-left transition-all ${
              activeTab === card.tab
                ? 'border-forest-500 bg-forest-50/60 shadow-sm'
                : 'border-slate-200 bg-white hover:border-forest-200'
            }`}
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {card.label}
            </p>
            <p className="mt-2 text-3xl font-bold text-forest-950">{loading ? '—' : card.value}</p>
          </button>
        ))}
      </div>

      {banner.text && (
        <div
          role={banner.type === 'error' ? 'alert' : 'status'}
          className={`mt-6 rounded-xl border px-4 py-3 text-sm font-medium ${
            banner.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Student dashboard sections"
        className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3"
      >
        {TABS.map((tab) => {
          const badgeCount =
            tab.id === 'incoming' && pendingIncomingCount > 0 ? pendingIncomingCount : null;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setBanner({ type: '', text: '' });
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                activeTab === tab.id
                  ? 'bg-forest-900 text-white'
                  : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-forest-50 hover:text-forest-900'
              }`}
            >
              {tab.label}
              {badgeCount !== null && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    activeTab === tab.id
                      ? 'bg-emerald-400 text-forest-950'
                      : 'bg-forest-100 text-forest-900'
                  }`}
                >
                  {badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab panel */}
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
        {loading && activeTab !== 'profile' ? (
          <p className="py-10 text-center text-sm text-slate-500" role="status">
            Loading dashboard data...
          </p>
        ) : activeTab === 'listings' ? (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-forest-950">My Listings</h2>
                <p className="text-sm text-slate-600">
                  Manage items you have donated or listed for sale.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to="/my-listings"
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Manage all &rarr;
                </Link>
                <Link
                  to="/items/new"
                  className="rounded-xl bg-forest-900 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800"
                >
                  + Add listing
                </Link>
              </div>
            </div>

            {data.myListings.length === 0 ? (
              <p className="mt-8 rounded-xl border border-dashed border-slate-200 bg-canvas p-8 text-center text-sm text-slate-600">
                You haven&apos;t posted any listings yet.
              </p>
            ) : (
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {data.myListings.map((item) => (
                  <article
                    key={item.id}
                    className="flex flex-col rounded-xl border border-slate-200 bg-canvas/60 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          to={`/items/${item.id}`}
                          className="block truncate text-base font-bold text-ink hover:text-forest-800"
                        >
                          {item.name}
                        </Link>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {item.category} &middot; {item.condition} &middot; {item.pickup_location}
                        </p>
                      </div>
                      <ListingTypeBadge type={item.listing_type} />
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-sm font-bold text-forest-950">
                        {formatPrice(item.listing_type, item.price)}
                      </span>
                      <StatusBadge status={item.status} />
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200/70 pt-3">
                      <Link
                        to={`/items/${item.id}`}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        View
                      </Link>
                      <Link
                        to={`/items/${item.id}/edit`}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        disabled={actionBusyId === `del-${item.id}`}
                        onClick={() =>
                          runAction(
                            `del-${item.id}`,
                            () => client.delete(`/items/${item.id}`),
                            `Deleted "${item.name}".`
                          )
                        }
                        className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                      >
                        {actionBusyId === `del-${item.id}` ? 'Deleting...' : 'Delete'}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        ) : activeTab === 'incoming' ? (
          <div>
            <h2 className="text-lg font-bold text-forest-950">Incoming Requests</h2>
            <p className="text-sm text-slate-600">
              Accepting a request atomically reserves the item and auto-rejects competing pending
              requests.
            </p>

            {data.incomingRequests.length === 0 ? (
              <p className="mt-8 rounded-xl border border-dashed border-slate-200 bg-canvas p-8 text-center text-sm text-slate-600">
                No incoming requests yet.
              </p>
            ) : (
              <div className="mt-5 space-y-3">
                {data.incomingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-canvas/60 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/items/${req.item_id}`}
                          className="text-sm font-bold text-ink hover:text-forest-800"
                        >
                          {req.item_name}
                        </Link>
                        <StatusBadge status={req.status} />
                        <ListingTypeBadge type={req.listing_type} />
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        From <strong className="text-ink">{req.requester_name}</strong> (
                        {req.requester_email}) &middot; {formatDate(req.created_at)}
                      </p>
                      {req.message && (
                        <p className="mt-1.5 rounded-lg bg-white px-3 py-1.5 text-xs text-slate-700 ring-1 ring-inset ring-slate-200">
                          &ldquo;{req.message}&rdquo;
                        </p>
                      )}
                    </div>

                    {req.status === 'PENDING' && (
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          disabled={actionBusyId === `acc-${req.id}`}
                          onClick={() =>
                            runAction(
                              `acc-${req.id}`,
                              () => client.post(`/requests/${req.id}/accept`),
                              `Accepted request for "${req.item_name}" and reserved the item.`
                            )
                          }
                          className="rounded-lg bg-forest-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-forest-800 disabled:opacity-60"
                        >
                          {actionBusyId === `acc-${req.id}` ? 'Accepting...' : 'Accept'}
                        </button>
                        <button
                          type="button"
                          disabled={actionBusyId === `rej-${req.id}`}
                          onClick={() =>
                            runAction(
                              `rej-${req.id}`,
                              () => client.post(`/requests/${req.id}/reject`),
                              `Rejected request from ${req.requester_name}.`
                            )
                          }
                          className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : activeTab === 'requests' ? (
          <div>
            <h2 className="text-lg font-bold text-forest-950">My Requests</h2>
            <p className="text-sm text-slate-600">
              Track items you have requested from other hostel students.
            </p>

            {data.myRequests.length === 0 ? (
              <div className="mt-8 rounded-xl border border-dashed border-slate-200 bg-canvas p-8 text-center">
                <p className="text-sm text-slate-600">You haven&apos;t requested any items yet.</p>
                <Link
                  to="/marketplace"
                  className="mt-3 inline-flex rounded-xl bg-forest-900 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800"
                >
                  Browse marketplace
                </Link>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                {data.myRequests.map((req) => (
                  <div
                    key={req.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-canvas/60 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/items/${req.item_id}`}
                          className="text-sm font-bold text-ink hover:text-forest-800"
                        >
                          {req.item_name}
                        </Link>
                        <StatusBadge status={req.status} />
                        <ListingTypeBadge type={req.listing_type} />
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        Owner: <strong className="text-ink">{req.owner_name}</strong> &middot;{' '}
                        {formatPrice(req.listing_type, req.price)} &middot; Requested{' '}
                        {formatDate(req.created_at)}
                      </p>
                      {req.message && (
                        <p className="mt-1 text-xs text-slate-500">Note: {req.message}</p>
                      )}
                    </div>
                    <Link
                      to={`/items/${req.item_id}`}
                      className="shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      View item
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : activeTab === 'exchanges' ? (
          <div>
            <h2 className="text-lg font-bold text-forest-950">My Exchanges</h2>
            <p className="text-sm text-slate-600">
              Both owner handover and requester receipt confirmation mark an exchange as COMPLETED.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Note: Private participant chat (F7) will appear here once backend{' '}
              <code className="rounded bg-slate-100 px-1 py-0.5">routes/chat.js</code> is added.
            </p>

            {data.myExchanges.length === 0 ? (
              <p className="mt-8 rounded-xl border border-dashed border-slate-200 bg-canvas p-8 text-center text-sm text-slate-600">
                No active or completed exchanges yet.
              </p>
            ) : (
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {data.myExchanges.map((ex) => {
                  const isOwner = user?.id === ex.owner_id;
                  const canHandover =
                    isOwner && !ex.owner_handed_over && ex.status !== 'COMPLETED';
                  const canConfirm =
                    !isOwner && !ex.requester_confirmed && ex.status !== 'COMPLETED';
                  return (
                    <article
                      key={ex.id}
                      className="rounded-xl border border-slate-200 bg-canvas/60 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            to={`/items/${ex.item_id}`}
                            className="text-base font-bold text-ink hover:text-forest-800"
                          >
                            {ex.item_name}
                          </Link>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {isOwner ? `Requester: ${ex.requester_name}` : `Owner: ${ex.owner_name}`}{' '}
                            &middot; Pickup: {ex.pickup_location}
                          </p>
                        </div>
                        <StatusBadge status={ex.status} />
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2 text-xs">
                        <span
                          className={`rounded-lg px-2.5 py-1 font-medium ${
                            ex.owner_handed_over
                              ? 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {ex.owner_handed_over ? '✓ Owner handed over' : '○ Awaiting handover'}
                        </span>
                        <span
                          className={`rounded-lg px-2.5 py-1 font-medium ${
                            ex.requester_confirmed
                              ? 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {ex.requester_confirmed
                            ? '✓ Receipt confirmed'
                            : '○ Awaiting receipt confirmation'}
                        </span>
                      </div>

                      {(canHandover || canConfirm) && (
                        <div className="mt-4 border-t border-slate-200/70 pt-3">
                          {canHandover && (
                            <button
                              type="button"
                              disabled={actionBusyId === `ho-${ex.id}`}
                              onClick={() =>
                                runAction(
                                  `ho-${ex.id}`,
                                  () => client.post(`/exchanges/${ex.id}/handover`),
                                  `Marked "${ex.item_name}" as handed over.`
                                )
                              }
                              className="rounded-lg bg-forest-900 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800 disabled:opacity-60"
                            >
                              {actionBusyId === `ho-${ex.id}` ? 'Updating...' : 'Mark Handed Over'}
                            </button>
                          )}
                          {canConfirm && (
                            <button
                              type="button"
                              disabled={actionBusyId === `cf-${ex.id}`}
                              onClick={() =>
                                runAction(
                                  `cf-${ex.id}`,
                                  () => client.post(`/exchanges/${ex.id}/confirm`),
                                  `Confirmed receipt for "${ex.item_name}".`
                                )
                              }
                              className="rounded-lg bg-forest-900 px-4 py-2 text-xs font-semibold text-white hover:bg-forest-800 disabled:opacity-60"
                            >
                              {actionBusyId === `cf-${ex.id}` ? 'Updating...' : 'Confirm Receipt'}
                            </button>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="max-w-lg">
            <h2 className="text-lg font-bold text-forest-950">Profile Settings</h2>
            <p className="mt-1 text-sm text-slate-600">
              Update your account name and email via{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                PUT /api/auth/profile
              </code>
              .
            </p>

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
                disabled={savingProfile}
                className="rounded-xl bg-forest-900 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-forest-800 disabled:opacity-60"
              >
                {savingProfile ? 'Saving changes...' : 'Save profile'}
              </button>
            </form>
          </div>
        )}
      </section>
    </div>
  );
}
