import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [status, setStatus] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('');
    try {
      await updateProfile(name, email);
      setStatus('Profile updated successfully.');
    } catch (err) {
      setStatus(err.response?.data?.error || 'Update failed.');
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>
      <p className="text-xs text-slate-500 mt-1">Role: {user?.role}</p>

      {status && (
        <div role="status" className="mt-4 bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-2 rounded text-sm">
          {status}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div>
          <label htmlFor="profile-name" className="block text-sm font-medium text-slate-700">Name</label>
          <input
            id="profile-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="profile-email" className="block text-sm font-medium text-slate-700">Email</label>
          <input
            id="profile-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-lg text-sm font-medium"
        >
          Save Changes
        </button>
      </form>
    </div>
  );
}
