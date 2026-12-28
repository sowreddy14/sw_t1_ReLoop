import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import client, { getApiErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ListingTypeBadge, StatusBadge } from '../components/Badges.jsx';
import { ArrowRightIcon, SearchIcon, TagIcon } from '../components/Icons.jsx';
import { CATEGORIES, formatPrice } from '../utils/constants.js';

export default function Marketplace() {
  const { isAuthenticated } = useAuth();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('ALL');
  const [listingType, setListingType] = useState('ALL');
  const [status, setStatus] = useState('AVAILABLE');

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { status };
      if (query.trim()) params.q = query.trim();
      if (category !== 'ALL') params.category = category;
      if (listingType !== 'ALL') params.listingType = listingType;

      const res = await client.get('/items', { params });
      setItems(res.data?.items || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load marketplace listings.'));
    } finally {
      setLoading(false);
    }
  }, [query, category, listingType, status]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setQuery(searchInput);
  };

  const resetFilters = () => {
    setSearchInput('');
    setQuery('');
    setCategory('ALL');
    setListingType('ALL');
    setStatus('AVAILABLE');
  };

  const hasActiveFilters =
    Boolean(query.trim()) || category !== 'ALL' || listingType !== 'ALL' || status !== 'AVAILABLE';

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-forest-700">
            Campus Marketplace
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl">
            Discover hostel essentials
          </h1>
          <p className="mt-2 max-w-xl text-sm text-slate-600 sm:text-base">
            Browse free donations and fixed-price listings shared by students across campus.
          </p>
        </div>

        <Link
          to={isAuthenticated ? '/items/new' : '/login'}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-forest-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-forest-800"
        >
          <TagIcon className="h-4 w-4" />
          List an item
        </Link>
      </div>

      {/* Filters toolbar */}
      <section
        aria-label="Search and filter listings"
        className="mt-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:p-5"
      >
        <form onSubmit={handleSearchSubmit} className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <label htmlFor="market-search" className="sr-only">
              Search items by keyword
            </label>
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="market-search"
              type="search"
              placeholder="Search textbooks, lamps, jackets..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-ink placeholder:text-slate-400"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="market-category" className="sr-only">
              Filter by category
            </label>
            <select
              id="market-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-ink"
            >
              <option value="ALL">All categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="market-type" className="sr-only">
              Filter by listing type
            </label>
            <select
              id="market-type"
              value={listingType}
              onChange={(e) => setListingType(e.target.value)}
              className="block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-ink"
            >
              <option value="ALL">All types</option>
              <option value="DONATE">DONATE</option>
              <option value="SELL">SELL</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="market-status" className="sr-only">
              Filter by status
            </label>
            <select
              id="market-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-ink"
            >
              <option value="AVAILABLE">Available</option>
              <option value="RESERVED">Reserved</option>
              <option value="COMPLETED">Completed</option>
              <option value="ALL">All statuses</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1 md:col-span-12">
            <p className="text-xs font-medium text-slate-500" role="status">
              {loading
                ? 'Loading listings...'
                : `${items.length} ${items.length === 1 ? 'listing' : 'listings'} found`}
            </p>
            <div className="flex items-center gap-2">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-ink"
                >
                  Clear filters
                </button>
              )}
              <button
                type="submit"
                className="rounded-lg bg-forest-50 px-4 py-1.5 text-xs font-semibold text-forest-900 ring-1 ring-inset ring-forest-200 transition-colors hover:bg-forest-100"
              >
                Search
              </button>
            </div>
          </div>
        </form>
      </section>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
        >
          {error}
        </div>
      )}

      {/* Results grid */}
      {loading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <h2 className="text-lg font-bold text-forest-950">No matching listings found</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            {hasActiveFilters
              ? 'Try clearing your search keyword or switching filters to see more essentials.'
              : 'Be the first student to donate or sell an everyday essential on campus.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Reset filters
              </button>
            )}
            <Link
              to={isAuthenticated ? '/items/new' : '/register'}
              className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-forest-800"
            >
              {isAuthenticated ? 'Create listing' : 'Join ReLoop'}
              <ArrowRightIcon />
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card transition-all hover:border-forest-300 hover:shadow-soft"
            >
              {item.image_url ? (
                <img
                  src={item.image_url}
                  alt={item.name}
                  className="h-44 w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-44 w-full flex-col items-center justify-center bg-gradient-to-br from-forest-50 to-slate-100 text-forest-800/70">
                  <TagIcon className="h-7 w-7" />
                  <span className="mt-1.5 text-xs font-medium">{item.category}</span>
                </div>
              )}

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <ListingTypeBadge type={item.listing_type} />
                  <StatusBadge status={item.status} />
                </div>

                <h2 className="mt-3 line-clamp-1 text-base font-bold text-ink">
                  <Link to={`/items/${item.id}`} className="hover:text-forest-800">
                    {item.name}
                  </Link>
                </h2>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                  {item.description}
                </p>

                <dl className="mt-4 space-y-1 text-xs text-slate-500">
                  <div className="flex justify-between gap-2">
                    <dt>Condition</dt>
                    <dd className="font-medium text-ink">{item.condition}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Pickup</dt>
                    <dd className="truncate font-medium text-ink">{item.pickup_location}</dd>
                  </div>
                  {item.owner_name && (
                    <div className="flex justify-between gap-2">
                      <dt>Posted by</dt>
                      <dd className="truncate font-medium text-ink">{item.owner_name}</dd>
                    </div>
                  )}
                </dl>

                <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-base font-bold text-forest-950">
                    {formatPrice(item.listing_type, item.price)}
                  </span>
                  <Link
                    to={`/items/${item.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-forest-800 hover:text-forest-950"
                  >
                    View details
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
