import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  MessageSquare,
  Send,
  RefreshCw,
  ArrowLeft,
  MapPin,
  Package,
  Trash2,
} from 'lucide-react';
import { chatsAPI } from '../services/endpoints';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { resolveImageUrl } from '../utils/constants';
import { formatDateTime, formatPrice, formatTime, getErrorMessage } from '../utils/format';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/Feedback';

export default function MessagesPage() {
  const { conversationId } = useParams();
  const { user } = useAuth();
  const toast = useToast();

  const [conversations, setConversations] = useState([]);
  const [loadingConvos, setLoadingConvos] = useState(true);
  const [convoError, setConvoError] = useState('');

  const [activeConvo, setActiveConvo] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [msgError, setMsgError] = useState('');

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [messageToDelete, setMessageToDelete] = useState(null);
  const [deletingMessage, setDeletingMessage] = useState(false);

  const messagesContainerRef = useRef(null);
  const prevMessageCountRef = useRef(0);

  const emitUnreadTotal = useCallback((list) => {
  const totalUnread = list.reduce((sum, c) => sum + Number(c.unread_count || 0), 0);
  window.dispatchEvent(new CustomEvent('reloop:unread-updated', { detail: { totalUnread } }));
  }, []);

  const loadConversations = useCallback(
  async (silent = false) => {
  if (!silent) {
  setLoadingConvos(true);
  setConvoError('');
      }
  try {
  const res = await chatsAPI.list();
  const list = res.data?.conversations || [];
  setConversations(list);
  emitUnreadTotal(list);
      } catch (err) {
  if (!silent) {
  setConvoError(getErrorMessage(err,'Failed to load conversations.'));
        }
      } finally {
  if (!silent) {
  setLoadingConvos(false);
        }
      }
    },
  [emitUnreadTotal]
  );

  const loadMessages = useCallback(
  async (id, silent = false) => {
  if (!id) {
  setActiveConvo(null);
  setMessages([]);
  return;
      }
  if (silent) {
  setRefreshing(true);
      } else {
  setLoadingMessages(true);
      }
  setMsgError('');
  try {
  const res = await chatsAPI.getMessages(id);
  setActiveConvo(res.data?.conversation || null);
  setMessages(res.data?.messages || []);
  // Reading messages marks them read on the server — clear the unread badge locally and notify navbar
  setConversations((prev) => {
  const updated = prev.map((c) => (c.id === id ? { ...c, unread_count: 0 } : c));
  emitUnreadTotal(updated);
  return updated;
        });
      } catch (err) {
  setMsgError(getErrorMessage(err,'Could not load messages for this conversation.'));
  setActiveConvo(null);
      } finally {
  setLoadingMessages(false);
  setRefreshing(false);
      }
    },
  [emitUnreadTotal]
  );

  useEffect(() => {
  loadConversations();
  }, [loadConversations]);

  // Periodically check for incoming messages so unread counts appear automatically
  useEffect(() => {
  const interval = setInterval(() => {
  if (document.visibilityState === 'visible') {
  loadConversations(true);
      }
    }, 10000);
  return () => clearInterval(interval);
  }, [loadConversations]);

  useEffect(() => {
  if (conversationId) {
  loadMessages(conversationId);
    } else {
  setActiveConvo(null);
  setMessages([]);
    }
  }, [conversationId, loadMessages]);

  useEffect(() => {
  const container = messagesContainerRef.current;
  const count = messages.length;
  if (container && count > prevMessageCountRef.current) {
  container.scrollTo({
  top: container.scrollHeight,
  behavior: 'smooth',
      });
    }
  prevMessageCountRef.current = count;
  }, [messages]);

  useEffect(() => {
  prevMessageCountRef.current = 0;
  }, [conversationId]);

  const handleSend = async (e) => {
  e.preventDefault();
  const text = draft.trim();
  if (!text || !conversationId) return;

  setSending(true);
  try {
  const res = await chatsAPI.sendMessage(conversationId, text);
  setMessages((prev) => [...prev, res.data.message]);
  setDraft('');
  // Update sidebar preview
  setConversations((prev) =>
  prev.map((c) =>
  c.id === conversationId
            ? {
                ...c,
  last_message_body: res.data.message.body,
  last_message_at: res.data.message.created_at,
              }
            : c
        )
      );
    } catch (err) {
  toast.error(getErrorMessage(err,'Failed to send message.'));
    } finally {
  setSending(false);
    }
  };

  const handleConfirmDeleteMessage = async () => {
  if (!messageToDelete || !conversationId) return;

  setDeletingMessage(true);
  try {
  await chatsAPI.deleteMessage(conversationId, messageToDelete.id);
  setMessages((prev) => prev.filter((m) => m.id !== messageToDelete.id));
  setMessageToDelete(null);
  toast.info('Message deleted.');
  await loadConversations(true);
    } catch (err) {
  toast.error(getErrorMessage(err,'Failed to delete message.'));
    } finally {
  setDeletingMessage(false);
    }
  };

  const otherParticipantName = (convo) =>
  convo.owner_id === user?.id ? convo.requester_name : convo.owner_name;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
  Private Messages
          </h1>
          <p className="mt-0.5 text-sm text-muted">
  Coordinate pickup details privately for accepted item requests.
          </p>
        </div>
        <button
  type="button"
  onClick={() => {
  loadConversations();
  if (conversationId) loadMessages(conversationId, true);
          }}
  className="btn-secondary py-2"
  disabled={refreshing}
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
  Refresh
        </button>
      </div>

      {convoError ? (
        <ErrorBanner message={convoError} onRetry={loadConversations} />
      ) : loadingConvos ? (
        <LoadingSpinner label="Loading conversations..." />
      ) : conversations.length === 0 ? (
        <EmptyState
  icon={MessageSquare}
  title="No conversations yet"
  description="A private chat opens automatically once an item request is accepted."
  action={
            <Link to="/marketplace" className="btn-primary">
  Browse Marketplace
            </Link>
          }
  />
      ) : (
        <div className="card grid h-[calc(100vh-230px)] min-h-[460px] max-h-[680px] grid-rows-[minmax(0,1fr)] overflow-hidden md:grid-cols-12">
          {/* Sidebar List */}
          <aside
  className={`flex min-h-0 flex-col overflow-hidden border-r border-line bg-app/50 md:col-span-4 ${
  conversationId ? 'hidden md:flex': 'flex'
            }`}
          >
            <div className="shrink-0 border-b border-line px-4 py-3 text-xs font-bold uppercase tracking-wider text-muted">
  Conversations ({conversations.length})
            </div>
            <div className="chat-scroll min-h-0 flex-1 divide-y divide-line overflow-y-auto">
              {conversations.map((convo) => {
  const isSelected = convo.id === conversationId;
  const unreadCount = Number(convo.unread_count || 0);
  const img = resolveImageUrl(convo.item_image_url);
  return (
                  <Link
  key={convo.id}
  to={`/messages/${convo.id}`}
  onClick={() => {
  if (isSelected && unreadCount > 0) {
  loadMessages(convo.id, true);
                      }
                    }}
  className={`flex items-start gap-3 px-4 py-3.5 transition ${
  isSelected
                        ? 'border-l-4 border-l-primary bg-primary-soft/60'
                        : 'hover:bg-card'
                    }`}
                  >
                    <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-surface">
                      {img ? (
                        <img
  src={img}
  alt={convo.item_title}
  className="h-full w-full object-cover"
  />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-muted/60">
                          <Package className="h-5 w-5" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <p className="truncate text-sm font-bold text-ink">
                            {otherParticipantName(convo)}
                          </p>
                          {unreadCount > 0 && (
                            <span
  className="inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold leading-none text-white shadow-sm"
  aria-label={`${unreadCount} unread ${
  unreadCount === 1 ? 'message': 'messages'
                              }`}
                            >
                              {unreadCount > 99 ? '99+' : unreadCount}
                            </span>
                          )}
                        </div>
                        {convo.last_message_at && (
                          <span
  className={`shrink-0 text-[11px] ${
  unreadCount > 0 ? 'font-semibold text-primary-text': 'text-muted'
                            }`}
                          >
                            {formatTime(convo.last_message_at)}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs font-medium text-primary-text">
                        {convo.item_title}
                        {Number(convo.shared_items_count) > 1 && (
                          <span className="ml-1 font-normal text-muted">
                            (+{Number(convo.shared_items_count) - 1} more)
                          </span>
                        )}
                      </p>
                      <p
  className={`mt-0.5 truncate text-xs ${
  unreadCount > 0 ? 'font-semibold text-ink': 'text-muted'
                        }`}
                      >
                        {convo.last_message_body || 'No messages yet — say hello!'}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </aside>

          {/* Thread Panel */}
          <section
  className={`flex min-h-0 flex-col overflow-hidden bg-card md:col-span-8 ${
              !conversationId ? 'hidden md:flex' : 'flex'
            }`}
          >
            {!conversationId ? (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-muted">
                <MessageSquare className="h-10 w-10 text-muted/50" />
                <p className="mt-3 text-sm font-semibold text-ink">
  Select a conversation to view messages
                </p>
              </div>
            ) : loadingMessages ? (
              <div className="flex flex-1 items-center justify-center">
                <LoadingSpinner label="Loading messages..." />
              </div>
            ) : msgError || !activeConvo ? (
              <div className="p-6">
                <ErrorBanner
  message={msgError || 'Conversation not found.'}
  onRetry={() => loadMessages(conversationId)}
  />
              </div>
            ) : (
              <>
                {/* Header */}
                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
                  <div className="flex min-w-0 items-center gap-3">
                    <Link
  to="/messages"
  className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-ink md:hidden"
  aria-label="Back to conversations"
                    >
                      <ArrowLeft className="h-5 w-5" />
                    </Link>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="truncate text-sm font-bold text-ink">
                          {otherParticipantName(activeConvo)}
                        </h2>
                        <StatusBadge value={activeConvo.exchange_status} />
                      </div>
                      <p className="flex items-center gap-2 truncate text-xs text-muted">
                        <Link
                          to={`/items/${activeConvo.item_id}`}
                          className="font-semibold text-primary-text hover:underline"
                        >
                          {activeConvo.item_title}
                        </Link>
                        {Number(activeConvo.shared_items_count) > 1 && (
                          <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-semibold text-primary-text">
                            +{Number(activeConvo.shared_items_count) - 1} more item
                            {Number(activeConvo.shared_items_count) - 1 === 1 ? '' : 's'}
                          </span>
                        )}
                        <span>·</span>
                        <span>
                          {formatPrice(activeConvo.item_listing_type, activeConvo.item_price)}
                        </span>
                        {activeConvo.item_pickup_location && (
                          <span className="hidden items-center gap-0.5 sm:inline-flex">
                            · <MapPin className="h-3 w-3" /> {activeConvo.item_pickup_location}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <Link
  to="/dashboard?tab=exchanges"
  className="btn-secondary hidden shrink-0 px-3 py-1.5 text-xs sm:inline-flex"
                  >
  Manage Exchange
                  </Link>
                </div>

                {/* Messages */}
                <div
  ref={messagesContainerRef}
  className="chat-scroll min-h-0 flex-1 space-y-3 overflow-y-scroll bg-app p-4 sm:p-5"
                >
                  {messages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center text-muted">
                      <MessageSquare className="h-8 w-8 text-muted/40" />
                      <p className="mt-2 text-sm font-medium text-ink">
  Start coordinating pickup!
                      </p>
                      <p className="text-xs text-muted">
  Send a message below to agree on a time and hostel meetup point.
                      </p>
                    </div>
                  ) : (
  messages.map((msg) => {
  const isMine = msg.sender_id === user?.id;
  return (
                        <div
  key={msg.id}
  className={`group flex flex-col ${isMine ? 'items-end': 'items-start'}`}
                        >
                          <div className="flex max-w-[85%] items-center gap-1.5 sm:max-w-[75%]">
                            {isMine && (
                              <button
  type="button"
  onClick={() => setMessageToDelete(msg)}
  className="shrink-0 rounded-lg p-1.5 text-muted opacity-70 transition hover:bg-red-500/10 hover:text-red-600 focus:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
  title="Delete message"
  aria-label="Delete message"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <div
  className={`min-w-0 rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
  isMine
                                  ? 'rounded-br-sm bg-primary text-white'
                                  : 'rounded-bl-sm border border-line bg-card text-ink'
                              }`}
                            >
                              <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                            </div>
                          </div>
                          <span className="mt-1 px-1 text-[11px] text-muted">
                            {isMine ? 'You' : msg.sender_name} · {formatDateTime(msg.created_at)}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Composer */}
                <form
  onSubmit={handleSend}
  className="flex shrink-0 items-center gap-2 border-t border-line bg-card p-3 sm:p-4"
                >
                  <input
  type="text"
  value={draft}
  onChange={(e) => setDraft(e.target.value)}
  placeholder="Write a message about pickup time or location..."
  className="input-field flex-1"
  maxLength={2000}
  disabled={sending}
  />
                  <button
  type="submit"
  disabled={sending || !draft.trim()}
  className="btn-primary shrink-0 px-4 py-2.5"
  aria-label="Send message"
                  >
                    <Send className="h-4 w-4" />
                    <span className="hidden sm:inline">{sending ? 'Sending...' : 'Send'}</span>
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      )}
      <ConfirmModal
  open={Boolean(messageToDelete)}
  title="Delete message? "
  message="This message will be permanently removed and will not appear to the other student."
  confirmLabel="Delete"
  loading={deletingMessage}
  onConfirm={handleConfirmDeleteMessage}
  onCancel={() => setMessageToDelete(null)}
  />
    </div>
  );
}
