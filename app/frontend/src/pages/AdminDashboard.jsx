import React, { useEffect, useState } from 'react';
import api from '../api/client';

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');

  const loadAdmin = async () => {
    try {
      const [uRes, iRes] = await Promise.all([api.get('/admin/users'), api.get('/admin/items')]);
      setUsers(uRes.data.users || []);
      setItems(iRes.data.items || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Admin access required');
    }
  };

  useEffect(() => {
    loadAdmin();
  }, []);

  const handleRemoveItem = async (id) => {
    await api.delete(`/admin/items/${id}`);
    loadAdmin();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>

      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">
          {error}
        </div>
      )}

      <section className="bg-white p-5 rounded-xl border border-slate-200">
        <h2 className="text-lg font-semibold mb-3">Registered Users ({users.length})</h2>
        <ul className="divide-y divide-slate-100 text-sm">
          {users.map((u) => (
            <li key={u.id} className="py-2 flex justify-between">
              <span>{u.name} ({u.email})</span>
              <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 rounded">{u.role}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-white p-5 rounded-xl border border-slate-200">
        <h2 className="text-lg font-semibold mb-3">All Listings ({items.length})</h2>
        <ul className="divide-y divide-slate-100 text-sm">
          {items.map((item) => (
            <li key={item.id} className="py-2 flex justify-between items-center">
              <div>
                <p className="font-medium">{item.name}</p>
                <p className="text-xs text-slate-500">By {item.owner_name} • {item.status}</p>
              </div>
              <button
                type="button"
                onClick={() => handleRemoveItem(item.id)}
                className="text-xs text-red-600 hover:text-red-800 font-medium"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
