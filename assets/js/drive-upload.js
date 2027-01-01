// A video straight from the browser to Google Drive: in chunks, resumable, with progress.
// Used by the order page (upload.js) and the free video page (free.js).
const CHUNK = 16 * 1024 * 1024; // multiple of 256 KB, as Google requires

// PUT one chunk; resolves with the XHR so we can read the status.
function putChunk(url, blob, start, total, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    if (blob) xhr.setRequestHeader('Content-Range', `bytes ${start}-${start + blob.size - 1}/${total}`);
    else xhr.setRequestHeader('Content-Range', `bytes */${total}`); // "how much do you have?"
    xhr.upload.onprogress = (e) => onProgress?.(e.loaded);
    xhr.onload = () => resolve(xhr);
    xhr.onerror = () => reject(new Error('network'));
    xhr.send(blob ?? null);
  });
}

const nextOffset = (xhr, fallback) => {
  const range = xhr.getResponseHeader('Range'); // e.g. "bytes=0-16777215"
  return range ? Number(range.split('-')[1]) + 1 : fallback;
};

export async function uploadFile(url, file, onProgress) {
  let offset = 0;
  let failures = 0;
  while (offset < file.size) {
    const end = Math.min(offset + CHUNK, file.size);
    try {
      const xhr = await putChunk(url, file.slice(offset, end), offset, file.size, (n) => onProgress(offset + n));
      if (xhr.status === 200 || xhr.status === 201) return;
      if (xhr.status === 308) { offset = nextOffset(xhr, end); failures = 0; continue; }
      if (xhr.status >= 500) throw new Error('server');
      throw new Error(`Upload failed (${xhr.status})`);
    } catch (err) {
      if (++failures > 6 || !/network|server/.test(err.message)) throw err;
      await new Promise((r) => setTimeout(r, 1000 * 2 ** failures)); // back off, then ask Google where we are
      const xhr = await putChunk(url, null, 0, file.size).catch(() => null);
      if (xhr?.status === 200 || xhr?.status === 201) return;
      if (xhr?.status === 308) offset = nextOffset(xhr, 0);
    }
  }
}
