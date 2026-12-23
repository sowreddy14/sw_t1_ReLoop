import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const [myItems, setMyItems] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [exchanges, setExchanges] = useState([]);
  const [feedback, setFeedback] = useState('');

  const loadAll = async () => {
    try {
      const [itemsRes, incRes, reqRes, exRes] = await Promise.all([
        api.get('/items/my'),
        api.get('/requests/incoming'),
        api.get('/requests/my'),
        api.get('/exchanges/my'),
      ]);
      setMyItems(itemsRes.data.items || []);
      setIncoming(incRes.data.requests || []);
      setMyRequests(reqRes.data.requests || []);
      setExchanges(exRes.data.exchanges || []);
    } catch {
      setFeedback('Failed to load dashboard data.');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleAccept = async (id) => {
    await api.post(`/requests/${id}/accept`);
    setFeedback('Request accepted! Exchange & private chat created.');
    loadAll();
  };

  const handleReject = async (id) => {
    await api.post(`/requests/${id}/reject`);
    setFeedback('Request rejected.');
    loadAll();
  };

  const handleDeleteItem = async (id) => {
    await api.delete(`/items/${id}`);
    setFeedback('Listing deleted.');
    loadAll();
  };

  const handleHandover = async (id) => {
    await api.post(`/exchanges/${id}/handover`);
    setFeedback('Marked as handed over.');
    loadAll();
  };

  const handleConfirm = async (id) => {
    await api.post(`/exchanges/${id}/confirm`);
    setFeedback('Receipt confirmed!');
    loadAll();
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Student Dashboard</h1>
        <Link
          to="/items/new"
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
        >
          + New Listing
        </Link>
      </div>

      {feedback && (
        <div role="status" className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2 rounded-lg text-sm">
          {feedback}
        </div>
      )}

      <section className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
        <h2 className="text-lg font-semibold">My Listings ({myItems.length})</h2>
        {myItems.length === 0 ? (
          <p className="text-sm text-slate-500">You have not listed any items yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {myItems.map((item) => (
              <li key={item.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-slate-900">{item.name}</p>
                  <p className="text-xs text-slate-500">
                    {item.listing_type === 'DONATE' ? 'FREE' : `₹${item.price}`} • Status: {item.status}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteItem(item.id)}
                  className="text-xs text-red-600 hover:text-red-800 font-medium"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
        <h2 className="text-lg font-semibold">Incoming Requests ({incoming.length})</h2>
        {incoming.length === 0 ? (
          <p className="text-sm text-slate-500">No incoming requests yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {incoming.map((req) => (
              <li key={req.id} className="py-3 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-slate-900">{req.item_name}</p>
                  <p className="text-xs text-slate-500">
                    Requested by {req.requester_name} • Status: {req.status}
                  </p>
                </div>
                {req.status === 'PENDING' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleAccept(req.id)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded text-xs font-medium"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReject(req.id)}
                      className="bg-slate-200 hover:bg-slate-300 text-slate-800 px-3 py-1 rounded text-xs font-medium"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
        <h2 className="text-lg font-semibold">My Requests ({myRequests.length})</h2>
        {myRequests.length === 0 ? (
          <p className="text-sm text-slate-500">You have not requested any items.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {myRequests.map((req) => (
              <li key={req.id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-900">{req.item_name}</p>
                  <p className="text-xs text-slate-500">Owner: {req.owner_name}</p>
                </div>
                <span className="text-xs font-semibold px-2 py-1 rounded bg-slate-100">{req.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
        <h2 className="text-lg font-semibold">My Exchanges ({exchanges.length})</h2>
        {exchanges.length === 0 ? (
          <p className="text-sm text-slate-500">No active or completed exchanges.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {exchanges.map((ex) => {
              const isOwner = user?.id === ex.owner_id;
              return (
                <li key={ex.id} className="py-3 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-medium text-slate-900">{ex.item_name}</p>
                    <p className="text-xs text-slate-500">
                      Status: <span className="font-semibold">{ex.status}</span> • Pickup: {ex.pickup_location}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ex.conversation_id && (
                      <Link
                        to={`/chat/${ex.conversation_id}`}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-xs font-medium"
                      >
                        Open Chat
                      </Link>
                    )}
                    {isOwner && !ex.owner_handed_over && (
                      <button
                        type="button"
                        onClick={() => handleHandover(ex.id)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded text-xs font-medium"
                      >
                        Mark Handed Over
                      </button>
                    )}
                    {!isOwner && !ex.requester_confirmed && (
                      <button
                        type="button"
                        onClick={() => handleConfirm(ex.id)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded text-xs font-medium"
                      >
                        Confirm Receipt
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
