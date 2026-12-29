import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import client, { getApiErrorMessage } from '../api/client.js';
import { ListingTypeBadge, StatusBadge } from '../components/Badges.jsx';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal.jsx';
import EditListingModal from '../components/EditListingModal.jsx';
import { ArrowRightIcon, SearchIcon, TagIcon, TrashIcon } from '../components/Icons.jsx';
import { formatDate, formatPrice } from '../utils/constants.js';

export default function MyListings() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState({ type: '', text: '' });

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const [editingItem, setEditingItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const loadListings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await client.get('/items/my');
      setItems(res.data?.items || []);
    } catch (err) {
      setBanner({
        type: 'error',
        text: getApiErrorMessage(err, 'Unable to load your listings.'),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  const counts = useMemo(() => {
    const available = items.filter((i) => i.status === 'AVAILABLE').length;
    const reserved = items.filter((i) => i.status === 'RESERVED').length;
    const completed = items.filter((i) => i.status === 'COMPLETED').length;
    return {
      ALL: items.length,
      AVAILABLE: available,
      RESERVED: reserved,
      COMPLETED: completed,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (typeFilter !== 'ALL' && item.listing_type !== typeFilter) return false;
      if (term) {
        const haystack = `${item.name || ''} ${item.description || ''} ${item.category || ''} ${item.pickup_location || ''}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [items, search, statusFilter, typeFilter]);

  const handleSaved = (updatedItem) => {
    setItems((prev) =>
      prev.map((item) => (item.id === updatedItem.id ? { ...item, ...updatedItem } : item))
    );
    setEditingItem(null);
    setBanner({ type: 'status', text: `Updated "${updatedItem.name}".` });
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    setDeletingBusy(true);
    setBanner({ type: '', text: '' });
    try {
      await client.delete(`/items/${deletingItem.id}`);
      const removedName = deletingItem.name;
      setItems((prev) => prev.filter((item) => item.id !== deletingItem.id));
      setDeletingItem(null);
      setBanner({ type: 'status', text: `Deleted "${removedName}".` });
    } catch (err) {
      setBanner({
        type: 'error',
        text: getApiErrorMessage(err, 'Unable to delete listing.'),
      });
      setDeletingItem(null);
    } finally {
      setDeletingBusy(false);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setTypeFilter('ALL');
  };

  const hasFilters = Boolean(search.trim()) || statusFilter !== 'ALL' || typeFilter !== 'ALL';

  const statButtons = [
    { key: 'ALL', label: 'Total Listings' },
    { key: 'AVAILABLE', label: 'Available' },
    { key: 'RESERVED', label: 'Reserved' },
    { key: 'COMPLETED', label: 'Completed' },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-forest-700">
            Item Management (F4)
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl">
            My Listings
          </h1>
          <p className="mt-2 max-w-xl text-sm text-slate-600 sm:text-base">
            Review, edit, or delete the essentials you have donated or listed for sale.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/dashboard"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Dashboard
          </Link>
          <Link
            to="/items/new"
            className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-forest-800"
          >
            <TagIcon className="h-4 w-4" />
            Add listing
          </Link>
        </div>
      </div>

      {/* Status summary filter cards */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statButtons.map((stat) => (
          <button
            key={stat.key}
            type="button"
            aria-pressed={statusFilter === stat.key}
            onClick={() => setStatusFilter(stat.key)}
            className={`rounded-2xl border p-5 text-left transition-all ${
              statusFilter === stat.key
                ? 'border-forest-500 bg-forest-50/60 shadow-sm'
                : 'border-slate-200 bg-white hover:border-forest-200'
            }`}
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {stat.label}
            </p>
            <p className="mt-2 text-3xl font-bold text-forest-950">
              {loading ? '—' : counts[stat.key]}
            </p>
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

      {/* Search & filters */}
      <section
        aria-label="Filter my listings"
        className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:p-5"
      >
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <label htmlFor="my-listings-search" className="sr-only">
              Search my listings
            </label>
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="my-listings-search"
              type="search"
              placeholder="Search by item name, category, or pickup spot..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-slate-400"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="my-listings-type" className="sr-only">
              Filter my listings by type
            </label>
            <select
              id="my-listings-type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-ink"
            >
              <option value="ALL">All types</option>
              <option value="DONATE">DONATE</option>
              <option value="SELL">SELL</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="my-listings-status" className="sr-only">
              Filter my listings by status
            </label>
            <select
              id="my-listings-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-ink"
            >
              <option value="ALL">All statuses</option>
              <option value="AVAILABLE">Available</option>
              <option value="RESERVED">Reserved</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-slate-500">
          <span role="status">
            {loading
              ? 'Loading your listings...'
              : `Showing ${filteredItems.length} of ${items.length} ${
                  items.length === 1 ? 'listing' : 'listings'
                }`}
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-lg px-2.5 py-1 font-semibold text-forest-800 hover:bg-forest-50"
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

      {/* Listings grid */}
      {loading ? (
        <div className="mt-6 grid gap-5 md:grid-cols-2" aria-hidden="true">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <h2 className="text-lg font-bold text-forest-950">You have no listings yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Post textbooks, stationery, clothes, or room essentials to donate or sell them safely
            within your hostel community.
          </p>
          <Link
            to="/items/new"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-forest-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-800"
          >
            Add your first listing
            <ArrowRightIcon />
          </Link>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <h2 className="text-base font-bold text-forest-950">No listings match these filters</h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Try resetting your search query or changing the status/type filter.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card transition-colors hover:border-forest-200"
            >
              <div className="flex flex-1 gap-4 p-5">
                {item.image_url ? (
                  <img
                    src={item.image_url}
                    alt={item.name}
                    className="h-24 w-24 shrink-0 rounded-xl object-cover ring-1 ring-slate-200"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-br from-forest-50 to-slate-100 text-forest-800/70">
                    <TagIcon className="h-6 w-6" />
                    <span className="mt-1 px-1 text-center text-[10px] font-medium">
                      {item.category}
                    </span>
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <ListingTypeBadge type={item.listing_type} />
                    <StatusBadge status={item.status} />
                  </div>

                  <h2 className="mt-2 truncate text-base font-bold text-ink">
                    <Link to={`/items/${item.id}`} className="hover:text-forest-800">
                      {item.name}
                    </Link>
                  </h2>

                  <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {item.description}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span className="font-bold text-forest-950">
                      {formatPrice(item.listing_type, item.price)}
                    </span>
                    <span>{item.condition}</span>
                    <span className="truncate">{item.pickup_location}</span>
                    <span>Posted {formatDate(item.created_at)}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-canvas/70 px-5 py-3">
                <Link
                  to={`/items/${item.id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-forest-800 hover:text-forest-950"
                >
                  View details
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </Link>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBanner({ type: '', text: '' });
                      setEditingItem(item);
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-forest-300 hover:bg-forest-50 hover:text-forest-900"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBanner({ type: '', text: '' });
                      setDeletingItem(item);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
                  >
                    <TrashIcon className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <EditListingModal
        item={editingItem}
        onClose={() => setEditingItem(null)}
        onSaved={handleSaved}
      />

      <ConfirmDeleteModal
        item={deletingItem}
        busy={deletingBusy}
        onCancel={() => {
          if (!deletingBusy) setDeletingItem(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
