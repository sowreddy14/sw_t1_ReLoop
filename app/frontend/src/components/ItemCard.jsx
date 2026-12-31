import { Link } from 'react-router-dom';
import { ArrowRight, GraduationCap, Package } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { resolveImageUrl } from '../utils/constants';
import { formatPrice } from '../utils/format';

export default function ItemCard({ item, compact = false }) {
  const imageSrc = resolveImageUrl(item.image_url);

  if (compact) {
    return (
      <Link
        to={`/items/${item.id}`}
        className="card group flex h-full flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-card-hover"
      >
        {/* Compact Image */}
        <div className="relative h-32 w-full overflow-hidden border-b border-line bg-white sm:h-36">
          {imageSrc ? (
            <img
              src={imageSrc}
              alt={item.title}
              className="h-full w-full object-contain p-2 transition duration-300 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-surface text-muted/60">
              <Package className="h-8 w-8 stroke-[1.5]" />
              <span className="mt-1 text-[11px] font-medium">No photo</span>
            </div>
          )}

          <div className="absolute left-2 top-2">
            <StatusBadge value={item.listing_type} className="px-2 py-0.5 text-[10px] shadow-sm" />
          </div>
        </div>

        {/* Compact Content */}
        <div className="flex flex-1 flex-col p-3">
          <div className="flex items-center justify-between gap-1.5">
            <span className="truncate text-[10px] font-semibold uppercase tracking-wider text-muted">
              {item.category}
            </span>
            <span
              className={`shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-bold ${
                item.listing_type === 'DONATE'
                  ? 'bg-emerald-500/15 uppercase text-emerald-700'
                  : 'bg-primary-soft/80 text-primary-text'
              }`}
            >
              {formatPrice(item.listing_type, item.price)}
            </span>
          </div>

          <h3 className="mt-1.5 line-clamp-1 font-display text-sm font-bold text-ink transition-colors group-hover:text-primary-text">
            {item.title}
          </h3>

          <div className="mt-auto pt-2.5">
            <div className="flex items-center justify-between gap-1.5 border-t border-line pt-2 text-[11px] text-muted">
              {item.college_name ? (
                <span className="inline-flex min-w-0 items-center gap-1 truncate">
                  <GraduationCap className="h-3 w-3 shrink-0 text-primary-text" />
                  <span className="truncate">{item.college_name}</span>
                </span>
              ) : (
                <span className="truncate text-muted/80">{item.condition}</span>
              )}
            </div>

            <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-primary-text">
              <span>View Details</span>
              <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
            </div>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
  to={`/items/${item.id}`}
  className="card group flex h-full flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-card-hover"
    >
      {/* Image */}
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-line bg-surface">
        {imageSrc ? (
          <img
  src={imageSrc}
  alt={item.title}
  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
  loading="lazy"
  />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center text-muted/60">
            <Package className="h-11 w-11 stroke-[1.5]" />
            <span className="mt-1.5 text-xs font-medium">No photo provided</span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <StatusBadge value={item.listing_type} className="shadow-sm" />
        </div>

        <div className="absolute right-3 top-3">
          <StatusBadge value={item.status} className="shadow-sm backdrop-blur-sm" />
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-muted">
            {item.category}
          </span>
          <span
  className={`shrink-0 rounded-lg px-2 py-0.5 text-sm font-bold ${
  item.listing_type === 'DONATE'
                ? 'bg-emerald-500/15 uppercase text-emerald-700'
                : 'bg-primary-soft/80 text-primary-text'
            }`}
          >
            {formatPrice(item.listing_type, item.price)}
          </span>
        </div>

        <h3 className="mt-2 line-clamp-1 font-display text-base font-bold text-ink transition-colors group-hover:text-primary-text">
          {item.title}
        </h3>

        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">{item.description}</p>

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-2 border-t border-line pt-3 text-xs text-muted">
            {item.college_name ? (
              <span className="inline-flex min-w-0 items-center gap-1 truncate">
                <GraduationCap className="h-3.5 w-3.5 shrink-0 text-primary-text" />
                <span className="truncate">{item.college_name}</span>
              </span>
            ) : (
              <span className="truncate text-muted/80">Campus Listing</span>
            )}
            <span className="shrink-0 rounded-lg border border-line bg-surface px-2 py-0.5 font-medium text-ink/85">
              {item.condition}
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between text-xs font-semibold text-primary-text">
            <span>View Details</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
          </div>
        </div>
      </div>
    </Link>
  );
}
