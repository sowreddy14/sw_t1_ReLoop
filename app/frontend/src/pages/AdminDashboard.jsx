import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import client, { getApiErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ListingTypeBadge, StatusBadge } from '../components/Badges.jsx';
import { ShieldIcon } from '../components/Icons.jsx';
import { formatDate, formatPrice } from '../utils/constants.js';

export default function AdminDashboard() {
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState('items');
  const [stats, setStats] = useState({ totalUsers: 0, totalItems: 0, completedExchanges: 0 });
  const [users, setUsers] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [banner, setBanner] = useState({ type: '', text: '' });

  const loadAdminData = useCallback(async () => {
    if (user?.role !== 'ADMIN') {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [statsRes, usersRes, itemsRes] = await Promise.all([
        client.get('/admin/stats'),
        client.get('/admin/users'),
        client.get('/admin/items'),
      ]);
      setStats(statsRes.data?.stats || { totalUsers: 0, totalItems: 0, completedExchanges: 0 });
      setUsers(usersRes.data?.users || []);
      setItems(itemsRes.data?.items || []);
    } catch (err) {
      setBanner({
        type: 'error',
        text: getApiErrorMessage(err, 'Unable to load admin dashboard.'),
      });
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  if (user?.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div
          role="alert"
          className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900"
        >
          <h1 className="text-lg font-bold">Admin access required</h1>
          <p className="mt-1 text-sm">
            This dashboard is restricted to accounts with the <strong>ADMIN</strong> role.
          </p>
          <Link
            to="/dashboard"
            className="mt-4 inline-flex rounded-xl bg-forest-900 px-4 py-2 text-sm font-semibold text-white hover:bg-forest-800"
          >
            Back to Student Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const handleRemoveItem = async (item) => {
    setBanner({ type: '', text: '' });
    setBusyId(item.id);
    try {
      await client.delete(`/admin/items/${item.id}`);
      setBanner({ type: 'status', text: `Removed listing "${item.name}".` });
      await loadAdminData();
    } catch (err) {
      setBanner({ type: 'error', text: getApiErrorMessage(err, 'Failed to remove listing.') });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-3xl bg-forest-950 p-6 text-white shadow-soft sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-200">
          <ShieldIcon className="h-3.5 w-3.5" />
          Administrator Panel (F9)
        </div>
        <h1 className="mt-3 font-display text-3xl font-semibold text-white">
          Platform Oversight
        </h1>
        <p className="mt-1 text-sm text-emerald-100/80">
          Monitor community usage, inspect registered accounts, and remove invalid listings.
        </p>
      </div>

      {/* KPI stats */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Users
          </p>
          <p className="mt-2 text-3xl font-bold text-forest-950">
            {loading ? '—' : stats.totalUsers}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Listings
          </p>
          <p className="mt-2 text-3xl font-bold text-forest-950">
            {loading ? '—' : stats.totalItems}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Completed Exchanges
          </p>
          <p className="mt-2 text-3xl font-bold text-forest-950">
            {loading ? '—' : stats.completedExchanges}
          </p>
        </div>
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

      <div role="tablist" aria-label="Admin sections" className="mt-6 flex gap-2">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'items'}
          onClick={() => setActiveTab('items')}
          className={`rounded-xl px-4 py-2 text-sm font-semibold ${
            activeTab === 'items'
              ? 'bg-forest-900 text-white'
              : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-forest-50'
          }`}
        >
          Listings ({items.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'users'}
          onClick={() => setActiveTab('users')}
          className={`rounded-xl px-4 py-2 text-sm font-semibold ${
            activeTab === 'users'
              ? 'bg-forest-900 text-white'
              : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-forest-50'
          }`}
        >
          Users ({users.length})
        </button>
      </div>

      <section className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        {loading ? (
          <p className="p-10 text-center text-sm text-slate-500" role="status">
            Loading admin data...
          </p>
        ) : activeTab === 'items' ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Item</th>
                  <th className="px-5 py-3.5">Owner</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Price</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                      No listings found.
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={item.id} className="hover:bg-canvas/70">
                      <td className="px-5 py-3.5">
                        <Link
                          to={`/items/${item.id}`}
                          className="font-semibold text-ink hover:text-forest-800"
                        >
                          {item.name}
                        </Link>
                        <p className="text-xs text-slate-500">{item.category}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        <p className="font-medium text-ink">{item.owner_name}</p>
                        <p>{item.owner_email}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <ListingTypeBadge type={item.listing_type} />
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-forest-950">
                        {formatPrice(item.listing_type, item.price)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => handleRemoveItem(item)}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                        >
                          {busyId === item.id ? 'Removing...' : 'Remove'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Name</th>
                  <th className="px-5 py-3.5">Email</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-slate-500">
                      No users found.
                    </td>
                  </tr>
                ) : (
                  users.map((account) => (
                    <tr key={account.id} className="hover:bg-canvas/70">
                      <td className="px-5 py-3.5 font-semibold text-ink">{account.name}</td>
                      <td className="px-5 py-3.5 text-slate-600">{account.email}</td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={account.role} />
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {formatDate(account.created_at)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
