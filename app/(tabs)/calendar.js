import React, { useState, useCallback, useMemo } from 'react';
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
import {
  MONTH_NAMES,
  toLocalDateKey,
  shiftMonth,
  groupEntriesByDate,
} from '../../utils/dateUtils';

/**
 * 4. Calendar Screen
 * 5-column organic calendar with large date circles.
 * Tapping a date opens a separate entries page for that day.
 */
export default function CalendarScreen() {
  const router = useRouter();
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toLocalDateKey(today), [today]);

  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [entriesByDate, setEntriesByDate] = useState({});

  const loadEntries = useCallback(() => {
    try {
      const allEntries = getAllEntries();
      setEntriesByDate(groupEntriesByDate(allEntries));
    } catch (error) {
      console.error('Failed to load calendar entries:', error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadEntries();
    }, [loadEntries])
  );

  // Build simple day list for current month (1..daysInMonth)
  const daysInMonth = useMemo(
    () => new Date(currentYear, currentMonth + 1, 0).getDate(),
    [currentYear, currentMonth]
  );

  const handleChangeMonth = (delta) => {
    const next = shiftMonth(currentYear, currentMonth, delta);
    setCurrentYear(next.year);
    setCurrentMonth(next.monthIndex);
  };

  const handleJumpToToday = () => {
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth());
  };

  const handleDayPress = (dateKey) => {
    router.push(`/calendar/${dateKey}`);
  };

  const isViewingCurrentMonth =
    currentYear === today.getFullYear() && currentMonth === today.getMonth();

  // Build date keys for each day
  const dayItems = useMemo(() => {
    const items = [];
    const monthStr = String(currentMonth + 1).padStart(2, '0');
    for (let d = 1; d <= daysInMonth; d++) {
      const dayStr = String(d).padStart(2, '0');
      const dateKey = `${currentYear}-${monthStr}-${dayStr}`;
      items.push({ day: d, dateKey, isToday: dateKey === todayKey });
    }
    return items;
  }, [currentYear, currentMonth, daysInMonth, todayKey]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Month Navigation Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerIcon}
            onPress={() => handleChangeMonth(-1)}
            activeOpacity={0.7}
          >
            <Text style={styles.headerArrow}>‹</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.headerTitleBox}
            onPress={handleJumpToToday}
            activeOpacity={0.7}
          >
            <Text style={styles.yearText}>{currentYear}</Text>
            <View style={styles.monthHighlightContainer}>
              <View style={styles.monthHighlighter} />
              <Text style={styles.monthText}>{MONTH_NAMES[currentMonth]}</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.headerIcon}
            onPress={() => handleChangeMonth(1)}
            activeOpacity={0.7}
          >
            <Text style={styles.headerArrow}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Quick return to Today pill */}
        {!isViewingCurrentMonth && (
          <TouchableOpacity
            style={styles.todayPill}
            onPress={handleJumpToToday}
            activeOpacity={0.7}
          >
            <Text style={styles.todayPillText}>back to today</Text>
          </TouchableOpacity>
        )}

        {/* 5-Column Day Grid */}
        <View style={styles.gridContainer}>
          {dayItems.map((item) => {
            const dayEntries = entriesByDate[item.dateKey] || [];
            const hasEntries = dayEntries.length > 0;
            const firstEntryColor = dayEntries[0]?.notebookColor;

            return (
              <View key={item.dateKey} style={styles.dayCellWrapper}>
                <TouchableOpacity
                  style={[
                    styles.dayBubble,
                    hasEntries && {
                      backgroundColor: firstEntryColor || Colors.accentPill,
                      borderColor: 'rgba(69, 56, 49, 0.18)',
                    },
                    item.isToday && styles.todayBubble,
                  ]}
                  onPress={() => handleDayPress(item.dateKey)}
                  activeOpacity={0.75}
                >
                  {item.isToday ? (
                    <Text style={styles.todayLabel}>Today</Text>
                  ) : (
                    <Text
                      style={[
                        styles.dayNumber,
                        hasEntries && styles.dayNumberWithEntry,
                      ]}
                    >
                      {item.day}
                    </Text>
                  )}
                  {hasEntries && (
                    <View style={styles.activityDotRow}>
                      {Array.from({
                        length: Math.min(dayEntries.length, 3),
                      }).map((_, i) => (
                        <View key={i} style={styles.activityDot} />
                      ))}
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            );
          })}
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
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
    paddingHorizontal: 4,
  },
  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  headerArrow: {
    fontSize: 22,
    color: Colors.primaryDark,
    lineHeight: 24,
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
    backgroundColor: Colors.moodBlue,
    borderRadius: 4,
    opacity: 0.8,
  },
  monthText: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
  },
  todayPill: {
    alignSelf: 'center',
    backgroundColor: Colors.accentPill,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  todayPillText: {
    fontSize: 11,
    color: Colors.primaryDark,
    fontFamily: 'Courier',
    fontWeight: '600',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    paddingHorizontal: 2,
  },
  dayCellWrapper: {
    width: '20%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  dayBubble: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: Colors.surfaceWarm,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayBubble: {
    borderColor: Colors.primaryDark,
    borderWidth: 2,
  },
  dayNumber: {
    fontSize: 15,
    color: Colors.textSecondary,
    fontFamily: 'Courier',
  },
  dayNumberWithEntry: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  todayLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primaryDark,
    fontFamily: 'Courier',
  },
  activityDotRow: {
    flexDirection: 'row',
    gap: 2,
    marginTop: 2,
  },
  activityDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
});
