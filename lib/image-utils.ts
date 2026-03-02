
/**
 * Computes a simple perceptual hash (Average Hash) for an image.
 * Resizes to 32x32, converts to grayscale, computes average pixel value,
 * and creates a binary string based on comparison with average.
 */
export async function computeImageHash(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    
    img.onload = () => {
      const size = 32;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('Could not get canvas context'));
        return;
      }

      // Draw image resized
      ctx.drawImage(img, 0, 0, size, size);
      URL.revokeObjectURL(url);

      const imageData = ctx.getImageData(0, 0, size, size);
      const data = imageData.data;
      let total = 0;
      const grayData = [];

      // Convert to grayscale and calculate total brightness
      for (let i = 0; i < data.length; i += 4) {
        // Simple luminance formula
        const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
        grayData.push(avg);
        total += avg;
      }

      const averageBrightness = total / grayData.length;
      
      // Create hash string
      let hash = '';
      for (let i = 0; i < grayData.length; i++) {
        hash += grayData[i] >= averageBrightness ? '1' : '0';
      }

      resolve(hash);
    };

    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };

    img.src = url;
  });
}

/**
 * Calculates the Hamming distance between two binary hash strings.
 * Returns the percentage of similarity (0 to 100).
 */
export function calculateSimilarity(hash1: string, hash2: string): number {
  if (hash1.length !== hash2.length) return 0;
  
  let matchingBits = 0;
  for (let i = 0; i < hash1.length; i++) {
    if (hash1[i] === hash2[i]) {
      matchingBits++;
    }
  }
  
  return (matchingBits / hash1.length) * 100;
}
