import * as FileSystem from 'expo-file-system/legacy';

/**
 * Save an image to the device's permanent local document directory.
 * Ensures the photo remains accessible offline even after app restarts.
 *
 * @param {string} temporaryUri - Temporary URI from ImagePicker
 * @returns {Promise<string|null>} Permanent local file URI
 */
export async function saveImageLocally(temporaryUri) {
  if (!temporaryUri) return null;

  // If it's already in the permanent document directory, return it as-is
  if (
    FileSystem.documentDirectory &&
    temporaryUri.startsWith(FileSystem.documentDirectory)
  ) {
    return temporaryUri;
  }

  try {
    const docDir = FileSystem.documentDirectory;
    if (!docDir) {
      return temporaryUri;
    }

    // Generate unique local filename
    const cleanExtension = temporaryUri.split('.').pop()?.split('?')[0] || 'jpg';
    const fileName = `fragment_${Date.now()}_${Math.floor(Math.random() * 10000)}.${cleanExtension}`;
    const destination = `${docDir}${fileName}`;

    await FileSystem.copyAsync({
      from: temporaryUri,
      to: destination,
    });

    console.log('[FileSystem] Photo saved locally to:', destination);
    return destination;
  } catch (error) {
    console.error('[FileSystem] Failed to copy image to local document storage:', error);
    // Fallback to the temporary URI if copy fails
    return temporaryUri;
  }
}

/**
 * Delete a local photo file from document storage if needed
 * @param {string} fileUri
 */
export async function deleteLocalImage(fileUri) {
  if (!fileUri) return;
  try {
    const docDir = FileSystem.documentDirectory;
    if (docDir && fileUri.startsWith(docDir)) {
      await FileSystem.deleteAsync(fileUri, { idempotent: true });
      console.log('[FileSystem] Local photo deleted:', fileUri);
    }
  } catch (error) {
    console.error('[FileSystem] Failed to delete local image:', error);
  }
}

/**
 * Safely parse photoUri string (supports both JSON array string and single URI string)
 * @param {string|null} photoUri
 * @returns {Array<string>} Array of photo URIs
 */
export function parsePhotoUris(photoUri) {
  if (!photoUri) return [];
  try {
    const parsed = JSON.parse(photoUri);
    if (Array.isArray(parsed)) {
      return parsed.filter(Boolean);
    }
  } catch (_) {}
  return [photoUri];
}
