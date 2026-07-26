export const API_BASE_URL = 'http://localhost:3000';

class ApiError extends Error {}

async function handle(res) {
  const data = await res.json().catch(() => ({}));
  if (res.ok) return data;
  const message = Array.isArray(data.message)
    ? data.message.join(', ')
    : data.message || `Request failed (${res.status})`;
  throw new ApiError(message);
}

export const api = {
  register({ fullName, matricNumber, email, password }) {
    return fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName, matricNumber, email, password }),
    }).then(handle);
  },

  login({ email, password }) {
    return fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    }).then(handle);
  },

  enrollFingerprint({ accessToken, template }) {
    return fetch(`${API_BASE_URL}/auth/fingerprint/enroll`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ template }),
    }).then(handle);
  },

  fingerprintLogin({ email, template }) {
    return fetch(`${API_BASE_URL}/auth/fingerprint-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, template }),
    }).then(handle);
  },

  getCourses(accessToken) {
    return fetch(`${API_BASE_URL}/courses`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    }).then(handle);
  },
};
