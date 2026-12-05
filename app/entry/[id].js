import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Pressable,
  Alert,
  Image,
  Share,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { getEntryById, deleteEntry } from '../../database/db';
import { parsePhotoUris } from '../../utils/fileUtils';
import { MONTH_NAMES } from '../../utils/dateUtils';
import SongPreviewCard from '../../components/SongPreviewCard';
import MoviePreviewCard from '../../components/MoviePreviewCard';

const JOURNAL_BG = '#F6F2EA';
const JOURNAL_SURFACE = '#FAF7F1';
const JOURNAL_LINE = '#E3DCD1';
const JOURNAL_TEXT = '#2C2724';
const JOURNAL_MUTED = '#8A8077';

function formatMonthDay(isoString) {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '';
    return `${MONTH_NAMES[d.getMonth()].slice(0, 3).toLowerCase()} ${d.getDate()}`;
  } catch (_) {
    return '';
  }
}

function formatTime24(isoString) {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch (_) {
    return '';
  }
}

/**
 * 6. Entry Detail Screen
 * Seamless paper layout matching Journal screen (no cards/shadows).
 * Tapping title, content, or "+ add to note" immediately opens the full editor (entry/create)
 * with photo, music, movie, quote, and photo removal support.
 */
export default function EntryDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();

  // Fit 2 full photos + 1/4 of the 3rd photo inside the right content column
  const multiPhotoWidth = Math.floor((screenWidth - 40 - 58 - 16) / 2.25);
  const multiPhotoHeight = Math.round(multiPhotoWidth * 1.32);

  const [entry, setEntry] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadEntry = useCallback((entryId) => {
    try {
      const record = getEntryById(entryId);
      setEntry(record);
    } catch (error) {
      console.error('Error fetching entry by id:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (id) {
        loadEntry(id);
      }
    }, [id, loadEntry])
  );

  // Open full editor (identical to New Entry screen, with photo removal & highlights)
  const handleOpenEditor = () => {
    if (!entry) return;
    router.push({
      pathname: '/entry/create',
      params: { id: entry.id },
    });
  };

  const handleShare = async () => {
    if (!entry) return;
    try {
      const hasTitle =
        entry.title &&
        entry.title.trim() !== '' &&
        entry.title !== 'Untitled Fragment';
      const prefix = hasTitle ? `${entry.title}\n\n` : '';
      await Share.share({
        message: `${prefix}${entry.content || ''}`,
      });
    } catch (error) {
      console.error('Share failed:', error);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Note',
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

  const handleMoreMenu = () => {
    Alert.alert('Note Options', undefined, [
      {
        text: 'Edit Note',
        onPress: handleOpenEditor,
      },
      {
        text: 'Share',
        onPress: handleShare,
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: handleDelete,
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const photos = parsePhotoUris(entry?.photoUri);

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerContainer}>
          <Text style={styles.loadingText}>Loading note...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!entry) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Feather name="chevron-left" size={26} color={JOURNAL_TEXT} />
          </TouchableOpacity>
        </View>
        <View style={styles.centerContainer}>
          <Text style={styles.notFoundTitle}>Note Not Found</Text>
          <Text style={styles.notFoundSub}>
            This memory may have been removed or does not exist.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const displayTitle =
    entry.title &&
    entry.title.trim() !== '' &&
    entry.title !== 'Untitled Fragment'
      ? entry.title
      : null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {/* Top Minimal Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Feather name="chevron-left" size={26} color={JOURNAL_TEXT} />
        </TouchableOpacity>

        <View style={styles.headerPill}>
          <TouchableOpacity
            style={styles.headerPillBtn}
            onPress={handleShare}
            activeOpacity={0.7}
          >
            <Feather name="send" size={16} color={JOURNAL_TEXT} />
          </TouchableOpacity>
          <View style={styles.headerPillDivider} />
          <TouchableOpacity
            style={styles.headerPillBtn}
            onPress={handleMoreMenu}
            activeOpacity={0.7}
          >
            <Feather name="more-horizontal" size={18} color={JOURNAL_TEXT} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { flexGrow: 1 }]}
        showsVerticalScrollIndicator={false}
      >
        <Pressable style={{ flex: 1 }} onPress={handleOpenEditor}>
        {/* Notebook label & Note Title */}
        <View style={styles.titleBlock}>
          <Text style={styles.notebookSubLabel}>
            {entry.notebookName || 'daily things'}
          </Text>

          <TouchableOpacity activeOpacity={0.7} onPress={handleOpenEditor}>
            <Text
              style={[
                styles.titleDisplay,
                !displayTitle && styles.titlePlaceholder,
              ]}
            >
              {displayTitle || 'untitled note'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Timeline Row: Date + Time + Vertical Line on Left, Photos & Body on Right */}
        <View style={styles.timelineBlock}>
          <Text style={styles.dateHeading}>
            {formatMonthDay(entry.createdAt)}
          </Text>
          <View style={styles.shortTopLine} />

          <View style={styles.timelineMainRow}>
            {/* Left Column: Time + Vertical Timeline Line */}
            <View style={styles.leftRail}>
              <Text style={styles.timeText}>
                {formatTime24(entry.createdAt)}
              </Text>
              <View style={styles.verticalLine} />
            </View>

            {/* Right Column: Photos + Seamless Body */}
            <View style={styles.rightContent}>
              {photos.length > 0 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.photosScroll}
                >
                  {photos.map((uri, idx) => (
                    <TouchableOpacity
                      key={`${uri}_${idx}`}
                      activeOpacity={0.85}
                      onPress={handleOpenEditor}
                    >
                      <Image
                        source={{ uri }}
                        style={[
                          styles.photoCard,
                          photos.length > 1 && {
                            width: multiPhotoWidth,
                            height: multiPhotoHeight,
                          },
                          photos.length === 1 && styles.photoCardSingle,
                        ]}
                        resizeMode="cover"
                      />
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}

              {Boolean(entry.content && entry.content.trim()) && (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleOpenEditor}
                >
                  <Text style={styles.bodyText}>{entry.content}</Text>
                </TouchableOpacity>
              )}

              {/* Playable Song Preview Card (15s preview on album cover) */}
              {entry.songOfTheDay ? (
                <SongPreviewCard
                  songLabel={entry.songOfTheDay}
                  coverUri={entry.songCoverUri}
                  previewUrl={entry.songPreviewUrl}
                  style={{ marginTop: 16 }}
                />
              ) : null}

              {/* Movie / Series Poster Card */}
              {entry.movieOfTheDay ? (
                <MoviePreviewCard
                  movieLabel={entry.movieOfTheDay}
                  coverUri={entry.movieCoverUri}
                  style={{ marginTop: 10 }}
                />
              ) : null}

              {/* Optional Quote Highlight */}
              {entry.quote ? (
                <TouchableOpacity
                  style={styles.highlightsBlock}
                  activeOpacity={0.8}
                  onPress={handleOpenEditor}
                >
                  <View style={styles.highlightRow}>
                    <Feather
                      name="message-square"
                      size={12}
                      color={JOURNAL_MUTED}
                    />
                    <Text style={styles.highlightText}>“{entry.quote}”</Text>
                  </View>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          {/* Bottom "+ add to note" prompt */}
          <TouchableOpacity
            style={styles.addToNoteRow}
            activeOpacity={0.7}
            onPress={handleOpenEditor}
          >
            <View style={styles.addToNotePlusCol}>
              <Feather name="plus" size={18} color={JOURNAL_MUTED} />
            </View>
            <Text style={styles.addToNoteText}>add to note</Text>
          </TouchableOpacity>
        </View>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: JOURNAL_BG,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    fontSize: 14,
    color: JOURNAL_MUTED,
    fontFamily: 'System',
  },
  notFoundTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: JOURNAL_TEXT,
    fontFamily: 'System',
    marginBottom: 8,
  },
  notFoundSub: {
    fontSize: 13,
    color: JOURNAL_MUTED,
    fontFamily: 'System',
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: JOURNAL_SURFACE,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EBE5DC',
    height: 38,
    paddingHorizontal: 4,
  },
  headerPillBtn: {
    paddingHorizontal: 12,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerPillDivider: {
    width: 1,
    height: 16,
    backgroundColor: '#E6E0D6',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 60,
  },
  titleBlock: {
    marginTop: 4,
    marginBottom: 28,
  },
  notebookSubLabel: {
    fontSize: 13,
    color: JOURNAL_MUTED,
    fontFamily: 'System',
    marginBottom: 6,
  },
  titleDisplay: {
    fontSize: 28,
    fontWeight: '400',
    color: JOURNAL_TEXT,
    fontFamily: 'System',
    letterSpacing: -0.3,
  },
  titlePlaceholder: {
    color: '#9A8F85',
  },
  timelineBlock: {
    flex: 1,
  },
  dateHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: JOURNAL_TEXT,
    fontFamily: 'System',
    marginBottom: 6,
  },
  shortTopLine: {
    width: 1,
    height: 14,
    backgroundColor: JOURNAL_LINE,
    marginLeft: 10,
    marginBottom: 6,
  },
  timelineMainRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  leftRail: {
    width: 58,
    alignItems: 'flex-start',
    paddingRight: 10,
  },
  timeText: {
    fontSize: 11,
    color: JOURNAL_MUTED,
    fontFamily: 'System',
    marginBottom: 8,
  },
  verticalLine: {
    flex: 1,
    width: 1,
    minHeight: 160,
    backgroundColor: JOURNAL_LINE,
    marginLeft: 10,
  },
  rightContent: {
    flex: 1,
    paddingBottom: 16,
  },
  photosScroll: {
    gap: 8,
    marginBottom: 14,
  },
  photoCard: {
    width: 148,
    height: 196,
    borderRadius: 12,
    backgroundColor: '#EBE5DC',
  },
  photoCardSingle: {
    width: 240,
    height: 220,
  },
  bodyText: {
    fontSize: 15,
    color: JOURNAL_TEXT,
    lineHeight: 25,
    fontFamily: 'Courier',
  },
  highlightsBlock: {
    marginTop: 20,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: JOURNAL_LINE,
    gap: 8,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  songCoverThumb: {
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: '#E9E3D8',
  },
  highlightText: {
    flex: 1,
    fontSize: 13,
    color: JOURNAL_MUTED,
    fontFamily: 'System',
  },
  addToNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingVertical: 8,
  },
  addToNotePlusCol: {
    width: 58,
    alignItems: 'flex-start',
    paddingLeft: 2,
  },
  addToNoteText: {
    fontSize: 14,
    color: JOURNAL_MUTED,
    fontFamily: 'System',
  },
});
