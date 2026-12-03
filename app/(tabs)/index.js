import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  AppState,
  Animated,
  Easing,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import {
  getAllEntries,
  getEventsByDate,
  getUpcomingEvents,
  toggleEventCompleted,
  deleteEvent,
} from '../../database/db';
import {
  toLocalDateKey,
  formatRelativeEventDate,
  getRepeatLabel,
} from '../../utils/dateUtils';
import { cancelEventReminder } from '../../utils/notificationUtils';
import EventFormModal from '../../components/EventFormModal';
import SwipeableEventRow from '../../components/SwipeableEventRow';

function formatTodayHeading(dateObj) {
  return dateObj.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatEntryShortDate(isoString) {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
    });
  } catch (_) {
    return '';
  }
}

function getTimeGreeting(dateObj) {
  const hour = dateObj.getHours();
  if (hour >= 5 && hour < 12) return 'Good Morning';
  if (hour >= 12 && hour < 17) return 'Good Afternoon';
  if (hour >= 17 && hour < 21) return 'Good Evening';
  return 'Good Night';
}

/**
 * 1. Home Screen
 * Minimal Notion-inspired home with typewriter greeting, softly pulsing event summary box,
 * swipe-to-delete reminders, scrollable recent journals preview, and clean sticky bottom actions.
 */
