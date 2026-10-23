/**
 * Image processing utilities for icon and screenshot uploads
 * Handles client-side scaling, aspect ratio preservation, and compression to prevent localStorage quota overflows.
 */

export interface ImageProcessingOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  mimeType?: 'image/webp' | 'image/jpeg' | 'image/png';
}

/**
 * Validates and compresses an uploaded image file (icon or screenshot)
 * returning a lightweight Base64 Data URL.
 */
export async function processUploadedImage(
  file: File,
  preset: 'icon' | 'screenshot' = 'screenshot',
  options?: ImageProcessingOptions
): Promise<string> {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Por favor, selecione um arquivo de imagem válido (PNG, JPG, WebP ou SVG).');
  }

  // Preserve SVG vectors directly as data URLs without rasterizing
  if (file.type === 'image/svg+xml') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('Falha ao ler o arquivo vetorial SVG.'));
      reader.readAsDataURL(file);
    });
  }

  const maxWidth = options?.maxWidth || (preset === 'icon' ? 512 : 1600);
  const maxHeight = options?.maxHeight || (preset === 'icon' ? 512 : 1200);
  const quality = options?.quality || (preset === 'icon' ? 0.92 : 0.85);

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      if (!rawDataUrl) {
        reject(new Error('Falha ao obter os dados da imagem.'));
        return;
      }

      const img = new Image();
      img.onload = () => {
        let { width, height } = img;

        // If the image is already small, we still ensure reasonable size
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          // Canvas 2D not supported, fallback to raw data URL
          resolve(rawDataUrl);
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        try {
          let outputUrl = canvas.toDataURL('image/webp', quality);
          // Fallback if browser doesn't export webp
          if (!outputUrl.startsWith('data:image/webp')) {
            outputUrl = canvas.toDataURL('image/jpeg', quality);
          }
          resolve(outputUrl);
        } catch {
          resolve(rawDataUrl);
        }
      };

      img.onerror = () => reject(new Error('Não foi possível decodificar o arquivo de imagem. Verifique se o arquivo está corrompido.'));
      img.src = rawDataUrl;
    };

    reader.onerror = () => reject(new Error('Erro ao ler o arquivo no dispositivo.'));
    reader.readAsDataURL(file);
  });
}
