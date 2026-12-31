import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  GraduationCap,
  Calendar,
  User,
  Package,
  Edit3,
  Trash2,
  MessageSquare,
  Send,
  CheckCircle2,
  Clock,
  XCircle,
  Info,
} from 'lucide-react';
import { itemsAPI, requestsAPI } from '../services/endpoints';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { resolveImageUrl } from '../utils/constants';
import { formatDate, formatPrice, getErrorMessage } from '../utils/format';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import { ErrorBanner, LoadingSpinner } from '../components/Feedback';

export default function ItemDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin } = useAuth();
  const toast = useToast();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [requestNote, setRequestNote] = useState('');
  const [requesting, setRequesting] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchItem = useCallback(async () => {
  setLoading(true);
  setError('');
  try {
  const res = await itemsAPI.getById(id);
  setItem(res.data?.item || null);
    } catch (err) {
  setError(getErrorMessage(err,'Could not load this listing.'));
    } finally {
  setLoading(false);
    }
  }, [id]);

  useEffect(() => {
  fetchItem();
  }, [fetchItem]);

  const isOwner = Boolean(user && item && user.id === item.owner_id);
  const myRequest = item?.my_request || null;
  const imageSrc = resolveImageUrl(item?.image_url);

  const handleRequestSubmit = async (e) => {
  e.preventDefault();
  if (!isAuthenticated) {
  navigate('/login', { state: { from: `/items/${id}` } });
  return;
    }

  setRequesting(true);
  try {
  await requestsAPI.create({
  item_id: item.id,
  message: requestNote.trim(),
      });
  toast.success('Request sent! The owner will review it shortly.');
  setRequestNote('');
  await fetchItem();
    } catch (err) {
  toast.error(getErrorMessage(err,'Could not submit your request.'));
    } finally {
  setRequesting(false);
    }
  };

  const handleDelete = async () => {
  setDeleting(true);
  try {
  await itemsAPI.remove(item.id);
  toast.success('Listing deleted.');
  navigate('/dashboard');
    } catch (err) {
  toast.error(getErrorMessage(err,'Could not delete this listing.'));
  setDeleteModalOpen(false);
    } finally {
  setDeleting(false);
    }
  };

  if (loading) {
  return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <LoadingSpinner label="Loading item details..." />
      </div>
    );
  }

  if (error || !item) {
  return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <Link
  to="/marketplace"
  className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary-text"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Marketplace
        </Link>
        <ErrorBanner message={error || 'Item not found.'} onRetry={fetchItem} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <Link
  to="/marketplace"
  className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-primary-text"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Marketplace
      </Link>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Image & Description */}
        <div className="flex flex-col gap-4 lg:col-span-7">
          <div className="card overflow-hidden bg-surface">
            {imageSrc ? (
              <div className="flex h-[280px] w-full items-center justify-center bg-surface p-3 sm:h-[320px] lg:h-[340px]">
                <img
  src={imageSrc}
  alt={item.title}
  className="h-full w-full rounded-xl object-contain"
  />
              </div>
            ) : (
              <div className="flex h-[280px] w-full flex-col items-center justify-center text-muted/60 sm:h-[320px] lg:h-[340px]">
                <Package className="h-16 w-16 stroke-[1.3]" />
                <p className="mt-2 text-sm font-medium">No photo uploaded</p>
              </div>
            )}
          </div>

          {/* Description */}
          <div className="card p-5">
            <h2 className="text-base font-bold text-ink">Description</h2>
            <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted">
              {item.description}
            </p>
          </div>
        </div>

        {/* Right: Details & Actions */}
        <div className="space-y-4 lg:col-span-5">
          <div className="card p-6">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge value={item.listing_type} />
              <StatusBadge value={item.status} />
              <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-ink/80">
                {item.category}
              </span>
            </div>

            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-ink">
              {item.title}
            </h1>

            <div className="mt-3 flex items-baseline gap-2">
              <span
  className={`text-3xl font-extrabold ${
  item.listing_type === 'DONATE'
                    ? 'text-emerald-600'
                    : 'text-ink'
                }`}
              >
                {formatPrice(item.listing_type, item.price)}
              </span>
              {item.listing_type === 'SELL' && (
                <span className="text-xs font-medium text-muted">
  (Offline payment at pickup)
                </span>
              )}
            </div>

            <dl className="mt-6 space-y-3 border-t border-line pt-5 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted">Condition</dt>
                <dd className="font-semibold text-ink">{item.condition}</dd>
              </div>
              {item.college_name && (
                <div className="flex items-center justify-between gap-4">
                  <dt className="inline-flex items-center gap-1.5 text-muted">
                    <GraduationCap className="h-4 w-4 text-primary-text" /> College
                  </dt>
                  <dd className="text-right font-semibold text-ink">{item.college_name}</dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-4">
                <dt className="inline-flex items-center gap-1.5 text-muted">
                  <User className="h-4 w-4 text-primary-text" /> Listed by
                </dt>
                <dd className="font-semibold text-ink">{item.owner_name}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="inline-flex items-center gap-1.5 text-muted">
                  <Calendar className="h-4 w-4 text-primary-text" /> Posted on
                </dt>
                <dd className="font-medium text-ink/80">{formatDate(item.created_at)}</dd>
              </div>
            </dl>
          </div>

          {/* Action Card */}
          <div className="card p-6">
            {isOwner ? (
              <div className="space-y-4">
                <div className="flex items-start gap-2.5 rounded-xl bg-primary-soft/60 p-3.5 text-sm text-ink">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary-text" />
                  <p>
  This is your listing. Manage incoming requests and handovers from your{' '}
                    <Link to="/dashboard?tab=incoming" className="font-bold text-primary-text underline">
  Student Dashboard
                    </Link>
                    .
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  {item.status !== 'COMPLETED' && (
                    <Link to={`/items/${item.id}/edit`} className="btn-secondary flex-1">
                      <Edit3 className="h-4 w-4" />
  Edit Listing
                    </Link>
                  )}
                  {item.status === 'AVAILABLE' && (
                    <button
  type="button"
  onClick={() => setDeleteModalOpen(true)}
  className="btn-danger flex-1"
                    >
                      <Trash2 className="h-4 w-4" />
  Delete
                    </button>
                  )}
                </div>
              </div>
            ) : isAdmin ? (
              <div className="space-y-3">
                <p className="text-sm text-muted">
  Signed in as Admin. You can moderate this listing from the{''}
                  <Link to="/admin" className="font-semibold text-primary-text underline">
  Admin Panel
                  </Link>
                  .
                </p>
              </div>
            ) : myRequest?.status === 'ACCEPTED' ? (
              <div className="space-y-3">
                <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"/>
                  <div>
                    <p className="font-bold">Your request was accepted!</p>
                    <p className="mt-0.5 text-xs opacity-90">
  Coordinate pickup in private chat and confirm receipt once handed over.
                    </p>
                  </div>
                </div>
                {myRequest.conversation_id && (
                  <Link
  to={`/messages/${myRequest.conversation_id}`}
  className="btn-primary w-full"
                  >
                    <MessageSquare className="h-4 w-4" />
  Open Private Chat
                  </Link>
                )}
                <Link to="/dashboard?tab=exchanges" className="btn-secondary w-full">
  View Exchange Status
                </Link>
              </div>
            ) : myRequest?.status === 'PENDING' ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-primary-text" />
                <div>
                  <p className="font-bold">Request pending review</p>
                  <p className="mt-0.5 text-xs opacity-90">
  You already submitted a request for this item. Track updates in{''}
                    <Link to="/dashboard?tab=my-requests" className="font-bold underline">
  My Requests
                    </Link>
                    .
                  </p>
                </div>
              </div>
            ) : item.status !== 'AVAILABLE' ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <p className="font-bold">
                  {item.status === 'RESERVED' ? 'Item Reserved' : 'Exchange Completed'}
                </p>
                <p className="mt-0.5 text-xs opacity-90">
  This item is no longer accepting new requests. Browse the marketplace for similar
  listings.
                </p>
              </div>
            ) : (
              <form onSubmit={handleRequestSubmit} className="space-y-4">
                {myRequest?.status === 'REJECTED' && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600"/>
                    <span>Your previous request was declined. You can send a new request if still interested.</span>
                  </div>
                )}

                <div>
                  <h2 className="text-base font-bold text-ink">Request this item</h2>
                  <p className="mt-0.5 text-xs text-muted">
  Add a quick note (e.g., when you can pick it up). Private chat unlocks once the
  owner accepts.
                  </p>
                </div>

                <textarea
  rows={3}
  value={requestNote}
  onChange={(e) => setRequestNote(e.target.value)}
  placeholder="Hi! I'd love to pick this up today around 6 PM at the hostel lobby..."
  className="input-field resize-none"
  maxLength={500}
  />

                <button type="submit" disabled={requesting} className="btn-primary w-full py-3">
                  <Send className="h-4 w-4" />
                  {requesting
                    ? 'Sending request...'
                    : isAuthenticated
                      ? 'Send Request'
                      : 'Log in to Request'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
  open={deleteModalOpen}
  title="Delete listing? "
  message={`Are you sure you want to permanently delete"${item.title}" ? This action cannot be undone.`}
  confirmLabel="Delete Listing"
  loading={deleting}
  onConfirm={handleDelete}
  onCancel={() => setDeleteModalOpen(false)}
  />
    </div>
  );
}
