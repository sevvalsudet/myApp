import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import {
  getAllEvents,
  getUpcomingEvents,
  getAllNotebooks,
  toggleEventCompleted,
  deleteEvent,
} from '../../database/db';
import {
  MONTH_NAMES,
  WEEKDAY_LABELS,
  toLocalDateKey,
  shiftMonth,
  getMonthCalendarCells,
} from '../../utils/dateUtils';
import { cancelEventReminder } from '../../utils/notificationUtils';
import EventFormModal from '../../components/EventFormModal';

/**
 * 3. Planner Screen
 * Combines Monthly Calendar (marking dates with events), Selected Date Events,
 * and Upcoming Events sorted by date & time.
 */
export default function PlannerScreen() {
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toLocalDateKey(today), [today]);

  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(null);

  const [allEvents, setAllEvents] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [plannerNotebooks, setPlannerNotebooks] = useState([]);
  const [selectedPlannerId, setSelectedPlannerId] = useState(null); // null = all

  const [eventModalVisible, setEventModalVisible] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);

  const loadPlannerData = useCallback(() => {
    try {
      const planners = getAllNotebooks('planner');
      setPlannerNotebooks(planners);
      const events = getAllEvents();
      setAllEvents(events);
      const upcoming = getUpcomingEvents(todayKey);
      setUpcomingEvents(upcoming);
    } catch (error) {
      console.error('Failed to load planner data:', error);
    }
  }, [todayKey]);

  useFocusEffect(
    useCallback(() => {
      loadPlannerData();
    }, [loadPlannerData])
  );

  // Filter events by selected Planner Notebook if filter is active
  const filteredAllEvents = useMemo(() => {
    if (!selectedPlannerId) return allEvents;
    return allEvents.filter(
      (ev) => String(ev.notebookId) === String(selectedPlannerId)
    );
  }, [allEvents, selectedPlannerId]);

  const filteredUpcomingEvents = useMemo(() => {
    if (!selectedPlannerId) return upcomingEvents;
    return upcomingEvents.filter(
      (ev) => String(ev.notebookId) === String(selectedPlannerId)
    );
  }, [upcomingEvents, selectedPlannerId]);

  // Group events by YYYY-MM-DD for calendar markers and selected-day list
  const eventsByDate = useMemo(() => {
    const map = {};
    for (const ev of filteredAllEvents) {
      if (!ev.date) continue;
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    }
    return map;
  }, [filteredAllEvents]);

  const calendarCells = useMemo(
    () => getMonthCalendarCells(currentYear, currentMonth, today),
    [currentYear, currentMonth, today]
  );

  const selectedDateEvents = eventsByDate[selectedDateKey] || [];

  const formattedSelectedDate = useMemo(() => {
    if (!selectedDateKey) return '';
    const [y, m, d] = selectedDateKey.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    return dateObj.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  }, [selectedDateKey]);

  const handleChangeMonth = (delta) => {
    const next = shiftMonth(currentYear, currentMonth, delta);
    setCurrentYear(next.year);
    setCurrentMonth(next.monthIndex);
  };

  const handleOpenAddEvent = () => {
    setEditingEvent(null);
    setEventModalVisible(true);
  };

  const handleOpenEditEvent = (event) => {
    setEditingEvent(event);
    setEventModalVisible(true);
  };

  const handleToggleCompleted = (eventId) => {
    try {
      toggleEventCompleted(eventId);
      loadPlannerData();
    } catch (error) {
      console.error('Failed to toggle event:', error);
    }
  };

  const handleDeleteEvent = (event) => {
    Alert.alert(
      'Delete Event',
      `Are you sure you want to delete "${event.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              if (event.notificationId) {
                await cancelEventReminder(event.notificationId);
              }
              deleteEvent(event.id);
              loadPlannerData();
            } catch (error) {
              console.error('Failed to delete event:', error);
              Alert.alert('Error', 'Could not delete event.');
            }
          },
        },
      ]
    );
  };

  const renderEventCard = (ev, showDate = false) => {
    const isDone = Boolean(ev.isCompleted);
    const accentColor = ev.notebookColor || Colors.primary;
    return (
      <View
        key={ev.id}
        style={[
          styles.eventCard,
          { borderLeftColor: accentColor },
          isDone && styles.eventCardDone,
        ]}
      >
        {/* Completion Checkbox */}
        <TouchableOpacity
          style={[styles.checkbox, isDone && styles.checkboxChecked]}
          onPress={() => handleToggleCompleted(ev.id)}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          {isDone && <Text style={styles.checkboxTick}>✓</Text>}
        </TouchableOpacity>

        {/* Main Info */}
        <TouchableOpacity
          style={styles.eventBody}
          onPress={() => handleOpenEditEvent(ev)}
          activeOpacity={0.75}
        >
          <View style={styles.eventMetaRow}>
            <Text style={styles.eventTimeText}>
              {showDate ? `${ev.date} · ` : ''}
              {ev.time}
            </Text>
            {Boolean(ev.reminder) && (
              <Text style={styles.reminderBadge}>reminder</Text>
            )}
            {ev.notebookName ? (
              <Text style={styles.nbChipText}>· {ev.notebookName}</Text>
            ) : null}
          </View>

          <Text
            style={[styles.eventTitle, isDone && styles.eventTitleDone]}
            numberOfLines={1}
          >
            {ev.title}
          </Text>

          {ev.description ? (
            <Text style={styles.eventDescription} numberOfLines={2}>
              {ev.description}
            </Text>
          ) : null}
        </TouchableOpacity>

        {/* Actions */}
        <View style={styles.eventActions}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleOpenEditEvent(ev)}
          >
            <Feather name="edit-2" size={14} color={Colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleDeleteEvent(ev)}
          >
            <Text style={styles.actionDeleteIcon}>✕</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Bar */}
        <View style={styles.topHeader}>
          <Text style={styles.screenTitle}>planner</Text>
          <TouchableOpacity
            style={styles.addEventBtn}
            onPress={handleOpenAddEvent}
            activeOpacity={0.8}
          >
            <Text style={styles.addEventBtnText}>+ add event</Text>
          </TouchableOpacity>
        </View>

        {/* Planner Notebook Filter Chips */}
        {plannerNotebooks.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterStrip}
          >
            <TouchableOpacity
              style={[
                styles.filterChip,
                !selectedPlannerId && styles.filterChipActive,
              ]}
              onPress={() => setSelectedPlannerId(null)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  !selectedPlannerId && styles.filterChipTextActive,
                ]}
              >
                all planners
              </Text>
            </TouchableOpacity>

            {plannerNotebooks.map((nb) => {
              const active = String(selectedPlannerId) === String(nb.id);
              return (
                <TouchableOpacity
                  key={nb.id}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                  onPress={() =>
                    setSelectedPlannerId((prev) =>
                      String(prev) === String(nb.id) ? null : String(nb.id)
                    )
                  }
                >
                  <View
                    style={[
                      styles.nbDot,
                      { backgroundColor: nb.coverColor || Colors.accentPill },
                    ]}
                  />
                  <Text
                    style={[
                      styles.filterChipText,
                      active && styles.filterChipTextActive,
                    ]}
                  >
                    {nb.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Monthly Calendar Card */}
        <View style={styles.calendarCard}>
          <View style={styles.monthHeader}>
            <TouchableOpacity
              style={styles.monthNavBtn}
              onPress={() => handleChangeMonth(-1)}
            >
              <Text style={styles.monthNavArrow}>‹</Text>
            </TouchableOpacity>

            <View style={styles.monthTitleBox}>
              <Text style={styles.yearText}>{currentYear}</Text>
              <View style={styles.monthHighlightContainer}>
                <View style={styles.monthHighlighter} />
                <Text style={styles.monthText}>{MONTH_NAMES[currentMonth]}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.monthNavBtn}
              onPress={() => handleChangeMonth(1)}
            >
              <Text style={styles.monthNavArrow}>›</Text>
            </TouchableOpacity>
          </View>

          {/* Weekday Labels */}
          <View style={styles.weekdayRow}>
            {WEEKDAY_LABELS.map((label) => (
              <View key={label} style={styles.weekdayCell}>
                <Text style={styles.weekdayText}>{label}</Text>
              </View>
            ))}
          </View>

          {/* 7-Column Calendar Grid */}
          <View style={styles.gridContainer}>
            {calendarCells.map((cell) => {
              if (cell.type === 'empty') {
                return <View key={cell.key} style={styles.dayCellWrapper} />;
              }

              const dayEvents = eventsByDate[cell.dateKey] || [];
              const hasEvents = dayEvents.length > 0;
              const isSelected = selectedDateKey === cell.dateKey;
              const firstColor = dayEvents[0]?.notebookColor;

              return (
                <View key={cell.key} style={styles.dayCellWrapper}>
                  <TouchableOpacity
                    style={[
                      styles.dayBubble,
                      hasEvents && {
                        backgroundColor: firstColor || Colors.accentPill,
                        borderColor: 'rgba(69, 56, 49, 0.16)',
                      },
                      cell.isToday && !isSelected && styles.todayBubble,
                      isSelected && styles.selectedDayBubble,
                    ]}
                    onPress={() =>
                      setSelectedDateKey((prev) =>
                        prev === cell.dateKey ? null : cell.dateKey
                      )
                    }
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.dayNumber,
                        hasEvents && styles.dayNumberWithEvent,
                        cell.isToday && styles.todayNumber,
                        isSelected && styles.selectedDayNumber,
                      ]}
                    >
                      {cell.day}
                    </Text>
                    {hasEvents && (
                      <View style={styles.eventDotRow}>
                        {Array.from({
                          length: Math.min(dayEvents.length, 3),
                        }).map((_, idx) => (
                          <View key={idx} style={styles.eventDot} />
                        ))}
                      </View>
                    )}
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        </View>

        {/* Selected Date Events (shown only when a day is selected) */}
        {selectedDateKey && (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                events on {formattedSelectedDate}
              </Text>
              <Text style={styles.sectionCount}>
                {selectedDateEvents.length}
              </Text>
            </View>

            {selectedDateEvents.length === 0 ? (
              <TouchableOpacity
                style={styles.emptyCard}
                onPress={handleOpenAddEvent}
                activeOpacity={0.75}
              >
                <Text style={styles.emptyText}>
                  no events scheduled — tap here to add an event
                </Text>
              </TouchableOpacity>
            ) : (
              selectedDateEvents.map((ev) => renderEventCard(ev, false))
            )}
          </View>
        )}

        {/* Upcoming Events (Sorted by Date & Time) */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>upcoming events</Text>
            <Text style={styles.sectionCount}>
              {filteredUpcomingEvents.length}
            </Text>
          </View>

          {filteredUpcomingEvents.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                no upcoming events — tap + add event to plan ahead
              </Text>
            </View>
          ) : (
            filteredUpcomingEvents.map((ev) => renderEventCard(ev, true))
          )}
        </View>
      </ScrollView>

      <EventFormModal
        visible={eventModalVisible}
        initialEvent={editingEvent}
        defaultDate={selectedDateKey || todayKey}
        defaultNotebookId={selectedPlannerId}
        onClose={() => {
          setEventModalVisible(false);
          setEditingEvent(null);
        }}
        onSaved={loadPlannerData}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 40,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  screenTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'System',
    letterSpacing: -0.5,
  },
  addEventBtn: {
    backgroundColor: Colors.primaryDark,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addEventBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FAF7F0',
    fontFamily: 'System',
  },
  filterStrip: {
    marginBottom: 14,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: Colors.primaryDark,
    borderColor: Colors.primaryDark,
  },
  filterChipText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontFamily: 'System',
  },
  filterChipTextActive: {
    color: '#FAF7F0',
    fontWeight: '700',
  },
  calendarCard: {
    backgroundColor: Colors.surface,
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 22,
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  monthNavBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.surfaceWarm,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthNavArrow: {
    fontSize: 18,
    color: Colors.primaryDark,
    lineHeight: 20,
  },
  monthTitleBox: {
    alignItems: 'center',
  },
  yearText: {
    fontSize: 10,
    color: Colors.textMuted,
    fontFamily: 'System',
    letterSpacing: 1,
  },
  monthHighlightContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthHighlighter: {
    position: 'absolute',
    bottom: 2,
    width: '104%',
    height: 5,
    backgroundColor: Colors.accentPill,
    borderRadius: 2,
  },
  monthText: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'System',
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekdayCell: {
    width: '14.2857%',
    alignItems: 'center',
  },
  weekdayText: {
    fontSize: 10,
    color: Colors.textMuted,
    fontFamily: 'System',
    fontWeight: '600',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCellWrapper: {
    width: '14.2857%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3,
  },
  dayBubble: {
    width: 38,
    height: 36,
    borderRadius: 8,
    backgroundColor: Colors.surfaceWarm,
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayBubble: {
    borderColor: Colors.primary,
    borderWidth: 1.5,
  },
  selectedDayBubble: {
    borderColor: Colors.primaryDark,
    borderWidth: 2,
  },
  dayNumber: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontFamily: 'System',
  },
  dayNumberWithEvent: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  todayNumber: {
    color: Colors.text,
    fontWeight: '700',
  },
  selectedDayNumber: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  eventDotRow: {
    flexDirection: 'row',
    gap: 2,
    marginTop: 2,
  },
  eventDot: {
    width: 4,
    height: 4,
    borderRadius: 1,
    backgroundColor: Colors.primaryDark,
  },
  sectionBlock: {
    marginBottom: 22,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    fontFamily: 'System',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  sectionCount: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: 'System',
  },
  emptyCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderSubtle,
  },
  emptyText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontFamily: 'System',
    textAlign: 'center',
  },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.surface,
    borderRadius: 8,
    borderLeftWidth: 3,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  eventCardDone: {
    opacity: 0.6,
    backgroundColor: Colors.surfaceCard,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: Colors.primaryDark,
    borderColor: Colors.primaryDark,
  },
  checkboxTick: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  eventBody: {
    flex: 1,
  },
  eventMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 3,
  },
  eventTimeText: {
    fontSize: 11,
    color: Colors.primaryDark,
    fontFamily: 'System',
    fontWeight: '700',
  },
  reminderBadge: {
    fontSize: 10,
    color: Colors.primary,
    fontFamily: 'System',
    backgroundColor: Colors.accentPill,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  nbDot: {
    width: 8,
    height: 8,
    borderRadius: 2,
  },
  nbChipText: {
    fontSize: 10,
    color: Colors.textMuted,
    fontFamily: 'System',
  },
  eventTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'System',
  },
  eventTitleDone: {
    textDecorationLine: 'line-through',
    color: Colors.textMuted,
  },
  eventDescription: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontFamily: 'System',
    marginTop: 3,
    lineHeight: 18,
  },
  eventActions: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  actionBtn: {
    padding: 4,
  },
  actionDeleteIcon: {
    fontSize: 14,
    color: Colors.danger,
    fontWeight: '700',
  },
});
