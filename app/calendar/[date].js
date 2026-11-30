import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Colors } from '../../constants/colors';
import { getAllEntries } from '../../database/db';
import { parsePhotoUris } from '../../utils/fileUtils';
import { groupEntriesByDate, formatTime } from '../../utils/dateUtils';
import EmptyState from '../../components/EmptyState';

/**
 * Calendar Date Detail Screen
 * Shows all journal entries created on a specific date.
 */
export default function CalendarDateScreen() {
  const { date } = useLocalSearchParams(); // YYYY-MM-DD
  const router = useRouter();
  const [entries, setEntries] = useState([]);

  useFocusEffect(
    useCallback(() => {
      if (!date) return;
      try {
        const all = getAllEntries();
        const grouped = groupEntriesByDate(all);
        setEntries(grouped[date] || []);
      } catch (err) {
        console.error('Failed to load entries for date:', err);
      }
    }, [date])
  );

  // Format the date for display
  const formattedDate = (() => {
    if (!date) return '';
    const [y, m, d] = date.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    return dateObj.toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  })();

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.circleBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Text style={styles.backArrow}>‹</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{formattedDate}</Text>
          <Text style={styles.headerSub}>
            {entries.length} {entries.length === 1 ? 'fragment' : 'fragments'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.circleBtn}
          onPress={() =>
            router.push({
              pathname: '/entry/create',
              params: { calendarDate: date },
            })
          }
          activeOpacity={0.7}
        >
          <Text style={styles.plusIcon}>+</Text>
        </TouchableOpacity>
      </View>

      {/* Entry List */}
      <ScrollView
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {entries.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>no fragments on this day</Text>
            <Text style={styles.emptySubText}>
              tap + to write something
            </Text>
          </View>
        ) : (
          entries.map((entry) => {
            const photos = parsePhotoUris(entry.photoUri);
            return (
              <TouchableOpacity
                key={entry.id}
                style={styles.entryCard}
                activeOpacity={0.8}
                onPress={() => router.push(`/entry/${entry.id}`)}
              >
                <View style={styles.entryTopRow}>
                  <View style={styles.entryNotebookTag}>
                    <View
                      style={[
                        styles.entryNotebookDot,
                        {
                          backgroundColor:
                            entry.notebookColor || Colors.accentPill,
                        },
                      ]}
                    />
                    <Text style={styles.entryNotebookName}>
                      {entry.notebookName || 'daily things'}
                    </Text>
                  </View>
                  <Text style={styles.entryTime}>
                    {formatTime(entry.createdAt)}
                  </Text>
                </View>

                {entry.title && entry.title.trim() !== '' ? (
                  <Text style={styles.entryTitle} numberOfLines={1}>
                    {entry.title}
                  </Text>
                ) : null}

                <Text style={styles.entryContent} numberOfLines={3}>
                  {entry.content}
                </Text>

                {photos.length > 0 && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.photoRow}
                  >
                    {photos.map((uri, idx) => (
                      <Image
                        key={`${uri}_${idx}`}
                        source={{ uri }}
                        style={styles.entryThumb}
                        resizeMode="cover"
                      />
                    ))}
                  </ScrollView>
                )}

                {entry.mood ? (
                  <View style={styles.moodPill}>
                    <Text style={styles.moodText}>{entry.mood}</Text>
                  </View>
                ) : null}
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FAF7F0',
    borderWidth: 1,
    borderColor: '#ECE7DF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  backArrow: {
    fontSize: 26,
    color: '#3E3834',
    lineHeight: 28,
  },
  plusIcon: {
    fontSize: 20,
    color: '#3E3834',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 10,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
    textAlign: 'center',
  },
  headerSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontFamily: 'Courier',
    marginTop: 2,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textMuted,
    fontFamily: 'Courier',
  },
  emptySubText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontFamily: 'Courier',
    marginTop: 6,
  },
  entryCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  entryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  entryNotebookTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  entryNotebookDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  entryNotebookName: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontFamily: 'Courier',
  },
  entryTime: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: 'Courier',
  },
  entryTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
    marginBottom: 4,
  },
  entryContent: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 20,
    fontFamily: 'Courier',
  },
  photoRow: {
    marginTop: 10,
  },
  entryThumb: {
    width: 100,
    height: 80,
    borderRadius: 10,
    marginRight: 8,
  },
  moodPill: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.accentPill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    marginTop: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  moodText: {
    fontSize: 11,
    color: Colors.primaryDark,
    fontFamily: 'Courier',
    fontWeight: '600',
  },
});
