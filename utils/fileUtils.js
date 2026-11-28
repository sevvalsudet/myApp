import * as FileSystem from 'expo-file-system';

/**
 * Save an image to the device's permanent local document directory.
 * This ensures photos remain accessible offline even after app restarts.
 * @param {string} temporaryUri - URI from image picker
 * @returns {Promise<string|null>} Permanent local file URI
 */
export async function saveImageLocally(temporaryUri) {
  if (!temporaryUri) return null;

  try {
    const fileName = `journal_${Date.now()}.jpg`;
    const destination = `${FileSystem.documentDirectory}${fileName}`;

    await FileSystem.copyAsync({
      from: temporaryUri,
      to: destination,
    });

    return destination;
  } catch (error) {
    console.error('Failed to copy image to local storage:', error);
    return temporaryUri;
  }
}
