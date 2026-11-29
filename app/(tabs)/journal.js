import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Colors } from '../../constants/colors';
import { getAllEntries } from '../../database/db';
import EmptyState from '../../components/EmptyState';

// Days strip for visual journal timeline
const DATES = [
  { day: '21', weekday: 'Fri' },
  { day: '22', weekday: 'Sat' },
  { day: '23', weekday: 'Sun' },
  { day: '24', weekday: 'Mon' },
  { day: '25', weekday: 'Tue' },
  { day: '26', weekday: 'Wed' },
  { day: '27', weekday: 'Thu' },
  { day: '28', weekday: 'Today', isToday: true },
];

// Helper to format ISO time string
function formatEntryTime(isoString) {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch (_) {
    return '';
  }
}

// Helper to format ISO date string
function formatEntryDate(isoString) {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    return d.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
    });
  } catch (_) {
    return '';
  }
}

/**
 * 2. Journal Screen
 * Displays real journal entries retrieved from SQLite database.
 * Auto-refreshes every time the user navigates to this screen.
 */
export default function JournalScreen() {
  const router = useRouter();
  const [selectedDay, setSelectedDay] = useState('28');
  const [entries, setEntries] = useState([]);

  // Fetch real entries from SQLite whenever the screen gains focus
  useFocusEffect(
    useCallback(() => {
      loadDatabaseEntries();
    }, [])
  );

  const loadDatabaseEntries = () => {
    try {
      const records = getAllEntries();
      setEntries(records);
    } catch (error) {
      console.error('Failed to load entries from SQLite:', error);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.notebookIconBox}>
            <Text style={styles.notebookIcon}>≡</Text>
          </View>
          <View>
            <View style={styles.notebookTitleRow}>
              <Text style={styles.notebookTitle}>daily things</Text>
              <Text style={styles.dropdownArrow}>▾</Text>
            </View>
            <Text style={styles.notesCount}>
              {entries.length} {entries.length === 1 ? 'note' : 'notes'}
            </Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.iconCircle} activeOpacity={0.7}>
            <Text style={styles.iconText}>⊞</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconCircle} activeOpacity={0.7}>
            <Text style={styles.iconText}>···</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Horizontal Date Picker Strip */}
      <View style={styles.dateStripContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dateStrip}
        >
          <View style={styles.monthBadge}>
            <Text style={styles.monthText}>nov ▾</Text>
          </View>
          {DATES.map((item) => {
            const isSelected = selectedDay === item.day;
            return (
              <TouchableOpacity
                key={item.day}
                style={[
                  styles.dateItem,
                  isSelected && styles.selectedDateItem,
                ]}
                onPress={() => setSelectedDay(item.day)}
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
                {isSelected && <View style={styles.activeDot} />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Timeline Journal Content from SQLite */}
      <ScrollView
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {entries.length === 0 ? (
          <EmptyState
            icon="✎"
            message="No Fragments Yet"
            description="Your thoughts and memories will be safely stored here. Tap below to capture your first moment."
          />
        ) : (
          entries.map((entry) => (
            <TouchableOpacity
              key={entry.id}
              style={styles.timelineItem}
              onPress={() => router.push(`/entry/${entry.id}`)}
              activeOpacity={0.8}
            >
              {/* Timestamp column */}
              <View style={styles.timeColumn}>
                <Text style={styles.timeText}>
                  {formatEntryTime(entry.createdAt)}
                </Text>
                <Text style={styles.dateSubText}>
                  {formatEntryDate(entry.createdAt)}
                </Text>
              </View>

              {/* Note Card */}
              <View style={styles.noteCard}>
                <View style={styles.noteCardHeader}>
                  <Text style={styles.noteTitle}>
                    {entry.title || 'Untitled Fragment'}
                  </Text>
                  {entry.mood && (
                    <View style={styles.moodBadge}>
                      <Text style={styles.moodBadgeText}>{entry.mood}</Text>
                    </View>
                  )}
                </View>

                {/* Photo Preview Indicator if photo was attached */}
                {entry.photoUri && (
                  <View style={styles.imageCardPlaceholder}>
                    <View style={styles.photoOverlay}>
                      <Text style={styles.photoIcon}>[ photo ]</Text>
                      <Text style={styles.photoCaption}>memory captured</Text>
                    </View>
                  </View>
                )}

                {/* Note Content */}
                <Text style={styles.noteContent} numberOfLines={4}>
                  {entry.content}
                </Text>

                {/* Highlights if present */}
                {(entry.songOfTheDay || entry.movieOfTheDay || entry.quote) && (
                  <View style={styles.highlightsPreview}>
                    {entry.songOfTheDay ? (
                      <Text style={styles.highlightSnippet} numberOfLines={1}>
                        ♫ {entry.songOfTheDay}
                      </Text>
                    ) : null}
                    {entry.movieOfTheDay ? (
                      <Text style={styles.highlightSnippet} numberOfLines={1}>
                        ▶ {entry.movieOfTheDay}
                      </Text>
                    ) : null}
                    {entry.quote ? (
                      <Text style={styles.highlightSnippet} numberOfLines={1}>
                        “ {entry.quote}
                      </Text>
                    ) : null}
                  </View>
                )}

                {/* Note Card Bottom Action Row */}
                <View style={styles.cardActions}>
                  <TouchableOpacity style={styles.smallAction}>
                    <Text style={styles.smallActionIcon}>★</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.smallAction}>
                    <Text style={styles.smallActionIcon}>↗</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.smallAction}>
                    <Text style={styles.smallActionIcon}>···</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* Floating Bottom Action Bar */}
      <View style={styles.floatingBar}>
        <TouchableOpacity
          style={styles.newNoteButton}
          onPress={() => router.push('/entry/create')}
          activeOpacity={0.85}
        >
          <Text style={styles.newNoteIcon}>+</Text>
          <Text style={styles.newNoteText}>new note</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.searchCircle} activeOpacity={0.8}>
          <Text style={styles.searchIcon}>Q</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  notebookIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  notebookIcon: {
    fontSize: 20,
  },
  notebookTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  notebookTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  dropdownArrow: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  notesCount: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  headerRight: {
    flexDirection: 'row',
    gap: 8,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  iconText: {
    fontSize: 14,
    color: Colors.text,
  },
  dateStripContainer: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
    paddingBottom: 8,
  },
  dateStrip: {
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 10,
  },
  monthBadge: {
    paddingRight: 6,
  },
  monthText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  dateItem: {
    width: 36,
    height: 48,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedDateItem: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dateNumber: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  selectedDateNumber: {
    fontWeight: '700',
    color: Colors.text,
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.text,
    marginTop: 3,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 110,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 20,
    gap: 12,
  },
  timeColumn: {
    width: 52,
    paddingTop: 4,
  },
  timeText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
    fontFamily: 'Courier',
  },
  dateSubText: {
    fontSize: 10,
    color: Colors.textSecondary,
    fontFamily: 'Courier',
    marginTop: 2,
  },
  noteCard: {
    flex: 1,
    backgroundColor: Colors.surfaceCard,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  noteCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  noteTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
    marginRight: 8,
  },
  moodBadge: {
    backgroundColor: Colors.accentPill,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  moodBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.primaryDark,
    fontFamily: 'Courier',
  },
  imageCardPlaceholder: {
    width: '100%',
    height: 160,
    borderRadius: 12,
    backgroundColor: '#8C3838',
    marginBottom: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoOverlay: {
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  photoIcon: {
    fontSize: 18,
    marginBottom: 2,
    color: '#FFFFFF',
  },
  photoCaption: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '500',
  },
  noteContent: {
    fontSize: 14,
    color: Colors.text,
    lineHeight: 22,
    fontFamily: 'Courier',
    marginBottom: 10,
  },
  highlightsPreview: {
    backgroundColor: Colors.surfaceWarm,
    padding: 8,
    borderRadius: 10,
    marginBottom: 10,
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  highlightSnippet: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontFamily: 'Courier',
  },
  cardActions: {
    flexDirection: 'row',
    gap: 16,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  smallAction: {
    padding: 4,
  },
  smallActionIcon: {
    fontSize: 14,
    color: Colors.textMuted,
  },
  floatingBar: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  newNoteButton: {
    flex: 1,
    maxWidth: 240,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 30,
    shadowColor: Colors.primaryDark,
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
  },
  newNoteIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  newNoteText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    fontFamily: 'Courier',
  },
  searchCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
  },
  searchIcon: {
    fontSize: 16,
  },
});
