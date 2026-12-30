import { Link } from 'react-router-dom';
import { ReLoopMark } from './Icons.jsx';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <ReLoopMark className="h-8 w-8" />
              <span className="text-lg font-bold tracking-tight text-forest-950">ReLoop</span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-600">
              A centralized community reuse and donation platform built for college hostel students
              to donate, sell at fixed prices, discover, and exchange everyday essentials.
            </p>
            <p className="mt-4 text-xs font-medium text-slate-500">
              Team Doomforge &middot; The Apollo University &middot; Version v2.0
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Platform
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link to="/marketplace" className="hover:text-forest-800">
                  Browse Marketplace
                </Link>
              </li>
              <li>
                <a href="/#how-it-works" className="hover:text-forest-800">
                  How It Works
                </a>
              </li>
              <li>
                <a href="/#features" className="hover:text-forest-800">
                  Core Features
                </a>
              </li>
              <li>
                <a href="/#architecture" className="hover:text-forest-800">
                  System Architecture
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Account Access
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link to="/login" className="hover:text-forest-800">
                  Student &amp; Admin Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-forest-800">
                  Create Student Account
                </Link>
              </li>
              <li>
                <Link to="/my-listings" className="hover:text-forest-800">
                  My Listings
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-forest-800">
                  Account Dashboard
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>Sprint 1 – DevOps Implementation (21 December 2026 – 3 January 2027)</p>
          <p>Docker Compose &middot; Nginx &middot; React &middot; Node.js &middot; PostgreSQL</p>
        </div>
      </div>
    </footer>
  );
}
