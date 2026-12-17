export interface CompressedImage {
  id: string;
  dataUrl: string;
  name: string;
  originalSizeKb: number;
  compressedSizeKb: number;
  width: number;
  height: number;
}

/**
 * Resizes and compresses an image file on the client using Canvas
 * to maxDimension (default 800px) before sending to the AI Vision API.
 */
export async function compressImageFile(
  file: File,
  maxDimension = 800,
  quality = 0.82
): Promise<CompressedImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => reject(new Error("تعذر قراءة ملف الصورة."));

    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error("ملف الصورة غير صالح أو تالف."));

      img.onload = () => {
        let { width, height } = img;

        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("تعذر تهيئة معالج الصور في المتصفح."));
          return;
        }

        // Fill white background for transparent PNGs converted to JPEG
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        const compressedBytes = Math.round((dataUrl.length * 3) / 4);

        resolve({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          dataUrl,
          name: file.name,
          originalSizeKb: Math.max(1, Math.round(file.size / 1024)),
          compressedSizeKb: Math.max(1, Math.round(compressedBytes / 1024)),
          width,
          height,
        });
      };

      img.src = event.target?.result as string;
    };

    reader.readAsDataURL(file);
  });
}

/**
 * Creates a lightweight thumbnail (max 180px) so localStorage history stays small.
 */
export async function createHistoryThumbnail(
  dataUrl: string,
  maxDimension = 180
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve("");
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve("");
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", 0.65));
    };
    img.src = dataUrl;
  });
}
