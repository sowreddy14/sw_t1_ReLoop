import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import client, { getApiErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ListingTypeBadge, StatusBadge } from '../components/Badges.jsx';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal.jsx';
import ItemCard from '../components/ItemCard.jsx';
import { TagIcon } from '../components/Icons.jsx';
import { formatDate, formatPrice } from '../utils/constants.js';

export default function ItemDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [item, setItem] = useState(null);
  const [relatedItems, setRelatedItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const [message, setMessage] = useState('');
  const [requesting, setRequesting] = useState(false);
  const [requestStatus, setRequestStatus] = useState('');
  const [requestError, setRequestError] = useState('');

  const [deleteDialog, setDeleteDialog] = useState({ open: false, asAdmin: false });
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setImgFailed(false);
    setRelatedItems([]);
    setRequestStatus('');
    setRequestError('');

    client
      .get(`/items/${id}`)
      .then((res) => {
        if (!active) return;
        const loaded = res.data?.item || null;
        setItem(loaded);
        if (loaded?.category) {
          client
            .get('/items', { params: { category: loaded.category, status: 'AVAILABLE' } })
            .then((relRes) => {
              if (!active) return;
              const matches = (relRes.data?.items || [])
                .filter((candidate) => String(candidate.id) !== String(loaded.id))
                .slice(0, 3);
              setRelatedItems(matches);
            })
            .catch(() => {
              // Related listings are optional; ignore errors cleanly
            });
        }
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Listing not found.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    setRequestStatus('');
    setRequestError('');
    setRequesting(true);
    try {
      await client.post('/requests', {
        itemId: Number(id),
        message: message.trim(),
      });
      setMessage('');
      setRequestStatus(
        'Request sent! The owner will review it and reserve the item if accepted.'
      );
    } catch (err) {
      setRequestError(getApiErrorMessage(err, 'Unable to submit request.'));
    } finally {
      setRequesting(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setError('');
    try {
      if (deleteDialog.asAdmin) {
        await client.delete(`/admin/items/${id}`);
        navigate('/admin', { replace: true });
      } else {
        await client.delete(`/items/${id}`);
        navigate('/my-listings', { replace: true });
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to delete listing.'));
      setDeleting(false);
      setDeleteDialog({ open: false, asAdmin: false });
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-slate-600" role="status">
        Loading listing details...
      </div>
    );
  }

  if (error && !item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
          <h1 className="text-lg font-bold">Could not load listing</h1>
          <p className="mt-1 text-sm">{error}</p>
          <Link
            to="/marketplace"
            className="mt-4 inline-flex rounded-xl bg-white px-4 py-2 text-sm font-semibold text-forest-900 ring-1 ring-inset ring-slate-300"
          >
            &larr; Back to Marketplace
          </Link>
        </div>
      </div>
    );
  }

  const isOwner = Boolean(user && item && user.id === item.owner_id);
  const isAdmin = Boolean(user && user.role === 'ADMIN');
  const showImage = Boolean(item.image_url) && !imgFailed;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <Link to="/marketplace" className="font-semibold hover:text-forest-800">
          Marketplace
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          to={`/marketplace?category=${encodeURIComponent(item.category)}`}
          className="font-semibold hover:text-forest-800"
        >
          {item.category}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate font-medium text-ink">{item.name}</span>
      </nav>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {error}
        </div>
      )}

      <div className="mt-5 grid gap-8 lg:grid-cols-12">
        {/* Image & description */}
        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card">
            {showImage ? (
              <img
                src={item.image_url}
                alt={item.name}
                onError={() => setImgFailed(true)}
                className="max-h-[420px] w-full object-cover"
              />
            ) : (
              <div className="flex h-72 w-full flex-col items-center justify-center bg-gradient-to-br from-forest-50 to-slate-100 text-forest-800/70">
                <TagIcon className="h-10 w-10" />
                <span className="mt-2 text-sm font-medium">{item.category}</span>
              </div>
            )}

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <ListingTypeBadge type={item.listing_type} />
                <StatusBadge status={item.status} />
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                  {item.category}
                </span>
                {item.college && (
                  <span className="rounded-full bg-forest-50 px-2.5 py-0.5 text-[11px] font-semibold text-forest-800 ring-1 ring-inset ring-forest-200">
                    {item.college}
                  </span>
                )}
              </div>

              <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-forest-950">
                {item.name}
              </h1>
              <p className="mt-2 text-2xl font-bold text-forest-900">
                {formatPrice(item.listing_type, item.price)}
              </p>

              <div className="mt-6 border-t border-slate-100 pt-5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Description
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {item.description}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Metadata & actions */}
        <aside className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Listing Details
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
                <dt className="text-slate-500">Condition</dt>
                <dd className="font-semibold text-ink">{item.condition}</dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
                <dt className="text-slate-500">Pickup location</dt>
                <dd className="text-right font-semibold text-ink">{item.pickup_location}</dd>
              </div>
              {item.college && (
                <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
                  <dt className="text-slate-500">College</dt>
                  <dd className="text-right font-semibold text-forest-800">{item.college}</dd>
                </div>
              )}
              <div className="flex justify-between gap-4 border-b border-slate-100 pb-2.5">
                <dt className="text-slate-500">Posted by</dt>
                <dd className="text-right font-semibold text-ink">{item.owner_name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Listed on</dt>
                <dd className="font-semibold text-ink">{formatDate(item.created_at)}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            {isOwner ? (
              <div>
                <h2 className="text-base font-bold text-forest-950">Manage your listing</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Update item details or remove this listing from the marketplace.
                </p>
                <div className="mt-4 flex flex-col gap-2.5">
                  <Link
                    to={`/items/${item.id}/edit`}
                    className="rounded-xl bg-forest-900 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-forest-800"
                  >
                    Edit listing
                  </Link>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => setDeleteDialog({ open: true, asAdmin: false })}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                  >
                    Delete listing
                  </button>
                </div>
              </div>
            ) : !isAuthenticated ? (
              <div>
                <h2 className="text-base font-bold text-forest-950">Interested in this item?</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Sign in with your student account to send a pickup request.
                </p>
                <div className="mt-4 flex flex-col gap-2.5">
                  <Link
                    to="/login"
                    className="rounded-xl bg-forest-900 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-forest-800"
                  >
                    Sign in to request
                  </Link>
                  <Link
                    to="/register"
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Create account
                  </Link>
                </div>
              </div>
            ) : item.status !== 'AVAILABLE' ? (
              <div>
                <h2 className="text-base font-bold text-forest-950">No longer available</h2>
                <p className="mt-1 text-sm text-slate-600">
                  This item is currently marked <strong className="text-ink">{item.status}</strong>{' '}
                  and cannot accept new requests.
                </p>
              </div>
            ) : (
              <div>
                <h2 className="text-base font-bold text-forest-950">Request this item</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Add a short note for {item.owner_name} (e.g., preferred pickup time).
                </p>

                {requestStatus && (
                  <div
                    role="status"
                    className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
                  >
                    {requestStatus}{' '}
                    <Link to="/dashboard" className="font-semibold underline">
                      Track in Dashboard
                    </Link>
                  </div>
                )}

                {requestError && (
                  <div
                    role="alert"
                    className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
                  >
                    {requestError}
                  </div>
                )}

                <form onSubmit={handleRequestSubmit} className="mt-4 space-y-3">
                  <div>
                    <label htmlFor="request-message" className="block text-xs font-semibold text-ink">
                      Message (optional)
                    </label>
                    <textarea
                      id="request-message"
                      rows={3}
                      maxLength={500}
                      placeholder="Hi! I can pick this up after 5 PM today."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-slate-400"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={requesting}
                    className="w-full rounded-xl bg-forest-900 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-forest-800 disabled:opacity-60"
                  >
                    {requesting ? 'Sending request...' : 'Send request'}
                  </button>
                </form>
              </div>
            )}

            {isAdmin && !isOwner && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Admin Moderation
                </p>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteDialog({ open: true, asAdmin: true })}
                  className="mt-2 w-full rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                >
                  Remove listing as Admin
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Related listings */}
      {relatedItems.length > 0 && (
        <section className="mt-14 border-t border-slate-200 pt-10">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-forest-700">
                More in {item.category}
              </p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-forest-950">
                Related listings
              </h2>
            </div>
            <Link
              to={`/marketplace?category=${encodeURIComponent(item.category)}`}
              className="text-xs font-semibold text-forest-800 hover:underline"
            >
              View all &rarr;
            </Link>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {relatedItems.map((rel) => (
              <ItemCard key={rel.id} item={rel} />
            ))}
          </div>
        </section>
      )}

      <ConfirmDeleteModal
        item={deleteDialog.open ? item : null}
        busy={deleting}
        onCancel={() => {
          if (!deleting) setDeleteDialog({ open: false, asAdmin: false });
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
