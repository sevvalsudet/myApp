import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { resolveMovieCover } from '../utils/mediaCatalog';

/**
 * Seamless Movie / Series Preview Row (no box / no border, blends directly into page).
 */
export default function MoviePreviewCard({
  movieLabel,
  coverUri = null,
  onRemove = null,
  style = null,
}) {
  const posterUri = coverUri || resolveMovieCover(movieLabel);

  return (
    <View style={[styles.row, style]}>
      {posterUri ? (
        <Image
          source={{ uri: posterUri }}
          style={styles.posterImage}
          resizeMode="cover"
        />
      ) : (
        <View style={styles.posterPlaceholder}>
          <Feather name="film" size={14} color="#8A8077" />
        </View>
      )}

      <View style={styles.infoCol}>
        <Text style={styles.movieTitle} numberOfLines={1}>
          {movieLabel}
        </Text>
        <View style={styles.metaRow}>
          <Feather name="film" size={10} color="#8A8077" />
          <Text style={styles.metaText}>watched</Text>
        </View>
      </View>

      {onRemove && (
        <TouchableOpacity
          style={styles.removeBtn}
          onPress={onRemove}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Feather name="x" size={15} color="#8A8077" />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingVertical: 2,
    gap: 10,
  },
  posterImage: {
    width: 36,
    height: 54,
    borderRadius: 7,
    backgroundColor: '#E9E3D8',
  },
  posterPlaceholder: {
    width: 36,
    height: 54,
    borderRadius: 7,
    backgroundColor: '#E9E3D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCol: {
    flex: 1,
    justifyContent: 'center',
  },
  movieTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2C2724',
    fontFamily: 'System',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  metaText: {
    fontSize: 10,
    color: '#8A8077',
    fontFamily: 'System',
  },
  removeBtn: {
    padding: 4,
  },
});
