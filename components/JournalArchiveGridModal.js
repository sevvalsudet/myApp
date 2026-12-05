import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { parsePhotoUris } from '../utils/fileUtils';
import {
  MONTH_NAMES,
  toLocalDateKey,
  getMonthCalendarCells,
} from '../utils/dateUtils';
import {
  resolveMovieCover,
  resolveSongCover,
  getSampleArchiveMap,
} from '../utils/mediaCatalog';

const JOURNAL_BG = '#F6F2EA';
const JOURNAL_SURFACE = '#FAF7F1';
const JOURNAL_TEXT = '#2C2724';
const JOURNAL_MUTED = '#8A8077';
const JOURNAL_TAUPE = '#73685E';
const SINGLE_LETTER_DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/**
 * Full-Screen Journal Calendar Archive Grid View
 * Reference-inspired vertical multi-month calendar grid scoped to the active notebook.
 * Supports filtering by:
 * - all (photo thumbnail if present, otherwise clean text-lines icon tile)
 * - movie (only days with movies + movie poster cover)
 * - music (only days with songs + album cover)
 */
export default function JournalArchiveGridModal({
  visible,
  notebookName = 'all notebooks',
  entries = [],
  onClose,
  onSelectDate,
  onOpenEntry,
}) {
  const { width: screenWidth } = useWindowDimensions();
  // Exact 3-column width for Movies (2 gaps * 10 = 20px) and 4-column width for Music (3 gaps * 10 = 30px)
  const movieCardWidth = Math.floor((screenWidth - 40 - 20) / 3);
  const musicCardWidth = Math.floor((screenWidth - 40 - 30) / 4);
  const today = useMemo(() => new Date(), []);
  const [archiveFilter, setArchiveFilter] = useState('all'); // 'all' | 'movie' | 'music'

  // Reset filter to 'all' whenever opened fresh
  useEffect(() => {
    if (visible) {
      setArchiveFilter('all');
    }
  }, [visible]);

  // Build 6 months going backwards from current month (e.g., Dec, Nov, Oct...)
  const monthsList = useMemo(() => {
    const list = [];
    for (let offset = 0; offset < 6; offset += 1) {
      const d = new Date(today.getFullYear(), today.getMonth() - offset, 1);
      list.push({
        year: d.getFullYear(),
        monthIndex: d.getMonth(),
        label: MONTH_NAMES[d.getMonth()],
        key: `${d.getFullYear()}-${d.getMonth()}`,
      });
    }
    return list;
  }, [today]);

  // Group real notebook entries by YYYY-MM-DD
  const entriesByDate = useMemo(() => {
    const map = {};
    for (const entry of entries) {
      const key = toLocalDateKey(entry.createdAt);
      if (!key) continue;
      if (!map[key]) map[key] = [];
      map[key].push(entry);
    }
    return map;
  }, [entries]);

  // Build visual tile map for calendar 'all' view
  // Priority: photo thumbnail -> text -> movie -> music -> quote
  const tileByDate = useMemo(() => {
    const result = {};
    for (const [dateKey, dayEntries] of Object.entries(entriesByDate)) {
      let firstPhoto = null;
      let hasText = false;
      let hasMovie = false;
      let hasMusic = false;
      let hasQuote = false;

      for (const e of dayEntries) {
        if (!firstPhoto) {
          const photos = parsePhotoUris(e.photoUri);
          if (photos.length > 0) {
            firstPhoto = photos[0];
          }
        }
        if (
          (e.content && e.content.trim() !== '') ||
          (e.title && e.title.trim() !== '')
        ) {
          hasText = true;
        }
        if (e.movieOfTheDay && e.movieOfTheDay.trim() !== '') {
          hasMovie = true;
        }
        if (e.songOfTheDay && e.songOfTheDay.trim() !== '') {
          hasMusic = true;
        }
        if (e.quote && e.quote.trim() !== '') {
          hasQuote = true;
        }
      }

      let kind = 'text';
      if (firstPhoto) kind = 'photo';
      else if (hasText) kind = 'text';
      else if (hasMovie) kind = 'movie';
      else if (hasMusic) kind = 'music';
      else if (hasQuote) kind = 'quote';

      result[dateKey] = {
        kind,
        coverUri: firstPhoto,
        entry: dayEntries[0],
      };
    }
    return result;
  }, [entriesByDate]);

  // Build ALL movie or music items (never collapsing same-day entries or hiding older months)
  const { mediaMonthGroups, usingSamples } = useMemo(() => {
    if (archiveFilter !== 'movie' && archiveFilter !== 'music') {
      return { mediaMonthGroups: [], usingSamples: false };
    }

    const isMovie = archiveFilter === 'movie';
    const matching = [];

    for (const entry of entries) {
      const rawTitle = isMovie ? entry.movieOfTheDay : entry.songOfTheDay;
      if (!rawTitle || !rawTitle.trim()) continue;
      const dateKey = toLocalDateKey(entry.createdAt) || toLocalDateKey(today);
      matching.push({
        key: `${entry.id}-${dateKey}`,
        dateKey,
        createdAt: entry.createdAt || '',
        kind: archiveFilter,
        title: rawTitle.trim(),
        coverUri: isMovie
          ? resolveMovieCover(rawTitle, entry.movieCoverUri)
          : resolveSongCover(rawTitle, entry.songCoverUri),
        entry,
        isSample: false,
      });
    }

    let items = matching;
    let isSampleMode = false;

    if (items.length === 0) {
      const sampleMap = getSampleArchiveMap(archiveFilter, today);
      items = Object.entries(sampleMap).map(([dateKey, tile]) => ({
        key: `sample-${dateKey}`,
        dateKey,
        createdAt: dateKey,
        ...tile,
        isSample: true,
      }));
      isSampleMode = true;
    }

    // Sort newest first
    items.sort((a, b) => {
      const dateCmp = (b.dateKey || '').localeCompare(a.dateKey || '');
      if (dateCmp !== 0) return dateCmp;
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });

    // Group dynamically by YYYY-MM so every single month/year with media is shown
    const groupsMap = new Map();
    for (const item of items) {
      const [yStr, mStr] = (item.dateKey || '').split('-');
      const year = Number(yStr) || today.getFullYear();
      const monthIndex = Math.max(0, Math.min(11, (Number(mStr) || 1) - 1));
      const monthKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
      if (!groupsMap.has(monthKey)) {
        const showYear = year !== today.getFullYear();
        groupsMap.set(monthKey, {
          key: monthKey,
          label: showYear
            ? `${MONTH_NAMES[monthIndex]} ${year}`
            : MONTH_NAMES[monthIndex],
          shortMonth: MONTH_NAMES[monthIndex].slice(0, 3).toLowerCase(),
          items: [],
        });
      }
      groupsMap.get(monthKey).items.push(item);
    }

    return {
      mediaMonthGroups: Array.from(groupsMap.values()),
      usingSamples: isSampleMode,
    };
  }, [archiveFilter, entries, today]);

  const handleCellPress = (cell, tile) => {
    if (tile?.isSample) {
      Alert.alert(
        tile.title,
        `Sample ${archiveFilter} preview. Add a ${archiveFilter} inside any note to populate your archive.`
      );
      return;
    }

    if (tile?.entry && (archiveFilter === 'movie' || archiveFilter === 'music')) {
      onClose();
      if (onOpenEntry) onOpenEntry(tile.entry.id);
      return;
    }

    if (onSelectDate) {
      onSelectDate(cell.dateKey);
    }
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        {/* Top Bar: Selected Notebook Name + Circular Close Button */}
        <View style={styles.header}>
          <Text style={styles.notebookName} numberOfLines={1}>
            {notebookName}
          </Text>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={onClose}
            activeOpacity={0.7}
          >
            <Feather name="x" size={19} color={JOURNAL_TEXT} />
          </TouchableOpacity>
        </View>

        {/* Archive Type Filter Pills (All / Movie / Music) */}
        <View style={styles.filterRow}>
          {[
            { id: 'all', label: 'all', icon: 'grid' },
            { id: 'movie', label: 'movie', icon: 'film' },
            { id: 'music', label: 'music', icon: 'music' },
          ].map((tab) => {
            const active = archiveFilter === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => setArchiveFilter(tab.id)}
                activeOpacity={0.75}
              >
                {tab.id === 'movie' ? (
                  <MaterialCommunityIcons
                    name="movie-open-outline"
                    size={14}
                    color={active ? '#FAF7F0' : JOURNAL_MUTED}
                  />
                ) : (
                  <Feather
                    name={tab.icon}
                    size={13}
                    color={active ? '#FAF7F0' : JOURNAL_MUTED}
                  />
                )}
                <Text
                  style={[
                    styles.filterPillText,
                    active && styles.filterPillTextActive,
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}

          {usingSamples && (
            <View style={styles.sampleTag}>
              <Text style={styles.sampleTagText}>sample preview</Text>
            </View>
          )}
        </View>

        {/* Sticky Weekday Header (only in calendar 'all' view) */}
        {archiveFilter === 'all' && (
          <View style={styles.weekdayHeader}>
            {SINGLE_LETTER_DAYS.map((letter, idx) => (
              <View key={`wk-${idx}`} style={styles.weekdayCell}>
                <Text style={styles.weekdayLetter}>{letter}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Scrollable Archive Content */}
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {archiveFilter === 'all' ? (
            monthsList.map((m) => {
              const cells = getMonthCalendarCells(m.year, m.monthIndex, today);
              const monthPrefix = `${m.year}-${String(m.monthIndex + 1).padStart(
                2,
                '0'
              )}`;
              const activeDayCount = Object.keys(tileByDate).filter((k) =>
                k.startsWith(monthPrefix)
              ).length;

              return (
                <View key={m.key} style={styles.monthSection}>
                  <View style={styles.monthTitleRow}>
                    <Text style={styles.monthHeading}>{m.label}</Text>
                    <Text style={styles.monthDayCount}>
                      {activeDayCount === 0
                        ? ''
                        : `${activeDayCount} ${
                            activeDayCount === 1 ? 'day' : 'days'
                          }`}
                    </Text>
                  </View>

                  <View style={styles.grid}>
                    {cells.map((cell) => {
                      if (cell.type === 'empty') {
                        return <View key={cell.key} style={styles.cellSlot} />;
                      }

                      const tile = tileByDate[cell.dateKey];
                      const hasCover = Boolean(tile?.coverUri);
                      const isIconTile = Boolean(tile) && !hasCover;

                      return (
                        <View key={cell.key} style={styles.cellSlot}>
                          <TouchableOpacity
                            style={[
                              styles.dayTile,
                              cell.isToday && !tile && styles.todayDashedCircle,
                              isIconTile && styles.textOnlyTile,
                            ]}
                            activeOpacity={0.75}
                            onPress={() => handleCellPress(cell, tile)}
                          >
                            {hasCover ? (
                              <Image
                                source={{ uri: tile.coverUri }}
                                style={styles.coverImage}
                                resizeMode="cover"
                              />
                            ) : isIconTile ? (
                              tile.kind === 'movie' ? (
                                <MaterialCommunityIcons
                                  name="movie-open-outline"
                                  size={19}
                                  color="#6F675E"
                                />
                              ) : tile.kind === 'music' ? (
                                <Feather
                                  name="music"
                                  size={17}
                                  color="#6F675E"
                                />
                              ) : tile.kind === 'quote' ? (
                                <Feather
                                  name="message-square"
                                  size={17}
                                  color="#6F675E"
                                />
                              ) : (
                                <Feather
                                  name="align-left"
                                  size={17}
                                  color="#6F675E"
                                />
                              )
                            ) : (
                              <Text
                                style={[
                                  styles.dayNumText,
                                  cell.isToday && styles.todayNumText,
                                ]}
                              >
                                {cell.day}
                              </Text>
                            )}
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                  </View>
                </View>
              );
            })
          ) : (
            /* Large Movie Poster (2:3) & Music Album (1:1) Archive Grid grouped by month (3 per row, all entries) */
            mediaMonthGroups.map((group) => {
              const isMovie = archiveFilter === 'movie';
              const noun = isMovie
                ? group.items.length === 1
                  ? 'movie'
                  : 'movies'
                : group.items.length === 1
                ? 'song'
                : 'songs';

              return (
                <View key={group.key} style={styles.monthSection}>
                  <View style={styles.monthTitleRow}>
                    <Text style={styles.monthHeading}>{group.label}</Text>
                    <Text style={styles.monthDayCount}>
                      {group.items.length} {noun}
                    </Text>
                  </View>

                  <View style={styles.mediaGrid}>
                    {group.items.map((item) => {
                      const dayNum = Number((item.dateKey || '').split('-')[2]);
                      const shortLabel = `${group.shortMonth} ${dayNum || ''}`.trim();
                      return (
                        <TouchableOpacity
                          key={item.key}
                          style={[
                            styles.mediaCard,
                            { width: isMovie ? movieCardWidth : musicCardWidth },
                          ]}
                          activeOpacity={0.82}
                          onPress={() =>
                            handleCellPress({ dateKey: item.dateKey }, item)
                          }
                        >
                          <Image
                            source={{ uri: item.coverUri }}
                            style={
                              isMovie
                                ? styles.moviePosterImage
                                : styles.musicAlbumImage
                            }
                            resizeMode="cover"
                          />
                          <Text style={styles.mediaTitle} numberOfLines={1}>
                            {item.title}
                          </Text>
                          <Text style={styles.mediaDate}>{shortLabel}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const TILE_SIZE = 44;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: JOURNAL_BG,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
  },
  notebookName: {
    fontSize: 19,
    fontWeight: '600',
    color: JOURNAL_TEXT,
    fontFamily: 'System',
    flex: 1,
    marginRight: 12,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: JOURNAL_SURFACE,
    borderWidth: 1,
    borderColor: '#EAE4DA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 8,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: JOURNAL_SURFACE,
    borderWidth: 1,
    borderColor: '#EAE4DA',
  },
  filterPillActive: {
    backgroundColor: JOURNAL_TAUPE,
    borderColor: JOURNAL_TAUPE,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: JOURNAL_MUTED,
    fontFamily: 'System',
  },
  filterPillTextActive: {
    color: '#FAF7F0',
  },
  sampleTag: {
    marginLeft: 'auto',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#EDE6D8',
  },
  sampleTagText: {
    fontSize: 10,
    color: JOURNAL_MUTED,
    fontFamily: 'System',
    fontWeight: '600',
  },
  weekdayHeader: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EAE4DA',
  },
  weekdayCell: {
    width: '14.2857%',
    alignItems: 'center',
  },
  weekdayLetter: {
    fontSize: 12,
    fontWeight: '500',
    color: JOURNAL_MUTED,
    fontFamily: 'System',
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 22,
    paddingBottom: 48,
  },
  monthSection: {
    marginBottom: 34,
  },
  monthTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingHorizontal: 8,
    marginBottom: 16,
  },
  monthHeading: {
    fontSize: 22,
    fontWeight: '600',
    color: JOURNAL_TEXT,
    fontFamily: 'System',
    letterSpacing: -0.3,
  },
  monthDayCount: {
    fontSize: 13,
    color: JOURNAL_MUTED,
    fontFamily: 'System',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cellSlot: {
    width: '14.2857%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  dayTile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  todayDashedCircle: {
    borderRadius: TILE_SIZE / 2,
    borderWidth: 1.4,
    borderStyle: 'dashed',
    borderColor: '#8F867D',
  },
  textOnlyTile: {
    backgroundColor: '#E9E3D8',
  },
  coverImage: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: 11,
    backgroundColor: '#E9E3D8',
  },
  dayNumText: {
    fontSize: 14,
    color: '#A79F96',
    fontFamily: 'System',
    fontWeight: '500',
  },
  todayNumText: {
    color: JOURNAL_TEXT,
    fontWeight: '600',
  },
  // Large Media Archive Grid (Movie 2:3 Posters & Music 1:1 Albums)
  mediaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 6,
    gap: 10,
  },
  mediaCard: {
    marginBottom: 10,
  },
  moviePosterImage: {
    width: '100%',
    aspectRatio: 2 / 3,
    borderRadius: 10,
    backgroundColor: '#E9E3D8',
  },
  musicAlbumImage: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 10,
    backgroundColor: '#E9E3D8',
  },
  mediaTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: JOURNAL_TEXT,
    fontFamily: 'System',
    marginTop: 6,
  },
  mediaDate: {
    fontSize: 11,
    color: JOURNAL_MUTED,
    fontFamily: 'System',
    marginTop: 1,
  },
});
