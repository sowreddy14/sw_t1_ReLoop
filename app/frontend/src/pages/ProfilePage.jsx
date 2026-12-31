import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { User, Mail, Calendar, Package, Send, Handshake, Save } from 'lucide-react';
import { exchangesAPI, itemsAPI, requestsAPI, usersAPI } from '../services/endpoints';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatPrice, getErrorMessage } from '../utils/format';
import StatusBadge from '../components/StatusBadge';
import { LoadingSpinner } from '../components/Feedback';

export default function ProfilePage() {
  const { user, isAdmin, updateUser } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || ''});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [loadingActivity, setLoadingActivity] = useState(!isAdmin);
  const [listings, setListings] = useState([]);
  const [requests, setRequests] = useState([]);
  const [exchanges, setExchanges] = useState([]);

  useEffect(() => {
  setForm({ name: user?.name || '', email: user?.email || ''});
  }, [user]);

  useEffect(() => {
  if (isAdmin) return;
  let active = true;
  Promise.all([itemsAPI.myListings(), requestsAPI.myRequests(), exchangesAPI.myExchanges()])
      .then(([lRes, rRes, eRes]) => {
  if (!active) return;
  setListings(lRes.data?.items || []);
  setRequests(rRes.data?.requests || []);
  setExchanges(eRes.data?.exchanges || []);
      })
      .catch(() => {})
      .finally(() => {
  if (active) setLoadingActivity(false);
      });
  return () => {
  active = false;
    };
  }, [isAdmin]);

  const handleChange = (e) => {
  const { name, value } = e.target;
  setForm((prev) => ({ ...prev, [name]: value }));
  setErrors((prev) => ({ ...prev, [name]: ''}));
  };

  const handleSave = async (e) => {
  e.preventDefault();
  const nextErrors = {};
  if (form.name.trim().length < 2) {
  nextErrors.name ='Name must be at least 2 characters.';
    }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
  nextErrors.email ='Please enter a valid email address.';
    }
  setErrors(nextErrors);
  if (Object.keys(nextErrors).length > 0) return;

  setSaving(true);
  try {
  const res = await usersAPI.updateMe({
  name: form.name.trim(),
  email: form.email.trim().toLowerCase(),
      });
  updateUser(res.data.user);
  toast.success('Profile updated successfully.');
    } catch (err) {
  toast.error(getErrorMessage(err,'Failed to update profile.'));
    } finally {
  setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Profile Card & Edit Form */}
        <div className="lg:col-span-5">
          <div className="card p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-xl font-extrabold text-white">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-xl font-extrabold text-ink">{user?.name}</h1>
                <p className="truncate text-sm text-muted">{user?.email}</p>
                <div className="mt-1">
                  <StatusBadge value={user?.role} />
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2 rounded-xl bg-surface px-3.5 py-2.5 text-xs text-muted">
              <Calendar className="h-4 w-4 text-primary-text" />
  Member since {formatDate(user?.created_at)}
            </div>

            <form onSubmit={handleSave} className="mt-6 space-y-4 border-t border-line pt-6">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted">
  Edit Profile
              </h2>

              <div>
                <label htmlFor="profile-name" className="label-text">
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5" /> Full Name
                  </span>
                </label>
                <input
  id="profile-name"
  name="name"
  type="text"
  value={form.name}
  onChange={handleChange}
  className="input-field"
  />
                {errors.name && (
                  <p className="mt-1 text-xs font-medium text-red-600">{errors.name}</p>
                )}
              </div>

              <div>
                <label htmlFor="profile-email" className="label-text">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" /> Email Address
                  </span>
                </label>
                <input
  id="profile-email"
  name="email"
  type="email"
  value={form.email}
  onChange={handleChange}
  className="input-field"
  />
                {errors.email && (
                  <p className="mt-1 text-xs font-medium text-red-600">{errors.email}</p>
                )}
              </div>

              <button type="submit" disabled={saving} className="btn-primary w-full">
                <Save className="h-4 w-4" />
                {saving ? 'Saving changes...' : 'Save Profile'}
              </button>
            </form>
          </div>
        </div>

        {/* Activity Summary */}
        <div className="space-y-6 lg:col-span-7">
          {isAdmin ? (
            <div className="card p-6">
              <h2 className="text-lg font-bold text-ink">Administrator Account</h2>
              <p className="mt-1 text-sm text-muted">
  Manage users and moderate campus listings from the Admin Dashboard.
              </p>
              <Link to="/admin" className="btn-primary mt-4">
  Go to Admin Panel
              </Link>
            </div>
          ) : loadingActivity ? (
            <LoadingSpinner label="Loading your activity..." />
          ) : (
            <>
              <div className="grid grid-cols-3 gap-4">
                <div className="card p-4 text-center">
                  <Package className="mx-auto h-5 w-5 text-primary-text" />
                  <p className="mt-1 text-2xl font-extrabold text-ink">{listings.length}</p>
                  <p className="text-xs font-medium text-muted">Listings</p>
                </div>
                <div className="card p-4 text-center">
                  <Send className="mx-auto h-5 w-5 text-primary-text" />
                  <p className="mt-1 text-2xl font-extrabold text-ink">{requests.length}</p>
                  <p className="text-xs font-medium text-muted">Requests</p>
                </div>
                <div className="card p-4 text-center">
                  <Handshake className="mx-auto h-5 w-5 text-primary-text" />
                  <p className="mt-1 text-2xl font-extrabold text-ink">{exchanges.length}</p>
                  <p className="text-xs font-medium text-muted">Exchanges</p>
                </div>
              </div>

              {/* Personal Listings */}
              <div className="card p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-ink">My Listings</h2>
                  <Link
  to="/dashboard?tab=listings"
  className="text-xs font-semibold text-primary-text hover:underline"
                  >
  Manage all
                  </Link>
                </div>
                {listings.length === 0 ? (
                  <p className="mt-3 text-sm text-muted">No items listed yet.</p>
                ) : (
                  <ul className="mt-3 divide-y divide-line">
                    {listings.slice(0, 4).map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                        <Link
  to={`/items/${item.id}`}
  className="truncate text-sm font-semibold text-ink hover:text-primary-text"
                        >
                          {item.title}
                        </Link>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-xs font-semibold text-muted">
                            {formatPrice(item.listing_type, item.price)}
                          </span>
                          <StatusBadge value={item.status} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Recent Requests & Exchanges */}
              <div className="card p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-ink">Recent Exchanges</h2>
                  <Link
  to="/dashboard?tab=exchanges"
  className="text-xs font-semibold text-primary-text hover:underline"
                  >
  View all
                  </Link>
                </div>
                {exchanges.length === 0 ? (
                  <p className="mt-3 text-sm text-muted">No exchanges completed yet.</p>
                ) : (
                  <ul className="mt-3 divide-y divide-line">
                    {exchanges.slice(0, 4).map((ex) => (
                      <li key={ex.id} className="flex items-center justify-between gap-3 py-3">
                        <span className="truncate text-sm font-semibold text-ink">
                          {ex.item_title}
                        </span>
                        <StatusBadge value={ex.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
