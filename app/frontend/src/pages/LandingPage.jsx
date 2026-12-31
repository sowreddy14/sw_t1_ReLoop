import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  Gift,
  MessageSquare,
  Package,
  Plus,
  Search,
  Send,
  Tag,
  Users,
} from 'lucide-react';
import { itemsAPI } from '../services/endpoints';
import { getErrorMessage } from '../utils/format';
import ItemCard from '../components/ItemCard';
import { ErrorBanner } from '../components/Feedback';

const FEATURES = [
  {
  icon: Gift,
  title: 'Donate for Free',
  description: 'Give away usable items and help fellow students.',
  iconStyle: 'bg-emerald-500/15 text-emerald-600',
  },
  {
  icon: Tag,
  title: 'Affordable Shopping',
  description: 'Find useful second-hand items at reasonable prices.',
  iconStyle: 'bg-blue-500/15 text-blue-600',
  },
  {
  icon: Users,
  title: 'Student Community',
  description: 'Connect with students within your college community.',
  iconStyle: 'bg-indigo-500/15 text-indigo-600',
  },
  {
  icon: MessageSquare,
  title: 'Easy Communication',
  description: 'Chat with item owners and coordinate pickup arrangements.',
  iconStyle: 'bg-sky-500/15 text-sky-600',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
  number: 'Step 1',
  icon: Search,
  title: 'Explore',
  description: 'Browse reusable items available in your college community.',
  },
  {
  number: 'Step 2',
  icon: Send,
  title: 'Request',
  description: 'Choose an item and send a request to its owner.',
  },
  {
  number: 'Step 3',
  icon: MessageSquare,
  title: 'Connect',
  description:
      'Once the owner accepts your request, communicate through chat and coordinate pickup.',
  },
];

function ItemCardSkeleton() {
  return (
    <div className="card animate-pulse overflow-hidden" aria-hidden="true">
      <div className="h-32 w-full bg-surface sm:h-36" />
      <div className="space-y-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="h-2.5 w-14 rounded bg-surface" />
          <div className="h-4 w-10 rounded bg-surface" />
        </div>
        <div className="h-3.5 w-4/5 rounded bg-surface" />
        <div className="border-t border-line pt-2">
          <div className="h-2.5 w-20 rounded bg-surface" />
        </div>
        <div className="h-2.5 w-16 rounded bg-surface" />
      </div>
    </div>
  );
}

