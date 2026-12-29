import { httpRequest, buildQuery, serializeBody } from './httpClient';

export function fetchClassrooms() {
  return httpRequest('/classrooms/');
}

export function fetchClassroomDetail(id) {
  return httpRequest(`/classrooms/${id}/`);
}

export function createClassroom(payload) {
  return httpRequest('/classrooms/', {
    method: 'POST',
    body: serializeBody(payload),
  });
}

export function updateClassroom(id, payload) {
  return httpRequest(`/classrooms/${id}/`, {
    method: 'PATCH',
    body: serializeBody(payload),
  });
}

export function deleteClassroom(id) {
  return httpRequest(`/classrooms/${id}/`, {
    method: 'DELETE',
  });
}

export function regenerateClassroomCode(id) {
  return httpRequest(`/classrooms/${id}/regenerate-code/`, {
    method: 'POST',
  });
}

export function joinClassroomByCode(inviteCode) {
  return httpRequest('/classrooms/join/', {
    method: 'POST',
    body: serializeBody({ invite_code: inviteCode }),
  });
}

export function fetchClassroomMembers(id, params = {}) {
  return httpRequest(`/classrooms/${id}/members/${buildQuery(params)}`);
}

export function updateClassroomMember(classroomId, memberId, payload) {
  return httpRequest(`/classrooms/${classroomId}/members/${memberId}/`, {
    method: 'PATCH',
    body: serializeBody(payload),
  });
}

export function removeClassroomMember(classroomId, memberId) {
  return httpRequest(`/classrooms/${classroomId}/members/${memberId}/`, {
    method: 'DELETE',
  });
}

export function fetchClassroomContent(id) {
  return httpRequest(`/classrooms/${id}/content/`);
}

export function attachClassroomContent(id, payload) {
  return httpRequest(`/classrooms/${id}/content/`, {
    method: 'POST',
    body: serializeBody(payload),
  });
}

export function detachClassroomContent(id, payload) {
  return httpRequest(`/classrooms/${id}/content/`, {
    method: 'DELETE',
    body: serializeBody(payload),
  });
}

export function fetchClassroomProgress(id) {
  return httpRequest(`/classrooms/${id}/progress/`);
}
