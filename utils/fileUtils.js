import * as FileSystem from 'expo-file-system/legacy';

/**
 * Rebase a stored local photo URI onto the current app container's documentDirectory.
 * On iOS (and across Expo Go updates), the sandbox container UUID in
 * `file:///var/mobile/Containers/Data/Application/<UUID>/Documents/...` changes,
 * breaking previously saved absolute paths even though the files are still in documentDirectory.
 *
 * @param {string} uri
 * @param {string|null} [docDirOverride] - optional override for unit testing
 * @returns {string}
 */
export function resolveLocalImageUri(uri, docDirOverride = undefined) {
  if (!uri || typeof uri !== 'string') return '';
  const trimmed = uri.trim();
  if (!trimmed) return '';

  // Remote or system asset URIs stay untouched
  if (/^(https?:|data:|ph:|assets-library:|content:)/i.test(trimmed)) {
    return trimmed;
  }

  const docDir =
    docDirOverride !== undefined ? docDirOverride : FileSystem.documentDirectory;
  if (!docDir) {
    return trimmed;
  }

  const normalizedDocDir = docDir.endsWith('/') ? docDir : `${docDir}/`;

  // Already pointing to the current document directory
  if (trimmed.startsWith(normalizedDocDir)) {
    return trimmed;
  }

  // Relative filename stored without path (e.g. "fragment_123_456.jpg")
  if (!trimmed.includes('://') && !trimmed.startsWith('/')) {
    return `${normalizedDocDir}${trimmed}`;
  }

  // Previously saved fragment photo with an outdated iOS container UUID
  const fileName = trimmed.split('/').pop()?.split('?')[0];
  if (
    fileName &&
    (fileName.startsWith('fragment_') ||
      trimmed.includes('/Documents/') ||
      trimmed.includes('/ExponentExperienceData/'))
  ) {
    return `${normalizedDocDir}${fileName}`;
  }

  return trimmed;
}

/**
 * Save an image to the device's permanent local document directory.
 * Ensures the photo remains accessible offline even after app restarts.
 *
 * @param {string} temporaryUri - Temporary URI from ImagePicker
 * @returns {Promise<string|null>} Permanent local file URI
 */
export async function saveImageLocally(temporaryUri) {
  if (!temporaryUri) return null;

  const docDir = FileSystem.documentDirectory;
  const normalizedDocDir = docDir
    ? docDir.endsWith('/')
      ? docDir
      : `${docDir}/`
    : null;

  // If it's already in the current permanent document directory, return it as-is
  if (normalizedDocDir && temporaryUri.startsWith(normalizedDocDir)) {
    return temporaryUri;
  }

  try {
    if (!normalizedDocDir) {
      return temporaryUri;
    }

    // Generate unique local filename with safe extension
    const rawExt = temporaryUri.split('.').pop()?.split('?')[0]?.toLowerCase() || '';
    const cleanExtension = /^[a-z0-9]{2,5}$/.test(rawExt) ? rawExt : 'jpg';
    const fileName = `fragment_${Date.now()}_${Math.floor(Math.random() * 10000)}.${cleanExtension}`;
    const destination = `${normalizedDocDir}${fileName}`;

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
    const resolved = resolveLocalImageUri(fileUri);
    const docDir = FileSystem.documentDirectory;
    if (docDir && resolved.startsWith(docDir)) {
      await FileSystem.deleteAsync(resolved, { idempotent: true });
      console.log('[FileSystem] Local photo deleted:', resolved);
    }
  } catch (error) {
    console.error('[FileSystem] Failed to delete local image:', error);
  }
}

/**
 * Safely parse photoUri string (supports both JSON array string and single URI string)
 * and rebase any outdated iOS container paths to the current documentDirectory.
 * @param {string|null} photoUri
 * @returns {Array<string>} Array of resolved photo URIs
 */
export function parsePhotoUris(photoUri) {
  if (!photoUri) return [];
  try {
    const parsed = JSON.parse(photoUri);
    if (Array.isArray(parsed)) {
      return parsed
        .filter(Boolean)
        .map((uri) => resolveLocalImageUri(uri))
        .filter(Boolean);
    }
  } catch (_) {}
  const resolved = resolveLocalImageUri(photoUri);
  return resolved ? [resolved] : [];
}
