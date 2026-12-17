const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const TOKEN_STORAGE_KEY = 'campuspulse_auth_token';

export function getAuthToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function request(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message =
      payload?.error?.message ||
      (typeof payload === 'string' && payload) ||
      `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return payload?.data !== undefined ? payload.data : payload;
}

export const api = {
  getHealth: () => request('/health'),

  // Auth
  registerStudent: (data) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  loginStudent: (data) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  loginAdmin: (data) =>
    request('/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  forgotPassword: (data) =>
    request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  resetPassword: (data) =>
    request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getMe: () => request('/auth/me'),

  // Students (Admin)
  listStudents: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/students${query ? `?${query}` : ''}`);
  },

  // Events
  listEvents: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/events${query ? `?${query}` : ''}`);
  },
  createEvent: (data) =>
    request('/events', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateEvent: (eventId, data) =>
    request(`/events/${eventId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteEvent: (eventId) =>
    request(`/events/${eventId}`, {
      method: 'DELETE',
    }),
  getEventParticipants: (eventId) => request(`/events/${eventId}/participants`),

  // Registrations (Authenticated Student)
  getMyRegistrations: () => request('/registrations/my'),
  registerForEvent: (eventId) =>
    request('/registrations', {
      method: 'POST',
      body: JSON.stringify({ eventId }),
    }),
  cancelRegistration: (registrationId) =>
    request(`/registrations/${registrationId}/cancel`, {
      method: 'PATCH',
    }),

  // Reports (Admin)
  getReport: () => request('/reports'),
  downloadReportText: async () => {
    const token = getAuthToken();
    const response = await fetch(`${API_BASE}/reports/download`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok) {
      let message = `Download failed (${response.status})`;
      try {
        const errPayload = await response.json();
        message = errPayload?.error?.message || message;
      } catch {
        // ignore JSON parse failure for plain text errors
      }
      throw new Error(message);
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'report.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};
