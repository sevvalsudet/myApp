import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  useAudioPlayer,
  useAudioPlayerStatus,
  setAudioModeAsync,
} from 'expo-audio';
import { searchSongs, resolveSongCover } from '../utils/mediaCatalog';

const PREVIEW_MAX_SECONDS = 10;

/**
 * Seamless Song Preview Row (no box / no border / no progress bar).
 * Plays 10 seconds of the song preview when tapping the album cover play button, then stops.
 */
export default function SongPreviewCard({
  songLabel,
  coverUri = null,
  previewUrl = null,
  onRemove = null,
  style = null,
}) {
  const [resolvedPreviewUrl, setResolvedPreviewUrl] = useState(previewUrl || null);
  const [resolvedCover, setResolvedCover] = useState(
    coverUri || resolveSongCover(songLabel)
  );
  const [fetchingPreview, setFetchingPreview] = useState(false);
  const pendingAutoPlayRef = useRef(false);

  useEffect(() => {
    setResolvedPreviewUrl(previewUrl || null);
    setResolvedCover(coverUri || resolveSongCover(songLabel));
  }, [previewUrl, coverUri, songLabel]);

  const player = useAudioPlayer(resolvedPreviewUrl || null, {
    updateInterval: 250,
  });
  const status = useAudioPlayerStatus(player);

  const isPlaying = Boolean(status?.playing);
  const currentTime = status?.currentTime || 0;

  // Auto-play once fallback preview URL finishes loading
  useEffect(() => {
    if (pendingAutoPlayRef.current && resolvedPreviewUrl) {
      pendingAutoPlayRef.current = false;
      try {
        player.seekTo(0);
        player.play();
      } catch (err) {
        console.warn('[SongPreviewCard] Autoplay error:', err);
      }
    }
  }, [resolvedPreviewUrl, player]);

  // Stop automatically after 10 seconds and reset to start
  useEffect(() => {
    if (isPlaying && currentTime >= PREVIEW_MAX_SECONDS) {
      try {
        player.pause();
        player.seekTo(0);
      } catch (_) {}
    }
  }, [isPlaying, currentTime, player]);

  const handleTogglePlay = async () => {
    try {
      await setAudioModeAsync({ playsInSilentMode: true });

      if (isPlaying) {
        player.pause();
        return;
      }

      if (resolvedPreviewUrl) {
        if (currentTime >= PREVIEW_MAX_SECONDS - 0.3 || status?.didJustFinish) {
          player.seekTo(0);
        }
        player.play();
        return;
      }

      setFetchingPreview(true);
      const results = await searchSongs(songLabel, 1);
      setFetchingPreview(false);

      if (results.length > 0 && results[0].previewUrl) {
        if (!coverUri && results[0].coverUri) {
          setResolvedCover(results[0].coverUri);
        }
        pendingAutoPlayRef.current = true;
        setResolvedPreviewUrl(results[0].previewUrl);
      }
    } catch (error) {
      setFetchingPreview(false);
      console.warn('[SongPreviewCard] Playback error:', error);
    }
  };

  const [trackTitle, artistName] = (() => {
    const str = (songLabel || '').trim();
    if (str.includes(' — ')) {
      const idx = str.indexOf(' — ');
      return [str.slice(0, idx), str.slice(idx + 3)];
    }
    if (str.includes(' - ')) {
      const idx = str.indexOf(' - ');
      return [str.slice(0, idx), str.slice(idx + 3)];
    }
    return [str, null];
  })();

  return (
    <View style={[styles.row, style]}>
      <TouchableOpacity
        style={styles.coverWrap}
        onPress={handleTogglePlay}
        activeOpacity={0.85}
      >
        {resolvedCover ? (
          <Image
            source={{ uri: resolvedCover }}
            style={styles.coverImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.coverPlaceholder}>
            <Feather name="music" size={16} color="#8A8077" />
          </View>
        )}

        <View style={styles.playOverlay}>
          {fetchingPreview ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Feather
              name={isPlaying ? 'pause' : 'play'}
              size={11}
              color="#FFFFFF"
              style={!isPlaying ? { marginLeft: 1.5 } : undefined}
            />
          )}
        </View>
      </TouchableOpacity>

      <View style={styles.infoCol}>
        <Text style={styles.trackTitle} numberOfLines={1}>
          {trackTitle}
        </Text>
        {artistName ? (
          <Text style={styles.artistName} numberOfLines={1}>
            {artistName}
          </Text>
        ) : null}
      </View>

      {onRemove && (
        <TouchableOpacity
          style={styles.removeBtn}
          onPress={() => {
            try {
              player.pause();
            } catch (_) {}
            onRemove();
          }}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Feather name="x" size={15} color="#8A8077" />
        </TouchableOpacity>
      )}
    </View>
  );
}

const COVER_SIZE = 36;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 2,
    gap: 10,
  },
  coverWrap: {
    width: COVER_SIZE,
    height: COVER_SIZE,
    borderRadius: 7,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#E9E3D8',
  },
  coverImage: {
    width: COVER_SIZE,
    height: COVER_SIZE,
  },
  coverPlaceholder: {
    width: COVER_SIZE,
    height: COVER_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playOverlay: {
    position: 'absolute',
    top: (COVER_SIZE - 20) / 2,
    left: (COVER_SIZE - 20) / 2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(28, 25, 22, 0.62)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCol: {
    flex: 1,
    justifyContent: 'center',
  },
  trackTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2C2724',
    fontFamily: 'System',
  },
  artistName: {
    fontSize: 11,
    color: '#8A8077',
    fontFamily: 'System',
    marginTop: 1,
  },
  removeBtn: {
    padding: 4,
  },
});
