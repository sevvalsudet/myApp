import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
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
  getAppSettings,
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
import EnergyRebalanceModal from '../../components/EnergyRebalanceModal';
import SwipeableEventRow from '../../components/SwipeableEventRow';
import BottomFadeOverlay from '../../components/BottomFadeOverlay';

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
  const [energyModalVisible, setEnergyModalVisible] = useState(false);
  const [plannerPickerVisible, setPlannerPickerVisible] = useState(false);
  const [showCompleted, setShowCompleted] = useState(false);
  const [showAllUpcoming, setShowAllUpcoming] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [appSettings, setAppSettings] = useState(() => getAppSettings());

  // Delayed delete with Undo support
  const [pendingDeleteEvent, setPendingDeleteEvent] = useState(null);
  const deleteTimerRef = useRef(null);
  const pendingDeleteRef = useRef(null);
  const screenFade = useRef(new Animated.Value(1)).current;
  const screenSlide = useRef(new Animated.Value(0)).current;
  const energyShimmer = useRef(new Animated.Value(0)).current;

  // Subtle continuous Gemini shimmer animation for the ✦ button
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(1500),
        Animated.timing(energyShimmer, {
          toValue: 1,
          duration: 1050,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(energyShimmer, {
          toValue: 0,
          duration: 1050,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [energyShimmer]);

  const energyBeamX = energyShimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [-36, 48],
  });
  const energyGlowOpacity = energyShimmer.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.08, 0.45, 0.08],
  });
  const energySparkleScale = energyShimmer.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 1.2, 1],
  });

  const loadPlannerData = useCallback(() => {
    try {
      setAppSettings(getAppSettings());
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
    const base = !selectedPlannerId
      ? upcomingEvents
      : upcomingEvents.filter(
          (ev) => String(ev.notebookId) === String(selectedPlannerId)
        );
    return base.filter((ev) => !ev.isCompleted);
  }, [upcomingEvents, selectedPlannerId]);

  const filteredCompletedEvents = useMemo(() => {
    return filteredAllEvents
      .filter((ev) => Boolean(ev.isCompleted))
      .sort((a, b) => {
        const dCmp = (b.date || '').localeCompare(a.date || '');
        if (dCmp !== 0) return dCmp;
        return (b.time || '').localeCompare(a.time || '');
      });
  }, [filteredAllEvents]);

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
              {(showDate || Boolean(ev.time)) && (
                <Text style={styles.eventTimeText}>
                  {showDate && ev.time
                    ? `${formatRelativeEventDate(ev.date)} · ${ev.time}`
                    : showDate
                    ? formatRelativeEventDate(ev.date)
                    : ev.time}
                </Text>
              )}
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
                <Text style={styles.nbChipText}>
                  {showDate || ev.time || (ev.repeat && ev.repeat !== 'none') || ev.reminder
                    ? `· ${ev.notebookName}`
                    : ev.notebookName}
                </Text>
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
        </View>
      </SwipeableEventRow>
    );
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
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Bar (matching Journal header structure) */}
        <View style={styles.topHeader}>
          <View style={styles.plannerHeaderLeft}>
            <TouchableOpacity
              style={styles.plannerBookIcon}
              activeOpacity={0.7}
              onPress={() =>
                router.push({
                  pathname: '/(tabs)/notebooks',
                  params: { filter: 'planner' },
                })
              }
            >
              <Feather name="book-open" size={17} color="#1C1C1E" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.plannerTitleBtn}
              activeOpacity={0.7}
              onPress={() => setPlannerPickerVisible(true)}
            >
              <View style={styles.plannerTitleRow}>
                <Text style={styles.screenTitle} numberOfLines={1}>
                  {selectedPlannerId
                    ? plannerNotebooks.find(
                        (n) => String(n.id) === String(selectedPlannerId)
                      )?.name || 'planner'
                    : 'all planners'}
                </Text>
                <Feather
                  name="chevron-down"
                  size={15}
                  color="#8E8E93"
                  style={{ marginTop: 2 }}
                />
              </View>
              <Text style={styles.eventsCount}>
                {filteredUpcomingEvents.length}{' '}
                {filteredUpcomingEvents.length === 1 ? 'event' : 'events'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.topHeaderActions}>
            {appSettings.aiEnabled && (
              <TouchableOpacity
                style={styles.energyBtn}
                onPress={() => setEnergyModalVisible(true)}
                activeOpacity={0.75}
              >
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.energyShimmerGlow,
                    { opacity: energyGlowOpacity },
                  ]}
                />
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.energyShimmerBeam,
                    {
                      transform: [
                        { translateX: energyBeamX },
                        { rotate: '20deg' },
                      ],
                    },
                  ]}
                />
                <Animated.Text
                  style={[
                    styles.energyBtnGlyph,
                    { transform: [{ scale: energySparkleScale }] },
                  ]}
                >
                  ✦
                </Animated.Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.addEventBtn}
              onPress={handleOpenAddEvent}
              activeOpacity={0.8}
            >
              <Text style={styles.addEventBtnText}>+ add event</Text>
            </TouchableOpacity>
          </View>
        </View>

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

          {/* 7-Column Calendar Grid (Apple Calendar style: red today circle, charcoal selected, subtle dot for events) */}
          <View style={styles.gridContainer}>
            {calendarCells.map((cell) => {
              if (cell.type === 'empty') {
                return <View key={cell.key} style={styles.dayCellWrapper} />;
              }

              const dayEvents = eventsByDate[cell.dateKey] || [];
              const hasEvents = dayEvents.length > 0;
              const allDayCompleted =
                hasEvents && dayEvents.every((e) => Boolean(e.isCompleted));
              const isSelected = selectedDateKey === cell.dateKey;

              return (
                <TouchableOpacity
                  key={cell.key}
                  style={styles.dayCellWrapper}
                  onPress={() =>
                    setSelectedDateKey((prev) =>
                      prev === cell.dateKey ? null : cell.dateKey
                    )
                  }
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.dayBubble,
                      cell.isToday && !isSelected && styles.todayBubble,
                      isSelected && styles.selectedDayBubble,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayNumber,
                        cell.isToday && !isSelected && styles.todayNumber,
                        isSelected && styles.selectedDayNumber,
                      ]}
                      numberOfLines={1}
                    >
                      {cell.day}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.eventDot,
                      hasEvents &&
                        (allDayCompleted
                          ? styles.eventDotCompleted
                          : styles.eventDotVisible),
                    ]}
                  />
                </TouchableOpacity>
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
            <>
              {(showAllUpcoming
                ? filteredUpcomingEvents
                : filteredUpcomingEvents.slice(0, 4)
              ).map((ev) => renderEventCard(ev, true))}

              {filteredUpcomingEvents.length > 4 && (
                <TouchableOpacity
                  style={styles.showMoreUpcomingBtn}
                  onPress={() => setShowAllUpcoming((prev) => !prev)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.showMoreUpcomingText}>
                    {showAllUpcoming
                      ? 'show less'
                      : `show ${filteredUpcomingEvents.length - 4} more`}
                  </Text>
                  <Feather
                    name={showAllUpcoming ? 'chevron-up' : 'chevron-down'}
                    size={14}
                    color="#6E6E73"
                  />
                </TouchableOpacity>
              )}
            </>
          )}
        </View>

        {/* Collapsible Completed Events Drawer */}
        {filteredCompletedEvents.length > 0 && (
          <View style={styles.sectionBlock}>
            <TouchableOpacity
              style={styles.completedHeaderBtn}
              onPress={() => setShowCompleted((prev) => !prev)}
              activeOpacity={0.7}
            >
              <View style={styles.completedHeaderLeft}>
                <View style={styles.completedDot} />
                <Text style={styles.sectionTitle}>
                  completed ({filteredCompletedEvents.length})
                </Text>
              </View>
              <Feather
                name={showCompleted ? 'chevron-up' : 'chevron-down'}
                size={16}
                color="#8E8E93"
              />
            </TouchableOpacity>

            {showCompleted &&
              filteredCompletedEvents.map((ev) => renderEventCard(ev, true))}
          </View>
        )}
      </ScrollView>

      {/* Subtle Bottom Fade into Tab Bar */}
      <BottomFadeOverlay height={20} />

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

      <EnergyRebalanceModal
        visible={energyModalVisible}
        todayEvents={eventsByDate[todayKey] || []}
        todayKey={todayKey}
        language={appSettings.aiLanguage}
        onClose={() => setEnergyModalVisible(false)}
        onUpdated={loadPlannerData}
      />

      {/* Planner Notebook Picker Modal */}
      <Modal
        visible={plannerPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPlannerPickerVisible(false)}
      >
        <TouchableOpacity
          style={styles.pickerBackdrop}
          activeOpacity={1}
          onPress={() => setPlannerPickerVisible(false)}
        >
          <View style={styles.pickerSheet}>
            <Text style={styles.pickerTitle}>select planner</Text>

            <TouchableOpacity
              style={[
                styles.pickerOption,
                !selectedPlannerId && styles.pickerOptionSelected,
              ]}
              onPress={() => {
                setSelectedPlannerId(null);
                setPlannerPickerVisible(false);
              }}
            >
              <View
                style={[styles.pickerDot, { backgroundColor: '#D1D1D6' }]}
              />
              <Text
                style={[
                  styles.pickerOptionText,
                  !selectedPlannerId && styles.pickerOptionTextSelected,
                ]}
              >
                all planners
              </Text>
              {!selectedPlannerId && (
                <Feather name="check" size={15} color="#1C1C1E" />
              )}
            </TouchableOpacity>

            {plannerNotebooks.map((nb) => {
              const isSelected = String(selectedPlannerId) === String(nb.id);
              return (
                <TouchableOpacity
                  key={nb.id}
                  style={[
                    styles.pickerOption,
                    isSelected && styles.pickerOptionSelected,
                  ]}
                  onPress={() => {
                    setSelectedPlannerId(String(nb.id));
                    setPlannerPickerVisible(false);
                  }}
                >
                  <View
                    style={[
                      styles.pickerDot,
                      { backgroundColor: nb.coverColor || '#E8D2C2' },
                    ]}
                  />
                  <Text
                    style={[
                      styles.pickerOptionText,
                      isSelected && styles.pickerOptionTextSelected,
                    ]}
                  >
                    {nb.name}
                  </Text>
                  {isSelected && (
                    <Feather name="check" size={15} color="#1C1C1E" />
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
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 72,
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
    gap: 11,
    flex: 1,
    marginRight: 10,
  },
  plannerBookIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plannerTitleBtn: {
    flex: 1,
    justifyContent: 'center',
  },
  plannerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  screenTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1C1C1E',
    fontFamily: 'System',
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  eventsCount: {
    fontSize: 12,
    color: '#8E8E93',
    fontFamily: 'System',
    marginTop: 1,
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.32)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  pickerSheet: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
  },
  pickerTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8E8E93',
    fontFamily: 'System',
    marginBottom: 14,
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 10,
    gap: 12,
  },
  pickerOptionSelected: {
    backgroundColor: '#F2F2F7',
  },
  pickerDot: {
    width: 11,
    height: 11,
    borderRadius: 5.5,
  },
  pickerOptionText: {
    flex: 1,
    fontSize: 14,
    color: '#1C1C1E',
    fontFamily: 'System',
  },
  pickerOptionTextSelected: {
    fontWeight: '600',
  },
  topHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  energyBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EAF3FF',
    borderWidth: 1,
    borderColor: '#C5DEFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  energyShimmerGlow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#CFE4FF',
    borderRadius: 18,
  },
  energyShimmerBeam: {
    position: 'absolute',
    top: -8,
    bottom: -8,
    width: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
  },
  energyBtnGlyph: {
    fontSize: 16,
    color: '#007AFF',
  },
  addEventBtn: {
    backgroundColor: '#1C1C1E',
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 20,
  },
  addEventBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: 'System',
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
    paddingVertical: 3,
  },
  dayBubble: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayBubble: {
    backgroundColor: '#ff4245',
  },
  selectedDayBubble: {
    backgroundColor: '#1C1C1E',
  },
  dayNumber: {
    fontSize: 14,
    color: '#1C1C1E',
    fontFamily: 'System',
    fontWeight: '500',
  },
  selectedDayNumber: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  todayNumber: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  eventDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.25,
    marginTop: 3,
    backgroundColor: 'transparent',
  },
  eventDotVisible: {
    backgroundColor: '#ff4245',
  },
  eventDotCompleted: {
    backgroundColor: '#34C759',
  },
  completedHeaderBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  completedHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  completedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34C759',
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
    fontSize: 13,
    fontWeight: '600',
    color: '#636366',
    fontFamily: 'System',
    letterSpacing: 0.1,
  },
  sectionCount: {
    fontSize: 12,
    color: '#8E8E93',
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
  showMoreUpcomingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    marginTop: 4,
    borderRadius: 10,
    backgroundColor: 'rgba(28, 28, 30, 0.04)',
  },
  showMoreUpcomingText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6E6E73',
    fontFamily: 'System',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#C7C7CC',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: '#1C1C1E',
    borderColor: '#1C1C1E',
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
    fontSize: 12,
    color: '#6E6E73',
    fontFamily: 'System',
    fontWeight: '600',
  },
  nbChipText: {
    fontSize: 12,
    color: '#8E8E93',
    fontFamily: 'System',
  },
  eventTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: '#1C1C1E',
    fontFamily: 'System',
  },
  eventTitleDone: {
    textDecorationLine: 'line-through',
    color: '#8E8E93',
  },
  eventDescription: {
    fontSize: 12.5,
    color: '#6E6E73',
    fontFamily: 'System',
    marginTop: 3,
    lineHeight: 18,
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
