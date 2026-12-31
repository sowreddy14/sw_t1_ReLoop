import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Users, Package, Trash2, Search, ExternalLink } from 'lucide-react';
import { adminAPI } from '../services/endpoints';
import { useToast } from '../context/ToastContext';
import { formatDate, formatPrice, getErrorMessage } from '../utils/format';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/Feedback';

export default function AdminDashboardPage() {
  const toast = useToast();
  const [tab, setTab] = useState('items');
  const [users, setUsers] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [itemToRemove, setItemToRemove] = useState(null);
  const [removing, setRemoving] = useState(false);

  const loadData = useCallback(async () => {
  setLoading(true);
  setError('');
  try {
  const [usersRes, itemsRes] = await Promise.all([
  adminAPI.listUsers(),
  adminAPI.listItems(),
      ]);
  setUsers(usersRes.data?.users || []);
  setItems(itemsRes.data?.items || []);
    } catch (err) {
  setError(getErrorMessage(err,'Failed to load admin data.'));
    } finally {
  setLoading(false);
    }
  }, []);

  useEffect(() => {
  loadData();
  }, [loadData]);

  const handleConfirmRemove = async () => {
  if (!itemToRemove) return;
  setRemoving(true);
  try {
  await adminAPI.removeItem(itemToRemove.id);
  toast.success('Listing removed.');
  setItemToRemove(null);
  await loadData();
    } catch (err) {
  toast.error(getErrorMessage(err,'Failed to remove listing.'));
    } finally {
  setRemoving(false);
    }
  };

  const query = search.trim().toLowerCase();
  const filteredItems = items.filter(
  (item) =>
      !query ||
  item.title.toLowerCase().includes(query) ||
  item.owner_name.toLowerCase().includes(query) ||
  item.category.toLowerCase().includes(query)
  );
  const filteredUsers = users.filter(
  (u) =>
      !query ||
  u.name.toLowerCase().includes(query) ||
  u.email.toLowerCase().includes(query) ||
  u.role.toLowerCase().includes(query)
  );

  const availableCount = items.filter((i) => i.status === 'AVAILABLE').length;
  const completedCount = items.filter((i) => i.status === 'COMPLETED').length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-800">
            <ShieldCheck className="h-3.5 w-3.5" /> Admin Moderation
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink">
  Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted">
  Review registered accounts and remove inappropriate or invalid listings.
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Registered Users', value: users.length },
          { label: 'Total Listings', value: items.length },
          { label: 'Available Listings', value: availableCount },
          { label: 'Completed Exchanges', value: completedCount },
        ].map((stat) => (
          <div key={stat.label} className="card p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              {stat.label}
            </p>
            <p className="mt-1.5 text-3xl font-extrabold text-primary-text">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs & Search */}
      <div className="mt-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex gap-1 rounded-xl bg-surface p-1">
          <button
  type="button"
  onClick={() => {
  setTab('items');
  setSearch('');
            }}
  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition ${
  tab === 'items'
                ? 'bg-card text-primary-text shadow-sm'
                : 'text-muted hover:text-ink'
            }`}
          >
            <Package className="h-4 w-4" /> Listings ({items.length})
          </button>
          <button
  type="button"
  onClick={() => {
  setTab('users');
  setSearch('');
            }}
  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition ${
  tab === 'users'
                ? 'bg-card text-primary-text shadow-sm'
                : 'text-muted hover:text-ink'
            }`}
          >
            <Users className="h-4 w-4" /> Users ({users.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
  type="text"
  value={search}
  onChange={(e) => setSearch(e.target.value)}
  placeholder={tab === 'items' ? 'Filter listings...': 'Filter users...'}
  className="input-field py-2 pl-9"
  />
        </div>
      </div>

      <div className="mt-5">
        {error ? (
          <ErrorBanner message={error} onRetry={loadData} />
        ) : loading ? (
          <LoadingSpinner label="Loading admin panel..." />
        ) : tab === 'items' ? (
  filteredItems.length === 0 ? (
            <EmptyState
  icon={Package}
  title="No listings found"
  description="No item listings match your current filter."
  />
          ) : (
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-line text-sm">
                  <thead className="bg-surface text-left text-xs font-semibold uppercase tracking-wider text-muted">
                    <tr>
                      <th className="px-4 py-3.5">Item</th>
                      <th className="px-4 py-3.5">Owner</th>
                      <th className="px-4 py-3.5">Type / Price</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-4 py-3.5">Posted</th>
                      <th className="px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line bg-card">
                    {filteredItems.map((item) => (
                      <tr key={item.id} className="hover:bg-surface/50">
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-ink">{item.title}</div>
                          <div className="text-xs text-muted">{item.category}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-medium text-ink">{item.owner_name}</div>
                          <div className="text-xs text-muted">{item.owner_email}</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <StatusBadge value={item.listing_type} />
                            <span className="font-semibold text-ink">
                              {formatPrice(item.listing_type, item.price)}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge value={item.status} />
                        </td>
                        <td className="px-4 py-3.5 text-xs text-muted">
                          {formatDate(item.created_at)}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
  to={`/items/${item.id}`}
  className="rounded-lg p-2 text-muted hover:bg-surface hover:text-primary-text"
  title="View listing"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </Link>
                            <button
  type="button"
  onClick={() => setItemToRemove(item)}
  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Remove
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        ) : filteredUsers.length === 0 ? (
          <EmptyState
  icon={Users}
  title="No users found"
  description="No user accounts match your filter."
  />
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-line text-sm">
                <thead className="bg-surface text-left text-xs font-semibold uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-4 py-3.5">Name</th>
                    <th className="px-4 py-3.5">Email</th>
                    <th className="px-4 py-3.5">Role</th>
                    <th className="px-4 py-3.5">Listings</th>
                    <th className="px-4 py-3.5">Requests</th>
                    <th className="px-4 py-3.5">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line bg-card">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-surface/50">
                      <td className="px-4 py-3.5 font-semibold text-ink">{u.name}</td>
                      <td className="px-4 py-3.5 text-muted">{u.email}</td>
                      <td className="px-4 py-3.5">
                        <StatusBadge value={u.role} />
                      </td>
                      <td className="px-4 py-3.5 font-medium text-ink">{u.listings_count}</td>
                      <td className="px-4 py-3.5 font-medium text-ink">{u.requests_count}</td>
                      <td className="px-4 py-3.5 text-xs text-muted">
                        {formatDate(u.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
  open={Boolean(itemToRemove)}
  title="Remove listing? "
  message={`Remove"${itemToRemove?.title}"posted by ${itemToRemove?.owner_name}? This will permanently delete the listing and any associated requests.`}
  confirmLabel="Remove Listing"
  loading={removing}
  onConfirm={handleConfirmRemove}
  onCancel={() => setItemToRemove(null)}
  />
    </div>
  );
}
