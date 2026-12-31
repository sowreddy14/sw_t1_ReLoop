import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ListingTypeBadge, StatusBadge } from './Badges.jsx';
import { ArrowRightIcon, TagIcon } from './Icons.jsx';
import { formatDate, formatPrice } from '../utils/constants.js';

export default function ItemCard({ item }) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(item.image_url) && !imgFailed;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card transition-all hover:-translate-y-0.5 hover:border-forest-300 hover:shadow-soft">
      <Link
        to={`/items/${item.id}`}
        className="relative block h-44 w-full overflow-hidden bg-gradient-to-br from-forest-50 to-slate-100"
        aria-label={`View ${item.name}`}
      >
        {showImage ? (
          <img
            src={item.image_url}
            alt={item.name}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center text-forest-800/70">
            <TagIcon className="h-7 w-7" />
            <span className="mt-1.5 text-xs font-medium">{item.category}</span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <ListingTypeBadge type={item.listing_type} />
        </div>
        <div className="absolute right-3 top-3">
          <StatusBadge status={item.status} />
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500">
          <span className="truncate">{item.category}</span>
          {item.created_at && <span className="shrink-0">{formatDate(item.created_at)}</span>}
        </div>

        <h2 className="mt-2 line-clamp-1 text-base font-bold text-ink">
          <Link to={`/items/${item.id}`} className="hover:text-forest-800">
            {item.name}
          </Link>
        </h2>

        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
          {item.description}
        </p>

        <dl className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="flex justify-between gap-2">
            <dt>Condition</dt>
            <dd className="font-medium text-ink">{item.condition}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt>Pickup</dt>
            <dd className="truncate font-medium text-ink">{item.pickup_location}</dd>
          </div>
          {item.college && (
            <div className="flex justify-between gap-2">
              <dt>College</dt>
              <dd className="truncate font-medium text-forest-800">{item.college}</dd>
            </div>
          )}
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
            className="inline-flex items-center gap-1 rounded-lg bg-forest-50 px-3 py-1.5 text-xs font-semibold text-forest-900 ring-1 ring-inset ring-forest-200/80 transition-colors hover:bg-forest-100"
          >
            View details
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
