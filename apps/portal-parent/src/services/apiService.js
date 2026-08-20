// apiService.js
// Single point of contact between any portal frontend and the XYZ AI backend.

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';

class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function getAuthToken() {
  // In production, prefer an httpOnly cookie set by the auth server over
  // localStorage. Kept simple here to match the mock JWT flow.
  const token = localStorage.getItem('xyz_ai_token');
  if (!token) {
    throw new ApiError('You are not signed in.', 401, 'NO_TOKEN');
  }
  return token;
}

async function request(path, { method = 'GET', body, requiresAuth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };

  if (requiresAuth) {
    headers.Authorization = `Bearer ${getAuthToken()}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (networkErr) {
    throw new ApiError('Network error — unable to reach the server.', 0, 'NETWORK_ERROR');
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new ApiError('Received an invalid response from the server.', response.status, 'BAD_RESPONSE');
  }

  if (!response.ok) {
    throw new ApiError(
      data?.error?.message || 'Request failed.',
      response.status,
      data?.error?.code || 'UNKNOWN_ERROR'
    );
  }

  return data;
}

/**
 * Sends a chat message to the AI backend and returns the assistant's reply.
 * @param {{ message: string, sessionId: string, language?: string }} params
 */
export async function sendChatMessage({ message, sessionId, language }) {
  if (!message?.trim()) {
    throw new ApiError('Message cannot be empty.', 400, 'EMPTY_MESSAGE');
  }
  if (!sessionId) {
    throw new ApiError('sessionId is required.', 400, 'MISSING_SESSION');
  }

  return request('/chat', {
    method: 'POST',
    body: { message, sessionId, language },
  });
}

/**
 * Mock login — exchanges role/user info for a JWT. Replace with real
 * SSO/OAuth flow for production.
 */
export async function mockLogin({ userId, role, scopeId, name }) {
  const data = await request('/auth/mock-login', {
    method: 'POST',
    body: { userId, role, scopeId, name },
    requiresAuth: false,
  });

  localStorage.setItem('xyz_ai_token', data.token);
  return data;
}

export { ApiError };
