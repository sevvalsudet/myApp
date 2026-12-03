/**
 * Media Catalog Foundation (Movies & Music)
 *
 * Designed as a clean abstraction layer so real external APIs
 * (e.g. TMDB for movies, iTunes/Spotify for music) can be plugged in later
 * without changing the UI or SQLite schema.
 *
 * Currently supplies curated sample artwork for testing and previewing
 * the Journal Archive Grid View.
 */

export const SAMPLE_MOVIE_COVERS = [
  'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=360&h=540&fit=crop',
  'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=360&h=540&fit=crop',
  'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=360&h=540&fit=crop',
  'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=360&h=540&fit=crop',
  'https://images.unsplash.com/photo-1542204165-65bf26472b9b?w=360&h=540&fit=crop',
];

export const SAMPLE_SONG_COVERS = [
  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=400&h=400&fit=crop',
];

function hashString(str = '') {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

const TMDB_API_KEY = process.env.EXPO_PUBLIC_TMDB_API_KEY || '';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/w500';

/**
 * Search real movies & TV series via TMDB API.
 * Returns an array of { id, title, year, mediaType, label, coverUri }.
 */
export async function searchMovies(query, limit = 6) {
  const trimmed = (query || '').trim();
  if (trimmed.length < 2 || !TMDB_API_KEY) return [];

  try {
    const url = `https://api.themoviedb.org/3/search/multi?api_key=${encodeURIComponent(
      TMDB_API_KEY
    )}&query=${encodeURIComponent(trimmed)}&include_adult=false&page=1`;
    const response = await fetch(url);
    if (!response.ok) return [];
    const data = await response.json();
    if (!Array.isArray(data.results)) return [];

    return data.results
      .filter(
        (item) =>
          (item.media_type === 'movie' || item.media_type === 'tv') &&
          (item.title || item.name)
      )
      .slice(0, limit)
      .map((item) => {
        const title = item.title || item.name;
        const rawDate = item.release_date || item.first_air_date || '';
        const year = rawDate ? rawDate.slice(0, 4) : '';
        const mediaType = item.media_type === 'tv' ? 'Series' : 'Movie';
        return {
          id: `${item.media_type}_${item.id}`,
          title,
          year,
          mediaType,
          label: year ? `${title} (${year})` : title,
          coverUri: item.poster_path
            ? `${TMDB_IMAGE_BASE}${item.poster_path}`
            : null,
        };
      });
  } catch (error) {
    console.warn('[MediaCatalog] TMDB movie search failed:', error);
    return [];
  }
}

/**
 * Search real songs via Apple's free iTunes Search API (no API key required).
 * Returns an array of { id, title, artist, label, coverUri }.
 */
export async function searchSongs(query, limit = 6) {
  const trimmed = (query || '').trim();
  if (trimmed.length < 2) return [];

  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
      trimmed
    )}&entity=song&limit=${limit}`;
    const response = await fetch(url);
    if (!response.ok) return [];
    const data = await response.json();
    if (!Array.isArray(data.results)) return [];

    return data.results
      .filter((item) => item.trackName && item.artistName)
      .map((item) => {
        const rawArt = item.artworkUrl100 || item.artworkUrl60 || null;
        const highResArt = rawArt
          ? rawArt.replace('100x100bb', '600x600bb').replace('60x60bb', '600x600bb')
          : null;
        return {
          id: String(item.trackId || `${item.trackName}_${item.artistName}`),
          title: item.trackName,
          artist: item.artistName,
          label: `${item.trackName} — ${item.artistName}`,
          coverUri: highResArt,
          previewUrl: item.previewUrl || null,
        };
      });
  } catch (error) {
    console.warn('[MediaCatalog] Song search failed:', error);
    return [];
  }
}

/**
 * Resolve a movie cover URI.
 * Uses stored API cover URI when available, otherwise falls back to a deterministic sample poster.
 */
export function resolveMovieCover(movieTitle, savedCoverUri = null) {
  if (savedCoverUri) return savedCoverUri;
  if (!movieTitle || !movieTitle.trim()) return null;
  const idx = hashString(movieTitle.trim().toLowerCase()) % SAMPLE_MOVIE_COVERS.length;
  return SAMPLE_MOVIE_COVERS[idx];
}

/**
 * Resolve a music album cover URI.
 * Uses stored API cover URI when available, otherwise falls back to a deterministic sample cover.
 */
export function resolveSongCover(songTitle, savedCoverUri = null) {
  if (savedCoverUri) return savedCoverUri;
  if (!songTitle || !songTitle.trim()) return null;
  const idx = hashString(songTitle.trim().toLowerCase()) % SAMPLE_SONG_COVERS.length;
  return SAMPLE_SONG_COVERS[idx];
}

/**
 * Demo sample entries used purely for previewing Movie/Music grid mode
 * when the selected notebook has no movie/music entries yet.
 */
export function getSampleArchiveMap(filterType, referenceDate = new Date()) {
  const map = {};
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();

  const buildKey = (y, m, d) =>
    `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  const prevMonthDate = new Date(year, month - 1, 1);
  const py = prevMonthDate.getFullYear();
  const pm = prevMonthDate.getMonth();

  if (filterType === 'movie') {
    map[buildKey(year, month, 2)] = {
      isSample: true,
      title: 'Past Lives',
      coverUri: SAMPLE_MOVIE_COVERS[0],
    };
    map[buildKey(py, pm, 11)] = {
      isSample: true,
      title: 'Before Sunrise',
      coverUri: SAMPLE_MOVIE_COVERS[1],
    };
    map[buildKey(py, pm, 19)] = {
      isSample: true,
      title: 'La La Land',
      coverUri: SAMPLE_MOVIE_COVERS[2],
    };
    map[buildKey(py, pm, 27)] = {
      isSample: true,
      title: 'In the Mood for Love',
      coverUri: SAMPLE_MOVIE_COVERS[3],
    };
  } else if (filterType === 'music') {
    map[buildKey(year, month, 1)] = {
      isSample: true,
      title: 'Cigarettes After Sex - Apocalypse',
      coverUri: SAMPLE_SONG_COVERS[0],
    };
    map[buildKey(py, pm, 8)] = {
      isSample: true,
      title: 'Frank Ocean - Pink + White',
      coverUri: SAMPLE_SONG_COVERS[1],
    };
    map[buildKey(py, pm, 15)] = {
      isSample: true,
      title: 'Lana Del Rey - Cinnamon Girl',
      coverUri: SAMPLE_SONG_COVERS[2],
    };
    map[buildKey(py, pm, 24)] = {
      isSample: true,
      title: 'Tame Impala - Feels Like We Only Go Backwards',
      coverUri: SAMPLE_SONG_COVERS[3],
    };
  }

  return map;
}
