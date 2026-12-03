import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Animated,
  Easing,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter, useLocalSearchParams } from 'expo-router';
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
  formatRelativeEventDate,
  getRepeatLabel,
} from '../../utils/dateUtils';
import { cancelEventReminder } from '../../utils/notificationUtils';
import EventFormModal from '../../components/EventFormModal';
import SwipeableEventRow from '../../components/SwipeableEventRow';

/**
 * 3. Planner Screen
 * Combines Monthly Calendar (marking dates with events), Selected Date Events,
 * and Upcoming Events sorted by date & time.
 */
export default function PlannerScreen() {
  const router = useRouter();
  const { notebookId: paramNotebookId } = useLocalSearchParams();
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toLocalDateKey(today), [today]);

  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(null);

  const [allEvents, setAllEvents] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [plannerNotebooks, setPlannerNotebooks] = useState([]);
  const [selectedPlannerId, setSelectedPlannerId] = useState(null); // null = all

  useEffect(() => {
    if (paramNotebookId) {
      setSelectedPlannerId(String(paramNotebookId));
    }
  }, [paramNotebookId]);

  const [eventModalVisible, setEventModalVisible] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);

  // Delayed delete with Undo support
  const [pendingDeleteEvent, setPendingDeleteEvent] = useState(null);
  const deleteTimerRef = useRef(null);
  const pendingDeleteRef = useRef(null);
  const screenFade = useRef(new Animated.Value(1)).current;
  const screenSlide = useRef(new Animated.Value(0)).current;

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

      // Gentle entrance transition when opening a planner notebook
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
    }, [loadPlannerData, screenFade, screenSlide])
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
    const rel = formatRelativeEventDate(selectedDateKey);
    const [y, m, d] = selectedDateKey.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    const shortStr = dateObj.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
    if (['Today', 'Tomorrow', 'In 2 days', 'Yesterday'].includes(rel)) {
      return `${rel} · ${shortStr}`;
    }
    return shortStr;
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

  const commitDeleteEvent = useCallback(async (event) => {
    if (!event) return;
    try {
      if (event.notificationId) {
        await cancelEventReminder(event.notificationId);
      }
      deleteEvent(event.id);
    } catch (error) {
      console.error('Failed to delete event:', error);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (deleteTimerRef.current) {
        clearTimeout(deleteTimerRef.current);
      }
      if (pendingDeleteRef.current) {
        commitDeleteEvent(pendingDeleteRef.current);
        pendingDeleteRef.current = null;
      }
    };
  }, [commitDeleteEvent]);

  const handleSwipeDeleteEvent = (event) => {
    if (deleteTimerRef.current) {
      clearTimeout(deleteTimerRef.current);
      deleteTimerRef.current = null;
    }
    if (pendingDeleteRef.current) {
      commitDeleteEvent(pendingDeleteRef.current);
      pendingDeleteRef.current = null;
    }

    setAllEvents((prev) => prev.filter((item) => item.id !== event.id));
    setUpcomingEvents((prev) => prev.filter((item) => item.id !== event.id));
    setPendingDeleteEvent(event);
    pendingDeleteRef.current = event;

    deleteTimerRef.current = setTimeout(async () => {
      const target = pendingDeleteRef.current;
      pendingDeleteRef.current = null;
      deleteTimerRef.current = null;
      setPendingDeleteEvent(null);
      await commitDeleteEvent(target);
      loadPlannerData();
    }, 4000);
  };

  const handleUndoDelete = () => {
    if (deleteTimerRef.current) {
      clearTimeout(deleteTimerRef.current);
      deleteTimerRef.current = null;
    }
    pendingDeleteRef.current = null;
    setPendingDeleteEvent(null);
    loadPlannerData();
  };

  const renderEventCard = (ev, showDate = false) => {
    const isDone = Boolean(ev.isCompleted);
    return (
      <SwipeableEventRow
        key={ev.id}
        borderRadius={8}
        marginBottom={2}
        onDelete={() => handleSwipeDeleteEvent(ev)}
      >
        <View style={[styles.eventCard, isDone && styles.eventCardDone]}>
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
                {showDate ? `${formatRelativeEventDate(ev.date)} · ` : ''}
                {ev.time}
              </Text>
              {ev.repeat && ev.repeat !== 'none' && (
                <>
                  <Feather name="repeat" size={10} color={Colors.textMuted} />
                  <Text style={styles.nbChipText}>
                    {getRepeatLabel(ev.repeat).toLowerCase()}
                  </Text>
                </>
              )}
              {Boolean(ev.reminder) && (
                <Feather name="bell" size={11} color={Colors.textMuted} />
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

          {/* Edit Action */}
          <View style={styles.eventActions}>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => handleOpenEditEvent(ev)}
            >
              <Feather name="edit-2" size={14} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>
      </SwipeableEventRow>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Animated.View
        style={{
          flex: 1,
          opacity: screenFade,
          transform: [{ translateY: screenSlide }],
        }}
      >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Bar */}
        <View style={styles.topHeader}>
          <TouchableOpacity
            style={styles.plannerHeaderLeft}
            activeOpacity={0.7}
            onPress={() =>
              router.push({
                pathname: '/(tabs)/notebooks',
                params: { filter: 'planner' },
              })
            }
          >
            <View style={styles.plannerBookIcon}>
              <Feather name="calendar" size={16} color={Colors.text} />
            </View>
            <Text style={styles.screenTitle} numberOfLines={1}>
              {selectedPlannerId
                ? plannerNotebooks.find(
                    (n) => String(n.id) === String(selectedPlannerId)
                  )?.name || 'planner'
                : 'planner'}
            </Text>
          </TouchableOpacity>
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

        {/* Monthly Calendar */}
        <View style={styles.calendarCard}>
          <View style={styles.monthHeader}>
            <TouchableOpacity
              style={styles.monthNavBtn}
              onPress={() => handleChangeMonth(-1)}
            >
              <Feather name="chevron-left" size={20} color={Colors.text} />
            </TouchableOpacity>

            <View style={styles.monthTitleBox}>
              <Text style={styles.yearText}>{currentYear}</Text>
              <Text style={styles.monthText}>{MONTH_NAMES[currentMonth]}</Text>
            </View>

            <TouchableOpacity
              style={styles.monthNavBtn}
              onPress={() => handleChangeMonth(1)}
            >
              <Feather name="chevron-right" size={20} color={Colors.text} />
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

          {/* 7-Column Calendar Grid (borderless, red circle for dates with events) */}
          <View style={styles.gridContainer}>
            {calendarCells.map((cell) => {
              if (cell.type === 'empty') {
                return <View key={cell.key} style={styles.dayCellWrapper} />;
              }

              const dayEvents = eventsByDate[cell.dateKey] || [];
              const hasEvents = dayEvents.length > 0;
              const isSelected = selectedDateKey === cell.dateKey;

              return (
                <View key={cell.key} style={styles.dayCellWrapper}>
                  <TouchableOpacity
                    style={[
                      styles.dayBubble,
                      cell.isToday && !isSelected && styles.todayBubble,
                      cell.isToday && hasEvents && !isSelected && styles.todayWithEventBubble,
                      !cell.isToday && hasEvents && !isSelected && styles.eventDayBubble,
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
                        cell.isToday && styles.todayLabel,
                        cell.isToday && !hasEvents && !isSelected && styles.todayNumber,
                        cell.isToday && hasEvents && !isSelected && styles.todayWithEventText,
                        !cell.isToday && hasEvents && !isSelected && styles.dayNumberWithEvent,
                        isSelected && styles.selectedDayNumber,
                      ]}
                      numberOfLines={1}
                    >
                      {cell.isToday ? 'today' : cell.day}
                    </Text>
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

      {/* Undo Delete Toast */}
      {pendingDeleteEvent && (
        <View style={styles.undoToast}>
          <Text style={styles.undoToastText} numberOfLines={1}>
            Deleted "{pendingDeleteEvent.title}"
          </Text>
          <TouchableOpacity
            style={styles.undoBtn}
            onPress={handleUndoDelete}
            activeOpacity={0.75}
          >
            <Text style={styles.undoBtnText}>Undo</Text>
          </TouchableOpacity>
        </View>
      )}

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
      </Animated.View>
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
  plannerHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 10,
  },
  plannerBookIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'System',
    letterSpacing: -0.4,
    flexShrink: 1,
  },
  addEventBtn: {
    backgroundColor: '#ff4245',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 22,
    shadowColor: '#ff4245',
    shadowOpacity: 0.16,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
    elevation: 3,
  },
  addEventBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: 'System',
  },
  filterStrip: {
    marginBottom: 14,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: 'transparent',
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: Colors.background,
    borderColor: Colors.text,
    borderWidth: 1.2,
  },
  filterChipText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontFamily: 'System',
  },
  filterChipTextActive: {
    color: Colors.text,
    fontWeight: '700',
  },
  calendarCard: {
    backgroundColor: Colors.background,
    paddingVertical: 6,
    marginBottom: 22,
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(124, 114, 105, 0.12)',
  },
  monthNavBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitleBox: {
    alignItems: 'center',
  },
  yearText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontFamily: 'System',
    letterSpacing: 0.6,
  },
  monthText: {
    fontSize: 19,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'System',
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekdayCell: {
    width: '14.2857%',
    alignItems: 'center',
  },
  weekdayText: {
    fontSize: 11,
    color: Colors.text,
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
    paddingVertical: 4,
  },
  dayBubble: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayBubble: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: '#D1D1D6',
  },
  todayWithEventBubble: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: '#ff4245',
  },
  selectedDayBubble: {
    backgroundColor: '#1C1C1E',
  },
  eventDayBubble: {
    backgroundColor: '#ff4245',
  },
  dayNumber: {
    fontSize: 14,
    color: Colors.text,
    fontFamily: 'System',
    fontWeight: '500',
  },
  todayLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  todayWithEventText: {
    color: '#ff4245',
    fontWeight: '700',
  },
  dayNumberWithEvent: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  selectedDayNumber: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  todayNumber: {
    color: Colors.text,
    fontWeight: '700',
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
    backgroundColor: Colors.background,
    paddingVertical: 14,
    alignItems: 'center',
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
    backgroundColor: Colors.background,
    paddingVertical: 11,
    paddingHorizontal: 4,
    gap: 12,
  },
  eventCardDone: {
    backgroundColor: Colors.background,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 10,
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
  undoToast: {
    position: 'absolute',
    left: 18,
    right: 18,
    bottom: 24,
    zIndex: 30,
    elevation: 6,
    backgroundColor: Colors.danger,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
  },
  undoToastText: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    fontFamily: 'System',
    marginRight: 12,
  },
  undoBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  undoBtnText: {
    color: Colors.danger,
    fontSize: 12,
    fontWeight: '700',
    fontFamily: 'System',
  },
});
