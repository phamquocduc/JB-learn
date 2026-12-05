import { buildQuery, httpRequest, serializeBody } from './httpClient';

const SHADOWING_ERROR_OPTS = {
  preferErrorField: true,
  includeFieldKeys: true,
};

function shadowingRequest(endpoint, options = {}) {
  return httpRequest(endpoint, {
    ...options,
    errorOptions: SHADOWING_ERROR_OPTS,
  });
}

export async function fetchShadowingVideos(params = {}) {
  const qs = buildQuery({
    topic: params.topic,
    level: params.level,
    media_source: params.media_source,
    mine: params.mine ? 'true' : '',
    search: params.search,
  });
  return shadowingRequest(`/shadowing/videos/${qs}`, {
    method: 'GET',
  });
}

export async function fetchShadowingVideo(id) {
  return shadowingRequest(`/shadowing/videos/${id}/`, {
    method: 'GET',
  });
}

export async function createShadowingVideo(data) {
  return shadowingRequest('/shadowing/videos/', {
    method: 'POST',
    body: serializeBody(data),
  });
}

export async function updateShadowingVideo(id, data) {
  return shadowingRequest(`/shadowing/videos/${id}/`, {
    method: 'PATCH',
    body: serializeBody(data),
  });
}

export async function deleteShadowingVideo(id) {
  return shadowingRequest(`/shadowing/videos/${id}/`, {
    method: 'DELETE',
  });
}

export async function fetchShadowingTopics() {
  return shadowingRequest('/shadowing/topics/', {
    method: 'GET',
  });
}

export async function extractTranscript(data) {
  return shadowingRequest('/shadowing/videos/extract_transcript/', {
    method: 'POST',
    body: serializeBody(data),
  });
}

export async function fetchVideoProgress(id) {
  return shadowingRequest(`/shadowing/videos/${id}/progress/`, {
    method: 'GET',
  });
}

export async function updateVideoProgress(id, payload) {
  return shadowingRequest(`/shadowing/videos/${id}/progress/`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchCloudinarySignature(params = {}) {
  const qs = buildQuery(params);
  return shadowingRequest(`/shadowing/videos/cloudinary_signature/${qs}`, {
    method: 'GET',
  });
}

export function uploadDirectToCloudinary(file, { onProgress } = {}) {
  return fetchCloudinarySignature({
    folder: 'shadowing_media',
    resource_type: 'auto',
  }).then((sig) => {
    if (!sig?.configured) {
      throw new Error(
        sig?.detail ||
          'Cloudinary chưa được cấu hình API Key trên server. Vui lòng thêm CLOUDINARY_API_KEY trên Render.'
      );
    }

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', sig.upload_url);

      if (onProgress && xhr.upload) {
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const percent = Math.round((event.loaded / event.total) * 100);
            onProgress(percent);
          }
        };
      }

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const res = JSON.parse(xhr.responseText);
            resolve(res);
          } catch {
            reject(new Error('Phản hồi từ Cloudinary không hợp lệ.'));
          }
        } else {
          try {
            const errData = JSON.parse(xhr.responseText);
            reject(
              new Error(
                errData?.error?.message || `Lỗi tải lên Cloudinary (HTTP ${xhr.status})`
              )
            );
          } catch {
            reject(new Error(`Lỗi tải lên Cloudinary (HTTP ${xhr.status})`));
          }
        }
      };

      xhr.onerror = () =>
        reject(new Error('Lỗi kết nối khi tải file trực tiếp lên Cloudinary.'));

      const fd = new FormData();
      fd.append('file', file);
      fd.append('api_key', sig.api_key);
      fd.append('timestamp', String(sig.timestamp));
      fd.append('signature', sig.signature);
      fd.append('folder', sig.folder);
      xhr.send(fd);
    });
  });
}
