import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { getEntryById, deleteEntry } from '../../database/db';
import { parsePhotoUris } from '../../utils/fileUtils';

/**
 * 6. Entry Detail Screen
 * Displays a single journal fragment from SQLite by ID.
 * Features top-right edit & delete buttons, and multi-photo horizontal display.
 */
export default function EntryDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [entry, setEntry] = useState(null);
  const [loading, setLoading] = useState(true);

  // Reload entry whenever screen comes into focus (e.g. after returning from edit)
  useFocusEffect(
    useCallback(() => {
      if (id) {
        loadEntry(id);
      }
    }, [id])
  );

  const loadEntry = (entryId) => {
    try {
      const record = getEntryById(entryId);
      setEntry(record);
    } catch (error) {
      console.error('Error fetching entry by id:', error);
    } finally {
      setLoading(false);
    }
  };

  // Navigate to edit screen with current entry ID
  const handleEdit = () => {
    if (entry) {
      router.push({
        pathname: '/entry/create',
        params: { id: entry.id },
      });
    }
  };

  // Delete entry with confirmation dialog
  const handleDelete = () => {
    Alert.alert(
      'Delete Fragment',
      'Are you sure you want to permanently delete this memory?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            try {
              deleteEntry(id);
              router.back();
            } catch (error) {
              console.error('Failed to delete entry:', error);
              Alert.alert('Error', 'Could not delete entry. Please try again.');
            }
          },
        },
      ]
    );
  };

  // Helper date/time formatting
  const formattedDateTime = entry?.createdAt
    ? new Date(entry.createdAt).toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  const photos = parsePhotoUris(entry?.photoUri);

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerContainer}>
          <Text style={styles.loadingText}>Loading fragment...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!entry) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.circleButton}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Text style={styles.backArrow}>‹</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.centerContainer}>
          <Text style={styles.notFoundTitle}>Fragment Not Found</Text>
          <Text style={styles.notFoundSub}>
            This memory may have been removed or does not exist.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.circleButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Text style={styles.backArrow}>‹</Text>
        </TouchableOpacity>

        {/* Notebook Tag */}
        <View style={styles.notebookBadge}>
          <Text style={styles.notebookBadgeText}>
            {entry.notebookName || entry.notebookId || 'daily things'}
          </Text>
        </View>

        {/* Single Action Buttons in Top Right: Edit & Red Delete X */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.circleButton}
            onPress={handleEdit}
            activeOpacity={0.7}
          >
            <Feather name="edit-2" size={15} color="#3E3834" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.circleButton}
            onPress={handleDelete}
            activeOpacity={0.7}
          >
            <Text style={[styles.actionEmoji, styles.deleteRedText]}>✕</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Journal Page Card */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.pageCard}>
          {/* Metadata Row: Date & Mood */}
          <View style={styles.metaRow}>
            <Text style={styles.metaText}>{formattedDateTime}</Text>
            {entry.mood ? (
              <View style={styles.moodPill}>
                <Text style={styles.moodPillText}>{entry.mood}</Text>
              </View>
            ) : null}
          </View>

          {/* Full Title (only displayed if provided) */}
          {entry.title &&
          entry.title.trim() !== '' &&
          entry.title !== 'Untitled Fragment' ? (
            <Text style={styles.entryTitle}>{entry.title}</Text>
          ) : null}

          <View style={styles.divider} />

          {/* Attached Photos: 1 photo = larger; >1 photos = smaller side-by-side scrollable */}
          {photos.length === 1 && (
            <View style={styles.singlePhotoContainer}>
              <Image
                source={{ uri: photos[0] }}
                style={styles.singlePhotoImage}
                resizeMode="cover"
              />
            </View>
          )}

          {photos.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.multiPhotosScroll}
            >
              {photos.map((uri, idx) => (
                <View key={`${uri}_${idx}`} style={styles.multiPhotoCard}>
                  <Image
                    source={{ uri }}
                    style={styles.multiPhotoImage}
                    resizeMode="cover"
                  />
                </View>
              ))}
            </ScrollView>
          )}

          {/* Full Body Content */}
          <Text style={styles.bodyText}>{entry.content}</Text>

          {/* Daily Highlights Section (Optional Info) */}
          {(entry.songOfTheDay || entry.movieOfTheDay || entry.quote) && (
            <View style={styles.highlightsCard}>
              <Text style={styles.highlightsCardTitle}>Daily Highlights</Text>
              {entry.songOfTheDay ? (
                <View style={styles.highlightLine}>
                  <Text style={styles.highlightLineTag}>song ·</Text>
                  <Text style={styles.highlightLineText}>
                    {entry.songOfTheDay}
                  </Text>
                </View>
              ) : null}
              {entry.movieOfTheDay ? (
                <View style={styles.highlightLine}>
                  <Text style={styles.highlightLineTag}>movie ·</Text>
                  <Text style={styles.highlightLineText}>
                    {entry.movieOfTheDay}
                  </Text>
                </View>
              ) : null}
              {entry.quote ? (
                <View style={styles.highlightLine}>
                  <Text style={styles.highlightLineTag}>quote ·</Text>
                  <Text style={styles.highlightLineText}>
                    “{entry.quote}”
                  </Text>
                </View>
              ) : null}
            </View>
          )}

          <View style={styles.cardFooter}>
            <Text style={styles.endStamp}>— fragment end —</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontFamily: 'System',
  },
  notFoundTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'System',
    marginBottom: 8,
  },
  notFoundSub: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontFamily: 'System',
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  circleButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  backArrow: {
    fontSize: 26,
    color: Colors.text,
    lineHeight: 28,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionEmoji: {
    fontSize: 16,
    color: Colors.text,
  },
  deleteRedText: {
    color: '#E04B4B',
    fontWeight: '700',
  },
  notebookBadge: {
    backgroundColor: Colors.accentPill,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  notebookBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primaryDark,
    fontFamily: 'System',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 40,
  },
  pageCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  metaText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontFamily: 'System',
    fontWeight: '600',
  },
  moodPill: {
    backgroundColor: Colors.accentPill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  moodPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.primaryDark,
    fontFamily: 'System',
  },
  entryTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
    marginBottom: 6,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderSubtle,
    marginVertical: 14,
  },

  // Single Photo: larger
  singlePhotoContainer: {
    width: '100%',
    height: 220,
    borderRadius: 16,
    marginBottom: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  singlePhotoImage: {
    width: '100%',
    height: '100%',
  },

  // Multi Photos: smaller side-by-side scrollable
  multiPhotosScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 14,
    marginBottom: 8,
  },
  multiPhotoCard: {
    width: 140,
    height: 185,
    borderRadius: 14,
    marginRight: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  multiPhotoImage: {
    width: '100%',
    height: '100%',
  },

  bodyText: {
    fontSize: 15,
    color: Colors.text,
    lineHeight: 26,
    fontFamily: 'System',
  },
  highlightsCard: {
    marginTop: 20,
    padding: 14,
    backgroundColor: Colors.surfaceWarm,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  highlightsCardTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'System',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  highlightLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  highlightLineTag: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
    fontFamily: 'System',
    textTransform: 'uppercase',
  },
  highlightLineText: {
    flex: 1,
    fontSize: 13,
    color: Colors.text,
    fontFamily: 'System',
  },
  cardFooter: {
    marginTop: 28,
    alignItems: 'center',
  },
  endStamp: {
    fontSize: 12,
    color: Colors.textMuted,
    fontFamily: 'System',
    fontStyle: 'italic',
  },
});
