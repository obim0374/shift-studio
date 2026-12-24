// Pure validation functions: the browser UI and tests use the same rules.
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MIN_EDGE = 256;
export const MAX_EDGE = 4096;
const FORMATS = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function validateReferenceFile(file) {
  if (!file || !FORMATS.has(file.type)) {
    return 'Choose a JPG, PNG or WebP image.';
  }
  if (file.size <= 0) return 'This file is empty.';
  if (file.size > MAX_IMAGE_BYTES) return 'Choose an image smaller than 8 MB.';
  return null;
}

export function validateReferenceDimensions(width, height) {
  if (!Number.isInteger(width) || !Number.isInteger(height)
      || Math.min(width, height) < MIN_EDGE) {
    return 'Use an image at least 256 × 256 pixels.';
  }
  if (Math.max(width, height) > MAX_EDGE) {
    return 'Use an image no larger than 4096 pixels on either side.';
  }
  return null;
}

export function validateFaceCount(count) {
  if (count === 1) return null;
  if (count === 0) return 'No face detected. Choose a clear, front-facing portrait.';
  return 'More than one face detected. Choose an image with one face.';
}
