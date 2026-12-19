export interface CompressedImageResult {
  dataUrl: string;
  mimeType: string;
  sizeBytes: number;
}

const MAX_BYTES = 480 * 1024;
const MAX_DIMENSION = 1400;

export async function compressImageToBase64(file: File): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Berkas harus berupa gambar (JPG, PNG, atau WebP).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Gambar tidak valid atau rusak.'));
    el.src = rawDataUrl;
  });

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser tidak mendukung kompresi gambar.');

  const qualities = [0.82, 0.72, 0.62, 0.5, 0.38, 0.28];
  let currentWidth = width;
  let currentHeight = height;

  for (let pass = 0; pass < 3; pass++) {
    canvas.width = currentWidth;
    canvas.height = currentHeight;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, currentWidth, currentHeight);
    ctx.drawImage(img, 0, 0, currentWidth, currentHeight);

    for (const q of qualities) {
      const dataUrl = canvas.toDataURL('image/jpeg', q);
      const base64Part = dataUrl.split(',')[1] || '';
      const approxBytes = Math.ceil((base64Part.length * 3) / 4);
      if (approxBytes <= MAX_BYTES) {
        return { dataUrl, mimeType: 'image/jpeg', sizeBytes: approxBytes };
      }
    }

    currentWidth = Math.max(480, Math.round(currentWidth * 0.78));
    currentHeight = Math.max(480, Math.round(currentHeight * 0.78));
  }

  const fallback = canvas.toDataURL('image/jpeg', 0.25);
  const base64Part = fallback.split(',')[1] || '';
  const approxBytes = Math.ceil((base64Part.length * 3) / 4);
  if (approxBytes > 580 * 1024) {
    throw new Error('Ukuran gambar terlalu besar setelah kompresi. Gunakan foto yang lebih ringan.');
  }
  return { dataUrl: fallback, mimeType: 'image/jpeg', sizeBytes: approxBytes };
}
