import { Link } from 'react-router-dom';
import { Recycle } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-24 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-soft text-primary-text">
        <Recycle className="h-8 w-8" />
      </div>
      <h1 className="mt-6 text-4xl font-extrabold text-ink">404</h1>
      <p className="mt-2 text-lg font-semibold text-ink">Page not found</p>
      <p className="mt-1 text-sm text-muted">
        The page you are looking for doesn&apos;t exist or has been moved.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className="btn-primary">
          Back Home
        </Link>
        <Link to="/marketplace" className="btn-secondary">
          Browse Marketplace
        </Link>
      </div>
    </div>
  );
}
