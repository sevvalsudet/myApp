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

// Days of November 2026
const DAYS_DATA = [
  { day: 1 },
  { day: 2 },
  { day: 3 },
  { day: 4 },
  { day: 5 },
  { day: 6 },
  { day: 7 },
  { day: 8 },
  { day: 9 },
  { day: 10 },
  { day: 11, hasDrawing: true, drawingEmoji: '😴', moodBg: '#FDE5B5', entryId: '3' },
  { day: 12 },
  { day: 13 },
  { day: 14 },
  { day: 15 },
  { day: 16 },
  { day: 17 },
  { day: 18 },
  { day: 19 },
  { day: 20 },
  { day: 21 },
  { day: 22 },
  { day: 23, hasMood: true, moodEmoji: '👀', face: '˘◡˘', moodBg: '#D1E5F8', entryId: '2' },
  { day: 24 },
  { day: 25 },
  { day: 26 },
  { day: 27 },
  { day: 28, isToday: true, hasEntry: true, entryId: '1' },
];

/**
 * 4. Calendar Screen
 * EMMO-inspired organic calendar with mood bubbles and day reflections
 */
export default function CalendarScreen() {
  const router = useRouter();
  const [selectedDay, setSelectedDay] = useState(28);

  const selectedDayInfo = DAYS_DATA.find((d) => d.day === selectedDay);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.headerIcon}>
            <Text style={styles.headerEmoji}>‹</Text>
          </TouchableOpacity>

          <View style={styles.headerTitleBox}>
            <Text style={styles.yearText}>2026</Text>
            <View style={styles.monthHighlightContainer}>
              <View style={styles.monthHighlighter} />
              <Text style={styles.monthText}>November</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.headerIcon}
            onPress={() => router.push('/entry/create')}
          >
            <Text style={styles.headerEmoji}>+</Text>
          </TouchableOpacity>
        </View>

        {/* Days Grid (5 Columns) */}
        <View style={styles.gridContainer}>
          {DAYS_DATA.map((item) => {
            const isSelected = selectedDay === item.day;

            return (
              <TouchableOpacity
                key={item.day}
                style={[
                  styles.dayBubble,
                  item.moodBg && { backgroundColor: item.moodBg },
                  isSelected && styles.selectedDayBubble,
                ]}
                onPress={() => setSelectedDay(item.day)}
                activeOpacity={0.7}
              >
                {item.hasDrawing ? (
                  <Text style={styles.drawingEmoji}>{item.drawingEmoji}</Text>
                ) : item.hasMood ? (
                  <View style={styles.moodBubbleContent}>
                    <Text style={styles.moodFaceText}>{item.face}</Text>
                  </View>
                ) : item.isToday ? (
                  <Text style={styles.todayText}>Today</Text>
                ) : (
                  <Text
                    style={[
                      styles.dayNumber,
                      isSelected && styles.selectedDayNumber,
                    ]}
                  >
                    {item.day}
                  </Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Selected Day Reflection Card */}
        <View style={styles.dayDetailCard}>
          <View style={styles.dayDetailHeader}>
            <Text style={styles.dayDetailDate}>
              November {selectedDay}, 2026
            </Text>
            {selectedDayInfo?.isToday && (
              <View style={styles.todayBadge}>
                <Text style={styles.todayBadgeText}>Today</Text>
              </View>
            )}
          </View>

          {selectedDayInfo?.entryId ? (
            <View>
              <Text style={styles.dayDetailSnippet}>
                {selectedDay === 28
                  ? '“Stayed in today, brewed warm coffee, and sketched quietly by the window...”'
                  : '“A quiet day with gentle thoughts and rain tapping on the window...”'}
              </Text>
              <TouchableOpacity
                style={styles.viewEntryButton}
                onPress={() =>
                  router.push(`/entry/${selectedDayInfo.entryId}`)
                }
                activeOpacity={0.8}
              >
                <Text style={styles.viewEntryButtonText}>
                  read fragment →
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.emptyDayBox}>
              <Text style={styles.emptyDayText}>
                No memories recorded on this day.
              </Text>
              <TouchableOpacity
                style={styles.addDayButton}
                onPress={() => router.push('/entry/create')}
                activeOpacity={0.8}
              >
                <Text style={styles.addDayButtonText}>+ write for this day</Text>
              </TouchableOpacity>
            </View>
          )}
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
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  headerEmoji: {
    fontSize: 18,
  },
  headerTitleBox: {
    alignItems: 'center',
  },
  yearText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontFamily: 'Courier',
    marginBottom: 2,
  },
  monthHighlightContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthHighlighter: {
    position: 'absolute',
    bottom: 2,
    width: '106%',
    height: 8,
    backgroundColor: '#D1E5F8', // Pastel blue highlighter from EMMO screenshot
    borderRadius: 4,
    opacity: 0.8,
  },
  monthText: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
    marginBottom: 28,
  },
  dayBubble: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.surfaceWarm,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedDayBubble: {
    borderColor: Colors.primaryDark,
    borderWidth: 2,
    transform: [{ scale: 1.06 }],
  },
  dayNumber: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontFamily: 'Courier',
  },
  selectedDayNumber: {
    fontWeight: '700',
    color: Colors.text,
  },
  todayText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
  },
  drawingEmoji: {
    fontSize: 24,
  },
  moodBubbleContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodFaceText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  dayDetailCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
  },
  dayDetailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  dayDetailDate: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
  },
  todayBadge: {
    backgroundColor: Colors.accentPill,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  todayBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.primaryDark,
  },
  dayDetailSnippet: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 20,
    fontFamily: 'Courier',
    marginBottom: 14,
  },
  viewEntryButton: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  viewEntryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    fontFamily: 'Courier',
  },
  emptyDayBox: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  emptyDayText: {
    fontSize: 13,
    color: Colors.textMuted,
    fontFamily: 'Courier',
    marginBottom: 12,
  },
  addDayButton: {
    backgroundColor: Colors.accentPill,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  addDayButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primaryDark,
    fontFamily: 'Courier',
  },
});
