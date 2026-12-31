import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Package,
  Inbox,
  Send,
  Handshake,
  Plus,
  Edit3,
  Trash2,
  Check,
  X,
  MessageSquare,
  CheckCircle2,
  MapPin,
  Calendar,
  User,
  Compass,
  ArrowRight,
  Clock,
  Activity,
  Sparkles,
} from 'lucide-react';
import { exchangesAPI, itemsAPI, requestsAPI } from '../services/endpoints';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { resolveImageUrl } from '../utils/constants';
import { formatDate, formatPrice, getErrorMessage } from '../utils/format';
import StatusBadge from '../components/StatusBadge';
import ItemCard from '../components/ItemCard';
import ConfirmModal from '../components/ConfirmModal';
import { EmptyState, ErrorBanner } from '../components/Feedback';

const TABS = [
  {
  key: 'listings',
  label: 'My Listings',
  description: 'Manage the items you have posted for donation or sale.',
  icon: Package,
  },
  {
  key: 'incoming',
  label: 'Incoming Requests',
  description: 'Review and respond to students requesting your items.',
  icon: Inbox,
  },
  {
  key: 'my-requests',
  label: 'My Requests',
  description: 'Track requests you have sent to other students.',
  icon: Send,
  },
  {
  key: 'exchanges',
  label: 'My Exchanges',
  description: 'Coordinate handovers and confirm completed exchanges.',
  icon: Handshake,
  },
];

function displayPrice(listingType, price) {
  if (listingType === 'DONATE'|| Number(price) === 0) return'FREE';
  return formatPrice(listingType, price);
}

function ItemThumbnail({ src, alt }) {
  return (
    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-line bg-surface sm:h-20 sm:w-20">
      {src ? (
        <img src={src} alt={alt} className="h-full w-full object-cover" loading="lazy" />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-muted/60">
          <Package className="h-6 w-6 stroke-[1.5]" />
        </div>
      )}
    </div>
  );
}

function ListingsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="card animate-pulse overflow-hidden">
          <div className="aspect-[4/3] w-full bg-surface" />
          <div className="space-y-3 p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="h-3 w-20 rounded bg-surface" />
              <div className="h-5 w-14 rounded-lg bg-surface" />
            </div>
            <div className="h-4 w-3/4 rounded bg-surface" />
            <div className="h-6 w-20 rounded-lg bg-surface" />
            <div className="flex gap-2 border-t border-line pt-4">
              <div className="h-8 flex-1 rounded-xl bg-surface" />
              <div className="h-8 flex-1 rounded-xl bg-surface" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function RowsSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      {[0, 1].map((i) => (
        <div key={i} className="card flex animate-pulse items-center gap-4 p-5">
          <div className="h-16 w-16 shrink-0 rounded-xl bg-surface sm:h-20 sm:w-20" />
          <div className="flex-1 space-y-2.5">
            <div className="flex gap-2">
              <div className="h-5 w-20 rounded-full bg-surface" />
              <div className="h-5 w-16 rounded-full bg-surface" />
            </div>
            <div className="h-4 w-1/2 rounded bg-surface" />
            <div className="h-3 w-2/3 rounded bg-surface" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = TABS.some((t) => t.key === searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'listings';
  const [activeTab, setActiveTab] = useState(initialTab);

  const [listings, setListings] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [exchanges, setExchanges] = useState([]);
  const [campusItems, setCampusItems] = useState([]);
  const [loadingCampus, setLoadingCampus] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const [confirmState, setConfirmState] = useState({
  open: false,
  title: '',
  message: '',
  confirmLabel: 'Confirm',
  variant: 'danger',
  onConfirm: null,
  });

  const loadAll = useCallback(async () => {
  setLoading(true);
  setError('');
  try {
  const [listingsRes, incomingRes, myReqRes, exchangesRes] = await Promise.all([
  itemsAPI.myListings(),
  requestsAPI.incoming(),
  requestsAPI.myRequests(),
  exchangesAPI.myExchanges(),
      ]);
  setListings(listingsRes.data?.items || []);
  setIncoming(incomingRes.data?.requests || []);
  setMyRequests(myReqRes.data?.requests || []);
  setExchanges(exchangesRes.data?.exchanges || []);
    } catch (err) {
  setError(getErrorMessage(err,'Failed to load your dashboard data.'));
    } finally {
  setLoading(false);
    }
  }, []);

  const loadCampusItems = useCallback(async () => {
  setLoadingCampus(true);
  try {
  const res = await itemsAPI.list({ limit: 8, status: 'AVAILABLE'});
  const all = res.data?.items || [];
  const others = all.filter((item) => item.owner_id !== user?.id);
  setCampusItems((others.length > 0 ? others : all).slice(0, 4));
    } catch {
  setCampusItems([]);
    } finally {
  setLoadingCampus(false);
    }
  }, [user?.id]);

  useEffect(() => {
  loadAll();
  loadCampusItems();
  }, [loadAll, loadCampusItems]);

  const switchTab = (tabKey) => {
  setActiveTab(tabKey);
  setSearchParams({ tab: tabKey });
  };

  const closeConfirm = () =>
  setConfirmState((prev) => ({ ...prev, open: false, onConfirm: null }));

  const openDeleteListingConfirm = (item) => {
  setConfirmState({
  open: true,
  title: 'Delete listing? ',
  message: `Permanently delete"${item.title}" ? This cannot be undone.`,
  confirmLabel: 'Delete',
  variant: 'danger',
  onConfirm: async () => {
  setActionLoadingId(item.id);
  try {
  await itemsAPI.remove(item.id);
  toast.success('Listing deleted.');
  closeConfirm();
  await Promise.all([loadAll(), loadCampusItems()]);
        } catch (err) {
  toast.error(getErrorMessage(err,'Could not delete listing.'));
        } finally {
  setActionLoadingId(null);
        }
      },
    });
  };

  const openAcceptConfirm = (req) => {
  setConfirmState({
  open: true,
  title: 'Accept this request? ',
  message: `Accepting ${req.requester_name}'s request for"${req.item_title}"will reserve the item, reject all other pending requests for it, and open a private chat.`,
  confirmLabel: 'Accept & Reserve',
  variant: 'primary',
  onConfirm: async () => {
  setActionLoadingId(req.id);
  try {
  await requestsAPI.accept(req.id);
  toast.success('Request accepted! Item reserved and chat opened.');
  closeConfirm();
  await Promise.all([loadAll(), loadCampusItems()]);
        } catch (err) {
  toast.error(getErrorMessage(err,'Could not accept request.'));
        } finally {
  setActionLoadingId(null);
        }
      },
    });
  };

  const handleReject = async (reqId) => {
  setActionLoadingId(reqId);
  try {
  await requestsAPI.reject(reqId);
  toast.info('Request rejected.');
  await loadAll();
    } catch (err) {
  toast.error(getErrorMessage(err,'Could not reject request.'));
    } finally {
  setActionLoadingId(null);
    }
  };

  const handleMarkHandedOver = async (exchangeId) => {
  setActionLoadingId(exchangeId);
  try {
  await exchangesAPI.markHandedOver(exchangeId);
  toast.success('Marked as handed over! Waiting for requester confirmation.');
  await loadAll();
    } catch (err) {
  toast.error(getErrorMessage(err,'Could not update exchange status.'));
    } finally {
  setActionLoadingId(null);
    }
  };

  const handleConfirmReceived = async (exchangeId) => {
  setActionLoadingId(exchangeId);
  try {
  await exchangesAPI.confirmReceived(exchangeId);
  toast.success('Receipt confirmed! Exchange completed.');
  await loadAll();
    } catch (err) {
  toast.error(getErrorMessage(err,'Could not confirm receipt.'));
    } finally {
  setActionLoadingId(null);
    }
  };

  const pendingIncomingCount = incoming.filter((r) => r.status === 'PENDING').length;
  const activeTabMeta = TABS.find((t) => t.key === activeTab) || TABS[0];

  const tabCounts = {
  listings: listings.length,
  incoming: pendingIncomingCount > 0 ? pendingIncomingCount : incoming.length,
    'my-requests': myRequests.length,
  exchanges: exchanges.length,
  };

  // Real recent activity feed built strictly from actual fetched records
  const recentActivity = useMemo(() => {
  const events = [];
  listings.forEach((item) => {
  events.push({
  id: `listing-${item.id}`,
  icon: Package,
  iconStyle: 'bg-blue-500/15 text-blue-600',
  title: `Listed"${item.title}"`,
  meta: `${displayPrice(item.listing_type, item.price)} · ${item.status.toLowerCase()}`,
  date: item.updated_at || item.created_at,
  to: `/items/${item.id}`,
      });
    });
  incoming.forEach((req) => {
  events.push({
  id: `inc-${req.id}`,
  icon: Inbox,
  iconStyle: 'bg-amber-500/15 text-amber-600',
  title: `${req.requester_name} requested"${req.item_title}"`,
  meta: `Status: ${req.status.toLowerCase()}`,
  date: req.updated_at || req.created_at,
  to: '/dashboard?tab=incoming',
      });
    });
  myRequests.forEach((req) => {
  events.push({
  id: `myreq-${req.id}`,
  icon: Send,
  iconStyle: 'bg-indigo-500/15 text-indigo-600',
  title: `You requested"${req.item_title}"`,
  meta: `Status: ${req.status.toLowerCase()}`,
  date: req.updated_at || req.created_at,
  to: `/items/${req.item_id}`,
      });
    });
  exchanges.forEach((ex) => {
  events.push({
  id: `ex-${ex.id}`,
  icon: Handshake,
  iconStyle: 'bg-emerald-500/15 text-emerald-600',
  title: `Exchange for"${ex.item_title}"`,
  meta: `Status: ${ex.status.replace('_','').toLowerCase()}`,
  date: ex.updated_at || ex.created_at,
  to: ex.conversation_id ? `/messages/${ex.conversation_id}` : '/dashboard?tab=exchanges',
      });
    });
  return events
      .filter((e) => e.date)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 5);
  }, [listings, incoming, myRequests, exchanges]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Welcome Hero Section */}
      <section className="card overflow-hidden bg-gradient-to-br from-primary-soft/75 via-card to-card p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl min-w-0">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
  Welcome back, {user?.name || 'Student'}!
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
  Your campus marketplace is ready. Discover items, manage exchanges and connect with
  students.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <Link to="/items/new" className="btn-primary px-5 py-2.5">
              <Plus className="h-4 w-4" />
  List an Item
            </Link>
            <Link to="/marketplace" className="btn-secondary px-5 py-2.5">
              <Compass className="h-4 w-4" />
  Explore Marketplace
            </Link>
          </div>
        </div>
      </section>

      {/* Sidebar Navigation + Main Content */}
      <section className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Left Sidebar */}
        <aside className="w-full shrink-0 lg:sticky lg:top-24 lg:w-64">
          <nav
  className="card p-2.5"
  role="tablist"
  aria-label="Dashboard sections"
  aria-orientation="vertical"
          >
            <p className="hidden px-3 pb-2 pt-1.5 text-[11px] font-bold uppercase tracking-wider text-muted lg:block">
  Workspace
            </p>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-1">
              {TABS.map(({ key, label, icon: Icon }) => {
  const isActive = activeTab === key;
  const count = tabCounts[key];
  const highlightCount = key === 'incoming'&& pendingIncomingCount > 0;
  return (
                  <button
  key={key}
  type="button"
  role="tab"
  aria-selected={isActive}
  onClick={() => switchTab(key)}
  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition duration-200 ${
  isActive
                        ? 'bg-primary text-white shadow-btn-primary'
                        : 'text-muted hover:bg-surface hover:text-ink'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{label}</span>
                    </span>
                    <span
  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold transition ${
  isActive
                          ? 'bg-white/20 text-white'
                          : highlightCount
                            ? 'bg-primary text-white'
                            : 'bg-surface text-muted'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        </aside>

        {/* Main Content */}
        <div className="min-w-0 flex-1">
          {/* Clear Section Header */}
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">
                {activeTabMeta.label}
              </h2>
              <p className="mt-0.5 text-sm text-muted">{activeTabMeta.description}</p>
            </div>
            {activeTab === 'listings' && listings.length > 0 && (
              <Link to="/items/new" className="btn-secondary px-4 py-2 text-xs">
                <Plus className="h-3.5 w-3.5" />
  Add Listing
              </Link>
            )}
          </div>

          {error ? (
            <ErrorBanner message={error} onRetry={loadAll} />
          ) : loading ? (
  activeTab === 'listings' ? (
              <ListingsSkeleton />
            ) : (
              <RowsSkeleton />
            )
          ) : (
            <>
              {/* My Listings — Marketplace Product Card Grid */}
              {activeTab === 'listings' &&
  (listings.length === 0 ? (
                  <EmptyState
  icon={Package}
  title="Your marketplace starts here!"
  description="You haven't listed any items yet. Give your unused items a second life."
  action={
                      <Link to="/items/new" className="btn-primary">
                        <Plus className="h-4 w-4" />
  List Your First Item
                      </Link>
                    }
  />
                ) : (
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {listings.map((item) => {
  const img = resolveImageUrl(item.image_url);
  const isFree = item.listing_type === 'DONATE'|| Number(item.price) === 0;
  const canEdit = item.status !== 'COMPLETED';
  const canDelete = item.status === 'AVAILABLE';

  return (
                        <article
  key={item.id}
  className="card group flex h-full flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-card-hover"
                        >
                          <Link
  to={`/items/${item.id}`}
  className="relative aspect-[4/3] w-full overflow-hidden border-b border-line bg-surface"
                          >
                            {img ? (
                              <img
  src={img}
  alt={item.title}
  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
  loading="lazy"
  />
                            ) : (
                              <div className="flex h-full w-full flex-col items-center justify-center text-muted/55">
                                <Package className="h-12 w-12 stroke-[1.4]" />
                                <span className="mt-1.5 text-xs font-medium">No photo uploaded</span>
                              </div>
                            )}

                            <div className="absolute left-3 top-3">
                              <StatusBadge value={item.listing_type} className="shadow-sm" />
                            </div>

                            <div className="absolute right-3 top-3">
                              <StatusBadge
  value={item.status}
  className="shadow-sm backdrop-blur-sm"
  />
                            </div>
                          </Link>

                          <div className="flex flex-1 flex-col p-5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-muted">
                                {item.category}
                              </span>
                              <span
  className={`shrink-0 rounded-lg px-2.5 py-0.5 text-sm font-bold ${
  isFree
                                    ? 'bg-emerald-500/15 text-emerald-700'
                                    : 'bg-primary-soft/80 text-primary-text'
                                }`}
                              >
                                {displayPrice(item.listing_type, item.price)}
                              </span>
                            </div>

                            <Link
  to={`/items/${item.id}`}
  className="mt-2 line-clamp-1 font-display text-base font-bold text-ink transition-colors group-hover:text-primary-text"
                            >
                              {item.title}
                            </Link>

                            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                              <span className="rounded-lg border border-line bg-surface px-2.5 py-1 font-medium text-ink/85">
                                {item.condition}
                              </span>
                              {item.pending_requests_count > 0 && (
                                <button
  type="button"
  onClick={() => switchTab('incoming')}
  className="rounded-lg bg-amber-500/15 px-2.5 py-1 font-semibold text-amber-700 transition hover:bg-amber-500/25"
                                >
                                  {item.pending_requests_count} pending{' '}
                                  {item.pending_requests_count === 1 ? 'request' : 'requests'}
                                </button>
                              )}
                            </div>

                            <div className="mt-auto pt-4">
                              <div className="flex items-center gap-2.5 border-t border-line pt-4">
                                {canEdit ? (
                                  <Link
  to={`/items/${item.id}/edit`}
  className="btn-secondary flex-1 py-2 text-xs"
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
  Edit
                                  </Link>
                                ) : (
                                  <Link
  to={`/items/${item.id}`}
  className="btn-secondary flex-1 py-2 text-xs"
                                  >
  View Item
                                  </Link>
                                )}

                                {canDelete && (
                                  <button
  type="button"
  onClick={() => openDeleteListingConfirm(item)}
  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-card"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
  Delete
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ))}

              {/* Incoming Requests */}
              {activeTab === 'incoming' &&
  (incoming.length === 0 ? (
                  <EmptyState
  icon={Inbox}
  title="No incoming requests yet."
  description="Your new exchange requests will appear here."
  />
                ) : (
                  <div className="space-y-4">
                    {incoming.map((req) => (
                      <div
  key={req.id}
  className="card flex flex-col justify-between gap-5 p-5 transition hover:border-primary/40 lg:flex-row lg:items-center"
                      >
                        <div className="flex min-w-0 items-start gap-4">
                          <Link to={`/items/${req.item_id}`} className="shrink-0">
                            <ItemThumbnail
  src={resolveImageUrl(req.item_image_url)}
  alt={req.item_title}
  />
                          </Link>
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <StatusBadge value={req.status} />
                              <StatusBadge value={req.item_listing_type} />
                              <span className="inline-flex items-center gap-1 text-xs text-muted">
                                <Calendar className="h-3.5 w-3.5" />
                                {formatDate(req.created_at)}
                              </span>
                            </div>
                            <h3 className="truncate font-display text-base font-bold text-ink">
                              <Link
  to={`/items/${req.item_id}`}
  className="hover:text-primary-text"
                              >
                                {req.item_title}
                              </Link>
                            </h3>
                            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-muted">
                              <span className="inline-flex items-center gap-1">
                                <User className="h-3.5 w-3.5 text-primary-text" />
                                <span className="font-semibold text-ink">{req.requester_name}</span>
                              </span>
                              <span className="truncate text-xs">({req.requester_email})</span>
                            </p>
                            {req.message && (
                              <p className="mt-2 rounded-xl border border-line bg-surface/70 px-3.5 py-2 text-sm italic text-ink/90">
                                “{req.message}”
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2.5 lg:justify-end">
                          {req.status === 'PENDING' && req.item_status === 'AVAILABLE' && (
                            <>
                              <button
  type="button"
  disabled={actionLoadingId === req.id}
  onClick={() => openAcceptConfirm(req)}
  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 focus:ring-offset-card disabled:opacity-60"
                              >
                                <Check className="h-4 w-4" />
  Accept
                              </button>
                              <button
  type="button"
  disabled={actionLoadingId === req.id}
  onClick={() => handleReject(req.id)}
  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-card disabled:opacity-60"
                              >
                                <X className="h-4 w-4" />
  Reject
                              </button>
                            </>
                          )}
                          {req.status === 'ACCEPTED' && req.conversation_id && (
                            <Link
  to={`/messages/${req.conversation_id}`}
  className="btn-primary py-2"
                            >
                              <MessageSquare className="h-4 w-4" />
  Open Chat
                            </Link>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ))}

              {/* My Requests */}
              {activeTab === 'my-requests' &&
  (myRequests.length === 0 ? (
                  <EmptyState
  icon={Send}
  title="You haven't requested any items yet."
  description="Explore the marketplace to find something useful."
  action={
                      <Link to="/marketplace" className="btn-primary">
                        <Compass className="h-4 w-4" />
  Explore Marketplace
                      </Link>
                    }
  />
                ) : (
                  <div className="space-y-4">
                    {myRequests.map((req) => {
  const isFree =
  req.item_listing_type === 'DONATE'|| Number(req.item_price) === 0;
  return (
                        <div
  key={req.id}
  className="card flex flex-col justify-between gap-5 p-5 transition hover:border-primary/40 lg:flex-row lg:items-center"
                        >
                          <div className="flex min-w-0 items-start gap-4">
                            <Link to={`/items/${req.item_id}`} className="shrink-0">
                              <ItemThumbnail
  src={resolveImageUrl(req.item_image_url)}
  alt={req.item_title}
  />
                            </Link>
                            <div className="min-w-0 flex-1 space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <StatusBadge value={req.status} />
                                <StatusBadge value={req.item_listing_type} />
                                <span
  className={`rounded-lg px-2 py-0.5 text-xs font-bold ${
  isFree
                                      ? 'bg-emerald-500/15 text-emerald-700'
                                      : 'bg-primary-soft/80 text-primary-text'
                                  }`}
                                >
                                  {displayPrice(req.item_listing_type, req.item_price)}
                                </span>
                              </div>
                              <h3 className="truncate font-display text-base font-bold text-ink">
                                <Link
  to={`/items/${req.item_id}`}
  className="hover:text-primary-text"
                                >
                                  {req.item_title}
                                </Link>
                              </h3>
                              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted sm:text-sm">
                                <span className="inline-flex items-center gap-1">
                                  <User className="h-3.5 w-3.5 text-primary-text" />
                                  Owner:{' '}
                                  <span className="font-semibold text-ink">{req.owner_name}</span>
                                </span>
                                {req.item_pickup_location && (
                                  <span className="inline-flex items-center gap-1">
                                    <MapPin className="h-3.5 w-3.5 text-primary-text" />
                                    {req.item_pickup_location}
                                  </span>
                                )}
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="h-3.5 w-3.5" />
                                  {formatDate(req.created_at)}
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center gap-2.5 lg:justify-end">
                            {req.status === 'ACCEPTED' && req.conversation_id && (
                              <Link
  to={`/messages/${req.conversation_id}`}
  className="btn-primary py-2"
                              >
                                <MessageSquare className="h-4 w-4" />
  Open Chat
                              </Link>
                            )}
                            <Link to={`/items/${req.item_id}`} className="btn-secondary py-2">
  View Item
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}

              {/* My Exchanges */}
              {activeTab === 'exchanges' &&
  (exchanges.length === 0 ? (
                  <EmptyState
  icon={Handshake}
  title="No active exchanges yet."
  description="Your accepted exchanges will appear here."
  />
                ) : (
                  <div className="space-y-4">
                    {exchanges.map((ex) => {
  const isOwner = ex.owner_id === user?.id;
  const otherName = isOwner ? ex.requester_name : ex.owner_name;
  const roleLabel = isOwner ? 'Giving to': 'Receiving from';
  const isFree =
  ex.item_listing_type === 'DONATE'|| Number(ex.item_price) === 0;

  return (
                        <div
  key={ex.id}
  className="card p-5 transition hover:border-primary/40 sm:p-6"
                        >
                          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                            <div className="flex min-w-0 items-start gap-4">
                              <Link to={`/items/${ex.item_id}`} className="shrink-0">
                                <ItemThumbnail
  src={resolveImageUrl(ex.item_image_url)}
  alt={ex.item_title}
  />
                              </Link>
                              <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <StatusBadge value={ex.status} />
                                  <span className="rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs font-semibold text-muted">
                                    {isOwner ? 'Owner' : 'Requester'}
                                  </span>
                                  <span
  className={`rounded-lg px-2 py-0.5 text-xs font-bold ${
  isFree
                                        ? 'bg-emerald-500/15 text-emerald-700'
                                        : 'bg-primary-soft/80 text-primary-text'
                                    }`}
                                  >
                                    {displayPrice(ex.item_listing_type, ex.item_price)}
                                  </span>
                                </div>
                                <h3 className="truncate font-display text-lg font-bold text-ink">
                                  <Link
  to={`/items/${ex.item_id}`}
  className="hover:text-primary-text"
                                  >
                                    {ex.item_title}
                                  </Link>
                                </h3>
                                <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                                  <span>
                                    {roleLabel}:{' '}
                                    <span className="font-semibold text-ink">{otherName}</span>
                                  </span>
                                  {ex.item_pickup_location && (
                                    <span className="inline-flex items-center gap-1 text-xs">
                                      <MapPin className="h-3.5 w-3.5 text-primary-text" />
                                      {ex.item_pickup_location}
                                    </span>
                                  )}
                                  {ex.item_listing_type === 'SELL' && (
                                    <span className="text-xs">(offline payment)</span>
                                  )}
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 flex-wrap items-center gap-2.5 lg:justify-end">
                              {ex.conversation_id && (
                                <Link
  to={`/messages/${ex.conversation_id}`}
  className="btn-secondary py-2"
                                >
                                  <MessageSquare className="h-4 w-4" />
  Chat
                                </Link>
                              )}

                              {isOwner && ex.status === 'ACCEPTED' && (
                                <button
  type="button"
  disabled={actionLoadingId === ex.id}
  onClick={() => handleMarkHandedOver(ex.id)}
  className="btn-primary py-2"
                                >
                                  <Handshake className="h-4 w-4" />
                                  {actionLoadingId === ex.id ? 'Updating...' : 'Mark Handed Over'}
                                </button>
                              )}

                              {!isOwner && ex.status === 'HANDED_OVER' && (
                                <button
  type="button"
  disabled={actionLoadingId === ex.id}
  onClick={() => handleConfirmReceived(ex.id)}
  className="btn-primary py-2"
                                >
                                  <CheckCircle2 className="h-4 w-4" />
                                  {actionLoadingId === ex.id
                                    ? 'Confirming...'
                                    : 'Confirm Received'}
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Exchange Progress Tracker */}
                          <div className="mt-5 grid grid-cols-3 gap-2.5 border-t border-line pt-4 text-xs">
                            {[
                              { label: '1. Accepted', done: true },
                              {
  label: '2. Handed Over',
  done: ex.status === 'HANDED_OVER'|| ex.status === 'COMPLETED',
                              },
                              { label: '3. Completed', done: ex.status === 'COMPLETED' },
                            ].map((step) => (
                              <div
  key={step.label}
  className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 font-semibold sm:justify-start ${
  step.done
                                    ? 'bg-primary-soft/80 text-primary-text'
                                    : 'bg-surface text-muted/65'
                                }`}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate">{step.label}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
            </>
          )}
        </div>
      </section>

      {/* Recent Activity & Exchange Updates (Real Data Only) */}
      {!loading && (recentActivity.length > 0 || exchanges.length > 0) && (
        <section className="mt-10 grid gap-6 lg:grid-cols-12">
          {/* Recent Activity */}
          <div className="card p-6 lg:col-span-7">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary-text" />
              <h2 className="font-display text-base font-bold text-ink">Recent Activity</h2>
            </div>
            {recentActivity.length === 0 ? (
              <p className="mt-3 text-sm text-muted">No recent activity yet.</p>
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {recentActivity.map(({ id, icon: Icon, iconStyle, title, meta, date, to }) => (
                  <li key={id} className="py-3 first:pt-0 last:pb-0">
                    <Link
  to={to}
  className="group flex items-center gap-3 rounded-xl transition hover:opacity-90"
                    >
                      <div
  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink group-hover:text-primary-text">
                          {title}
                        </p>
                        <p className="truncate text-xs capitalize text-muted">{meta}</p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted">
                        <Clock className="h-3 w-3" />
                        {formatDate(date)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Exchange Updates */}
          <div className="card p-6 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Handshake className="h-4 w-4 text-primary-text" />
                <h2 className="font-display text-base font-bold text-ink">Exchange Updates</h2>
              </div>
              {exchanges.length > 0 && (
                <button
  type="button"
  onClick={() => switchTab('exchanges')}
  className="text-xs font-semibold text-primary-text hover:underline"
                >
  View all
                </button>
              )}
            </div>
            {exchanges.length === 0 ? (
              <p className="mt-3 text-sm text-muted">
  No exchange updates yet. Accepted requests will show up here.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {exchanges.slice(0, 4).map((ex) => (
                  <li key={ex.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <Link
  to={`/items/${ex.item_id}`}
  className="block truncate text-sm font-semibold text-ink hover:text-primary-text"
                      >
                        {ex.item_title}
                      </Link>
                      <p className="truncate text-xs text-muted">
  with {ex.owner_id === user?.id ? ex.requester_name : ex.owner_name}
                      </p>
                    </div>
                    <StatusBadge value={ex.status} className="shrink-0" />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* Recently Added Campus Items (Real Backend Data) */}
      {(loadingCampus || campusItems.length > 0) && (
        <section className="mt-10">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary-text" />
                <h2 className="font-display text-xl font-bold tracking-tight text-ink">
  Recently Added Campus Items
                </h2>
              </div>
              <p className="mt-0.5 text-sm text-muted">
  Fresh listings available now across your campus.
              </p>
            </div>
            <Link
  to="/marketplace"
  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-text hover:underline"
            >
  Browse all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loadingCampus ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="card animate-pulse overflow-hidden">
                  <div className="aspect-[4/3] w-full bg-surface" />
                  <div className="space-y-2.5 p-4">
                    <div className="h-3 w-20 rounded bg-surface" />
                    <div className="h-4 w-3/4 rounded bg-surface" />
                    <div className="h-3 w-full rounded bg-surface" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {campusItems.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </section>
      )}

      <ConfirmModal
  open={confirmState.open}
  title={confirmState.title}
  message={confirmState.message}
  confirmLabel={confirmState.confirmLabel}
  variant={confirmState.variant}
  loading={Boolean(actionLoadingId)}
  onConfirm={confirmState.onConfirm}
  onCancel={closeConfirm}
  />
    </div>
  );
}
