import React, { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  TextInput,
  Alert,
  Share,
  Animated,
  Easing,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import {
  getAllEntries,
  getAllNotebooks,
  getEntriesByNotebook,
  deleteEntry,
} from '../../database/db';
import EmptyState from '../../components/EmptyState';
import { parsePhotoUris } from '../../utils/fileUtils';
import {
  toLocalDateKey,
  MONTH_NAMES,
  WEEKDAY_LABELS,
  shiftMonth,
  getMonthCalendarCells,
} from '../../utils/dateUtils';

const JOURNAL_BG = '#F6F2EA';
const JOURNAL_SURFACE = '#FAF7F1';
const JOURNAL_DIVIDER = '#E5DED3';
const JOURNAL_TEXT = '#2C2724';
const JOURNAL_MUTED = '#8A8077';
const JOURNAL_TAUPE = '#73685E';

// Build a 14-day window ending at anchorDate (defaults to today)
function buildDateWindow(anchorDate = new Date(), daysCount = 14) {
  const list = [];
  for (let i = daysCount - 1; i >= 0; i -= 1) {
    const d = new Date(anchorDate);
    d.setDate(anchorDate.getDate() - i);
    list.push({
      dateKey: toLocalDateKey(d),
      day: String(d.getDate()),
      monthShort: MONTH_NAMES[d.getMonth()].slice(0, 3).toLowerCase(),
      year: d.getFullYear(),
      monthIndex: d.getMonth(),
    });
  }
  return list;
}

function formatEntryTime(isoString) {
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

function formatEntryMonthDay(isoString) {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '';
    const month = MONTH_NAMES[d.getMonth()].slice(0, 3).toLowerCase();
    return `${month} ${d.getDate()}`;
  } catch (_) {
    return '';
  }
}

/**
 * 2. Journal Screen
 * Warm cream paper timeline with seamless entries, live date strip with entry dots,
 * interactive month/date calendar picker, keyword search, and clean floating actions.
 */
export default function JournalScreen() {
  const router = useRouter();
  const { notebookId: paramNotebookId } = useLocalSearchParams();
  const dateStripRef = useRef(null);
  const screenFade = useRef(new Animated.Value(1)).current;
  const screenSlide = useRef(new Animated.Value(0)).current;
  const today = useMemo(() => new Date(), []);

  const [recentDates, setRecentDates] = useState(() => buildDateWindow(new Date(), 14));
  const [selectedDateKey, setSelectedDateKey] = useState(null);
  const [entries, setEntries] = useState([]);
  const [notebooks, setNotebooks] = useState([]);
  const [selectedNotebookId, setSelectedNotebookId] = useState(null);
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  useEffect(() => {
    if (paramNotebookId) {
      setSelectedNotebookId(String(paramNotebookId));
    }
  }, [paramNotebookId]);

  // Month/Date calendar picker modal state
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [pickerYear, setPickerYear] = useState(today.getFullYear());
  const [pickerMonth, setPickerMonth] = useState(today.getMonth());

  // Search & sort states
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('desc'); // 'desc' | 'asc'

  const loadNotebooks = () => {
    try {
      setNotebooks(getAllNotebooks('journal'));
    } catch (error) {
      console.error('Failed to load notebooks:', error);
    }
  };

  const loadDatabaseEntries = (notebookId) => {
    try {
      const records = notebookId
        ? getEntriesByNotebook(notebookId)
        : getAllEntries();
      setEntries(records);
    } catch (error) {
      console.error('Failed to load entries from SQLite:', error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (!selectedDateKey) {
        setRecentDates(buildDateWindow(new Date(), 14));
      }
      loadNotebooks();
      loadDatabaseEntries(selectedNotebookId);

      // Gentle entrance transition when opening a journal notebook
      screenFade.setValue(0.65);
      screenSlide.setValue(8);
      Animated.parallel([
        Animated.timing(screenFade, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(screenSlide, {
          toValue: 0,
          duration: 220,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start();
    }, [selectedNotebookId, selectedDateKey, screenFade, screenSlide])
  );

  // Track which YYYY-MM-DD dates contain at least one entry
  const datesWithEntries = useMemo(() => {
    const set = new Set();
    for (const e of entries) {
      const key = toLocalDateKey(e.createdAt);
      if (key) set.add(key);
    }
    return set;
  }, [entries]);

  const pickerCells = useMemo(
    () => getMonthCalendarCells(pickerYear, pickerMonth, today),
    [pickerYear, pickerMonth, today]
  );

  const displayedEntries = useMemo(() => {
    let list = [...entries];

    if (selectedDateKey) {
      list = list.filter((e) => toLocalDateKey(e.createdAt) === selectedDateKey);
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((e) => {
        const title = (e.title || '').toLowerCase();
        const content = (e.content || '').toLowerCase();
        const nb = (e.notebookName || '').toLowerCase();
        return title.includes(q) || content.includes(q) || nb.includes(q);
      });
    }

    if (sortOrder === 'asc') {
      list.reverse();
    }

    return list;
  }, [entries, selectedDateKey, searchQuery, sortOrder]);

  const activeMonthLabel = useMemo(() => {
    if (selectedDateKey) {
      const parts = selectedDateKey.split('-').map(Number);
      if (parts.length === 3 && parts[1] >= 1 && parts[1] <= 12) {
        return MONTH_NAMES[parts[1] - 1].slice(0, 3).toLowerCase();
      }
    }
    return recentDates[recentDates.length - 1]?.monthShort || 'dec';
  }, [recentDates, selectedDateKey]);

  const handleOpenDatePicker = () => {
    if (selectedDateKey) {
      const [y, m] = selectedDateKey.split('-').map(Number);
      if (y && m) {
        setPickerYear(y);
        setPickerMonth(m - 1);
      }
    } else {
      setPickerYear(today.getFullYear());
      setPickerMonth(today.getMonth());
    }
    setDatePickerVisible(true);
  };

  const handlePickDateFromModal = (dateKey) => {
    setSelectedDateKey(dateKey);
    const [y, m, d] = dateKey.split('-').map(Number);
    if (y && m && d) {
      const picked = new Date(y, m - 1, d);
      setRecentDates(buildDateWindow(picked, 14));
    }
    setDatePickerVisible(false);
  };

  const handleShareEntry = async (entry) => {
    try {
      const hasTitle =
        entry.title &&
        entry.title.trim() !== '' &&
        entry.title !== 'Untitled Fragment';
      const header = hasTitle ? `${entry.title}\n\n` : '';
      await Share.share({
        message: `${header}${entry.content || ''}`,
      });
    } catch (error) {
      console.error('Share failed:', error);
    }
  };

  const handleDeleteEntry = (entry) => {
    Alert.alert(
      'Delete Note',
      'Are you sure you want to permanently delete this note?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            try {
              deleteEntry(entry.id);
              loadDatabaseEntries(selectedNotebookId);
            } catch (error) {
              console.error('Failed to delete entry:', error);
            }
          },
        },
      ]
    );
  };

  const handleEntryMoreMenu = (entry) => {
    Alert.alert('Note Options', undefined, [
      {
        text: 'Open Note',
        onPress: () => router.push(`/entry/${entry.id}`),
      },
      {
        text: 'Edit Note',
        onPress: () =>
          router.push({
            pathname: '/entry/create',
            params: { id: entry.id },
          }),
      },
      {
        text: 'Share',
        onPress: () => handleShareEntry(entry),
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => handleDeleteEntry(entry),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleHeaderMoreMenu = () => {
    Alert.alert('Journal Options', undefined, [
      {
        text:
          sortOrder === 'desc'
            ? 'Sort: Oldest First'
            : 'Sort: Newest First',
        onPress: () =>
          setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc')),
      },
      {
        text: 'Clear All Filters',
        onPress: () => {
          setSelectedDateKey(null);
          setSelectedNotebookId(null);
          setSearchQuery('');
          setSearchOpen(false);
          setRecentDates(buildDateWindow(new Date(), 14));
          loadDatabaseEntries(null);
        },
      },
      {
        text: 'Manage Notebooks',
        onPress: () => router.push('/(tabs)/notebooks'),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <Animated.View
        style={{
          flex: 1,
          opacity: screenFade,
          transform: [{ translateY: screenSlide }],
        }}
      >
      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerLeft}
          activeOpacity={0.7}
          onPress={() =>
            router.push({
              pathname: '/(tabs)/notebooks',
              params: { filter: 'journal' },
            })
          }
        >
          <View style={styles.notebookIconCircle}>
            <Feather name="book-open" size={18} color={JOURNAL_TEXT} />
          </View>
          <View>
            <Text style={styles.notebookTitle} numberOfLines={1}>
              {selectedNotebookId
                ? notebooks.find(
                    (n) => String(n.id) === String(selectedNotebookId)
                  )?.name || 'notebook'
                : 'all notebooks'}
            </Text>
            <Text style={styles.notesCount}>
              {displayedEntries.length}{' '}
              {displayedEntries.length === 1 ? 'note' : 'notes'}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Single Clean More Options Button */}
        <TouchableOpacity
          style={styles.headerMoreBtn}
          onPress={handleHeaderMoreMenu}
          activeOpacity={0.7}
        >
          <Feather name="more-horizontal" size={18} color="#5C534B" />
        </TouchableOpacity>
      </View>

      {/* Search Input Bar */}
      {searchOpen && (
        <View style={styles.searchBarRow}>
          <Feather name="search" size={15} color={JOURNAL_MUTED} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search notes by keyword..."
            placeholderTextColor={JOURNAL_MUTED}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoFocus
            returnKeyType="search"
          />
          <TouchableOpacity
            onPress={() => {
              setSearchQuery('');
              setSearchOpen(false);
            }}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="x" size={16} color={JOURNAL_MUTED} />
          </TouchableOpacity>
        </View>
      )}

      {/* Horizontal Date Picker Strip */}
      <View style={styles.dateStripContainer}>
        <TouchableOpacity
          style={styles.monthBadge}
          onPress={handleOpenDatePicker}
          activeOpacity={0.7}
        >
          <Text style={styles.monthText}>{activeMonthLabel}</Text>
          <Feather name="chevron-down" size={13} color={JOURNAL_MUTED} />
        </TouchableOpacity>

        <ScrollView
          ref={dateStripRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dateStrip}
          onContentSizeChange={() =>
            dateStripRef.current?.scrollToEnd({ animated: false })
          }
        >
          {recentDates.map((item) => {
            const isSelected = selectedDateKey === item.dateKey;
            const hasEntries = datesWithEntries.has(item.dateKey);
            return (
              <TouchableOpacity
                key={item.dateKey}
                style={[
                  styles.dateItem,
                  isSelected && styles.selectedDateItem,
                ]}
                onPress={() =>
                  setSelectedDateKey((prev) =>
                    prev === item.dateKey ? null : item.dateKey
                  )
                }
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.dateNumber,
                    isSelected && styles.selectedDateNumber,
                  ]}
                >
                  {item.day}
                </Text>
                <View
                  style={[
                    styles.dayDot,
                    hasEntries && styles.dayDotHasEntry,
                    isSelected && hasEntries && styles.dayDotSelected,
                  ]}
                />
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Seamless Timeline Journal Content */}
      <ScrollView
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {displayedEntries.length === 0 ? (
          <EmptyState
            icon="✎"
            message={
              searchQuery.trim()
                ? 'No Matching Notes'
                : selectedDateKey
                ? 'No Notes on This Day'
                : 'No Fragments Yet'
            }
            description={
              searchQuery.trim()
                ? 'Try another keyword or clear your search.'
                : selectedDateKey
                ? 'Tap the selected date again to view all notes.'
                : 'Tap new note below to capture your first memory.'
            }
          />
        ) : (
          displayedEntries.map((entry) => {
            const photos = parsePhotoUris(entry.photoUri);
            const hasTitle =
              entry.title &&
              entry.title.trim() !== '' &&
              entry.title !== 'Untitled Fragment';

            return (
              <View key={entry.id} style={styles.entryBlock}>
                {/* Date on Left + Divider Starting After a Gap to the Right of the Date */}
                <View style={styles.dateDividerRow}>
                  <TouchableOpacity
                    style={styles.dateLabelWrap}
                    onPress={() => router.push(`/entry/${entry.id}`)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.dateHeading}>
                      {formatEntryMonthDay(entry.createdAt)}
                    </Text>
                  </TouchableOpacity>
                  <View style={styles.entryDividerLine} />
                </View>

                <View style={styles.timelineRow}>
                  {/* Left Time Column */}
                  <TouchableOpacity
                    style={styles.timeColumn}
                    onPress={() => router.push(`/entry/${entry.id}`)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.timeSubText}>
                      {formatEntryTime(entry.createdAt)}
                    </Text>
                  </TouchableOpacity>

                  {/* Right Seamless Content Column */}
                  <View style={styles.noteColumn}>
                    {photos.length > 0 && (
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.photosRow}
                      >
                        {photos.map((uri, idx) => (
                          <TouchableOpacity
                            key={`${uri}_${idx}`}
                            activeOpacity={0.9}
                            onPress={() => router.push(`/entry/${entry.id}`)}
                          >
                            <Image
                              source={{ uri }}
                              style={[
                                styles.photoItem,
                                photos.length === 1 && styles.photoItemSingle,
                              ]}
                              resizeMode="cover"
                            />
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    )}

                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() => router.push(`/entry/${entry.id}`)}
                    >
                      {hasTitle && (
                        <Text style={styles.noteTitle}>{entry.title}</Text>
                      )}
                      <Text style={styles.noteContent} numberOfLines={5}>
                        {entry.content}
                      </Text>
                    </TouchableOpacity>

                    {/* Entry Actions: Share & More only */}
                    <View style={styles.entryActionsRow}>
                      <TouchableOpacity
                        style={styles.entryActionBtn}
                        onPress={() => handleShareEntry(entry)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Feather name="send" size={15} color={JOURNAL_MUTED} />
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.entryActionBtn}
                        onPress={() => handleEntryMoreMenu(entry)}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Feather
                          name="more-horizontal"
                          size={17}
                          color={JOURNAL_MUTED}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Clean Floating Bottom Actions (no blurry fade bands) */}
      <View style={styles.bottomFloatingRow} pointerEvents="box-none">
        <TouchableOpacity
          style={styles.newNoteButton}
          activeOpacity={0.85}
          onPress={() =>
            router.push({
              pathname: '/entry/create',
              params: selectedNotebookId
                ? { notebookId: String(selectedNotebookId) }
                : {},
            })
          }
        >
          <Feather name="edit-2" size={16} color="#FAF7F0" />
          <Text style={styles.newNoteText}>new note</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.searchButton,
            searchOpen && styles.searchButtonActive,
          ]}
          activeOpacity={0.75}
          onPress={() => {
            if (searchOpen) {
              setSearchQuery('');
              setSearchOpen(false);
            } else {
              setSearchOpen(true);
            }
          }}
        >
          <Feather name="search" size={20} color={JOURNAL_TEXT} />
        </TouchableOpacity>
      </View>

      {/* Month / Date Picker Calendar Modal */}
      <Modal
        visible={datePickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDatePickerVisible(false)}
      >
        <TouchableOpacity
          style={styles.filterBackdrop}
          activeOpacity={1}
          onPress={() => setDatePickerVisible(false)}
        >
          <TouchableOpacity
            style={styles.filterSheet}
            activeOpacity={1}
            onPress={() => {}}
          >
            <View style={styles.calHeader}>
              <TouchableOpacity
                style={styles.calNavBtn}
                onPress={() => {
                  const next = shiftMonth(pickerYear, pickerMonth, -1);
                  setPickerYear(next.year);
                  setPickerMonth(next.monthIndex);
                }}
              >
                <Feather name="chevron-left" size={18} color={JOURNAL_TEXT} />
              </TouchableOpacity>

              <Text style={styles.calTitle}>
                {MONTH_NAMES[pickerMonth]} {pickerYear}
              </Text>

              <TouchableOpacity
                style={styles.calNavBtn}
                onPress={() => {
                  const next = shiftMonth(pickerYear, pickerMonth, 1);
                  setPickerYear(next.year);
                  setPickerMonth(next.monthIndex);
                }}
              >
                <Feather name="chevron-right" size={18} color={JOURNAL_TEXT} />
              </TouchableOpacity>
            </View>

            <View style={styles.calWeekRow}>
              {WEEKDAY_LABELS.map((w) => (
                <Text key={w} style={styles.calWeekText}>
                  {w.slice(0, 2)}
                </Text>
              ))}
            </View>

            <View style={styles.calGrid}>
              {pickerCells.map((cell) => {
                if (cell.type === 'empty') {
                  return <View key={cell.key} style={styles.calCell} />;
                }
                const isSel = selectedDateKey === cell.dateKey;
                const hasEntry = datesWithEntries.has(cell.dateKey);
                return (
                  <TouchableOpacity
                    key={cell.key}
                    style={[
                      styles.calCell,
                      isSel && styles.calCellSelected,
                    ]}
                    onPress={() => handlePickDateFromModal(cell.dateKey)}
                  >
                    <Text
                      style={[
                        styles.calCellText,
                        isSel && styles.calCellTextSelected,
                      ]}
                    >
                      {cell.day}
                    </Text>
                    <View
                      style={[
                        styles.calDot,
                        hasEntry && styles.calDotActive,
                        isSel && hasEntry && styles.calDotOnSelected,
                      ]}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.calFooterRow}>
              <TouchableOpacity
                style={styles.calClearBtn}
                onPress={() => {
                  setSelectedDateKey(null);
                  setRecentDates(buildDateWindow(new Date(), 14));
                  setDatePickerVisible(false);
                }}
              >
                <Text style={styles.calClearText}>Show All Dates</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Notebook Filter Modal */}
      <Modal
        visible={filterModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.filterBackdrop}
          activeOpacity={1}
          onPress={() => setFilterModalVisible(false)}
        >
          <View style={styles.filterSheet}>
            <Text style={styles.filterTitle}>select notebook</Text>
            <TouchableOpacity
              style={[
                styles.filterOption,
                !selectedNotebookId && styles.filterOptionSelected,
              ]}
              onPress={() => {
                setSelectedNotebookId(null);
                setFilterModalVisible(false);
                loadDatabaseEntries(null);
              }}
            >
              <View
                style={[styles.filterDot, { backgroundColor: '#D6CEC2' }]}
              />
              <Text
                style={[
                  styles.filterOptionText,
                  !selectedNotebookId && styles.filterOptionTextSelected,
                ]}
              >
                all notebooks
              </Text>
              {!selectedNotebookId && (
                <Feather name="check" size={15} color={JOURNAL_TAUPE} />
              )}
            </TouchableOpacity>

            {notebooks.map((nb) => {
              const isSelected = String(selectedNotebookId) === String(nb.id);
              return (
                <TouchableOpacity
                  key={nb.id}
                  style={[
                    styles.filterOption,
                    isSelected && styles.filterOptionSelected,
                  ]}
                  onPress={() => {
                    setSelectedNotebookId(String(nb.id));
                    setFilterModalVisible(false);
                    loadDatabaseEntries(String(nb.id));
                  }}
                >
                  <View
                    style={[
                      styles.filterDot,
                      { backgroundColor: nb.coverColor || '#E6DCBF' },
                    ]}
                  />
                  <Text
                    style={[
                      styles.filterOptionText,
                      isSelected && styles.filterOptionTextSelected,
                    ]}
                  >
                    {nb.name}
                  </Text>
                  {isSelected && (
                    <Feather name="check" size={15} color={JOURNAL_TAUPE} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>
      </Animated.View>
    </SafeAreaView>
  );
}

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
    paddingBottom: 14,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  notebookIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: JOURNAL_SURFACE,
    borderWidth: 1,
    borderColor: '#EBE5DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notebookTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: JOURNAL_TEXT,
    fontFamily: 'System',
  },
  notesCount: {
    fontSize: 12,
    color: JOURNAL_MUTED,
    fontFamily: 'System',
    marginTop: 1,
  },
  headerMoreBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: JOURNAL_SURFACE,
    borderWidth: 1,
    borderColor: '#EBE5DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 12,
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 12,
    backgroundColor: JOURNAL_SURFACE,
    borderWidth: 1,
    borderColor: '#E6E0D6',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: JOURNAL_TEXT,
    fontFamily: 'System',
    paddingVertical: 0,
  },
  dateStripContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 20,
    paddingBottom: 14,
  },
  monthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginRight: 14,
    paddingVertical: 6,
  },
  monthText: {
    fontSize: 14,
    color: JOURNAL_MUTED,
    fontFamily: 'System',
    fontWeight: '500',
  },
  dateStrip: {
    paddingRight: 20,
    alignItems: 'center',
    gap: 6,
  },
  dateItem: {
    width: 38,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedDateItem: {
    backgroundColor: '#FFFFFF',
  },
  dateNumber: {
    fontSize: 14,
    color: '#6C645C',
    fontFamily: 'System',
    fontWeight: '500',
  },
  selectedDateNumber: {
    color: JOURNAL_TEXT,
    fontWeight: '700',
  },
  dayDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginTop: 5,
    backgroundColor: 'transparent',
  },
  dayDotHasEntry: {
    backgroundColor: '#8B8177',
  },
  dayDotSelected: {
    backgroundColor: JOURNAL_TEXT,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  entryBlock: {
    marginBottom: 24,
  },
  dateDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  dateLabelWrap: {
    minWidth: 54,
    marginRight: 12,
  },
  dateHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: JOURNAL_TEXT,
    fontFamily: 'System',
  },
  entryDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: JOURNAL_DIVIDER,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  timeColumn: {
    width: 66,
    paddingRight: 10,
    paddingTop: 2,
  },
  timeSubText: {
    fontSize: 11,
    color: JOURNAL_MUTED,
    fontFamily: 'System',
  },
  noteColumn: {
    flex: 1,
  },
  photosRow: {
    gap: 8,
    marginBottom: 12,
  },
  photoItem: {
    width: 148,
    height: 196,
    borderRadius: 12,
    backgroundColor: '#EBE5DC',
  },
  photoItemSingle: {
    width: 240,
    height: 220,
  },
  noteTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: JOURNAL_TEXT,
    fontFamily: 'Courier',
    marginBottom: 4,
  },
  noteContent: {
    fontSize: 14,
    color: JOURNAL_TEXT,
    lineHeight: 22,
    fontFamily: 'Courier',
  },
  entryActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    marginTop: 14,
  },
  entryActionBtn: {
    paddingVertical: 2,
  },
  bottomFloatingRow: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  newNoteButton: {
    flex: 1,
    height: 54,
    borderRadius: 27,
    backgroundColor: JOURNAL_TAUPE,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    shadowColor: '#2C2724',
    shadowOpacity: 0.14,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 4,
  },
  newNoteText: {
    color: '#FAF7F0',
    fontSize: 15,
    fontWeight: '600',
    fontFamily: 'System',
  },
  searchButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: JOURNAL_SURFACE,
    borderWidth: 1,
    borderColor: '#E9E2D7',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2C2724',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
    elevation: 3,
  },
  searchButtonActive: {
    backgroundColor: '#ECE5D8',
  },
  filterBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.32)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  filterSheet: {
    width: '100%',
    backgroundColor: JOURNAL_SURFACE,
    borderRadius: 16,
    padding: 20,
  },
  calHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  calNavBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: JOURNAL_BG,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: JOURNAL_TEXT,
    fontFamily: 'System',
  },
  calWeekRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  calWeekText: {
    width: '14.2857%',
    textAlign: 'center',
    fontSize: 11,
    color: JOURNAL_MUTED,
    fontFamily: 'System',
  },
  calGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calCell: {
    width: '14.2857%',
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  calCellSelected: {
    backgroundColor: JOURNAL_TAUPE,
  },
  calCellText: {
    fontSize: 13,
    color: JOURNAL_TEXT,
    fontFamily: 'System',
  },
  calCellTextSelected: {
    color: '#FAF7F0',
    fontWeight: '700',
  },
  calDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 2,
    backgroundColor: 'transparent',
  },
  calDotActive: {
    backgroundColor: '#8B8177',
  },
  calDotOnSelected: {
    backgroundColor: '#FAF7F0',
  },
  calFooterRow: {
    marginTop: 14,
    alignItems: 'center',
  },
  calClearBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: JOURNAL_BG,
  },
  calClearText: {
    fontSize: 13,
    fontWeight: '600',
    color: JOURNAL_TAUPE,
    fontFamily: 'System',
  },
  filterTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: JOURNAL_MUTED,
    fontFamily: 'System',
    marginBottom: 14,
  },
  filterOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 10,
    gap: 12,
  },
  filterOptionSelected: {
    backgroundColor: '#EFE9DE',
  },
  filterDot: {
    width: 11,
    height: 11,
    borderRadius: 5.5,
  },
  filterOptionText: {
    flex: 1,
    fontSize: 14,
    color: JOURNAL_TEXT,
    fontFamily: 'System',
  },
  filterOptionTextSelected: {
    fontWeight: '700',
  },
});
