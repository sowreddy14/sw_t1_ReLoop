import api from './api';

export const authAPI = {
  register: (payload) => api.post('/auth/register', payload).then((res) => res.data),
  login: (payload) => api.post('/auth/login', payload).then((res) => res.data),
  me: () => api.get('/auth/me').then((res) => res.data),
};

export const usersAPI = {
  getMe: () => api.get('/users/me').then((res) => res.data),
  updateMe: (payload) => api.put('/users/me', payload).then((res) => res.data),
};

export const itemsAPI = {
  stats: () => api.get('/items/stats').then((res) => res.data),
  colleges: () => api.get('/items/colleges').then((res) => res.data),
  list: (params) => api.get('/items', { params }).then((res) => res.data),
  getById: (id) => api.get(`/items/${id}`).then((res) => res.data),
  myListings: () => api.get('/items/my-listings').then((res) => res.data),
  create: (formData) => api.post('/items', formData).then((res) => res.data),
  update: (id, formData) => api.put(`/items/${id}`, formData).then((res) => res.data),
  remove: (id) => api.delete(`/items/${id}`).then((res) => res.data),
};

export const requestsAPI = {
  create: (payload) => api.post('/requests', payload).then((res) => res.data),
  myRequests: () => api.get('/requests/my-requests').then((res) => res.data),
  incoming: () => api.get('/requests/incoming').then((res) => res.data),
  accept: (id) => api.patch(`/requests/${id}/accept`).then((res) => res.data),
  reject: (id) => api.patch(`/requests/${id}/reject`).then((res) => res.data),
};

export const chatsAPI = {
  list: () => api.get('/chats').then((res) => res.data),
  getMessages: (conversationId) =>
    api.get(`/chats/${conversationId}/messages`).then((res) => res.data),
  sendMessage: (conversationId, body) =>
    api.post(`/chats/${conversationId}/messages`, { body }).then((res) => res.data),
  deleteMessage: (conversationId, messageId) =>
    api.delete(`/chats/${conversationId}/messages/${messageId}`).then((res) => res.data),
};

export const exchangesAPI = {
  myExchanges: () => api.get('/exchanges/my-exchanges').then((res) => res.data),
  markHandedOver: (id) => api.patch(`/exchanges/${id}/mark-handed-over`).then((res) => res.data),
  confirmReceived: (id) => api.patch(`/exchanges/${id}/confirm-received`).then((res) => res.data),
};

export const adminAPI = {
  listUsers: () => api.get('/admin/users').then((res) => res.data),
  listItems: () => api.get('/admin/items').then((res) => res.data),
  removeItem: (id) => api.delete(`/admin/items/${id}`).then((res) => res.data),
};
