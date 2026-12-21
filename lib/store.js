// Store page settings, shared by the server and the browser.
export const STORE_BUCKET = 'store-files';
export const MAX_FILE_MB = 50; // the Supabase Free plan allows 50 MB per file
export const MAX_FILES = 20; // files per upload

// 1536000 -> "1.5 MB"
export function fileSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export const isImage = (f) => /^image\/(jpeg|png|gif|webp|avif)$/.test(f?.type ?? '');
