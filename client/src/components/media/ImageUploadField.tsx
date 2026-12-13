import { lazy, Suspense, useEffect, useState } from 'react';
import Button from '@/components/common/Button';
import Loading from '@/components/common/Loading';
import Modal from '@/components/common/Modal';
import { cropImage, validateImageFile, type PixelArea } from '@/utils';

// Бібліотека обрізання потрібна лише тоді, коли користувач обрав файл: окремий chunk
const Cropper = lazy(() => import('react-easy-crop'));

interface ImageUploadFieldProps {
  label: string;
  /** Адреса вже збереженого зображення (редагування запису) */
  currentUrl?: string | null | undefined;
  /** Готовий до завантаження файл після обрізання (null — вибір скасовано) */
  onFileChange: (file: File | null) => void;
  /** Користувач видалив поточне зображення */
  onRemove?: () => void;
  aspect?: number;
}

/**
 * Вибір зображення з попереднім переглядом та обрізанням: файл → перевірка типу й розміру → вікно обрізання
 * (масштаб і зсув) → стиснений JPEG. Саме завантаження на сервер виконує форма під час збереження.
 */
export default function ImageUploadField({
  label,
  currentUrl,
  onFileChange,
  onRemove,
  aspect = 16 / 9,
}: ImageUploadFieldProps) {
  const [source, setSource] = useState<string | null>(null); // вихідний файл для обрізання
  const [preview, setPreview] = useState<string | null>(null); // результат обрізання
  const [error, setError] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<PixelArea | null>(null);
  const [isCropping, setIsCropping] = useState(false);

  // Звільняємо тимчасові адреси (object URL) при заміні та розмонтуванні
  useEffect(
    () => () => {
      if (source) URL.revokeObjectURL(source);
    },
    [source]
  );
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview]
  );

  const onSelect = (file: File | undefined) => {
    if (!file) return;
    const problem = validateImageFile(file);
    setError(problem);
    if (problem) return;
    setZoom(1);
    setCrop({ x: 0, y: 0 });
    setSource(URL.createObjectURL(file));
  };

  const apply = async () => {
    if (!source || !area) return;
    setIsCropping(true);
    try {
      const file = await cropImage(source, area);
      setPreview(URL.createObjectURL(file));
      onFileChange(file);
      setSource(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не вдалося обрізати зображення');
    } finally {
      setIsCropping(false);
    }
  };

  const shown = preview ?? currentUrl ?? null;

  return (
    <div>
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {shown && (
        <img
          src={shown}
          alt="Попередній перегляд обкладинки"
          className="mb-3 aspect-video w-full rounded-md border border-gray-200 object-cover dark:border-gray-700"
        />
      )}
      <div className="flex flex-wrap items-center gap-3">
        <label className="cursor-pointer rounded-md bg-gray-200 px-4 py-2 text-sm font-medium hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600">
          {shown ? 'Замінити зображення' : 'Обрати зображення'}
          <input
            type="file"
            accept="image/jpeg,image/png"
            className="sr-only"
            aria-label={`${label}: обрати файл`}
            onChange={(e) => {
              onSelect(e.target.files?.[0]);
              e.target.value = ''; // дозволяє обрати той самий файл повторно
            }}
          />
        </label>
        {shown && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setPreview(null);
              onFileChange(null);
              onRemove?.();
            }}
          >
            Прибрати
          </Button>
        )}
      </div>
      <p className="mt-1 text-xs text-gray-500">
        JPEG або PNG до 5 МБ. Зображення буде обрізано до пропорцій 16:9.
      </p>
      {error && (
        <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <Modal
        isOpen={source !== null}
        onClose={() => setSource(null)}
        title="Обрізання зображення"
        size="lg"
      >
        <div className="relative h-72 overflow-hidden rounded-md bg-gray-900">
          <Suspense fallback={<Loading />}>
            {source && (
              <Cropper
                image={source}
                crop={crop}
                zoom={zoom}
                aspect={aspect}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(_, pixels) => setArea(pixels)}
              />
            )}
          </Suspense>
        </div>
        <label className="mt-4 flex items-center gap-3 text-sm">
          Масштаб
          <input
            type="range"
            min={1}
            max={3}
            step={0.1}
            value={zoom}
            aria-label="Масштаб"
            onChange={(e) => setZoom(Number(e.target.value))}
            className="flex-1"
          />
        </label>
        <div className="mt-4 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setSource(null)}>
            Скасувати
          </Button>
          <Button onClick={() => void apply()} isLoading={isCropping} disabled={!area}>
            Застосувати
          </Button>
        </div>
      </Modal>
    </div>
  );
}
