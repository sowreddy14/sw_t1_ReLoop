import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Chat() {
  const { conversationId } = useParams();
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [content, setContent] = useState('');
  const [error, setError] = useState('');

  const loadMessages = async () => {
    try {
      const res = await api.get(`/conversations/${conversationId}/messages`);
      setMessages(res.data.messages || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to load conversation');
    }
  };

  useEffect(() => {
    loadMessages();
  }, [conversationId]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    try {
      await api.post(`/conversations/${conversationId}/messages`, { content });
      setContent('');
      loadMessages();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send message');
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
      <h1 className="text-xl font-bold text-slate-900">Exchange Chat</h1>

      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">
          {error}
        </div>
      )}

      <div className="h-80 overflow-y-auto border border-slate-100 rounded-lg p-3 space-y-3 bg-slate-50">
        {messages.length === 0 ? (
          <p className="text-sm text-slate-400 text-center mt-8">No messages yet. Coordinate pickup time and place!</p>
        ) : (
          messages.map((m) => {
            const mine = m.sender_id === user?.id;
            return (
              <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-xs px-3 py-2 rounded-lg text-sm ${
                    mine ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200 text-slate-800'
                  }`}
                >
                  <p className="text-[11px] opacity-75 mb-0.5">{m.sender_name}</p>
                  <p>{m.content}</p>
                </div>
                <span className="text-[10px] text-slate-400 mt-0.5">
                  {new Date(m.created_at).toLocaleString()}
                </span>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={handleSend} className="flex gap-2">
        <label htmlFor="chat-input" className="sr-only">Message</label>
        <input
          id="chat-input"
          type="text"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
        >
          Send
        </button>
      </form>
    </div>
  );
}
