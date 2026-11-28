import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../constants/colors';
import { MOCK_ENTRIES } from '../../constants/mockData';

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

/**
 * 2. Journal Screen
 * Footnotes-inspired timeline with horizontal date bar and typewriter cards
 */
export default function JournalScreen() {
  const router = useRouter();
  const [selectedDay, setSelectedDay] = useState('28');

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.notebookIconBox}>
            <Text style={styles.notebookIcon}>📖</Text>
          </View>
          <View>
            <View style={styles.notebookTitleRow}>
              <Text style={styles.notebookTitle}>daily things</Text>
              <Text style={styles.dropdownArrow}>▾</Text>
            </View>
            <Text style={styles.notesCount}>22 notes</Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.iconCircle}>
            <Text style={styles.iconText}>📑</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconCircle}>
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

      {/* Timeline Journal Content */}
      <ScrollView
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {MOCK_ENTRIES.map((entry) => (
          <TouchableOpacity
            key={entry.id}
            style={styles.timelineItem}
            onPress={() => router.push(`/entry/${entry.id}`)}
            activeOpacity={0.8}
          >
            {/* Timestamp */}
            <View style={styles.timeColumn}>
              <Text style={styles.timeText}>{entry.time}</Text>
            </View>

            {/* Note Card */}
            <View style={styles.noteCard}>
              <Text style={styles.noteTitle}>{entry.title}</Text>

              {/* Photo Preview Container (Inspired by Footnotes sample photo) */}
              {entry.imagePlaceholder && (
                <View style={styles.imageCardPlaceholder}>
                  <View style={styles.photoOverlay}>
                    <Text style={styles.photoIcon}>📷</Text>
                    <Text style={styles.photoCaption}>memory captured</Text>
                  </View>
                </View>
              )}

              {/* Note Content */}
              <Text style={styles.noteContent}>{entry.content}</Text>

              {/* Note Card Bottom Action Row */}
              <View style={styles.cardActions}>
                <TouchableOpacity style={styles.smallAction}>
                  <Text style={styles.smallActionIcon}>🔖</Text>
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
        ))}
      </ScrollView>

      {/* Floating Bottom Action Bar */}
      <View style={styles.floatingBar}>
        <TouchableOpacity
          style={styles.newNoteButton}
          onPress={() => router.push('/entry/create')}
          activeOpacity={0.85}
        >
          <Text style={styles.newNoteIcon}>✏️</Text>
          <Text style={styles.newNoteText}>new note</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.searchCircle} activeOpacity={0.8}>
          <Text style={styles.searchIcon}>🔍</Text>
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
    paddingBottom: 100,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 20,
    gap: 12,
  },
  timeColumn: {
    width: 46,
    paddingTop: 4,
  },
  timeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
    fontFamily: 'Courier',
  },
  noteCard: {
    flex: 1,
    backgroundColor: Colors.surfaceCard,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  noteTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
    marginBottom: 10,
  },
  imageCardPlaceholder: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    backgroundColor: '#8C3838', // Warm red tone echoing the user's sample image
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
    fontSize: 22,
    marginBottom: 2,
  },
  photoCaption: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
  noteContent: {
    fontSize: 14,
    color: Colors.text,
    lineHeight: 22,
    fontFamily: 'Courier',
    marginBottom: 14,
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
