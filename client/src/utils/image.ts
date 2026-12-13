export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // збігається з MAX_FILE_SIZE на сервері
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png'];

export interface PixelArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Перевірка файлу до обрізання: тип і розмір (сервер перевіряє їх повторно, зокрема вміст файлу) */
export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) return 'Дозволені лише зображення JPEG або PNG';
  if (file.size > MAX_IMAGE_BYTES) return 'Файл завеликий (максимум 5 МБ)';
  return null;
}

/** Розмір результату: зберігає пропорції, не збільшує і не перевищує maxWidth (економить трафік) */
export function scaledSize(width: number, height: number, maxWidth: number) {
  if (width <= maxWidth) return { width: Math.round(width), height: Math.round(height) };
  const scale = maxWidth / width;
  return { width: maxWidth, height: Math.round(height * scale) };
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Не вдалося прочитати зображення'));
    image.src = src;
  });

/** Вирізає вибрану користувачем ділянку, стискає в JPEG і повертає файл, готовий до завантаження */
export async function cropImage(
  src: string,
  area: PixelArea,
  { fileName = 'cover.jpg', maxWidth = 1280, quality = 0.9 } = {}
) {
  const image = await loadImage(src);
  const { width, height } = scaledSize(area.width, area.height, maxWidth);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas недоступний у цьому браузері');
  context.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', quality)
  );
  if (!blob) throw new Error('Не вдалося підготувати зображення');
  return new File([blob], fileName, { type: 'image/jpeg' });
}
