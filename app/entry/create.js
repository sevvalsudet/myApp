import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Platform,
  ScrollView,
  Alert,
  Modal,
  Keyboard,
  Image,
  ActivityIndicator,
  Animated,
  Easing,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import {
  createEntry,
  getEntryById,
  updateEntry,
  getAllNotebooks,
  getEventsByDate,
  getAppSettings,
} from '../../database/db';
import { saveImageLocally, parsePhotoUris } from '../../utils/fileUtils';
import { searchSongs, searchMovies } from '../../utils/mediaCatalog';
import { toLocalDateKey, formatRelativeEventDate } from '../../utils/dateUtils';
import { generateJournalPrompt } from '../../utils/geminiService';
import SongPreviewCard from '../../components/SongPreviewCard';
import MoviePreviewCard from '../../components/MoviePreviewCard';
import { DEFAULT_MOODS } from '../../constants/moods';

const MAX_PHOTOS = 5;

/**
 * Clean & Minimal Entry Writing Screen
 * Supports up to 5 photos with horizontal scrolling preview and local document storage.
 */
export default function CreateEntryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    id,
    notebookId: paramNotebookId,
    calendarDate,
    mood: paramMood,
  } = useLocalSearchParams();
  const isEditing = Boolean(id);

  // Notebooks from SQLite
  const [notebooks, setNotebooks] = useState([]);

  // Form states
  const [title, setTitle] = useState('');
  const [showTitleInput, setShowTitleInput] = useState(false);
  const [content, setContent] = useState('');
  const [selectedNotebook, setSelectedNotebook] = useState(null); // stores string ID
  const [selectedMood, setSelectedMood] = useState('');
  const [showCustomMoodInput, setShowCustomMoodInput] = useState(false);
  const [customMoodInput, setCustomMoodInput] = useState('');
  const [photos, setPhotos] = useState([]); // Up to 5 photo URIs

  // Daily highlights states: separate Music, Movie, Quote
  const [song, setSong] = useState('');
  const [songCoverUri, setSongCoverUri] = useState(null);
  const [songPreviewUrl, setSongPreviewUrl] = useState(null);
  const [songSearchResults, setSongSearchResults] = useState([]);
  const [searchingSongs, setSearchingSongs] = useState(false);
  const [movie, setMovie] = useState('');
  const [movieCoverUri, setMovieCoverUri] = useState(null);
  const [movieSearchResults, setMovieSearchResults] = useState([]);
  const [searchingMovies, setSearchingMovies] = useState(false);
  const [quote, setQuote] = useState('');
  const [activeHighlightTab, setActiveHighlightTab] = useState(null); // 'music' | 'movie' | 'quote' | null

  // Debounced live TMDB movie & TV search while typing in movie tab
  useEffect(() => {
    if (activeHighlightTab !== 'movie') {
      setMovieSearchResults([]);
      setSearchingMovies(false);
      return;
    }
    const q = movie.trim();
    if (q.length < 2) {
      setMovieSearchResults([]);
      setSearchingMovies(false);
      return;
    }

    let cancelled = false;
    setSearchingMovies(true);
    const timer = setTimeout(async () => {
      const results = await searchMovies(q, 6);
      if (!cancelled) {
        setMovieSearchResults(results);
        setSearchingMovies(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [movie, activeHighlightTab]);

  // Debounced live iTunes song search while typing in music tab
  useEffect(() => {
    if (activeHighlightTab !== 'music') {
      setSongSearchResults([]);
      setSearchingSongs(false);
      return;
    }
    const q = song.trim();
    if (q.length < 2) {
      setSongSearchResults([]);
      setSearchingSongs(false);
      return;
    }

    let cancelled = false;
    setSearchingSongs(true);
    const timer = setTimeout(async () => {
      const results = await searchSongs(q, 6);
      if (!cancelled) {
        setSongSearchResults(results);
        setSearchingSongs(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [song, activeHighlightTab]);

  // Modals
  const [notebookModalVisible, setNotebookModalVisible] = useState(false);
  const [moodModalVisible, setMoodModalVisible] = useState(false);

  // Context-aware Gemini smart prompt state
  const [appSettings] = useState(() => getAppSettings());
  const [todayEvents, setTodayEvents] = useState([]);
  const [smartPrompt, setSmartPrompt] = useState(null);
  const [promptLoading, setPromptLoading] = useState(false);
  const [promptHistory, setPromptHistory] = useState([]);
  const promptShimmer = useRef(new Animated.Value(0)).current;

  // Subtle continuous Gemini shimmer animation for the prompt button
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(1400),
        Animated.timing(promptShimmer, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(promptShimmer, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [promptShimmer]);

  const shimmerTranslateX = promptShimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [-70, 130],
  });

  const shimmerGlowOpacity = promptShimmer.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.12, 0.55, 0.12],
  });

  const sparkleScale = promptShimmer.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 1.18, 1],
  });

  // Time & location display
  const [formattedTime, setFormattedTime] = useState('18:31');
  const [locationName, setLocationName] = useState('pendik');

  // Exact Keyboard tracking for smooth toolbar movement
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Load today's (or calendarDate's) planner events for context-aware prompts
  useEffect(() => {
    try {
      const targetKey =
        calendarDate && typeof calendarDate === 'string'
          ? calendarDate
          : toLocalDateKey(new Date());
      setTodayEvents(getEventsByDate(targetKey));
    } catch (error) {
      console.error('Failed to load events for smart prompt:', error);
    }
  }, [calendarDate]);

  // Load notebooks and existing entry (if editing)
  useEffect(() => {
    const loadedNotebooks = getAllNotebooks('journal');
    setNotebooks(loadedNotebooks);

    // Determine default notebook
    const defaultId = paramNotebookId
      ? String(paramNotebookId)
      : loadedNotebooks[0]
      ? String(loadedNotebooks[0].id)
      : null;

    if (isEditing) {
      try {
        const existingEntry = getEntryById(id);
        if (existingEntry) {
          if (existingEntry.title) {
            setTitle(existingEntry.title);
            setShowTitleInput(true);
          }
          setContent(existingEntry.content || '');
          setSelectedNotebook(
            existingEntry.notebookId
              ? String(existingEntry.notebookId)
              : defaultId
          );
          setSelectedMood(existingEntry.mood || '');

          if (existingEntry.photoUri) {
            setPhotos(parsePhotoUris(existingEntry.photoUri));
          }

          setSong(existingEntry.songOfTheDay || '');
          setSongCoverUri(existingEntry.songCoverUri || null);
          setSongPreviewUrl(existingEntry.songPreviewUrl || null);
          setMovie(existingEntry.movieOfTheDay || '');
          setMovieCoverUri(existingEntry.movieCoverUri || null);
          setQuote(existingEntry.quote || '');

          if (existingEntry.createdAt) {
            const entryDate = new Date(existingEntry.createdAt);
            setFormattedTime(
              entryDate.toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })
            );
          }
        }
      } catch (error) {
        console.error('Failed to load entry for editing:', error);
      }
    } else {
      setSelectedNotebook(defaultId);
      if (paramMood && typeof paramMood === 'string') {
        setSelectedMood(paramMood);
      }
      const now = new Date();
      setFormattedTime(
        now.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })
      );
    }
  }, [id, isEditing, paramNotebookId, paramMood]);

  // Format past/selected date label if writing for a specific calendarDate
  const selectedDatePrefix =
    !isEditing &&
    calendarDate &&
    typeof calendarDate === 'string' &&
    calendarDate !== toLocalDateKey(new Date())
      ? `${formatRelativeEventDate(calendarDate)} · `
      : '';

  // Derive active notebook name for display
  const activeNotebookObj = notebooks.find(
    (n) => String(n.id) === String(selectedNotebook)
  );
  const activeNotebookName = activeNotebookObj
    ? activeNotebookObj.name
    : notebooks[0]?.name || 'daily things';

  /**
   * Pick photos from device gallery (up to remaining limit of 5)
   */
  const handlePickPhotos = async () => {
    if (photos.length >= MAX_PHOTOS) {
      Alert.alert(
        'Photo Limit',
        `You can attach up to ${MAX_PHOTOS} photos to a fragment.`
      );
      return;
    }

    try {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Needed',
          'Please allow photo gallery access to attach pictures to your fragments.',
          [{ text: 'OK' }]
        );
        return;
      }

      const remainingSlots = MAX_PHOTOS - photos.length;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: remainingSlots,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const newlySelected = result.assets.slice(0, remainingSlots);
        const savedUris = [];

        for (const asset of newlySelected) {
          const permanentUri = await saveImageLocally(asset.uri);
          if (permanentUri) {
            savedUris.push(permanentUri);
          }
        }

        setPhotos((prev) => [...prev, ...savedUris].slice(0, MAX_PHOTOS));
      }
    } catch (error) {
      console.error('Photo picker error:', error);
      Alert.alert('Error', 'Could not select photos. Please try again.');
    }
  };

  /**
   * Remove a specific photo by index
   */
  const handleRemovePhoto = (indexToRemove) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  /**
   * Generate (or swap) a context-aware daily journal prompt via Gemini
   */
  const handleRequestPrompt = async () => {
    if (promptLoading) return;
    setPromptLoading(true);
    try {
      const result = await generateJournalPrompt({
        events: todayEvents,
        song,
        movie,
        previousPrompts: promptHistory,
        language: appSettings.aiLanguage,
      });
      setSmartPrompt(result);
      if (result?.prompt) {
        setPromptHistory((prev) => [...prev.slice(-8), result.prompt]);
      }
    } catch (error) {
      console.error('Smart prompt generation failed:', error);
    } finally {
      setPromptLoading(false);
    }
  };

  /**
   * Toggle highlight input drawer (Music, Movie, Quote)
   */
  const handleToggleHighlight = (tab) => {
    if (activeHighlightTab === tab) {
      setActiveHighlightTab(null);
    } else {
      setActiveHighlightTab(tab);
    }
  };

  /**
   * Save Action Handler
   */
  const handleSave = () => {
    const trimmedContent = content.trim();
    const trimmedTitle = title.trim();
    const hasAnyMedia =
      photos.length > 0 ||
      Boolean(song.trim()) ||
      Boolean(movie.trim()) ||
      Boolean(quote.trim());

    if (!trimmedContent && !trimmedTitle && !hasAnyMedia) {
      Alert.alert(
        'Empty Entry',
        'Please write something or attach a photo, song, movie, or quote before saving.',
        [{ text: 'OK' }]
      );
      return;
    }

    // Serialize photo list as JSON string or null
    const serializedPhotoUri =
      photos.length > 0 ? JSON.stringify(photos) : null;

    try {
      if (isEditing) {
        updateEntry(id, {
          title: trimmedTitle || '',
          content: trimmedContent,
          mood: null,
          notebookId: selectedNotebook,
          photoUri: serializedPhotoUri,
          songOfTheDay: song.trim() || null,
          songCoverUri: song.trim() ? songCoverUri : null,
          songPreviewUrl: song.trim() ? songPreviewUrl : null,
          movieOfTheDay: movie.trim() || null,
          movieCoverUri: movie.trim() ? movieCoverUri : null,
          quote: quote.trim() || null,
        });
        router.back();
      } else {
        let targetCreatedAt = new Date().toISOString();
        if (calendarDate && typeof calendarDate === 'string') {
          const parts = calendarDate.split('-').map(Number);
          if (parts.length === 3 && !parts.some(Number.isNaN)) {
            const now = new Date();
            const targetDate = new Date(
              parts[0],
              parts[1] - 1,
              parts[2],
              now.getHours(),
              now.getMinutes(),
              now.getSeconds()
            );
            targetCreatedAt = targetDate.toISOString();
          }
        }

        createEntry({
          title: trimmedTitle || '',
          content: trimmedContent,
          createdAt: targetCreatedAt,
          mood: null,
          notebookId: selectedNotebook,
          photoUri: serializedPhotoUri,
          songOfTheDay: song.trim() || null,
          songCoverUri: song.trim() ? songCoverUri : null,
          songPreviewUrl: song.trim() ? songPreviewUrl : null,
          movieOfTheDay: movie.trim() || null,
          movieCoverUri: movie.trim() ? movieCoverUri : null,
          quote: quote.trim() || null,
        });
        if (calendarDate) {
          router.back();
        } else {
          router.replace('/(tabs)/journal');
        }
      }
    } catch (error) {
      console.error('Save entry failed:', error);
      Alert.alert('Error', 'Could not save your entry. Please try again.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View
        style={[
          styles.mainWrapper,
          {
            paddingBottom:
              keyboardHeight > 0
                ? keyboardHeight
                : Math.max(insets.bottom, 14),
          },
        ]}
      >
        {/* Top Header: < , Notebook Dropdown with time/location, Camera Icon */}
        <View style={styles.topHeader}>
          {/* Back button */}
          <TouchableOpacity
            style={styles.circleHeaderBtn}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Text style={styles.backChevron}>‹</Text>
          </TouchableOpacity>

          {/* Center: Selected Notebook Dropdown & Time/Location */}
          <TouchableOpacity
            style={styles.notebookHeaderCenter}
            onPress={() => setNotebookModalVisible(true)}
            activeOpacity={0.7}
          >
            <View style={styles.notebookTitleRow}>
              <Text style={styles.notebookTitleText}>{activeNotebookName}</Text>
              <Text style={styles.notebookDropdownChevron}>⌵</Text>
            </View>
            <View style={styles.timeLocationRow}>
              <Text style={styles.timeLocationText}>
                {selectedDatePrefix}{formattedTime} · {locationName}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Right: Camera button */}
          <TouchableOpacity
            style={[
              styles.circleHeaderBtn,
              photos.length > 0 && styles.circleHeaderBtnActive,
            ]}
            onPress={handlePickPhotos}
            activeOpacity={0.7}
          >
            <Feather name="camera" size={18} color="#3E3834" />
          </TouchableOpacity>
        </View>

        {/* Main Writing Card: Long & Spacious */}
        <View style={styles.cardContainer}>
          <ScrollView
            style={styles.cardScrollView}
            contentContainerStyle={styles.cardContentContainer}
            keyboardShouldPersistTaps="always"
            showsVerticalScrollIndicator={false}
          >
            {/* Add Title (transparent when open) + Gemini Blue Shimmer Prompt Button */}
            <View style={styles.topPillsRow}>
              {showTitleInput || title ? (
                <View style={styles.titleInputRow}>
                  <TextInput
                    style={styles.titleInput}
                    placeholder="title..."
                    placeholderTextColor="#A8A398"
                    value={title}
                    onChangeText={setTitle}
                    autoFocus={!title}
                    maxLength={70}
                  />
                  <TouchableOpacity
                    style={styles.titleClearBtn}
                    onPress={() => {
                      if (!title) setShowTitleInput(false);
                      else setTitle('');
                    }}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  >
                    <Text style={styles.titleClearText}>✕</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.addTitlePill}
                  onPress={() => setShowTitleInput(true)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.addTitleText}>+ add title</Text>
                </TouchableOpacity>
              )}

              {appSettings.aiEnabled && (
                <TouchableOpacity
                  style={[
                    styles.promptPill,
                    (smartPrompt || promptLoading) && styles.promptPillActive,
                  ]}
                  onPress={handleRequestPrompt}
                  activeOpacity={0.78}
                  disabled={promptLoading}
                >
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.promptShimmerGlow,
                      { opacity: shimmerGlowOpacity },
                    ]}
                  />
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.promptShimmerBeam,
                      { transform: [{ translateX: shimmerTranslateX }, { rotate: '18deg' }] },
                    ]}
                  />
                  <Animated.Text
                    style={[
                      styles.promptSparkleGlyph,
                      { transform: [{ scale: sparkleScale }] },
                    ]}
                  >
                    ✦
                  </Animated.Text>
                  <Text style={styles.promptPillText}>
                    {promptLoading
                      ? 'thinking...'
                      : smartPrompt
                      ? 'new prompt'
                      : 'prompt me'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Context-Aware Gemini Smart Prompt Card */}
            {(promptLoading || smartPrompt) && (
              <View style={styles.smartPromptCard}>
                <View style={styles.smartPromptHeader}>
                  <View style={styles.smartPromptBadgeRow}>
                    <Text style={styles.smartPromptSparkle}>✦</Text>
                    <Text style={styles.smartPromptLabel}>
                      {smartPrompt?.contextLabel || 'finding a prompt'}
                    </Text>
                  </View>

                  <View style={styles.smartPromptActions}>
                    <TouchableOpacity
                      style={styles.smartPromptIconBtn}
                      onPress={handleRequestPrompt}
                      disabled={promptLoading}
                      activeOpacity={0.7}
                      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    >
                      {promptLoading ? (
                        <ActivityIndicator size="small" color="#73685E" />
                      ) : (
                        <Feather name="refresh-cw" size={13} color="#73685E" />
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.smartPromptIconBtn}
                      onPress={() => setSmartPrompt(null)}
                      activeOpacity={0.7}
                      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    >
                      <Feather name="x" size={14} color="#8A8077" />
                    </TouchableOpacity>
                  </View>
                </View>

                {promptLoading && !smartPrompt ? (
                  <Text style={styles.smartPromptLoadingText}>
                    preparing a question for your day...
                  </Text>
                ) : (
                  <Text style={styles.smartPromptQuestion}>
                    {smartPrompt?.prompt}
                  </Text>
                )}

                {smartPrompt?.needsApiKey && (
                  <Text style={styles.smartPromptHint}>
                    add EXPO_PUBLIC_GEMINI_API_KEY in .env for live AI prompts
                  </Text>
                )}
              </View>
            )}

            {/* Photos Preview: 1 photo = larger; >1 photos = smaller side-by-side scrollable */}
            {photos.length === 1 && (
              <View style={styles.singlePhotoCard}>
                <Image
                  source={{ uri: photos[0] }}
                  style={styles.singlePhotoImage}
                  resizeMode="cover"
                />
                <TouchableOpacity
                  style={styles.removePhotoBadge}
                  onPress={() => handleRemovePhoto(0)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.removePhotoBadgeText}>✕</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Exactly 2 Photos: perfectly fit side-by-side without overflowing */}
            {photos.length === 2 && (
              <View style={styles.twoPhotosContainer}>
                {photos.map((uri, idx) => (
                  <View key={`${uri}_${idx}`} style={styles.twoPhotosCard}>
                    <Image
                      source={{ uri }}
                      style={styles.twoPhotosImage}
                      resizeMode="cover"
                    />
                    <TouchableOpacity
                      style={styles.removePhotoBadge}
                      onPress={() => handleRemovePhoto(idx)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.removePhotoBadgeText}>✕</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            {/* 3 or more Photos: scrollable horizontally */}
            {photos.length >= 3 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.multiPhotosScroll}
              >
                {photos.map((uri, idx) => (
                  <View key={`${uri}_${idx}`} style={styles.multiPhotoCard}>
                    <Image
                      source={{ uri }}
                      style={styles.multiPhotoImage}
                      resizeMode="cover"
                    />
                    <TouchableOpacity
                      style={styles.removePhotoBadge}
                      onPress={() => handleRemovePhoto(idx)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.removePhotoBadgeText}>✕</Text>
                    </TouchableOpacity>
                  </View>
                ))}

                {/* If less than 5 photos, allow adding more */}
                {photos.length < MAX_PHOTOS && (
                  <TouchableOpacity
                    style={styles.addMorePhotoBtn}
                    onPress={handlePickPhotos}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.addMorePhotoPlus}>+</Text>
                    <Text style={styles.addMorePhotoText}>
                      {MAX_PHOTOS - photos.length} left
                    </Text>
                  </TouchableOpacity>
                )}
              </ScrollView>
            )}

            {/* Selected Song Preview Card inside note */}
            {Boolean(song.trim()) && activeHighlightTab !== 'music' && (
              <SongPreviewCard
                songLabel={song}
                coverUri={songCoverUri}
                previewUrl={songPreviewUrl}
                onRemove={() => {
                  setSong('');
                  setSongCoverUri(null);
                  setSongPreviewUrl(null);
                }}
                style={{ marginBottom: 14 }}
              />
            )}

            {/* Selected Movie Preview Card inside note */}
            {Boolean(movie.trim()) && activeHighlightTab !== 'movie' && (
              <MoviePreviewCard
                movieLabel={movie}
                coverUri={movieCoverUri}
                onRemove={() => {
                  setMovie('');
                  setMovieCoverUri(null);
                }}
                style={{ marginBottom: 14 }}
              />
            )}

            {/* Selected Quote Preview inside note */}
            {Boolean(quote.trim()) && activeHighlightTab !== 'quote' && (
              <View style={styles.quotePreviewRow}>
                <View style={styles.quoteAccentBar} />
                <TouchableOpacity
                  style={styles.quotePreviewBody}
                  activeOpacity={0.75}
                  onPress={() => setActiveHighlightTab('quote')}
                >
                  <Text style={styles.quotePreviewText}>“{quote.trim()}”</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.quoteRemoveBtn}
                  onPress={() => setQuote('')}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Feather name="x" size={14} color="#8A8077" />
                </TouchableOpacity>
              </View>
            )}

            {/* Main Long Text Area */}
            <TextInput
              style={styles.mainTextArea}
              placeholder={
                smartPrompt || promptLoading ? '' : "what's here right now?"
              }
              placeholderTextColor="#A8A398"
              multiline
              textAlignVertical="top"
              value={content}
              onChangeText={setContent}
              scrollEnabled={false}
            />
          </ScrollView>
        </View>

        {/* Active Highlight Quick Input Strip */}
        {activeHighlightTab === 'music' && (
          <View style={styles.musicPickerContainer}>
            {/* Live iTunes Song Search Results */}
            {(searchingSongs || songSearchResults.length > 0) && (
              <View style={styles.songResultsBox}>
                {searchingSongs ? (
                  <View style={styles.songSearchingRow}>
                    <ActivityIndicator size="small" color="#73685E" />
                    <Text style={styles.songSearchingText}>Searching songs...</Text>
                  </View>
                ) : (
                  <ScrollView
                    style={styles.songResultsScroll}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                  >
                    {songSearchResults.map((item) => (
                      <TouchableOpacity
                        key={item.id}
                        style={styles.songResultItem}
                        activeOpacity={0.75}
                        onPress={() => {
                          setSong(item.label);
                          setSongCoverUri(item.coverUri);
                          setSongPreviewUrl(item.previewUrl || null);
                          setSongSearchResults([]);
                          setActiveHighlightTab(null);
                        }}
                      >
                        {item.coverUri ? (
                          <Image
                            source={{ uri: item.coverUri }}
                            style={styles.songResultCover}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={styles.songResultCoverPlaceholder}>
                            <Feather name="music" size={14} color="#8A8077" />
                          </View>
                        )}
                        <View style={styles.songResultInfo}>
                          <Text style={styles.songResultTitle} numberOfLines={1}>
                            {item.title}
                          </Text>
                          <Text style={styles.songResultArtist} numberOfLines={1}>
                            {item.artist}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                )}
              </View>
            )}

            <View style={styles.highlightActiveStrip}>
              {songCoverUri ? (
                <Image
                  source={{ uri: songCoverUri }}
                  style={styles.selectedSongThumb}
                  resizeMode="cover"
                />
              ) : (
                <Feather name="music" size={14} color="#7A6B62" />
              )}
              <TextInput
                style={styles.highlightActiveInput}
                placeholder="Search song or artist..."
                placeholderTextColor="#A8A398"
                value={song}
                onChangeText={(text) => {
                  setSong(text);
                  if (!text.trim()) {
                    setSongCoverUri(null);
                    setSongPreviewUrl(null);
                  }
                }}
                autoFocus
              />
              {song.length > 0 && (
                <TouchableOpacity
                  onPress={() => {
                    setSong('');
                    setSongCoverUri(null);
                    setSongPreviewUrl(null);
                    setSongSearchResults([]);
                  }}
                  style={styles.highlightCloseBtn}
                >
                  <Feather name="x" size={14} color="#8A8077" />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={() => setActiveHighlightTab(null)}
                style={styles.highlightCloseBtn}
              >
                <Feather name="check" size={15} color="#2E2925" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {activeHighlightTab === 'movie' && (
          <View style={styles.musicPickerContainer}>
            {/* Live TMDB Movie & Series Search Results */}
            {(searchingMovies || movieSearchResults.length > 0) && (
              <View style={styles.songResultsBox}>
                {searchingMovies ? (
                  <View style={styles.songSearchingRow}>
                    <ActivityIndicator size="small" color="#73685E" />
                    <Text style={styles.songSearchingText}>
                      Searching movies & series...
                    </Text>
                  </View>
                ) : (
                  <ScrollView
                    style={styles.songResultsScroll}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                  >
                    {movieSearchResults.map((item) => (
                      <TouchableOpacity
                        key={item.id}
                        style={styles.songResultItem}
                        activeOpacity={0.75}
                        onPress={() => {
                          setMovie(item.label);
                          setMovieCoverUri(item.coverUri);
                          setMovieSearchResults([]);
                          setActiveHighlightTab(null);
                        }}
                      >
                        {item.coverUri ? (
                          <Image
                            source={{ uri: item.coverUri }}
                            style={styles.movieResultPoster}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={styles.movieResultPosterPlaceholder}>
                            <MaterialCommunityIcons
                              name="movie-open-outline"
                              size={16}
                              color="#8A8077"
                            />
                          </View>
                        )}
                        <View style={styles.songResultInfo}>
                          <Text style={styles.songResultTitle} numberOfLines={1}>
                            {item.title}
                          </Text>
                          <Text style={styles.songResultArtist} numberOfLines={1}>
                            {[item.year, item.mediaType]
                              .filter(Boolean)
                              .join(' · ')}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                )}
              </View>
            )}

            <View style={styles.highlightActiveStrip}>
              {movieCoverUri ? (
                <Image
                  source={{ uri: movieCoverUri }}
                  style={styles.selectedMovieThumb}
                  resizeMode="cover"
                />
              ) : (
                <MaterialCommunityIcons
                  name="movie-open-outline"
                  size={16}
                  color="#7A6B62"
                />
              )}
              <TextInput
                style={styles.highlightActiveInput}
                placeholder="Search movie or series..."
                placeholderTextColor="#A8A398"
                value={movie}
                onChangeText={(text) => {
                  setMovie(text);
                  if (!text.trim()) setMovieCoverUri(null);
                }}
                autoFocus
              />
              {movie.length > 0 && (
                <TouchableOpacity
                  onPress={() => {
                    setMovie('');
                    setMovieCoverUri(null);
                    setMovieSearchResults([]);
                  }}
                  style={styles.highlightCloseBtn}
                >
                  <Feather name="x" size={14} color="#8A8077" />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={() => setActiveHighlightTab(null)}
                style={styles.highlightCloseBtn}
              >
                <Feather name="check" size={15} color="#2E2925" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {activeHighlightTab === 'quote' && (
          <View style={styles.highlightActiveStrip}>
            <Feather name="message-square" size={14} color="#7A6B62" />
            <Text style={styles.highlightActiveBadge}>Quote</Text>
            <TextInput
              style={styles.highlightActiveInput}
              placeholder="Memorable quote or thought..."
              placeholderTextColor="#A8A398"
              value={quote}
              onChangeText={setQuote}
              autoFocus
            />
            <TouchableOpacity
              onPress={() => setActiveHighlightTab(null)}
              style={styles.highlightCloseBtn}
            >
              <Feather name="check" size={15} color="#2E2925" />
            </TouchableOpacity>
          </View>
        )}

        {/* Bottom Bar: Flat Photo, Music, Film, Quote on left; Save on right */}
        <View style={styles.bottomBar}>
          <View style={styles.leftToolsRow}>
            {/* 1. Photo / Gallery */}
            <TouchableOpacity
              style={[
                styles.toolIconBtn,
                photos.length > 0 && styles.toolIconBtnFilled,
              ]}
              onPress={handlePickPhotos}
              activeOpacity={0.6}
            >
              <Feather
                name="image"
                size={20}
                color={photos.length > 0 ? '#1C1917' : '#3E3834'}
              />
              {photos.length > 0 && <View style={styles.dotIndicator} />}
            </TouchableOpacity>

            {/* 2. Music */}
            <TouchableOpacity
              style={[
                styles.toolIconBtn,
                Boolean(song) && styles.toolIconBtnFilled,
                activeHighlightTab === 'music' && styles.toolIconBtnActive,
              ]}
              onPress={() => handleToggleHighlight('music')}
              activeOpacity={0.6}
            >
              <Feather
                name="music"
                size={19}
                color={Boolean(song) ? '#1C1917' : '#3E3834'}
              />
              {Boolean(song) && <View style={styles.dotIndicator} />}
            </TouchableOpacity>

            {/* 3. Film / Movie (Clapperboard monochrome outline) */}
            <TouchableOpacity
              style={[
                styles.toolIconBtn,
                Boolean(movie) && styles.toolIconBtnFilled,
                activeHighlightTab === 'movie' && styles.toolIconBtnActive,
              ]}
              onPress={() => handleToggleHighlight('movie')}
              activeOpacity={0.6}
            >
              <MaterialCommunityIcons
                name="movie-open-outline"
                size={21}
                color={Boolean(movie) ? '#1C1917' : '#3E3834'}
              />
              {Boolean(movie) && <View style={styles.dotIndicator} />}
            </TouchableOpacity>

            {/* 4. Quote */}
            <TouchableOpacity
              style={[
                styles.toolIconBtn,
                Boolean(quote) && styles.toolIconBtnFilled,
                activeHighlightTab === 'quote' && styles.toolIconBtnActive,
              ]}
              onPress={() => handleToggleHighlight('quote')}
              activeOpacity={0.6}
            >
              <Feather
                name="message-square"
                size={19}
                color={Boolean(quote) ? '#1C1917' : '#3E3834'}
              />
              {Boolean(quote) && <View style={styles.dotIndicator} />}
            </TouchableOpacity>
          </View>

          {/* Right: Single Circular Save Button */}
          <TouchableOpacity
            style={styles.circleSaveBtn}
            onPress={handleSave}
            activeOpacity={0.8}
          >
            <Feather name="check" size={20} color="#FAF7F0" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Notebook Selection Modal */}
      <Modal
        visible={notebookModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setNotebookModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setNotebookModalVisible(false)}
        >
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Select Notebook</Text>
            {notebooks.map((nb) => {
              const nbIdStr = String(nb.id);
              const isSelected = String(selectedNotebook) === nbIdStr;
              return (
                <TouchableOpacity
                  key={nbIdStr}
                  style={[
                    styles.notebookOptionItem,
                    isSelected && styles.notebookOptionSelected,
                  ]}
                  onPress={() => {
                    setSelectedNotebook(nbIdStr);
                    setNotebookModalVisible(false);
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: 6,
                        backgroundColor: nb.coverColor || '#E6DCBF',
                        borderWidth: 1,
                        borderColor: 'rgba(0,0,0,0.1)',
                      }}
                    />
                    <Text
                      style={[
                        styles.notebookOptionText,
                        isSelected && styles.notebookOptionTextSelected,
                      ]}
                    >
                      {nb.name}
                    </Text>
                  </View>
                  {isSelected && (
                    <Text style={styles.notebookCheckmark}>✓</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Mood Picker Modal (same options as Home screen) */}
      <Modal
        visible={moodModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMoodModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setMoodModalVisible(false)}
        >
          <TouchableOpacity
            style={styles.modalSheet}
            activeOpacity={1}
            onPress={() => {}}
          >
            <Text style={styles.modalTitle}>Feeling</Text>
            <View style={styles.monoMoodGrid}>
              {DEFAULT_MOODS.map((m) => {
                const isSelected = selectedMood === m.id;
                return (
                  <TouchableOpacity
                    key={m.id}
                    style={[
                      styles.monoMoodPill,
                      { backgroundColor: m.color },
                      isSelected && styles.monoMoodPillSelected,
                    ]}
                    onPress={() => {
                      setSelectedMood((prev) => (prev === m.id ? '' : m.id));
                      setMoodModalVisible(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.monoMoodFace,
                        isSelected && styles.monoMoodTextSelected,
                      ]}
                    >
                      {m.face}
                    </Text>
                    <Text
                      style={[
                        styles.monoMoodLabel,
                        isSelected && styles.monoMoodTextSelected,
                      ]}
                      numberOfLines={1}
                    >
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}

              {/* 8: Custom Mood Bubble */}
              {(() => {
                const isCustomSelected =
                  Boolean(selectedMood) &&
                  !DEFAULT_MOODS.some((m) => m.id === selectedMood);
                return (
                  <TouchableOpacity
                    style={[
                      styles.monoMoodPill,
                      styles.customMoodPill,
                      isCustomSelected && styles.monoMoodPillSelected,
                    ]}
                    onPress={() => {
                      if (isCustomSelected) {
                        setSelectedMood('');
                        setMoodModalVisible(false);
                      } else {
                        setCustomMoodInput('');
                        setShowCustomMoodInput(true);
                      }
                    }}
                  >
                    <Text
                      style={[
                        styles.monoMoodFace,
                        isCustomSelected && styles.monoMoodTextSelected,
                      ]}
                    >
                      {isCustomSelected ? '✦' : '✎'}
                    </Text>
                    <Text
                      style={[
                        styles.monoMoodLabel,
                        isCustomSelected && styles.monoMoodTextSelected,
                      ]}
                      numberOfLines={1}
                    >
                      {isCustomSelected ? selectedMood : '+ custom'}
                    </Text>
                  </TouchableOpacity>
                );
              })()}
            </View>

            {showCustomMoodInput && (
              <View style={styles.customMoodInputRow}>
                <TextInput
                  style={styles.customMoodInput}
                  placeholder="type custom mood..."
                  placeholderTextColor="#A8A398"
                  value={customMoodInput}
                  onChangeText={setCustomMoodInput}
                  maxLength={24}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={() => {
                    const trimmed = customMoodInput.trim().toLowerCase();
                    if (trimmed) setSelectedMood(trimmed);
                    setShowCustomMoodInput(false);
                    setMoodModalVisible(false);
                  }}
                />
                <TouchableOpacity
                  style={styles.customMoodSetBtn}
                  onPress={() => {
                    const trimmed = customMoodInput.trim().toLowerCase();
                    if (trimmed) setSelectedMood(trimmed);
                    setShowCustomMoodInput(false);
                    setMoodModalVisible(false);
                  }}
                >
                  <Text style={styles.customMoodSetText}>Set</Text>
                </TouchableOpacity>
              </View>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F6F2EA',
  },
  mainWrapper: {
    flex: 1,
  },

  // Top Navigation Bar
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
  },
  circleHeaderBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FAF7F0',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ECE7DF',
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  circleHeaderBtnActive: {
    borderColor: '#7A6B62',
    backgroundColor: '#EFEAE1',
  },
  backChevron: {
    fontSize: 26,
    color: '#3E3834',
    lineHeight: 28,
  },
  cameraIcon: {
    fontSize: 18,
    color: '#3E3834',
  },
  notebookHeaderCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  notebookTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  notebookTitleText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2E2925',
    fontFamily: 'System',
    letterSpacing: -0.2,
  },
  notebookDropdownChevron: {
    fontSize: 12,
    color: '#6E6760',
    fontWeight: '600',
  },
  timeLocationRow: {
    marginTop: 2,
    borderBottomWidth: 1,
    borderBottomColor: '#D8D1C5',
    paddingBottom: 1,
  },
  timeLocationText: {
    fontSize: 11,
    color: '#8A8177',
    fontFamily: 'System',
  },

  // Main Card
  cardContainer: {
    flex: 1,
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#ECE7DD',
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    overflow: 'hidden',
  },
  cardScrollView: {
    flex: 1,
  },
  cardContentContainer: {
    padding: 20,
    flexGrow: 1,
  },

  // Add Title & Gemini Smart Prompt Pills Row
  topPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 16,
  },
  addTitlePill: {
    alignSelf: 'flex-start',
    backgroundColor: '#ECE7DF',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 14,
  },
  addTitleText: {
    fontSize: 12,
    color: '#7A7266',
    fontFamily: 'System',
    fontWeight: '600',
  },
  promptPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E8F0FE',
    borderWidth: 1,
    borderColor: '#AECBFA',
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#1A73E8',
    shadowOpacity: 0.14,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 2,
  },
  promptPillActive: {
    backgroundColor: '#DCE8FD',
    borderColor: '#8AB4F8',
  },
  promptShimmerGlow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#D2E3FC',
    borderRadius: 18,
  },
  promptShimmerBeam: {
    position: 'absolute',
    top: -10,
    bottom: -10,
    width: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
  },
  promptSparkleGlyph: {
    fontSize: 15,
    lineHeight: 16,
    color: '#1A73E8',
    fontWeight: '700',
  },
  promptPillText: {
    fontSize: 12,
    color: '#1A73E8',
    fontFamily: 'System',
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  smartPromptCard: {
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
    paddingVertical: 2,
    marginBottom: 14,
  },
  smartPromptHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 7,
  },
  smartPromptBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  smartPromptSparkle: {
    fontSize: 13,
    color: '#1A73E8',
  },
  smartPromptLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#8A8077',
    fontFamily: 'System',
    letterSpacing: 0.2,
  },
  smartPromptActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  smartPromptIconBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#EFE9DE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  smartPromptQuestion: {
    fontSize: 14,
    lineHeight: 22,
    color: '#3E3834',
    fontFamily: 'Courier',
  },
  smartPromptLoadingText: {
    fontSize: 13,
    lineHeight: 20,
    color: '#8A8077',
    fontFamily: 'Courier',
    fontStyle: 'italic',
  },
  smartPromptHint: {
    marginTop: 8,
    fontSize: 10,
    color: '#A0968C',
    fontFamily: 'System',
  },
  titleInputRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
    paddingVertical: 2,
  },
  titleInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#2E2925',
    fontFamily: 'Courier',
    paddingVertical: 2,
  },
  titleClearBtn: {
    padding: 4,
  },
  titleClearText: {
    fontSize: 12,
    color: '#8A8177',
  },

  // Single Photo Preview Card (when 1 photo)
  singlePhotoCard: {
    width: '100%',
    height: 200,
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#ECE6DC',
  },
  singlePhotoImage: {
    width: '100%',
    height: '100%',
  },

  // 2 Photos: perfectly fit side-by-side without overflowing
  twoPhotosContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
    width: '100%',
  },
  twoPhotosCard: {
    flex: 1,
    height: 155,
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#ECE6DC',
  },
  twoPhotosImage: {
    width: '100%',
    height: '100%',
  },

  // Multi Photos Horizontal Scroll (when >= 3 photos)
  multiPhotosScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 14,
    marginBottom: 4,
  },
  multiPhotoCard: {
    width: 110,
    height: 145,
    borderRadius: 14,
    marginRight: 8,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#ECE6DC',
  },
  multiPhotoImage: {
    width: '100%',
    height: '100%',
  },
  addMorePhotoBtn: {
    width: 90,
    height: 145,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#D8D1C5',
    borderStyle: 'dashed',
    backgroundColor: '#FAF7F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  addMorePhotoPlus: {
    fontSize: 24,
    color: '#7A6B62',
    fontWeight: '600',
    marginBottom: 2,
  },
  addMorePhotoText: {
    fontSize: 11,
    fontFamily: 'System',
    color: '#8A8177',
  },

  removePhotoBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removePhotoBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },

  // Quote Preview inside note
  quotePreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
    paddingVertical: 2,
  },
  quoteAccentBar: {
    width: 2.5,
    alignSelf: 'stretch',
    borderRadius: 2,
    backgroundColor: '#C7BEB0',
  },
  quotePreviewBody: {
    flex: 1,
  },
  quotePreviewText: {
    fontSize: 13.5,
    lineHeight: 21,
    color: '#5C5248',
    fontFamily: 'Courier',
    fontStyle: 'italic',
  },
  quoteRemoveBtn: {
    padding: 4,
  },

  // Main Text Area
  mainTextArea: {
    flex: 1,
    minHeight: 240,
    fontSize: 16,
    color: '#2E2925',
    fontFamily: 'Courier',
    lineHeight: 26,
    paddingTop: 4,
  },

  // Active Highlight Input Strip
  highlightActiveStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF7F0',
    borderTopWidth: 1,
    borderTopColor: '#ECE7DF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  highlightActiveBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7A6B62',
    fontFamily: 'System',
  },
  highlightActiveInput: {
    flex: 1,
    fontSize: 13,
    color: '#2E2925',
    fontFamily: 'System',
    paddingVertical: 4,
  },
  highlightCloseBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#EAE4D9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightCloseText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#5E544D',
  },

  // Bottom Toolbar
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 8,
    backgroundColor: '#F5F2EB',
  },
  leftToolsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  toolIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  toolIconBtnActive: {
    backgroundColor: '#E5DFD3',
  },
  toolIconBtnFilled: {
    backgroundColor: '#EBE5D9',
  },
  toolSymbol: {
    fontSize: 18,
    color: '#4A433E',
  },
  toolQuoteSymbol: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#4A433E',
    lineHeight: 24,
  },
  toolSymbolActive: {
    color: '#7A6B62',
  },
  toolFaceSymbol: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4A433E',
  },
  dotIndicator: {
    position: 'absolute',
    bottom: 4,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#2E2925',
  },

  // Single Save Button
  circleSaveBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#7A6B62',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
  },
  circleSaveCheck: {
    fontSize: 20,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  // Modals
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 38,
    gap: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2E2925',
    fontFamily: 'System',
    marginBottom: 8,
    textAlign: 'center',
  },
  notebookOptionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: '#F8F5EE',
    borderWidth: 1,
    borderColor: '#ECE6DC',
  },
  notebookOptionSelected: {
    borderColor: '#7A6B62',
    backgroundColor: '#EFEAE1',
  },
  notebookOptionText: {
    fontSize: 14,
    fontFamily: 'System',
    color: '#3E3834',
  },
  notebookOptionTextSelected: {
    fontWeight: '700',
    color: '#2E2925',
  },
  notebookCheckmark: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#7A6B62',
  },

  // Mood Grid (4x2 matching Home screen)
  monoMoodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  monoMoodPill: {
    width: '23%',
    height: 64,
    borderRadius: 14,
    backgroundColor: '#F8F5EE',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  customMoodPill: {
    backgroundColor: '#FAF6EE',
    borderColor: '#E9E2D5',
  },
  monoMoodPillSelected: {
    borderColor: '#453831',
    borderWidth: 2,
    transform: [{ scale: 1.04 }],
  },
  monoMoodFace: {
    fontSize: 15,
    fontWeight: '700',
    color: '#453831',
    marginBottom: 4,
  },
  monoMoodLabel: {
    fontSize: 10,
    fontFamily: 'System',
    color: '#7C7269',
    textAlign: 'center',
  },
  monoMoodTextSelected: {
    color: '#453831',
    fontWeight: '700',
  },
  customMoodInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
  },
  customMoodInput: {
    flex: 1,
    height: 40,
    backgroundColor: '#F8F5EE',
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 13,
    fontFamily: 'System',
    color: '#2E2925',
    borderWidth: 1,
    borderColor: '#ECE6DC',
  },
  customMoodSetBtn: {
    paddingHorizontal: 16,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#7b6960',
    alignItems: 'center',
    justifyContent: 'center',
  },
  customMoodSetText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: 'System',
  },
  // Live Music Search UI (matches Journal cream aesthetic)
  musicPickerContainer: {
    marginBottom: 4,
  },
  songResultsBox: {
    backgroundColor: '#FAF7F1',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E6E0D6',
    marginBottom: 8,
    maxHeight: 200,
    overflow: 'hidden',
  },
  songSearchingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  songSearchingText: {
    fontSize: 12,
    color: '#8A8077',
    fontFamily: 'System',
  },
  songResultsScroll: {
    maxHeight: 200,
  },
  songResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EFEAE0',
    gap: 10,
  },
  songResultCover: {
    width: 38,
    height: 38,
    borderRadius: 6,
    backgroundColor: '#EAE4D8',
  },
  songResultCoverPlaceholder: {
    width: 38,
    height: 38,
    borderRadius: 6,
    backgroundColor: '#EAE4D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  songResultInfo: {
    flex: 1,
  },
  songResultTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2C2724',
    fontFamily: 'System',
  },
  songResultArtist: {
    fontSize: 11,
    color: '#8A8077',
    fontFamily: 'System',
    marginTop: 1,
  },
  selectedSongThumb: {
    width: 24,
    height: 24,
    borderRadius: 5,
    backgroundColor: '#EAE4D8',
  },
  movieResultPoster: {
    width: 30,
    height: 45,
    borderRadius: 5,
    backgroundColor: '#EAE4D8',
  },
  movieResultPosterPlaceholder: {
    width: 30,
    height: 45,
    borderRadius: 5,
    backgroundColor: '#EAE4D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedMovieThumb: {
    width: 20,
    height: 30,
    borderRadius: 4,
    backgroundColor: '#EAE4D8',
  },
});
