const DEFAULT_MAX_WIDTH = 960;
const DEFAULT_MAX_HEIGHT = 720;
const DEFAULT_MAX_DATA_URL_LENGTH = 220_000;
const MAX_RAW_FILE_BYTES = 10 * 1024 * 1024;

export interface CompressImageOptions {
  maxWidth?: number;
  maxHeight?: number;
  maxDataUrlLength?: number;
}

export async function compressDeviceImage(
  file: File,
  options?: CompressImageOptions
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('File harus berupa gambar (JPG, PNG, WebP, atau GIF).');
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('Ukuran file gambar terlalu besar (maksimal 10 MB).');
  }

  const maxWidth = options?.maxWidth ?? DEFAULT_MAX_WIDTH;
  const maxHeight = options?.maxHeight ?? DEFAULT_MAX_HEIGHT;
  const maxDataUrlLength = options?.maxDataUrlLength ?? DEFAULT_MAX_DATA_URL_LENGTH;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal membaca file gambar dari perangkat.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxWidth / img.naturalWidth, maxHeight / img.naturalHeight);
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Peramban tidak mendukung pemrosesan gambar.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const qualities = [0.84, 0.72, 0.6, 0.48, 0.36];
    for (const q of qualities) {
      const dataUrl = canvas.toDataURL('image/jpeg', q);
      if (dataUrl.length <= maxDataUrlLength) {
        return dataUrl;
      }
    }

    throw new Error('Gambar terlalu kompleks/besar setelah dikompresi. Gunakan gambar dengan resolusi lebih kecil.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
