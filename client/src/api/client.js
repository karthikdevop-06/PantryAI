const API_BASE = '/api';
const TOKEN_KEY = 'pantryai_token';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  // Public
  getStatus: () => request('/status'),
  login: (credentials) => request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  demoLogin: () => request('/auth/demo', { method: 'POST' }),
  getMe: () => request('/auth/me'),
  completeOnboarding: (payload) => request('/auth/onboarding', { method: 'POST', body: JSON.stringify(payload) }),

  // Protected user-scoped endpoints
  getDashboard: (date) => request(`/dashboard${date ? `?date=${date}` : ''}`),
  getProfile: () => request('/profile'),
  updateProfile: (payload) => request('/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  getPantry: () => request('/pantry'),
  addPantryItem: (item) => request('/pantry', { method: 'POST', body: JSON.stringify(item) }),
  updatePantryItem: (id, item) => request(`/pantry/${id}`, { method: 'PUT', body: JSON.stringify(item) }),
  deletePantryItem: (id) => request(`/pantry/${id}`, { method: 'DELETE' }),
  resetDemo: () => request('/pantry/reset', { method: 'POST' }),
  generateMeals: (params) => request('/meals/generate', { method: 'POST', body: JSON.stringify(params) }),
  sendChat: (message, language = 'en', excludeTitles = []) =>
    request('/chat', { method: 'POST', body: JSON.stringify({ message, language, excludeTitles }) }),
  cookMeal: (payload) => request('/meals/cook', { method: 'POST', body: JSON.stringify(payload) }),
  getPlans: (date) => request(`/plans${date ? `?date=${date}` : ''}`),
  addPlan: (payload) => request('/plans', { method: 'POST', body: JSON.stringify(payload) }),
  updatePlanStatus: (id, status) => request(`/plans/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  deletePlan: (id) => request(`/plans/${id}`, { method: 'DELETE' }),
  getSaved: () => request('/saved'),
  saveMeal: (meal) => request('/saved', { method: 'POST', body: JSON.stringify(meal) }),
  deleteSaved: (id) => request(`/saved/${id}`, { method: 'DELETE' }),
  getShoppingList: () => request('/shopping-list'),
  getLogs: () => request('/logs'),
};
