import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import client, { getApiErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import ItemCard from '../components/ItemCard.jsx';
import { ArrowRightIcon, SearchIcon, TagIcon } from '../components/Icons.jsx';
import { CATEGORIES } from '../utils/constants.js';

export default function Marketplace() {
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState(() => searchParams.get('q') || '');
  const [query, setQuery] = useState(() => searchParams.get('q') || '');
  const [collegeInput, setCollegeInput] = useState(() => searchParams.get('college') || '');
  const [college, setCollege] = useState(() => searchParams.get('college') || '');
  const [category, setCategory] = useState(() => searchParams.get('category') || 'ALL');
  const [listingType, setListingType] = useState(
    () => searchParams.get('listingType') || 'ALL'
  );
  const [status, setStatus] = useState(() => searchParams.get('status') || 'AVAILABLE');
  const [sortBy, setSortBy] = useState('newest');

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { status };
      if (query.trim()) params.q = query.trim();
      if (category !== 'ALL') params.category = category;
      if (listingType !== 'ALL') params.listingType = listingType;
      if (college.trim()) params.college = college.trim();

      const res = await client.get('/items', { params });
      setItems(res.data?.items || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load marketplace listings.'));
    } finally {
      setLoading(false);
    }
  }, [query, category, listingType, college, status]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  useEffect(() => {
    const nextParams = new URLSearchParams();
    if (query.trim()) nextParams.set('q', query.trim());
    if (category !== 'ALL') nextParams.set('category', category);
    if (listingType !== 'ALL') nextParams.set('listingType', listingType);
    if (college.trim()) nextParams.set('college', college.trim());
    if (status !== 'AVAILABLE') nextParams.set('status', status);
    setSearchParams(nextParams, { replace: true });
  }, [query, category, listingType, college, status, setSearchParams]);

  const sortedItems = useMemo(() => {
    const copy = [...items];
    if (sortBy === 'price_asc') {
      copy.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (sortBy === 'price_desc') {
      copy.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    } else {
      copy.sort(
        (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
      );
    }
    return copy;
  }, [items, sortBy]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setQuery(searchInput);
    setCollege(collegeInput);
  };

  const resetFilters = () => {
    setSearchInput('');
    setQuery('');
    setCollegeInput('');
    setCollege('');
    setCategory('ALL');
    setListingType('ALL');
    setStatus('AVAILABLE');
    setSortBy('newest');
  };

  const hasActiveFilters =
    Boolean(query.trim()) ||
    Boolean(college.trim()) ||
    category !== 'ALL' ||
    listingType !== 'ALL' ||
    status !== 'AVAILABLE';

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-forest-700">
            Campus Marketplace (F3)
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

      {/* Category quick-filter pills */}
      <div
        role="group"
        aria-label="Quick category filters"
        className="mt-6 flex flex-wrap gap-2"
      >
        <button
          type="button"
          aria-pressed={category === 'ALL'}
          onClick={() => setCategory('ALL')}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            category === 'ALL'
              ? 'bg-forest-900 text-white shadow-sm'
              : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-forest-50 hover:text-forest-900'
          }`}
        >
          All
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            aria-pressed={category === cat}
            onClick={() => setCategory(cat)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              category === cat
                ? 'bg-forest-900 text-white shadow-sm'
                : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-forest-50 hover:text-forest-900'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Filters toolbar */}
      <section
        aria-label="Search and filter listings"
        className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:p-5"
      >
        <form onSubmit={handleSearchSubmit} className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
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
            <label htmlFor="market-college" className="sr-only">
              Filter by college or hostel
            </label>
            <input
              id="market-college"
              type="text"
              placeholder="College or block (e.g. Apollo)"
              value={collegeInput}
              onChange={(e) => setCollegeInput(e.target.value)}
              className="block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-slate-400"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="market-category" className="sr-only">
              Filter by category
            </label>
            <select
              id="market-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-ink"
            >
              <option value="ALL">All categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-1">
            <label htmlFor="market-type" className="sr-only">
              Filter by listing type
            </label>
            <select
              id="market-type"
              value={listingType}
              onChange={(e) => setListingType(e.target.value)}
              className="block w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2.5 text-sm text-ink"
            >
              <option value="ALL">All</option>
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
              className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-ink"
            >
              <option value="AVAILABLE">Available</option>
              <option value="RESERVED">Reserved</option>
              <option value="COMPLETED">Completed</option>
              <option value="ALL">All statuses</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 md:col-span-12">
            <p className="text-xs font-medium text-slate-500" role="status">
              {loading
                ? 'Loading listings...'
                : `${sortedItems.length} ${sortedItems.length === 1 ? 'listing' : 'listings'} found`}
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              <div>
                <label htmlFor="market-sort" className="sr-only">
                  Sort listings
                </label>
                <select
                  id="market-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-canvas px-2.5 py-1.5 text-xs font-medium text-slate-700"
                >
                  <option value="newest">Sort: Newest</option>
                  <option value="price_asc">Price: Low to high</option>
                  <option value="price_desc">Price: High to low</option>
                </select>
              </div>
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
                Apply search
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
              className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : sortedItems.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <h2 className="text-lg font-bold text-forest-950">No matching listings found</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            {hasActiveFilters
              ? 'Try clearing your search keyword, college filter, or category to see more essentials.'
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
          {sortedItems.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
