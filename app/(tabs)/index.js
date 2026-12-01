import React, { useState, useCallback, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  AppState,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import {
  getEventsByDate,
  getUpcomingEvents,
  toggleEventCompleted,
} from '../../database/db';
import { toLocalDateKey } from '../../utils/dateUtils';
import EventFormModal from '../../components/EventFormModal';

function formatTodayHeading(dateObj) {
  return dateObj.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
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
 * Displays today's date, time-aware greeting with today's event summary,
 * today's plans, upcoming events, and sticky bottom quick action buttons.
 */
export default function HomeScreen() {
  const router = useRouter();

  const [todayDate, setTodayDate] = useState(() => new Date());
  const todayKey = useMemo(() => toLocalDateKey(todayDate), [todayDate]);
  const todayText = useMemo(() => formatTodayHeading(todayDate), [todayDate]);
  const greetingText = useMemo(() => getTimeGreeting(todayDate), [todayDate]);

  const [todayEvents, setTodayEvents] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [eventModalVisible, setEventModalVisible] = useState(false);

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

  const totalToday = todayEvents.length;
  const completedToday = todayEvents.filter((e) => Boolean(e.isCompleted)).length;
  const remainingToday = totalToday - completedToday;
  const greetingSummary =
    totalToday === 0
      ? 'You have no events today'
      : completedToday === 0
      ? `You have ${totalToday} ${totalToday === 1 ? 'event' : 'events'} today`
      : `${completedToday} completed · ${remainingToday} remaining today`;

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

        {/* Hero Section: Left-aligned Greeting -> Date -> Event Summary */}
        <View style={styles.heroSection}>
          <Text style={styles.greetingHeading}>{greetingText}</Text>
          <Text style={styles.dayDateCombinedText}>{todayText}</Text>
          <Text style={styles.greetingSummary}>{greetingSummary}</Text>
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
            todayEvents.map((ev) => {
              const isDone = Boolean(ev.isCompleted);
              return (
                <View
                  key={ev.id}
                  style={[styles.eventCard, isDone && styles.eventCardDone]}
                >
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
                    <View style={styles.eventMetaRow}>
                      <Text style={styles.eventTime}>{ev.time}</Text>
                      {Boolean(ev.reminder) && (
                        <Text style={styles.reminderTag}>🔔</Text>
                      )}
                      {ev.notebookName ? (
                        <Text style={styles.eventNotebook}>
                          · {ev.notebookName}
                        </Text>
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.eventTitle,
                        isDone && styles.eventTitleDone,
                      ]}
                      numberOfLines={1}
                    >
                      {ev.title}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </View>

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
            upcomingEvents.map((ev) => {
              const isDone = Boolean(ev.isCompleted);
              return (
                <View
                  key={ev.id}
                  style={[styles.eventCard, isDone && styles.eventCardDone]}
                >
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
                    <View style={styles.eventMetaRow}>
                      <Text style={styles.eventTime}>
                        {ev.date} · {ev.time}
                      </Text>
                      {Boolean(ev.reminder) && (
                        <Text style={styles.reminderTag}>🔔</Text>
                      )}
                      {ev.notebookName ? (
                        <Text style={styles.eventNotebook}>
                          · {ev.notebookName}
                        </Text>
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.eventTitle,
                        isDone && styles.eventTitleDone,
                      ]}
                      numberOfLines={1}
                    >
                      {ev.title}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* Sticky Bottom Quick Action Buttons (always visible on scroll) */}
      <View style={styles.stickyBottomBar}>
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
    paddingBottom: 24,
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
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  heroSection: {
    alignItems: 'flex-start',
    marginTop: 8,
    marginBottom: 34,
  },
  greetingHeading: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.primaryDark,
    fontFamily: Platform.select({
      ios: 'System',
      android: 'sans-serif',
      default: 'System',
    }),
    letterSpacing: -0.4,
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
  greetingSummary: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.primaryDark,
    fontFamily: Platform.select({
      ios: 'System',
      android: 'sans-serif',
      default: 'System',
    }),
    textAlign: 'left',
    marginTop: 18,
  },
  sectionDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginBottom: 22,
  },
  sectionBlock: {
    marginBottom: 22,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'System',
  },
  sectionLink: {
    fontSize: 12,
    color: Colors.primary,
    fontFamily: 'System',
    fontWeight: '600',
  },
  emptyCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: 14,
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
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  eventCardDone: {
    opacity: 0.65,
    backgroundColor: Colors.surfaceCard,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.primaryDark,
    borderColor: Colors.primaryDark,
  },
  checkboxTick: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  eventInfo: {
    flex: 1,
  },
  eventMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  eventTime: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
    fontFamily: 'System',
  },
  reminderTag: {
    fontSize: 10,
  },
  eventNotebook: {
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
  stickyBottomBar: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  quickPrimaryBtn: {
    flex: 1,
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primaryDark,
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
  },
  quickPrimaryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    fontFamily: 'System',
  },
  quickSecondaryBtn: {
    flex: 1,
    backgroundColor: Colors.surface,
    paddingVertical: 14,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  quickSecondaryText: {
    color: Colors.primaryDark,
    fontSize: 13,
    fontWeight: '700',
    fontFamily: 'System',
  },
});
