import {
  buildQuery,
  clearStoredToken,
  getStoredToken,
  httpRequest,
  setStoredToken,
} from './httpClient';

export { clearStoredToken, getStoredToken, setStoredToken };

/* ==================== Auth APIs ==================== */

export async function login({ username, password }) {
  const data = await httpRequest('/auth/login/', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  if (data?.token) {
    setStoredToken(data.token);
  }
  return data;
}

export async function googleAuth(payload) {
  const data = await httpRequest('/auth/google/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (data?.token) {
    setStoredToken(data.token);
  }
  return data;
}

export async function register({ username, email, password }) {
  const data = await httpRequest('/auth/register/', {
    method: 'POST',
    body: JSON.stringify({ username, email, password }),
  });
  if (data?.token) {
    setStoredToken(data.token);
  }
  return data;
}

export async function logout() {
  try {
    await httpRequest('/auth/logout/', {
      method: 'POST',
    });
  } finally {
    clearStoredToken();
  }
}

export async function fetchCurrentUser() {
  return httpRequest('/auth/me/', {
    method: 'GET',
  });
}

export async function updatePreferredLanguage(preferred_language) {
  return httpRequest('/auth/me/', {
    method: 'PATCH',
    body: JSON.stringify({ preferred_language }),
  });
}

/* ==================== Courses APIs ==================== */

export async function fetchCourses(params = {}) {
  const qs = buildQuery({
    level: params.level,
    card_type: params.card_type,
    search: params.search,
    mine: params.mine ? 'true' : '',
  });
  return httpRequest(`/courses/${qs}`, {
    method: 'GET',
  });
}

export async function createCourse(data) {
  return httpRequest('/courses/', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateCourse(id, data) {
  return httpRequest(`/courses/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteCourse(id) {
  return httpRequest(`/courses/${id}/`, {
    method: 'DELETE',
  });
}

/* ==================== Cards APIs ==================== */

export async function fetchCards(params = {}) {
  const qs = buildQuery({
    type: params.type,
    level: params.level,
    lesson: params.lesson,
    course: params.course,
    search: params.search,
    mine: params.mine ? 'true' : '',
    due: params.due ? 'true' : '',
    srs_state: params.srs_state,
    status: params.status,
    page: params.page,
    page_size: params.page_size,
  });
  return httpRequest(`/cards/${qs}`, {
    method: 'GET',
  });
}

export async function createCard(data) {
  return httpRequest('/cards/', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateCard(id, data) {
  return httpRequest(`/cards/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function deleteCard(id) {
  return httpRequest(`/cards/${id}/`, {
    method: 'DELETE',
  });
}

export async function reviewCardApi(id, { rating, current_state = null } = {}) {
  return httpRequest(`/cards/${id}/review/`, {
    method: 'POST',
    keepalive: true,
    body: JSON.stringify({ rating, current_state }),
  });
}

export async function fetchCardReviews(params = {}) {
  const qs = buildQuery({
    type: params.type,
    level: params.level,
    course: params.course,
  });
  return httpRequest(`/cards/reviews/${qs}`, {
    method: 'GET',
  });
}

export async function syncCardReviews(reviews = {}) {
  return httpRequest('/cards/sync_reviews/', {
    method: 'POST',
    body: JSON.stringify({ reviews }),
  });
}
