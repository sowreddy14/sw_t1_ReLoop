import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  PlusCircle,
  PackageSearch,
  RotateCcw,
  LayoutGrid,
  List,
  GraduationCap,
  Package,
  X,
  ChevronDown,
} from 'lucide-react';
import { itemsAPI } from '../services/endpoints';
import { ITEM_CATEGORIES, resolveImageUrl } from '../utils/constants';
import { formatPrice, getErrorMessage } from '../utils/format';
import StatusBadge from '../components/StatusBadge';
import { EmptyState, ErrorBanner } from '../components/Feedback';

function MarketplaceSkeleton({ viewMode }) {
  if (viewMode === 'list') {
    return (
      <div className="space-y-4" aria-hidden="true">
        {[0, 1, 2, 3].map((idx) => (
          <div key={idx} className="card flex animate-pulse flex-col gap-4 p-4 sm:flex-row">
            <div className="h-36 w-full shrink-0 rounded-xl bg-surface sm:w-44" />
            <div className="flex-1 space-y-3 py-1">
              <div className="h-3 w-28 rounded bg-surface" />
              <div className="h-5 w-2/3 rounded bg-surface" />
              <div className="h-3.5 w-full rounded bg-surface" />
              <div className="h-3.5 w-4/5 rounded bg-surface" />
              <div className="flex items-center justify-between pt-2">
                <div className="h-6 w-20 rounded bg-surface" />
                <div className="h-9 w-28 rounded-xl bg-surface" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5].map((idx) => (
        <div key={idx} className="card animate-pulse overflow-hidden">
          <div className="h-48 w-full bg-surface" />
          <div className="space-y-3 p-4">
            <div className="h-3 w-24 rounded bg-surface" />
            <div className="h-5 w-3/4 rounded bg-surface" />
            <div className="h-3.5 w-full rounded bg-surface" />
            <div className="h-3.5 w-2/3 rounded bg-surface" />
            <div className="flex items-center justify-between border-t border-line pt-3">
              <div className="h-6 w-16 rounded bg-surface" />
              <div className="h-8 w-24 rounded-xl bg-surface" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function MarketplaceCard({ item, viewMode }) {
  const imageSrc = resolveImageUrl(item.image_url);
  const isFree = item.listing_type === 'DONATE' || Number(item.price) === 0;

  if (viewMode === 'list') {
    return (
      <article className="card group flex flex-col overflow-hidden transition duration-200 hover:border-primary/50 hover:shadow-card-hover sm:flex-row">
        <Link
          to={`/items/${item.id}`}
          className="relative flex h-44 w-full shrink-0 items-center justify-center overflow-hidden border-b border-line bg-white sm:h-auto sm:w-48 sm:border-b-0 sm:border-r"
        >
          {imageSrc ? (
            <img
              src={imageSrc}
              alt={item.title}
              className="h-full w-full object-contain p-3 transition duration-300 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-surface text-muted/60">
              <Package className="h-10 w-10 stroke-[1.5]" />
              <span className="mt-1 text-xs font-medium">No photo</span>
            </div>
          )}
          <div className="absolute left-2.5 top-2.5">
            <StatusBadge value={item.listing_type} className="shadow-sm" />
          </div>
        </Link>

        <div className="flex min-w-0 flex-1 flex-col justify-between p-4 sm:p-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <span className="font-semibold uppercase tracking-wider text-primary-text">
                {item.category}
              </span>
              <span>·</span>
              <span className="rounded-md border border-line bg-surface px-2 py-0.5 font-medium text-ink/85">
                {item.condition}
              </span>
              {item.status !== 'AVAILABLE' && <StatusBadge value={item.status} />}
            </div>

            <h3 className="mt-2 line-clamp-1 font-display text-lg font-bold text-ink transition-colors group-hover:text-primary-text">
              <Link to={`/items/${item.id}`}>{item.title}</Link>
            </h3>

            <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">
              {item.description}
            </p>

            {item.college_name && (
              <p className="mt-2 inline-flex min-w-0 items-center gap-1.5 text-xs font-medium text-muted">
                <GraduationCap className="h-3.5 w-3.5 shrink-0 text-primary-text" />
                <span className="truncate">{item.college_name}</span>
              </p>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
            <span
              className={`text-xl font-extrabold tracking-tight ${
                isFree ? 'text-emerald-600' : 'text-ink'
              }`}
            >
              {formatPrice(item.listing_type, item.price)}
            </span>
            <Link to={`/items/${item.id}`} className="btn-primary px-4 py-2 text-xs">
              View Details
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="card group flex h-full flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-card-hover">
      {/* Product Image */}
      <Link
        to={`/items/${item.id}`}
        className="relative flex h-48 w-full items-center justify-center overflow-hidden border-b border-line bg-white"
      >
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={item.title}
            className="h-full w-full object-contain p-3 transition duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-surface text-muted/60">
            <Package className="h-11 w-11 stroke-[1.5]" />
            <span className="mt-1.5 text-xs font-medium">No photo provided</span>
          </div>
        )}

        <div className="absolute left-3 top-3">
          <StatusBadge value={item.listing_type} className="shadow-sm" />
        </div>

        <div className="absolute right-3 top-3">
          <StatusBadge value={item.status} className="shadow-sm backdrop-blur-sm" />
        </div>
      </Link>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="truncate font-semibold uppercase tracking-wider text-muted">
            {item.category}
          </span>
          <span className="shrink-0 rounded-md border border-line bg-surface px-2 py-0.5 font-medium text-ink/85">
            {item.condition}
          </span>
        </div>

        <h3 className="mt-2 line-clamp-1 font-display text-base font-bold text-ink transition-colors group-hover:text-primary-text">
          <Link to={`/items/${item.id}`}>{item.title}</Link>
        </h3>

        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">{item.description}</p>

        {item.college_name && (
          <p className="mt-2 inline-flex min-w-0 items-center gap-1.5 text-xs font-medium text-muted">
            <GraduationCap className="h-3.5 w-3.5 shrink-0 text-primary-text" />
            <span className="truncate">{item.college_name}</span>
          </p>
        )}

        {/* Bottom Price + Action */}
        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
            <span
              className={`text-lg font-extrabold tracking-tight ${
                isFree ? 'uppercase text-emerald-600' : 'text-ink'
              }`}
            >
              {formatPrice(item.listing_type, item.price)}
            </span>
            <Link to={`/items/${item.id}`} className="btn-primary shrink-0 px-3.5 py-1.5 text-xs">
              View Details
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

function parseCollegeParam(param) {
  if (!param) return [];
  return param
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function MarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const initialSearch = searchParams.get('search') || '';
  const initialCategory = searchParams.get('category') || 'All';
  const initialListingType = searchParams.get('listing_type') || '';
  const initialStatus = searchParams.get('status') || 'AVAILABLE';
  const initialSort = searchParams.get('sort') || 'newest';
  const initialMinPrice = searchParams.get('minPrice') || '';
  const initialMaxPrice = searchParams.get('maxPrice') || '';
  const initialColleges = parseCollegeParam(searchParams.get('college'));

  // Applied filters (drive API calls & URL)
  const [applied, setApplied] = useState({
    search: initialSearch,
    category: initialCategory,
    listingType: initialListingType,
    status: initialStatus,
    sort: initialSort,
    minPrice: initialMinPrice,
    maxPrice: initialMaxPrice,
    colleges: initialColleges,
  });

  // Draft sidebar inputs (applied on clicking "Apply Filters")
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [draftCategory, setDraftCategory] = useState(initialCategory);
  const [draftListingType, setDraftListingType] = useState(initialListingType);
  const [draftStatus, setDraftStatus] = useState(initialStatus);
  const [draftSort, setDraftSort] = useState(initialSort);
  const [draftMinPrice, setDraftMinPrice] = useState(initialMinPrice);
  const [draftMaxPrice, setDraftMaxPrice] = useState(initialMaxPrice);
  const [draftColleges, setDraftColleges] = useState(initialColleges);

  const [viewMode, setViewMode] = useState('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [collegeOpen, setCollegeOpen] = useState(false);
  const [collegeList, setCollegeList] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    itemsAPI
      .colleges()
      .then((res) => {
        if (active && Array.isArray(res.data?.colleges)) {
          setCollegeList(res.data.colleges);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const syncUrl = useCallback(
    (nextState) => {
      const params = new URLSearchParams();
      if (nextState.search) params.set('search', nextState.search);
      if (nextState.category && nextState.category !== 'All') {
        params.set('category', nextState.category);
      }
      if (nextState.listingType) params.set('listing_type', nextState.listingType);
      if (nextState.status && nextState.status !== 'AVAILABLE') {
        params.set('status', nextState.status);
      }
      if (nextState.sort && nextState.sort !== 'newest') params.set('sort', nextState.sort);
      if (nextState.minPrice) params.set('minPrice', nextState.minPrice);
      if (nextState.maxPrice) params.set('maxPrice', nextState.maxPrice);
      if (nextState.colleges.length > 0) params.set('college', nextState.colleges.join(','));
      setSearchParams(params);
    },
    [setSearchParams]
  );

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { status: applied.status };
      if (applied.search) params.search = applied.search;
      if (applied.category && applied.category !== 'All') params.category = applied.category;
      if (applied.listingType) params.listing_type = applied.listingType;
      // Pass single college to backend; multiple colleges are filtered accurately client-side
      if (applied.colleges.length === 1) params.college = applied.colleges[0];

      const res = await itemsAPI.list(params);
      setItems(res.data?.items || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load marketplace items.'));
    } finally {
      setLoading(false);
    }
  }, [applied.search, applied.category, applied.listingType, applied.status, applied.colleges]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  // Client-side multi-college, price range, and sort
  const displayedItems = useMemo(() => {
    let list = [...items];

    if (applied.colleges.length > 1) {
      const selectedLower = applied.colleges.map((c) => c.toLowerCase());
      list = list.filter((item) => {
        const itemCol = (item.college_name || '').toLowerCase();
        return selectedLower.some((target) => itemCol.includes(target));
      });
    }

    const minVal = applied.minPrice !== '' ? Number(applied.minPrice) : null;
    const maxVal = applied.maxPrice !== '' ? Number(applied.maxPrice) : null;

    if (minVal !== null && !Number.isNaN(minVal)) {
      list = list.filter((item) => Number(item.price || 0) >= minVal);
    }
    if (maxVal !== null && !Number.isNaN(maxVal)) {
      list = list.filter((item) => Number(item.price || 0) <= maxVal);
    }

    if (applied.sort === 'price_asc') {
      list.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (applied.sort === 'price_desc') {
      list.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    } else if (applied.sort === 'title_asc') {
      list.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    } else {
      list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }

    return list;
  }, [items, applied.colleges, applied.minPrice, applied.maxPrice, applied.sort]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const nextState = { ...applied, search: searchInput.trim() };
    setApplied(nextState);
    syncUrl(nextState);
  };

  const handleApplyFilters = (e) => {
    if (e) e.preventDefault();
    const nextState = {
      search: searchInput.trim(),
      category: draftCategory,
      listingType: draftListingType,
      status: draftStatus,
      sort: draftSort,
      minPrice: draftMinPrice.trim(),
      maxPrice: draftMaxPrice.trim(),
      colleges: draftColleges,
    };
    setApplied(nextState);
    syncUrl(nextState);
    setMobileFiltersOpen(false);
  };

  const handleToggleCollege = (name) => {
    setDraftColleges((prev) =>
      prev.includes(name) ? prev.filter((c) => c !== name) : [...prev, name]
    );
  };

  const handleReset = () => {
    const clean = {
      search: '',
      category: 'All',
      listingType: '',
      status: 'AVAILABLE',
      sort: 'newest',
      minPrice: '',
      maxPrice: '',
      colleges: [],
    };
    setSearchInput('');
    setDraftCategory(clean.category);
    setDraftListingType(clean.listingType);
    setDraftStatus(clean.status);
    setDraftSort(clean.sort);
    setDraftMinPrice(clean.minPrice);
    setDraftMaxPrice(clean.maxPrice);
    setDraftColleges(clean.colleges);
    setApplied(clean);
    syncUrl(clean);
    setMobileFiltersOpen(false);
  };

  const hasActiveFilters =
    Boolean(applied.search) ||
    applied.category !== 'All' ||
    Boolean(applied.listingType) ||
    applied.status !== 'AVAILABLE' ||
    applied.sort !== 'newest' ||
    Boolean(applied.minPrice) ||
    Boolean(applied.maxPrice) ||
    applied.colleges.length > 0;

  const availableColleges = useMemo(() => {
    const merged = new Set([...collegeList, ...applied.colleges, ...draftColleges]);
    return [...merged].sort((a, b) => a.localeCompare(b));
  }, [collegeList, applied.colleges, draftColleges]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Full-Width Search Bar */}
      <form onSubmit={handleSearchSubmit} className="relative">
        <input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search items, descriptions, or college name..."
          aria-label="Search marketplace items or college"
          className="w-full rounded-2xl border border-line bg-card py-3.5 pl-5 pr-14 text-sm text-ink shadow-card placeholder:text-muted/80 transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 sm:text-base"
        />
        <button
          type="submit"
          aria-label="Search"
          className="absolute right-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-muted transition hover:bg-primary-soft hover:text-primary-text"
        >
          <Search className="h-5 w-5" />
        </button>
      </form>

      {/* Main Two-Column Marketplace Layout */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start lg:gap-7">
        {/* Mobile Filter Toggle */}
        <div className="flex items-center justify-between gap-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            className="btn-secondary py-2 text-xs"
          >
            <SlidersHorizontal className="h-4 w-4" />
            {mobileFiltersOpen ? 'Hide Filters' : 'Filters'}
          </button>
          <Link to="/items/new" className="btn-primary py-2 text-xs">
            <PlusCircle className="h-4 w-4" />
            List an Item
          </Link>
        </div>

        {/* Left Sticky Filters Sidebar */}
        <aside
          className={`${
            mobileFiltersOpen ? 'block' : 'hidden'
          } card p-6 lg:sticky lg:top-20 lg:block`}
        >
          <form onSubmit={handleApplyFilters} className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-ink">Filters</h2>
              <div className="flex items-center gap-2">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary-text hover:underline"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                  className="rounded-lg p-1 text-muted hover:bg-surface lg:hidden"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Sort By */}
            <div>
              <label htmlFor="sort-by" className="mb-1.5 block text-xs font-semibold text-ink">
                Sort By
              </label>
              <select
                id="sort-by"
                value={draftSort}
                onChange={(e) => setDraftSort(e.target.value)}
                className="input-field py-2 text-sm"
              >
                <option value="newest">Newest First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="title_asc">Name: A–Z</option>
              </select>
            </div>

            {/* Collapsible Category Section */}
            <div className="border-t border-line pt-4">
              <button
                type="button"
                onClick={() => setCategoryOpen((prev) => !prev)}
                aria-expanded={categoryOpen}
                className="flex w-full items-center justify-between gap-2 text-left text-sm font-semibold text-ink transition hover:text-primary-text"
              >
                <span className="truncate">Category</span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="max-w-[120px] truncate text-xs font-medium text-muted">
                    {draftCategory === 'All' ? 'All' : draftCategory}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-muted transition-transform duration-200 ${
                      categoryOpen ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </button>

              {categoryOpen && (
                <div className="mt-3 space-y-2">
                  {['All', ...ITEM_CATEGORIES].map((cat) => {
                    const selected = draftCategory === cat;
                    return (
                      <label
                        key={cat}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition ${
                          selected
                            ? 'bg-primary-soft/60 font-semibold text-primary-text'
                            : 'text-muted hover:bg-surface hover:text-ink'
                        }`}
                      >
                        <input
                          type="radio"
                          name="category"
                          value={cat}
                          checked={selected}
                          onChange={() => setDraftCategory(cat)}
                          className="h-4 w-4 accent-primary"
                        />
                        <span className="truncate">{cat === 'All' ? 'All Categories' : cat}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Listing Type & Status */}
            <div className="grid grid-cols-1 gap-3">
              <div>
                <label
                  htmlFor="listing-type"
                  className="mb-1.5 block text-xs font-semibold text-ink"
                >
                  Listing Type
                </label>
                <select
                  id="listing-type"
                  value={draftListingType}
                  onChange={(e) => setDraftListingType(e.target.value)}
                  className="input-field py-2 text-sm"
                >
                  <option value="">All types</option>
                  <option value="DONATE">Donate (Free)</option>
                  <option value="SELL">For Sale</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="availability-status"
                  className="mb-1.5 block text-xs font-semibold text-ink"
                >
                  Availability
                </label>
                <select
                  id="availability-status"
                  value={draftStatus}
                  onChange={(e) => setDraftStatus(e.target.value)}
                  className="input-field py-2 text-sm"
                >
                  <option value="AVAILABLE">Available only</option>
                  <option value="ALL">All statuses</option>
                  <option value="RESERVED">Reserved</option>
                  <option value="COMPLETED">Completed</option>
                </select>
              </div>
            </div>

            {/* Price Range */}
            <div>
              <p className="mb-2 text-xs font-semibold text-ink">Price Range (₹)</p>
              <div className="space-y-2">
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={draftMinPrice}
                  onChange={(e) => setDraftMinPrice(e.target.value)}
                  placeholder="Min"
                  aria-label="Minimum price"
                  className="input-field py-2 text-sm"
                />
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={draftMaxPrice}
                  onChange={(e) => setDraftMaxPrice(e.target.value)}
                  placeholder="Max"
                  aria-label="Maximum price"
                  className="input-field py-2 text-sm"
                />
              </div>
            </div>

            {/* Collapsible College Section */}
            <div className="border-t border-line pt-4">
              <button
                type="button"
                onClick={() => setCollegeOpen((prev) => !prev)}
                aria-expanded={collegeOpen}
                className="flex w-full items-center justify-between gap-2 text-left text-sm font-semibold text-ink transition hover:text-primary-text"
              >
                <span className="truncate">Colleges</span>
                <span className="flex shrink-0 items-center gap-2">
                  {draftColleges.length > 0 && (
                    <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary-text">
                      {draftColleges.length} selected
                    </span>
                  )}
                  <ChevronDown
                    className={`h-4 w-4 text-muted transition-transform duration-200 ${
                      collegeOpen ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </button>

              {collegeOpen && (
                <div className="mt-3">
                  {availableColleges.length === 0 ? (
                    <p className="text-xs text-muted">No colleges listed yet.</p>
                  ) : (
                    <div className="chat-scroll max-h-48 space-y-2 overflow-y-auto pr-1">
                      {availableColleges.map((name) => {
                        const checked = draftColleges.includes(name);
                        return (
                          <label
                            key={name}
                            className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition ${
                              checked
                                ? 'bg-primary-soft/60 font-semibold text-primary-text'
                                : 'text-muted hover:bg-surface hover:text-ink'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => handleToggleCollege(name)}
                              className="h-4 w-4 rounded accent-primary"
                            />
                            <span className="truncate">{name}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button type="submit" className="btn-primary w-full py-2.5 text-sm">
              Apply Filters
            </button>
          </form>
        </aside>

        {/* Right Main Products Area */}
        <section className="min-w-0">
          {/* Results Toolbar */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
              {loading ? 'Loading Items...' : `${displayedItems.length} ${displayedItems.length === 1 ? 'Item' : 'Items'}`}
            </h1>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-muted">View:</span>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  aria-pressed={viewMode === 'grid'}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                    viewMode === 'grid'
                      ? 'border-primary bg-primary-soft text-primary-text'
                      : 'border-line bg-card text-muted hover:bg-surface hover:text-ink'
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="List view"
                  aria-pressed={viewMode === 'list'}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                    viewMode === 'list'
                      ? 'border-primary bg-primary-soft text-primary-text'
                      : 'border-line bg-card text-muted hover:bg-surface hover:text-ink'
                  }`}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>

              <Link to="/items/new" className="btn-primary hidden py-2 text-xs lg:inline-flex">
                <PlusCircle className="h-4 w-4" />
                List an Item
              </Link>
            </div>
          </div>

          {/* Active College / Search Chips */}
          {hasActiveFilters && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {applied.search && (
                <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary-text">
                  Search: {applied.search}
                </span>
              )}
              {applied.category !== 'All' && (
                <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary-text">
                  {applied.category}
                </span>
              )}
              {applied.listingType && (
                <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary-text">
                  {applied.listingType === 'DONATE' ? 'Donate (Free)' : 'For Sale'}
                </span>
              )}
              {applied.colleges.map((c) => (
                <span
                  key={c}
                  className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary-text"
                >
                  <GraduationCap className="h-3 w-3" />
                  {c}
                </span>
              ))}
              {(applied.minPrice || applied.maxPrice) && (
                <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary-text">
                  ₹{applied.minPrice || '0'} – {applied.maxPrice ? `₹${applied.maxPrice}` : 'Any'}
                </span>
              )}
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-primary-text"
              >
                <RotateCcw className="h-3 w-3" />
                Clear all
              </button>
            </div>
          )}

          {/* Results */}
          {error ? (
            <ErrorBanner message={error} onRetry={fetchItems} />
          ) : loading ? (
            <MarketplaceSkeleton viewMode={viewMode} />
          ) : displayedItems.length === 0 ? (
            <EmptyState
              icon={PackageSearch}
              title="No matching items found"
              description="Try adjusting your search query, price range, category, or college filters."
              action={
                hasActiveFilters ? (
                  <button type="button" onClick={handleReset} className="btn-secondary">
                    Reset filters
                  </button>
                ) : (
                  <Link to="/items/new" className="btn-primary">
                    List the first item
                  </Link>
                )
              }
            />
          ) : viewMode === 'list' ? (
            <div className="space-y-4">
              {displayedItems.map((item) => (
                <MarketplaceCard key={item.id} item={item} viewMode="list" />
              ))}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {displayedItems.map((item) => (
                <MarketplaceCard key={item.id} item={item} viewMode="grid" />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
