/**
 * Utility for reading, resizing, and compressing image files from device gallery/storage.
 * Ensures fast loading, crystal-clear display, and keeps stored app data lightweight.
 */

export interface ImageResizeOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  mimeType?: 'image/jpeg' | 'image/png' | 'image/webp';
}

/**
 * Reads a File from an <input type="file"> and returns an optimized Data URL.
 */
export async function processImageFile(
  file: File,
  options: ImageResizeOptions = {}
): Promise<string> {
  const {
    maxWidth = 1280,
    maxHeight = 1280,
    quality = 0.85,
    mimeType = 'image/jpeg',
  } = options;

  if (!file.type.startsWith('image/')) {
    throw new Error('O arquivo selecionado não é uma imagem válida.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (!result) {
        reject(new Error('Falha ao ler arquivo de imagem.'));
        return;
      }

      const img = new Image();
      img.onload = () => {
        try {
          let { width, height } = img;

          // Scale down if dimensions exceed maximums
          if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            // Fallback to raw data url if canvas context unavailable
            resolve(result);
            return;
          }

          // If output is JPEG, paint white background to avoid black transparency
          if (mimeType === 'image/jpeg') {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, width, height);
          }

          ctx.drawImage(img, 0, 0, width, height);

          // If source was PNG and user didn't force JPEG, we can preserve PNG for small icons
          const targetMime = file.type === 'image/png' && width <= 256 && height <= 256 ? 'image/png' : mimeType;
          const compressedDataUrl = canvas.toDataURL(targetMime, quality);
          resolve(compressedDataUrl);
        } catch (err) {
          // In case canvas conversion fails, fallback safely to original data URL
          resolve(result);
        }
      };

      img.onerror = () => {
        reject(new Error('Não foi possível processar os dados da imagem.'));
      };

      img.src = result;
    };

    reader.onerror = () => {
      reject(new Error('Erro durante a leitura do arquivo no dispositivo.'));
    };

    reader.readAsDataURL(file);
  });
}

/**
 * Prepares an app icon (max 384x384, sharp, lightweight)
 */
export async function processAppIconFile(file: File): Promise<string> {
  return processImageFile(file, {
    maxWidth: 384,
    maxHeight: 384,
    quality: 0.9,
    mimeType: 'image/jpeg',
  });
}

/**
 * Prepares a screenshot image (max 1280x1280, clear, responsive)
 */
export async function processScreenshotFile(file: File): Promise<string> {
  return processImageFile(file, {
    maxWidth: 1280,
    maxHeight: 1280,
    quality: 0.84,
    mimeType: 'image/jpeg',
  });
}