export default function HomeScreen() {
  const router = useRouter();

  const [todayDate, setTodayDate] = useState(() => new Date());
  const todayKey = useMemo(() => toLocalDateKey(todayDate), [todayDate]);
  const todayText = useMemo(() => formatTodayHeading(todayDate), [todayDate]);
  const greetingText = useMemo(() => getTimeGreeting(todayDate), [todayDate]);

  // Typewriter animation state for greeting
  const [typedGreeting, setTypedGreeting] = useState('');
  const [showCursor, setShowCursor] = useState(true);

  // Subtle periodic glow animation for "You have .. events today" box
  const summaryGlow = useRef(new Animated.Value(0)).current;

  const [todayEvents, setTodayEvents] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [recentEntries, setRecentEntries] = useState([]);
  const [eventModalVisible, setEventModalVisible] = useState(false);

  // Delayed delete with Undo support
  const [pendingDeleteEvent, setPendingDeleteEvent] = useState(null);
  const deleteTimerRef = useRef(null);
  const pendingDeleteRef = useRef(null);

  // Typewriter effect on app open / greeting change
  useEffect(() => {
    setTypedGreeting('');
    setShowCursor(true);
    let idx = 0;
    let hideCursorTimeout = null;

    const typingInterval = setInterval(() => {
      idx += 1;
      setTypedGreeting(greetingText.slice(0, idx));
      if (idx >= greetingText.length) {
        clearInterval(typingInterval);
        hideCursorTimeout = setTimeout(() => {
          setShowCursor(false);
        }, 650);
      }
    }, 60);

    return () => {
      clearInterval(typingInterval);
      if (hideCursorTimeout) clearTimeout(hideCursorTimeout);
    };
  }, [greetingText]);

  // Periodic soft shimmer/pulse on the today's summary box
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(2400),
        Animated.timing(summaryGlow, {
          toValue: 1,
          duration: 850,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(summaryGlow, {
          toValue: 0,
          duration: 950,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [summaryGlow]);

  const loadHomeData = useCallback(() => {
    const now = new Date();
    setTodayDate(now);
    const currentKey = toLocalDateKey(now);

    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowKey = toLocalDateKey(tomorrow);

    try {
      setTodayEvents(getEventsByDate(currentKey));
      setUpcomingEvents(getUpcomingEvents(tomorrowKey));
    } catch (error) {
      console.error('Failed to load home events:', error);
    }

    try {
      const entries = getAllEntries();
      setRecentEntries(entries.slice(0, 5));
    } catch (error) {
      console.error('Failed to load recent journals:', error);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHomeData();
    }, [loadHomeData])
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        loadHomeData();
      }
    });
    return () => subscription.remove();
  }, [loadHomeData]);

  const handleToggleEvent = (eventId) => {
    try {
      toggleEventCompleted(eventId);
      loadHomeData();
    } catch (error) {
      console.error('Failed to toggle event:', error);
    }
  };

  const commitDeleteEvent = useCallback(async (ev) => {
    if (!ev) return;
    try {
      if (ev.notificationId) {
        await cancelEventReminder(ev.notificationId);
      }
      deleteEvent(ev.id);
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

  const handleSwipeDeleteEvent = (ev) => {
    // Commit any previously queued deletion before starting a new one
    if (deleteTimerRef.current) {
      clearTimeout(deleteTimerRef.current);
      deleteTimerRef.current = null;
    }
    if (pendingDeleteRef.current) {
      commitDeleteEvent(pendingDeleteRef.current);
      pendingDeleteRef.current = null;
    }

    // Optimistically hide from visible lists while waiting for Undo window
    setTodayEvents((prev) => prev.filter((item) => item.id !== ev.id));
    setUpcomingEvents((prev) => prev.filter((item) => item.id !== ev.id));
    setPendingDeleteEvent(ev);
    pendingDeleteRef.current = ev;

    deleteTimerRef.current = setTimeout(async () => {
      const target = pendingDeleteRef.current;
      pendingDeleteRef.current = null;
      deleteTimerRef.current = null;
      setPendingDeleteEvent(null);
      await commitDeleteEvent(target);
      loadHomeData();
    }, 4000);
  };

  const handleUndoDelete = () => {
    if (deleteTimerRef.current) {
      clearTimeout(deleteTimerRef.current);
      deleteTimerRef.current = null;
    }
    pendingDeleteRef.current = null;
    setPendingDeleteEvent(null);
    loadHomeData();
  };

  const totalToday = todayEvents.length;
  const completedToday = todayEvents.filter((e) => Boolean(e.isCompleted)).length;
  const remainingToday = totalToday - completedToday;
  const greetingSummary =
    totalToday === 0
      ? 'You have no events today'
      : completedToday === 0
      ? `You have ${totalToday} ${totalToday === 1 ? 'event' : 'events'} today !`
      : `${completedToday} completed · ${remainingToday} remaining today`;

  const dotScale = summaryGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.38],
  });

  const glowOverlayOpacity = summaryGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.72],
  });

  const renderNotionEventRow = (ev, showDate = false) => {
    const isDone = Boolean(ev.isCompleted);
    return (
      <SwipeableEventRow
        key={ev.id}
        borderRadius={10}
        marginBottom={8}
        onDelete={() => handleSwipeDeleteEvent(ev)}
      >
        <View style={[styles.eventCard, isDone && styles.eventCardDone]}>
          <TouchableOpacity
            style={[styles.checkbox, isDone && styles.checkboxChecked]}
            onPress={() => handleToggleEvent(ev.id)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            {isDone && <Text style={styles.checkboxTick}>✓</Text>}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.eventInfo}
            onPress={() => router.push('/(tabs)/planner')}
            activeOpacity={0.75}
          >
            <Text
              style={[styles.eventTitle, isDone && styles.eventTitleDone]}
              numberOfLines={1}
            >
              {ev.title}
            </Text>
            <View style={styles.eventMetaRow}>
              <Text style={styles.eventTime}>
                {showDate ? `${formatRelativeEventDate(ev.date, todayDate)} · ` : ''}
                {ev.time}
              </Text>
              {ev.repeat && ev.repeat !== 'none' && (
                <>
                  <Feather name="repeat" size={10} color={Colors.textMuted} />
                  <Text style={styles.eventNotebook}>
                    {getRepeatLabel(ev.repeat).toLowerCase()}
                  </Text>
                </>
              )}
              {Boolean(ev.reminder) && (
                <Feather name="bell" size={10} color={Colors.textMuted} />
              )}
              {ev.notebookName ? (
                <Text style={styles.eventNotebook}>· {ev.notebookName}</Text>
              ) : null}
            </View>
          </TouchableOpacity>
        </View>
      </SwipeableEventRow>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {/* Main Scrollable Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Minimal Header: Settings icon on top right */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.settingsBtn}
            activeOpacity={0.7}
            onPress={() => {}}
          >
            <Feather name="settings" size={18} color={Colors.primaryDark} />
          </TouchableOpacity>
        </View>

        {/* Hero Section: Typewriter Greeting -> Date -> Pulsing Summary Box */}
        <View style={styles.heroSection}>
          <Text style={styles.greetingHeading}>
            {typedGreeting}
            {showCursor ? (
              <Text style={styles.typingCursor}>|</Text>
            ) : null}
          </Text>
          <Text style={styles.dayDateCombinedText}>{todayText}</Text>

          <View style={styles.summaryBox}>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.summaryGlowOverlay,
                { opacity: glowOverlayOpacity },
              ]}
            />
            <Animated.View
              style={[
                styles.summaryAlertDot,
                remainingToday === 0 && styles.summaryAlertDotMuted,
                { transform: [{ scale: dotScale }] },
              ]}
            />
            <Text style={styles.greetingSummary}>{greetingSummary}</Text>
          </View>
        </View>

        {/* Today's Plans */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>today's plans</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/planner')}>
              <Text style={styles.sectionLink}>planner ›</Text>
            </TouchableOpacity>
          </View>

          {todayEvents.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                no plans scheduled for today
              </Text>
            </View>
          ) : (
            todayEvents.map((ev) => renderNotionEventRow(ev, false))
          )}
        </View>

        {/* Subtle inset divider between today's plans and upcoming events */}
        <View style={styles.sectionDivider} />

        {/* Upcoming Events */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>upcoming events</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/planner')}>
              <Text style={styles.sectionLink}>see all ›</Text>
            </TouchableOpacity>
          </View>

          {upcomingEvents.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                no upcoming events on the horizon
              </Text>
            </View>
          ) : (
            upcomingEvents.map((ev) => renderNotionEventRow(ev, true))
          )}
        </View>

        {/* Subtle inset divider before recent journals */}
        <View style={styles.sectionDivider} />

        {/* Recent Journals Section */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>recent journals</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/journal')}>
              <Text style={styles.sectionLink}>view more ›</Text>
            </TouchableOpacity>
          </View>

          {recentEntries.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                no journal entries yet — write your first fragment
              </Text>
            </View>
          ) : (
            recentEntries.map((entry) => {
              const hasTitle =
                entry.title &&
                entry.title.trim() !== '' &&
                entry.title !== 'Untitled Fragment';
              return (
                <TouchableOpacity
                  key={entry.id}
                  style={styles.journalPreviewCard}
                  activeOpacity={0.78}
                  onPress={() => router.push(`/entry/${entry.id}`)}
                >
                  <View style={styles.journalPreviewTop}>
                    <Text style={styles.journalNbName}>
                      {entry.notebookName || 'daily things'}
                    </Text>
                    <Text style={styles.journalDateText}>
                      {formatEntryShortDate(entry.createdAt)}
                    </Text>
                  </View>

                  {hasTitle ? (
                    <Text style={styles.journalTitle} numberOfLines={1}>
                      {entry.title}
                    </Text>
                  ) : null}

                  <Text style={styles.journalSnippet} numberOfLines={2}>
                    {entry.content}
                  </Text>
                </TouchableOpacity>
              );
            })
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

      {/* Clean Floating Bottom Quick Action Buttons */}
      <View style={styles.stickyBottomBar} pointerEvents="box-none">
        <TouchableOpacity
          style={styles.quickPrimaryBtn}
          onPress={() => router.push('/entry/create')}
          activeOpacity={0.85}
        >
          <Text style={styles.quickPrimaryText}>+ new entry</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickSecondaryBtn}
          onPress={() => setEventModalVisible(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.quickSecondaryText}>+ add event</Text>
        </TouchableOpacity>
      </View>

      <EventFormModal
        visible={eventModalVisible}
        defaultDate={todayKey}
        onClose={() => setEventModalVisible(false)}
        onSaved={loadHomeData}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 108,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginBottom: 4,
    marginTop: 10,
  },
  settingsBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(69, 56, 49, 0.08)',
  },
  heroSection: {
    alignItems: 'flex-start',
    marginTop: 8,
    marginBottom: 28,
  },
  greetingHeading: {
    fontSize: 28,
    minHeight: 34,
    fontWeight: '700',
    color: Colors.primaryDark,
    fontFamily: Platform.select({
      ios: 'System',
      android: 'sans-serif',
      default: 'System',
    }),
    letterSpacing: -0.4,
  },
  typingCursor: {
    fontWeight: '300',
    color: Colors.accent,
  },
  dayDateCombinedText: {
    fontSize: 17,
    fontWeight: '500',
    color: Colors.textSecondary,
    fontFamily: Platform.select({
      ios: 'System',
      android: 'sans-serif',
      default: 'System',
    }),
    textAlign: 'left',
    marginTop: 4,
  },
  summaryBox: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(123, 105, 96, 0.16)',
    overflow: 'hidden',
    position: 'relative',
  },
  summaryGlowOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#F6EFE2',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(165, 139, 121, 0.42)',
  },
  summaryAlertDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#ff4245',
  },
  summaryAlertDotMuted: {
    backgroundColor: Colors.textMuted,
  },
  greetingSummary: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primaryDark,
    fontFamily: Platform.select({
      ios: 'System',
      android: 'sans-serif',
      default: 'System',
    }),
    textAlign: 'left',
  },
  sectionDivider: {
    height: 1,
    backgroundColor: 'rgba(124, 114, 105, 0.14)',
    marginHorizontal: 18,
    marginBottom: 20,
    marginTop: 4,
  },
  sectionBlock: {
    marginBottom: 18,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
    fontFamily: 'System',
    letterSpacing: 0.2,
  },
  sectionLink: {
    fontSize: 12,
    color: Colors.primary,
    fontFamily: 'System',
    fontWeight: '600',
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
    alignItems: 'center',
    backgroundColor: Colors.background,
    paddingVertical: 10,
    paddingHorizontal: 2,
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
    borderColor: Colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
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
  eventInfo: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    fontFamily: 'System',
    marginBottom: 2,
  },
  eventTitleDone: {
    textDecorationLine: 'line-through',
    color: Colors.textMuted,
  },
  eventMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  eventTime: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.textSecondary,
    fontFamily: 'System',
  },
  eventNotebook: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: 'System',
  },
  journalPreviewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(69, 56, 49, 0.07)',
  },
  journalPreviewTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  journalNbBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  journalNbDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  journalNbName: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontFamily: 'System',
    fontWeight: '500',
  },
  journalDateText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: 'System',
  },
  journalTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
    marginBottom: 3,
  },
  journalSnippet: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
    fontFamily: 'Courier',
  },
  undoToast: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 108,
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
  stickyBottomBar: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 14,
    flexDirection: 'row',
    gap: 10,
  },
  quickPrimaryBtn: {
    flex: 1,
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primaryDark,
    shadowOpacity: 0.14,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 4,
  },
  quickPrimaryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    fontFamily: 'System',
  },
  quickSecondaryBtn: {
    flex: 1,
    backgroundColor: '#ff4245',
    paddingVertical: 14,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#ff4245',
    shadowOpacity: 0.16,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
    elevation: 3,
  },
  quickSecondaryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    fontFamily: 'System',
  },
});
