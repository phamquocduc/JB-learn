import { buildQuery, httpRequest, serializeBody } from './httpClient';

/* ==================== Public System Config ==================== */

export function fetchPublicSystemConfig() {
  return httpRequest('/system/public-config/', { method: 'GET' });
}

/* ==================== Admin System Appearance ==================== */

export function fetchAdminAppearance() {
  return httpRequest('/admin/appearance/', { method: 'GET' });
}

export function updateAdminAppearance(data) {
  return httpRequest('/admin/appearance/', {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

/* ==================== Admin Overview & Audit Logs ==================== */

export function fetchAdminOverview() {
  return httpRequest('/admin/overview/', { method: 'GET' });
}

export function fetchAdminAuditLogs(params = {}) {
  return httpRequest(`/admin/audit-logs/${buildQuery(params)}`, {
    method: 'GET',
  });
}

/* ==================== Admin Users & Roles ==================== */

export function fetchAdminUsers(params = {}) {
  return httpRequest(`/admin/users/${buildQuery(params)}`, { method: 'GET' });
}

export function createAdminUser(data) {
  return httpRequest('/admin/users/', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updateAdminUser(id, data) {
  return httpRequest(`/admin/users/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export function toggleAdminUserActive(id) {
  return httpRequest(`/admin/users/${id}/toggle-active/`, {
    method: 'POST',
  });
}

export function resetAdminUserPassword(id, password) {
  return httpRequest(`/admin/users/${id}/reset-password/`, {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
}

export function deleteAdminUser(id) {
  return httpRequest(`/admin/users/${id}/`, { method: 'DELETE' });
}

export function fetchAdminRoles() {
  return httpRequest('/admin/roles/', { method: 'GET' });
}

export function createAdminRole(data) {
  return httpRequest('/admin/roles/', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updateAdminRole(id, data) {
  return httpRequest(`/admin/roles/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export function deleteAdminRole(id) {
  return httpRequest(`/admin/roles/${id}/`, { method: 'DELETE' });
}

/* ==================== Admin Modules ==================== */

export function fetchAdminModules() {
  return httpRequest('/admin/modules/', { method: 'GET' });
}

export function updateAdminModule(key, data) {
  return httpRequest(`/admin/modules/${encodeURIComponent(key)}/`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

/* ==================== Admin Content (Courses / Cards / Videos) ==================== */

export function fetchAdminCourses(params = {}) {
  return httpRequest(`/admin/courses/${buildQuery(params)}`, {
    method: 'GET',
  });
}

export function createAdminCourse(data) {
  return httpRequest('/admin/courses/', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updateAdminCourse(id, data) {
  return httpRequest(`/admin/courses/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export function deleteAdminCourse(id) {
  return httpRequest(`/admin/courses/${id}/`, { method: 'DELETE' });
}

export function fetchAdminCards(params = {}) {
  return httpRequest(`/admin/cards/${buildQuery(params)}`, { method: 'GET' });
}

export function createAdminCard(data) {
  return httpRequest('/admin/cards/', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updateAdminCard(id, data) {
  return httpRequest(`/admin/cards/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export function deleteAdminCard(id) {
  return httpRequest(`/admin/cards/${id}/`, { method: 'DELETE' });
}

export function fetchAdminVideos(params = {}) {
  return httpRequest(`/admin/shadowing-videos/${buildQuery(params)}`, {
    method: 'GET',
  });
}

export function fetchAdminVideoDetail(id) {
  return httpRequest(`/admin/shadowing-videos/${id}/`, { method: 'GET' });
}

export function createAdminVideo(data) {
  return httpRequest('/admin/shadowing-videos/', {
    method: 'POST',
    body: serializeBody(data),
  });
}

export function updateAdminVideo(id, data) {
  return httpRequest(`/admin/shadowing-videos/${id}/`, {
    method: 'PATCH',
    body: serializeBody(data),
  });
}

export function deleteAdminVideo(id) {
  return httpRequest(`/admin/shadowing-videos/${id}/`, { method: 'DELETE' });
}
