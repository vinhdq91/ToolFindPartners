// Browser upload helper: send one file straight to Supabase Storage with a one-time
// upload link made by the server (createSignedUploadUrl). Files do not pass through
// our server, so big files work too. Calls onProgress(bytesSent) while sending.
export function sendFile(signedUrl, file, onProgress = () => {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', signedUrl);
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded);
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(xhr.responseText || `HTTP ${xhr.status}`)));
    xhr.onerror = () => reject(new Error('Network error'));
    const body = new FormData();
    body.append('cacheControl', '3600');
    body.append('', file);
    xhr.send(body);
  });
}

// "Lịch tuần (1).png" -> "Lich-tuan-1-.png" (Storage only allows simple names)
export function safeName(name) {
  const clean = String(name ?? 'file')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/^-+/, '');
  return (clean || 'file').slice(-80);
}
