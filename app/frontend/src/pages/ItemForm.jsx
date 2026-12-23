import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';

export default function ItemForm() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    description: '',
    category: 'Textbooks',
    condition: 'Good',
    listingType: 'DONATE',
    price: '',
    pickupLocation: '',
  });
  const [image, setImage] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const data = new FormData();
      Object.entries(form).forEach(([k, v]) => data.append(k, v));
      if (image) data.append('image', image);
      await api.post('/items', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to publish listing');
    }
  };

  return (
    <div className="max-w-xl mx-auto bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h1 className="text-2xl font-bold text-slate-900">List a Reusable Item</h1>

      {error && (
        <div role="alert" className="mt-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div>
          <label htmlFor="item-name" className="block text-sm font-medium text-slate-700">Item Name</label>
          <input
            id="item-name"
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="item-desc" className="block text-sm font-medium text-slate-700">Description</label>
          <textarea
            id="item-desc"
            required
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="item-category" className="block text-sm font-medium text-slate-700">Category</label>
            <select
              id="item-category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
            >
              <option>Textbooks</option>
              <option>Stationery</option>
              <option>Clothes</option>
              <option>Room Essentials</option>
              <option>Electronics</option>
              <option>Other</option>
            </select>
          </div>
          <div>
            <label htmlFor="item-condition" className="block text-sm font-medium text-slate-700">Condition</label>
            <select
              id="item-condition"
              value={form.condition}
              onChange={(e) => setForm({ ...form, condition: e.target.value })}
              className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
            >
              <option>Like New</option>
              <option>Good</option>
              <option>Fair</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="item-type" className="block text-sm font-medium text-slate-700">Listing Type</label>
            <select
              id="item-type"
              value={form.listingType}
              onChange={(e) => setForm({ ...form, listingType: e.target.value })}
              className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
            >
              <option value="DONATE">Donate (Free)</option>
              <option value="SELL">Sell (Fixed Price)</option>
            </select>
          </div>
          {form.listingType === 'SELL' && (
            <div>
              <label htmlFor="item-price" className="block text-sm font-medium text-slate-700">Price (₹)</label>
              <input
                id="item-price"
                type="number"
                min="1"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
          )}
        </div>

        <div>
          <label htmlFor="item-location" className="block text-sm font-medium text-slate-700">Pickup Location</label>
          <input
            id="item-location"
            type="text"
            required
            placeholder="e.g., Hostel Block A, Room 204"
            value={form.pickupLocation}
            onChange={(e) => setForm({ ...form, pickupLocation: e.target.value })}
            className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="item-image" className="block text-sm font-medium text-slate-700">Item Image (optional)</label>
          <input
            id="item-image"
            type="file"
            accept="image/*"
            onChange={(e) => setImage(e.target.files?.[0] || null)}
            className="mt-1 w-full text-sm text-slate-600"
          />
        </div>

        <button
          type="submit"
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-lg text-sm font-medium"
        >
          Publish Listing
        </button>
      </form>
    </div>
  );
}
