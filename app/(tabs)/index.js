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
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import {
  getAllEntries,
  getEventsByDate,
  getUpcomingEvents,
  toggleEventCompleted,
  deleteEvent,
  createEvent,
  getAppSettings,
} from '../../database/db';
import {
  toLocalDateKey,
  formatRelativeEventDate,
  getRepeatLabel,
} from '../../utils/dateUtils';
import {
  cancelEventReminder,
  scheduleEventReminder,
  requestNotificationPermission,
} from '../../utils/notificationUtils';
import { generateCareSuggestion } from '../../utils/geminiService';
import { parsePhotoUris } from '../../utils/fileUtils';
import { resolveSongCover, resolveMovieCover } from '../../utils/mediaCatalog';
import EventFormModal from '../../components/EventFormModal';
import SwipeableEventRow from '../../components/SwipeableEventRow';
import BottomFadeOverlay from '../../components/BottomFadeOverlay';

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
  const [appSettings, setAppSettings] = useState(() => getAppSettings());
  const todayKey = useMemo(() => toLocalDateKey(todayDate), [todayDate]);
  const todayText = useMemo(() => formatTodayHeading(todayDate), [todayDate]);
  const greetingText = useMemo(() => {
    const base = getTimeGreeting(todayDate);
    return appSettings.userName ? `${base}, ${appSettings.userName}` : base;
  }, [todayDate, appSettings.userName]);

  // Typewriter animation state for greeting
  const [typedGreeting, setTypedGreeting] = useState('');
  const [showCursor, setShowCursor] = useState(true);

  // Subtle periodic glow animation for "You have .. events today" box
  const summaryGlow = useRef(new Animated.Value(0)).current;

  const [todayEvents, setTodayEvents] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [recentEntries, setRecentEntries] = useState([]);
  const [todayNotesCount, setTodayNotesCount] = useState(0);
  const [eventModalVisible, setEventModalVisible] = useState(false);

  // Journal + Planner Care Suggestion state
  const [careSuggestion, setCareSuggestion] = useState(null);
  const [careLoading, setCareLoading] = useState(false);
  const [careAdded, setCareAdded] = useState(false);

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
    const loadedSettings = getAppSettings();
    setAppSettings(loadedSettings);
    if (!loadedSettings.aiEnabled) {
      setCareSuggestion(null);
    }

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
      setRecentEntries(entries.slice(0, 8));
      const todaysCount = entries.filter(
        (e) => toLocalDateKey(e.createdAt) === currentKey
      ).length;
      setTodayNotesCount(todaysCount);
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

  const handleRequestCare = async () => {
    if (careLoading) return;
    setCareLoading(true);
    setCareAdded(false);
    try {
      const result = await generateCareSuggestion({
        recentEntries,
        todayEvents,
        upcomingEvents,
        language: appSettings.aiLanguage,
      });
      setCareSuggestion(result);
    } catch (error) {
      console.error('Failed to generate care suggestion:', error);
    } finally {
      setCareLoading(false);
    }
  };

  const handleAddCareEvent = async () => {
    const ev = careSuggestion?.suggestedEvent;
    if (!ev || careAdded) return;
    try {
      await requestNotificationPermission();
      const notificationId = await scheduleEventReminder({
        title: ev.title,
        description: ev.description || '',
        date: ev.date,
        time: ev.time,
      });
      createEvent({
        title: ev.title,
        description: ev.description || '',
        date: ev.date,
        time: ev.time,
        reminder: 1,
        notificationId,
        repeat: 'none',
      });
      setCareAdded(true);
      loadHomeData();
    } catch (error) {
      console.error('Failed to add care event:', error);
    }
  };

  const totalToday = todayEvents.length;
  const completedToday = todayEvents.filter((e) => Boolean(e.isCompleted)).length;
  const remainingToday = totalToday - completedToday;
  const plansSummaryPart =
    totalToday === 0
      ? 'no plans'
      : remainingToday === 0
      ? 'all plans done'
      : `${remainingToday} ${remainingToday === 1 ? 'plan' : 'plans'} left`;
  const notesSummaryPart =
    todayNotesCount === 0
      ? 'no notes today'
      : `${todayNotesCount} ${todayNotesCount === 1 ? 'note' : 'notes'} today`;
  const greetingSummary = `${plansSummaryPart} · ${notesSummaryPart}`;

  const visibleTodayEvents = todayEvents.slice(0, 4);
  const extraTodayEventsCount = Math.max(0, todayEvents.length - 4);

  const careSparkleScale = summaryGlow.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 1.24, 1],
  });

  const careShimmerOpacity = summaryGlow.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.65, 1, 0.65],
  });

  const careGlowOpacity = summaryGlow.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 0.22, 0],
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
        {/* Hero Section: Greeting & Date on left, Settings on top-right */}
        <View style={styles.heroSection}>
          <View style={styles.heroHeaderRow}>
            <View style={styles.heroTitleCol}>
              <Text style={styles.greetingHeading}>
                {typedGreeting}
                {showCursor ? (
                  <Text style={styles.typingCursor}>|</Text>
                ) : null}
              </Text>
              <Text style={styles.dayDateCombinedText}>{todayText}</Text>
            </View>

            <TouchableOpacity
              style={styles.settingsBtn}
              activeOpacity={0.7}
              onPress={() => router.push('/settings')}
            >
              <Feather name="settings" size={18} color="#1C1C1E" />
            </TouchableOpacity>
          </View>

          <View style={styles.unifiedSummaryBar}>
            <View style={styles.summaryLeft}>
              <View
                style={[
                  styles.summaryAlertDot,
                  remainingToday === 0 && styles.summaryAlertDotMuted,
                ]}
              />
              <Text style={styles.greetingSummary} numberOfLines={1}>
                {greetingSummary}
              </Text>
            </View>

            {appSettings.aiEnabled && (
              <>
                <View style={styles.summaryBarDivider} />

                <TouchableOpacity
                  style={styles.careInlineBtn}
                  onPress={handleRequestCare}
                  disabled={careLoading}
                  activeOpacity={0.65}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 8 }}
                >
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.careShimmerHalo,
                      { opacity: careGlowOpacity },
                    ]}
                  />
                  {careLoading ? (
                    <ActivityIndicator size="small" color="#007AFF" />
                  ) : (
                    <>
                      <Animated.Text
                        style={[
                          styles.carePillSparkle,
                          {
                            transform: [{ scale: careSparkleScale }],
                            opacity: careShimmerOpacity,
                          },
                        ]}
                      >
                        ✦
                      </Animated.Text>
                      <Animated.Text
                        style={[
                          styles.carePillText,
                          { opacity: careShimmerOpacity },
                        ]}
                      >
                        care
                      </Animated.Text>
                    </>
                  )}
                </TouchableOpacity>
              </>
            )}
          </View>

          {/* Optional Care Suggestion Card (appears only when user taps ✦ care) */}
          {(careLoading || careSuggestion) && (
            <View style={styles.careCard}>
              <View style={styles.careCardHeader}>
                <View style={styles.careCardBadge}>
                  <Text style={styles.careCardSparkle}>✦</Text>
                  <Text style={styles.careCardLabel}>care suggestion</Text>
                </View>
                <View style={styles.careCardActions}>
                  <TouchableOpacity
                    style={styles.careIconBtn}
                    onPress={handleRequestCare}
                    disabled={careLoading}
                    activeOpacity={0.7}
                  >
                    <Feather name="refresh-cw" size={12} color="#8E8E93" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.careIconBtn}
                    onPress={() => {
                      setCareSuggestion(null);
                      setCareAdded(false);
                    }}
                    activeOpacity={0.7}
                  >
                    <Feather name="x" size={13} color="#8E8E93" />
                  </TouchableOpacity>
                </View>
              </View>

              {careLoading && !careSuggestion ? (
                <Text style={styles.careLoadingText}>
                  reading your week gently...
                </Text>
              ) : careSuggestion ? (
                <>
                  <Text style={styles.careMessage}>{careSuggestion.message}</Text>
                  {careSuggestion.suggestedEvent && (
                    <View style={styles.careEventFooter}>
                      <View style={styles.careEventInfo}>
                        <Text style={styles.careEventTitle} numberOfLines={1}>
                          {careSuggestion.suggestedEvent.title}
                        </Text>
                        <Text style={styles.careEventMeta}>
                          {formatRelativeEventDate(
                            careSuggestion.suggestedEvent.date,
                            todayDate
                          )}{' '}
                          · {careSuggestion.suggestedEvent.time}
                        </Text>
                      </View>
                      {careAdded ? (
                        <View style={styles.careAddedPill}>
                          <Feather name="check" size={12} color="#34C759" />
                          <Text style={styles.careAddedText}>Added</Text>
                        </View>
                      ) : (
                        <TouchableOpacity
                          style={styles.careAddBtn}
                          onPress={handleAddCareEvent}
                          activeOpacity={0.75}
                        >
                          <Text style={styles.careAddBtnText}>+ add</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  )}
                </>
              ) : null}
            </View>
          )}
        </View>

        {/* Today's Plans (max 4 on Home; overflow links to Planner) */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/planner')}
              activeOpacity={0.7}
              hitSlop={{ top: 6, bottom: 6, left: 4, right: 8 }}
            >
              <Text style={styles.sectionTitle}>today's plans ›</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.sectionAddEventPill}
              onPress={() => setEventModalVisible(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.sectionPillText}>+ add event</Text>
            </TouchableOpacity>
          </View>

          {todayEvents.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                no plans scheduled for today
              </Text>
            </View>
          ) : (
            <>
              {visibleTodayEvents.map((ev) => renderNotionEventRow(ev, false))}
              {extraTodayEventsCount > 0 && (
                <TouchableOpacity
                  style={styles.morePlansLinkRow}
                  onPress={() => router.push('/(tabs)/planner')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.morePlansLinkText}>
                    +{extraTodayEventsCount} more in planner ›
                  </Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>

        {/* Subtle inset divider before recent journals */}
        <View style={styles.sectionDivider} />

        {/* Recent Journals Section (Horizontal Journal-Styled Memory Cards) */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/journal')}
              activeOpacity={0.7}
              hitSlop={{ top: 6, bottom: 6, left: 4, right: 8 }}
            >
              <Text style={styles.sectionTitle}>recent journals ›</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.sectionNewNotePill}
              onPress={() => router.push('/entry/create')}
              activeOpacity={0.85}
            >
              <Text style={styles.sectionPillText}>+ new note</Text>
            </TouchableOpacity>
          </View>

          {recentEntries.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                no journal entries yet — write your first fragment
              </Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.journalCarouselContent}
              style={styles.journalCarousel}
            >
              {recentEntries.map((entry) => {
                const photos = parsePhotoUris(entry.photoUri);
                const hasTitle =
                  entry.title &&
                  entry.title.trim() !== '' &&
                  entry.title !== 'Untitled Fragment';
                const hasText = Boolean(entry.content && entry.content.trim());

                // Visual cover priority: photo -> movie poster -> song album cover
                let coverUri = null;
                let coverKind = null;
                if (photos.length > 0) {
                  coverUri = photos[0];
                  coverKind = 'photo';
                } else if (entry.movieOfTheDay && entry.movieOfTheDay.trim()) {
                  coverUri = resolveMovieCover(
                    entry.movieOfTheDay,
                    entry.movieCoverUri
                  );
                  coverKind = 'movie';
                } else if (entry.songOfTheDay && entry.songOfTheDay.trim()) {
                  coverUri = resolveSongCover(
                    entry.songOfTheDay,
                    entry.songCoverUri
                  );
                  coverKind = 'music';
                }

                const fallbackMediaLabel =
                  coverKind === 'movie'
                    ? entry.movieOfTheDay
                    : coverKind === 'music'
                    ? entry.songOfTheDay
                    : null;

                return (
                  <TouchableOpacity
                    key={entry.id}
                    style={styles.journalMemoryCard}
                    activeOpacity={0.82}
                    onPress={() => router.push(`/entry/${entry.id}`)}
                  >
                    {coverUri ? (
                      <View
                        style={[
                          styles.memoryCoverWrap,
                          coverKind === 'movie' && styles.memoryCoverMovie,
                          coverKind === 'music' && styles.memoryCoverMusic,
                        ]}
                      >
                        <Image
                          source={{ uri: coverUri }}
                          style={styles.memoryCoverImage}
                          resizeMode="cover"
                        />
                        {(coverKind === 'movie' || coverKind === 'music') && (
                          <View style={styles.memoryMediaBadge}>
                            {coverKind === 'movie' ? (
                              <MaterialCommunityIcons
                                name="movie-open-outline"
                                size={12}
                                color="#FAF7F1"
                              />
                            ) : (
                              <Feather name="music" size={11} color="#FAF7F1" />
                            )}
                          </View>
                        )}
                      </View>
                    ) : null}

                    <View style={styles.memoryCardBody}>
                      <View style={styles.journalPreviewTop}>
                        <Text style={styles.journalDateText}>
                          {formatEntryShortDate(entry.createdAt).toLowerCase()}
                        </Text>
                        <Text style={styles.journalNbName} numberOfLines={1}>
                          {entry.notebookName || 'daily things'}
                        </Text>
                      </View>

                      {hasTitle ? (
                        <Text style={styles.journalTitle} numberOfLines={1}>
                          {entry.title}
                        </Text>
                      ) : null}

                      {hasText ? (
                        <Text
                          style={styles.journalSnippet}
                          numberOfLines={coverUri ? 2 : 7}
                        >
                          {entry.content}
                        </Text>
                      ) : entry.quote ? (
                        <View style={styles.memoryQuoteRow}>
                          <View style={styles.memoryQuoteBar} />
                          <Text
                            style={styles.memoryQuoteText}
                            numberOfLines={coverUri ? 2 : 6}
                          >
                            “{entry.quote}”
                          </Text>
                        </View>
                      ) : fallbackMediaLabel ? (
                        <Text
                          style={styles.journalSnippet}
                          numberOfLines={2}
                        >
                          {fallbackMediaLabel}
                        </Text>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>
      </ScrollView>

      {/* Soft Bottom Fade into Tab Bar */}
      <BottomFadeOverlay />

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
    paddingBottom: 52,
  },
  heroHeaderRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  heroTitleCol: {
    flex: 1,
  },
  heroRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
    marginTop: 2,
  },
  careCircleBtnActive: {
    borderColor: '#B5D2FF',
    backgroundColor: '#F4F8FF',
  },
  careCircleSparkle: {
    fontSize: 17,
    color: '#007AFF',
  },
  minimalSummaryRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  minimalSummaryText: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.textSecondary,
    fontFamily: 'System',
  },
  heroSection: {
    alignItems: 'flex-start',
    marginTop: 12,
    marginBottom: 24,
  },
  greetingHeading: {
    fontSize: 28,
    minHeight: 34,
    fontWeight: '700',
    color: '#1C1C1E',
    fontFamily: Platform.select({
      ios: 'System',
      android: 'sans-serif',
      default: 'System',
    }),
    letterSpacing: -0.5,
  },
  typingCursor: {
    fontWeight: '300',
    color: '#8E8E93',
  },
  dayDateCombinedText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#6E6E73',
    fontFamily: Platform.select({
      ios: 'System',
      android: 'sans-serif',
      default: 'System',
    }),
    textAlign: 'left',
    marginTop: 3,
  },
  unifiedSummaryBar: {
    marginTop: 14,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
    paddingVertical: 6,
    paddingHorizontal: 0,
  },
  summaryLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingRight: 10,
  },
  summaryBarDivider: {
    width: StyleSheet.hairlineWidth,
    height: 16,
    backgroundColor: '#D1D1D6',
    marginRight: 12,
  },
  careInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minWidth: 52,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  careShimmerHalo: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#007AFF',
    borderRadius: 12,
  },
  carePillSparkle: {
    fontSize: 14,
    color: '#007AFF',
  },
  carePillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#007AFF',
    fontFamily: 'System',
  },
  careCard: {
    marginTop: 12,
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  careCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  careCardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  careCardSparkle: {
    fontSize: 12,
    color: '#007AFF',
  },
  careCardLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#8E8E93',
    fontFamily: 'System',
  },
  careCardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  careIconBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F2F2F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  careLoadingText: {
    fontSize: 13,
    color: '#8E8E93',
    fontFamily: 'System',
  },
  careMessage: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#1C1C1E',
    fontFamily: 'System',
  },
  careEventFooter: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E5E5EA',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  careEventInfo: {
    flex: 1,
  },
  careEventTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1C1C1E',
    fontFamily: 'System',
  },
  careEventMeta: {
    fontSize: 11,
    color: '#8E8E93',
    fontFamily: 'System',
    marginTop: 1,
  },
  careAddBtn: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  careAddBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
    fontFamily: 'System',
  },
  careAddedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EAF8EE',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  careAddedText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#34C759',
    fontFamily: 'System',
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
    fontSize: 13,
    fontWeight: '500',
    color: '#1C1C1E',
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
  sectionHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sectionAddEventPill: {
    backgroundColor: '#ff4245',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    shadowColor: '#ff4245',
    shadowOpacity: 0.14,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 2,
  },
  sectionNewNotePill: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    shadowColor: Colors.primaryDark,
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 2,
  },
  sectionPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    fontFamily: 'System',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#636366',
    fontFamily: 'System',
    letterSpacing: 0.1,
  },
  sectionLink: {
    fontSize: 12,
    color: '#6E6E73',
    fontFamily: 'System',
    fontWeight: '600',
  },
  morePlansLinkRow: {
    paddingVertical: 6,
    alignItems: 'flex-start',
  },
  morePlansLinkText: {
    fontSize: 12,
    color: '#6E6E73',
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
    borderColor: '#C7C7CC',
    alignItems: 'center',
    justifyContent: 'center',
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
  eventInfo: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: '#1C1C1E',
    fontFamily: 'System',
    marginBottom: 2,
  },
  eventTitleDone: {
    textDecorationLine: 'line-through',
    color: '#8E8E93',
  },
  eventMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  eventTime: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6E6E73',
    fontFamily: 'System',
  },
  eventNotebook: {
    fontSize: 12,
    color: '#8E8E93',
    fontFamily: 'System',
  },
  journalCarousel: {
    marginHorizontal: -20,
  },
  journalCarouselContent: {
    paddingHorizontal: 20,
    gap: 12,
    paddingBottom: 4,
  },
  journalMemoryCard: {
    width: 158,
    height: 256,
    backgroundColor: '#FAF7F1',
    borderRadius: 16,
    padding: 9,
    justifyContent: 'flex-start',
    shadowColor: '#2C2724',
    shadowOpacity: 0.045,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
    elevation: 2,
  },
  memoryCoverWrap: {
    width: '100%',
    height: 162,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#EBE5DC',
    marginBottom: 8,
    position: 'relative',
  },
  memoryCoverMovie: {
    height: 174,
  },
  memoryCoverMusic: {
    height: 140,
  },
  memoryCoverImage: {
    width: '100%',
    height: '100%',
  },
  memoryMediaBadge: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(44, 39, 36, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memoryCardBody: {
    flex: 1,
    paddingHorizontal: 2,
  },
  journalPreviewTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    marginBottom: 5,
  },
  journalNbName: {
    fontSize: 10,
    color: '#8A8077',
    fontFamily: 'System',
    fontWeight: '500',
    flexShrink: 1,
  },
  journalDateText: {
    fontSize: 11,
    color: '#2C2724',
    fontFamily: 'System',
    fontWeight: '700',
  },
  journalTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2C2724',
    fontFamily: 'Courier',
    marginBottom: 3,
  },
  journalSnippet: {
    fontSize: 12.5,
    color: '#4A433D',
    lineHeight: 18,
    fontFamily: 'Courier',
  },
  memoryQuoteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: 2,
  },
  memoryQuoteBar: {
    width: 2,
    alignSelf: 'stretch',
    borderRadius: 1,
    backgroundColor: '#C7BEB0',
  },
  memoryQuoteText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: '#5C5248',
    fontFamily: 'Courier',
    fontStyle: 'italic',
  },
  undoToast: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 20,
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
