import { storage, ref, uploadBytes, getDownloadURL } from '../firebase';

export const DEFAULT_IMGBB_API_KEY = '0ed362f7b26c6543842d623509ae8c64';

export function getImgbbApiKey(): string {
  // Check localStorage first (user-configurable in Admin or settings), then environment, then hardcoded default
  const storedKey = localStorage.getItem('imgbb_custom_api_key');
  if (storedKey && storedKey.trim().length > 5) {
    return storedKey.trim();
  }
  return (import.meta.env.VITE_IMGBB_API_KEY as string) || DEFAULT_IMGBB_API_KEY;
}

export function setImgbbApiKey(key: string): void {
  if (key && key.trim()) {
    localStorage.setItem('imgbb_custom_api_key', key.trim());
  } else {
    localStorage.removeItem('imgbb_custom_api_key');
  }
}

/**
 * Uploads an image using ImgBB API (if key available or provided).
 * Falls back safely to Firebase Storage or compressed client-side data URL
 * so that project posting NEVER fails.
 */
export async function processAndUploadImage(
  file: File,
  sellerId: string,
  progressCallback?: (statusText: string) => void
): Promise<string> {
  // 1. Always compress image first to keep payload fast and lightweight
  progressCallback?.('Optimizing image...');
  const compressedDataUrl = await compressImage(file, 1280, 0.85);

  const imgbbKey = getImgbbApiKey();

  // 2. Attempt ImgBB API upload if key is configured or can be used
  if (imgbbKey) {
    try {
      progressCallback?.('Uploading to ImgBB...');
      // Extract base64 part
      const base64Data = compressedDataUrl.split(',')[1];
      const formData = new FormData();
      formData.append('image', base64Data);

      const res = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(imgbbKey)}`, {
        method: 'POST',
        body: formData,
      });

      const json = await res.json();
      if (json && json.success && json.data && json.data.url) {
        return json.data.url;
      } else {
        console.warn('ImgBB API returned non-success response:', json);
      }
    } catch (imgbbErr) {
      console.warn('ImgBB API upload encountered network or auth error, trying fallback:', imgbbErr);
    }
  }

  // 3. Fallback: Firebase Storage
  try {
    progressCallback?.('Saving image...');
    const response = await fetch(compressedDataUrl);
    const blob = await response.blob();
    const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const storagePath = `projects/${sellerId}/${Date.now()}_${safeName}`;
    const fileRef = ref(storage, storagePath);

    await uploadBytes(fileRef, blob, {
      contentType: 'image/jpeg',
    });

    const downloadUrl = await getDownloadURL(fileRef);
    return downloadUrl;
  } catch (err) {
    console.warn('Firebase Storage not reachable, using direct compressed web data URL:', err);
    // Return compressed base64 data URL so listing submission never fails
    return compressedDataUrl;
  }
}

function compressImage(file: File, maxDimension: number, quality: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(img.src);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = (error) => reject(error);
    };
    reader.onerror = (error) => reject(error);
  });
}
