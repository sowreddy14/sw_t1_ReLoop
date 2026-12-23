import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = ['ALL', 'Textbooks', 'Stationery', 'Clothes', 'Room Essentials', 'Electronics', 'Other'];

export default function Marketplace() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('ALL');
  const [listingType, setListingType] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  const fetchItems = async () => {
    setLoading(true);
    try {
      const params = { status: 'AVAILABLE' };
      if (q.trim()) params.q = q.trim();
      if (category !== 'ALL') params.category = category;
      if (listingType !== 'ALL') params.listingType = listingType;
      const res = await api.get('/items', { params });
      setItems(res.data.items || []);
    } catch {
      setFeedback('Unable to load marketplace items.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [category, listingType]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchItems();
  };

  const handleRequestItem = async (itemId) => {
    setFeedback('');
    try {
      await api.post('/requests', { itemId, message: 'Interested in this item!' });
      setFeedback('Request submitted! Track it in your Dashboard.');
    } catch (err) {
      setFeedback(err.response?.data?.error || 'Could not submit request.');
    }
  };

  return (
    <section className="space-y-6">
      <div className="bg-emerald-700 text-white rounded-xl p-6 shadow-sm">
        <h1 className="text-2xl font-bold">Campus Reuse &amp; Donation Marketplace</h1>
        <p className="text-emerald-100 mt-1 text-sm">
          Discover free donations and affordable fixed-price essentials from fellow hostel students.
        </p>
      </div>

      <form onSubmit={handleSearch} className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap gap-3">
        <div className="flex-1 min-w-[200px]">
          <label htmlFor="search-input" className="sr-only">Search items</label>
          <input
            id="search-input"
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search textbooks, lamps, clothes..."
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="category-filter" className="sr-only">Filter by category</label>
          <select
            id="category-filter"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat === 'ALL' ? 'All Categories' : cat}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="type-filter" className="sr-only">Filter by listing type</label>
          <select
            id="type-filter"
            value={listingType}
            onChange={(e) => setListingType(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
          >
            <option value="ALL">All Types</option>
            <option value="DONATE">Free Donations</option>
            <option value="SELL">For Sale</option>
          </select>
        </div>

        <button
          type="submit"
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
        >
          Search
        </button>
      </form>

      {feedback && (
        <div role="status" className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-lg text-sm">
          {feedback}
        </div>
      )}

      {loading ? (
        <p className="text-slate-500 text-sm">Loading available items...</p>
      ) : items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-slate-500">
          No matching items found. Try adjusting your filters or{' '}
          <Link to="/items/new" className="text-emerald-700 underline">list an item</Link>.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => (
            <article key={item.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm flex flex-col">
              {item.image_url ? (
                <img src={item.image_url} alt={item.name} className="h-44 w-full object-cover" />
              ) : (
                <div className="h-44 w-full bg-slate-100 flex items-center justify-center text-slate-400 text-sm">
                  No Image
                </div>
              )}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {item.category}
                    </span>
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded ${
                        item.listing_type === 'DONATE'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {item.listing_type === 'DONATE' ? 'FREE' : `₹${item.price}`}
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold mt-2 text-slate-900">{item.name}</h2>
                  <p className="text-sm text-slate-600 mt-1 line-clamp-2">{item.description}</p>
                  <p className="text-xs text-slate-500 mt-2">
                    Condition: <span className="font-medium">{item.condition}</span> • Pickup: {item.pickup_location}
                  </p>
                </div>

                {user && user.id !== item.owner_id ? (
                  <button
                    type="button"
                    onClick={() => handleRequestItem(item.id)}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-lg text-sm font-medium"
                  >
                    Request Item
                  </button>
                ) : !user ? (
                  <Link
                    to="/login"
                    className="block text-center w-full bg-slate-100 hover:bg-slate-200 text-slate-800 py-2 rounded-lg text-sm font-medium"
                  >
                    Login to Request
                  </Link>
                ) : (
                  <span className="text-xs text-slate-500 text-center block py-1">Your listing</span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