export default function LandingPage() {
  const location = useLocation();
  const [recentItems, setRecentItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [itemsError, setItemsError] = useState('');

  const fetchRecentItems = useCallback(async () => {
  setLoadingItems(true);
  setItemsError('');
  try {
  const res = await itemsAPI.list({ limit: 6, status: 'AVAILABLE'});
  const items = res.data?.items || [];
  setRecentItems(items.slice(0, 6));
    } catch (err) {
  setItemsError(getErrorMessage(err,'Unable to load recently listed items right now.'));
  setRecentItems([]);
    } finally {
  setLoadingItems(false);
    }
  }, []);

  useEffect(() => {
  fetchRecentItems();
  }, [fetchRecentItems]);

  useEffect(() => {
  if (
  location.hash === '#how-it-works'||
  location.hash === '#recently-listed'||
  location.hash === '#why-reloop'
    ) {
  const targetId = location.hash.slice(1);
  const el = document.getElementById(targetId);
  if (el) {
  el.scrollIntoView({ behavior: 'smooth'});
      }
    }
  }, [location.hash]);

  return (
    <div>
      {/* 1. Editorial Hero Section */}
      <section className="relative overflow-hidden border-b border-line bg-app transition-colors duration-200">
        {/* Subtle ambient wash */}
        <div
  className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_55%_at_50%_48%,rgb(var(--color-primary-soft)/0.45),transparent_70%)]"
  aria-hidden="true"
  />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24 xl:py-28">
          {/* Centered Editorial Headline & CTAs */}
          <div className="relative z-10 mx-auto max-w-3xl text-center">
            <h1 className="font-editorial text-[2.85rem] font-bold leading-[1.03] tracking-[-0.02em] text-ink sm:text-6xl lg:text-[4.65rem] xl:text-[5.25rem]">
              <span className="block">Reuse smarter</span>
              <span className="text-editorial-outline mt-1 block font-normal italic tracking-[-0.015em]">
  waste less
              </span>
            </h1>

            <div className="mx-auto my-6 h-px w-10 bg-ink/40" aria-hidden="true" />

            <p className="mx-auto max-w-md text-base font-medium leading-relaxed text-ink/85 sm:text-lg">
  Buy, sell, or donate reusable hostel essentials.
              <span className="mt-0.5 block font-normal text-muted">
  Give useful campus items a second life!
              </span>
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link to="/marketplace" className="btn-primary px-6 py-3">
  Browse Items
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/items/new" className="btn-secondary px-6 py-3">
                <Plus className="h-4 w-4" />
  List an Item
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Recently Listed Items */}
      <section
        id="recently-listed"
        className="mx-auto max-w-7xl scroll-mt-20 px-4 py-10 sm:px-6 sm:py-12 lg:px-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Recently Listed Items
            </h2>
            <p className="mt-1 text-sm text-muted">
              Latest available donations and affordable essentials shared by students.
            </p>
          </div>
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1 text-sm font-semibold text-primary-text transition hover:bg-primary-soft/60 hover:underline"
          >
            View All Items
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6">
          {loadingItems ? (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
              {[0, 1, 2, 3, 4, 5].map((idx) => (
                <ItemCardSkeleton key={idx} />
              ))}
            </div>
          ) : itemsError ? (
            <ErrorBanner message={itemsError} onRetry={fetchRecentItems} />
          ) : recentItems.length > 0 ? (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
              {recentItems.map((item) => (
                <ItemCard key={item.id} item={item} compact />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-card px-6 py-14 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary-text">
                <Package className="h-6 w-6" />
              </div>
              <h3 className="mt-3.5 text-base font-semibold text-ink">No available listings yet</h3>
              <p className="mt-1 max-w-sm text-sm text-muted">
  Check back soon or list a reusable hostel item for fellow students.
              </p>
              <Link to="/items/new" className="btn-primary mt-5 py-2.5 text-sm">
                <Plus className="h-4 w-4" />
  List an Item
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 4. Why ReLoop? – Features Section */}
      <section
  id="why-reloop"
  className="scroll-mt-20 border-t border-line bg-card/50 py-14 transition-colors duration-200 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
  Why ReLoop?
            </h2>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
  Built for simple, trustworthy reuse across your campus.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, description, iconStyle }) => (
              <div
  key={title}
  className="card flex h-full flex-col p-6 transition duration-200 hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-card-hover"
              >
                <div
  className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconStyle}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-base font-bold text-ink">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. How It Works Section */}
      <section
  id="how-it-works"
  className="scroll-mt-20 border-t border-line bg-app py-14 transition-colors duration-200 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
  How It Works
            </h2>
            <p className="mt-1.5 text-sm text-muted sm:text-base">
  Three simple steps from discovery to campus pickup.
            </p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {HOW_IT_WORKS_STEPS.map(({ number, icon: Icon, title, description }) => (
              <div
  key={number}
  className="card flex h-full flex-col p-6 transition duration-200 hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-card-hover"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary-text">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-lg bg-surface px-2.5 py-1 text-xs font-semibold text-muted">
                    {number}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-lg font-bold text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Call-to-Action Section */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary to-brand-800 px-6 py-12 text-center text-white shadow-card-hover sm:px-12">
          <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
  Have Something You No Longer Need?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-blue-100 sm:text-base">
  Someone might need it. Give your unused items a second life through
  ReLoop.
          </p>
          <div className="mt-7">
            <Link
  to="/items/new"
  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-brand-900 shadow-sm transition hover:-translate-y-px hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-primary"
            >
              <Plus className="h-4 w-4" />
  Signup
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
