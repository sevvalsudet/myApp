import React, { useState, useEffect } from 'react';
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
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { createEntry, getEntryById, updateEntry } from '../../database/db';

// Available notebooks
const NOTEBOOKS = [
  'daily things',
  'i dont know',
  'movie / book',
  'travel & thoughts',
];

// Clean monochrome moods (no colored emojis)
const MONO_MOODS = [
  { id: 'calm', face: '˘◡˘', label: 'calm' },
  { id: 'happy', face: '◠‿◠', label: 'happy' },
  { id: 'sleepy', face: '—‿—', label: 'sleepy' },
  { id: 'thoughtful', face: '•‿•', label: 'thoughtful' },
  { id: 'peaceful', face: 'ᵕ̈', label: 'peaceful' },
  { id: 'tired', face: '·_·', label: 'tired' },
];

/**
 * Clean & Minimal Entry Writing Screen
 * Keyboard-reactive layout with separate Music, Movie, and Quote inputs.
 */
export default function CreateEntryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams();
  const isEditing = Boolean(id);

  // Form states
  const [title, setTitle] = useState('');
  const [showTitleInput, setShowTitleInput] = useState(false);
  const [content, setContent] = useState('');
  const [selectedNotebook, setSelectedNotebook] = useState('daily things');
  const [selectedMood, setSelectedMood] = useState('calm');
  const [hasPhoto, setHasPhoto] = useState(false);

  // Daily highlights states: separate Music, Movie, Quote
  const [song, setSong] = useState('');
  const [movie, setMovie] = useState('');
  const [quote, setQuote] = useState('');
  const [activeHighlightTab, setActiveHighlightTab] = useState(null); // 'music' | 'movie' | 'quote' | null

  // Modals
  const [notebookModalVisible, setNotebookModalVisible] = useState(false);
  const [moodModalVisible, setMoodModalVisible] = useState(false);

  // Time & location display
  const [formattedTime, setFormattedTime] = useState('18:31');
  const [locationName, setLocationName] = useState('pendik');

  // Exact Keyboard tracking for smooth iOS & Android toolbar movement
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

  // Load existing entry if in editing mode
  useEffect(() => {
    if (isEditing) {
      try {
        const existingEntry = getEntryById(id);
        if (existingEntry) {
          if (existingEntry.title) {
            setTitle(existingEntry.title);
            setShowTitleInput(true);
          }
          setContent(existingEntry.content || '');
          setSelectedNotebook(existingEntry.notebookId || 'daily things');
          setSelectedMood(existingEntry.mood || 'calm');
          setHasPhoto(Boolean(existingEntry.photoUri));
          setSong(existingEntry.songOfTheDay || '');
          setMovie(existingEntry.movieOfTheDay || '');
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
      const now = new Date();
      setFormattedTime(
        now.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })
      );
    }
  }, [id, isEditing]);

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

    if (!trimmedContent && !trimmedTitle) {
      Alert.alert(
        'Empty Entry',
        'Please write your thoughts or memories before saving.',
        [{ text: 'OK' }]
      );
      return;
    }

    try {
      if (isEditing) {
        updateEntry(id, {
          title: trimmedTitle || 'Untitled Fragment',
          content: trimmedContent || '(No content written)',
          mood: selectedMood,
          notebookId: selectedNotebook,
          photoUri: hasPhoto ? 'memory_attachment' : null,
          songOfTheDay: song.trim() || null,
          movieOfTheDay: movie.trim() || null,
          quote: quote.trim() || null,
        });
        router.back();
      } else {
        createEntry({
          title: trimmedTitle || 'Untitled Fragment',
          content: trimmedContent || '(No content written)',
          createdAt: new Date().toISOString(),
          mood: selectedMood,
          notebookId: selectedNotebook,
          photoUri: hasPhoto ? 'memory_attachment' : null,
          songOfTheDay: song.trim() || null,
          movieOfTheDay: movie.trim() || null,
          quote: quote.trim() || null,
        });
        router.replace('/(tabs)/journal');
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
              <Text style={styles.notebookTitleText}>{selectedNotebook}</Text>
              <Text style={styles.notebookDropdownChevron}>⌵</Text>
            </View>
            <View style={styles.timeLocationRow}>
              <Text style={styles.timeLocationText}>
                {formattedTime} · {locationName}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Right: Camera button */}
          <TouchableOpacity
            style={[
              styles.circleHeaderBtn,
              hasPhoto && styles.circleHeaderBtnActive,
            ]}
            onPress={() => setHasPhoto(!hasPhoto)}
            activeOpacity={0.7}
          >
            <Text style={styles.cameraIcon}>📷</Text>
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
            {/* Add Title Button / Title Input */}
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

            {/* Attached Photo indicator */}
            {hasPhoto && (
              <View style={styles.photoAttachedBox}>
                <Text style={styles.photoAttachedText}>
                  [ photo attached ]
                </Text>
                <TouchableOpacity onPress={() => setHasPhoto(false)}>
                  <Text style={styles.photoRemoveText}>✕</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Main Long Text Area */}
            <TextInput
              style={styles.mainTextArea}
              placeholder="what's here right now?"
              placeholderTextColor="#A8A398"
              multiline
              textAlignVertical="top"
              value={content}
              onChangeText={setContent}
              scrollEnabled={false}
            />
          </ScrollView>
        </View>

        {/* Active Highlight Quick Input Strip (when Music, Film, or Quote is selected) */}
        {activeHighlightTab === 'music' && (
          <View style={styles.highlightActiveStrip}>
            <Text style={styles.highlightActiveBadge}>♫ Song</Text>
            <TextInput
              style={styles.highlightActiveInput}
              placeholder="Song of the day / artist..."
              placeholderTextColor="#A8A398"
              value={song}
              onChangeText={setSong}
              autoFocus
            />
            <TouchableOpacity
              onPress={() => setActiveHighlightTab(null)}
              style={styles.highlightCloseBtn}
            >
              <Text style={styles.highlightCloseText}>✓</Text>
            </TouchableOpacity>
          </View>
        )}

        {activeHighlightTab === 'movie' && (
          <View style={styles.highlightActiveStrip}>
            <Text style={styles.highlightActiveBadge}>🎬 Movie</Text>
            <TextInput
              style={styles.highlightActiveInput}
              placeholder="Movie or show of the day..."
              placeholderTextColor="#A8A398"
              value={movie}
              onChangeText={setMovie}
              autoFocus
            />
            <TouchableOpacity
              onPress={() => setActiveHighlightTab(null)}
              style={styles.highlightCloseBtn}
            >
              <Text style={styles.highlightCloseText}>✓</Text>
            </TouchableOpacity>
          </View>
        )}

        {activeHighlightTab === 'quote' && (
          <View style={styles.highlightActiveStrip}>
            <Text style={styles.highlightActiveBadge}>“ Quote</Text>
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
              <Text style={styles.highlightCloseText}>✓</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Bottom Bar: Photo, Mood, Music, Film, Quote on left; Single Checkmark Save on right */}
        <View style={styles.bottomBar}>
          <View style={styles.leftToolsRow}>
            {/* 1. Photo / Gallery */}
            <TouchableOpacity
              style={styles.toolIconBtn}
              onPress={() => setHasPhoto(!hasPhoto)}
              activeOpacity={0.6}
            >
              <Text
                style={[
                  styles.toolSymbol,
                  hasPhoto && styles.toolSymbolActive,
                ]}
              >
                🖼
              </Text>
            </TouchableOpacity>

            {/* 2. Mood Picker (Monochrome) */}
            <TouchableOpacity
              style={styles.toolIconBtn}
              onPress={() => setMoodModalVisible(true)}
              activeOpacity={0.6}
            >
              <Text style={styles.toolFaceSymbol}>
                {MONO_MOODS.find((m) => m.id === selectedMood)?.face || '˘◡˘'}
              </Text>
            </TouchableOpacity>

            {/* 3. Music (♫) */}
            <TouchableOpacity
              style={[
                styles.toolIconBtn,
                Boolean(song) && styles.toolIconBtnFilled,
                activeHighlightTab === 'music' && styles.toolIconBtnActive,
              ]}
              onPress={() => handleToggleHighlight('music')}
              activeOpacity={0.6}
            >
              <Text
                style={[
                  styles.toolSymbol,
                  Boolean(song) && styles.toolSymbolActive,
                ]}
              >
                ♫
              </Text>
              {Boolean(song) && <View style={styles.dotIndicator} />}
            </TouchableOpacity>

            {/* 4. Film / Movie (🎬) */}
            <TouchableOpacity
              style={[
                styles.toolIconBtn,
                Boolean(movie) && styles.toolIconBtnFilled,
                activeHighlightTab === 'movie' && styles.toolIconBtnActive,
              ]}
              onPress={() => handleToggleHighlight('movie')}
              activeOpacity={0.6}
            >
              <Text
                style={[
                  styles.toolSymbol,
                  Boolean(movie) && styles.toolSymbolActive,
                ]}
              >
                🎬
              </Text>
              {Boolean(movie) && <View style={styles.dotIndicator} />}
            </TouchableOpacity>

            {/* 5. Quote (“) */}
            <TouchableOpacity
              style={[
                styles.toolIconBtn,
                Boolean(quote) && styles.toolIconBtnFilled,
                activeHighlightTab === 'quote' && styles.toolIconBtnActive,
              ]}
              onPress={() => handleToggleHighlight('quote')}
              activeOpacity={0.6}
            >
              <Text
                style={[
                  styles.toolQuoteSymbol,
                  Boolean(quote) && styles.toolSymbolActive,
                ]}
              >
                “
              </Text>
              {Boolean(quote) && <View style={styles.dotIndicator} />}
            </TouchableOpacity>
          </View>

          {/* Right: Single Circular Save Button */}
          <TouchableOpacity
            style={styles.circleSaveBtn}
            onPress={handleSave}
            activeOpacity={0.8}
          >
            <Text style={styles.circleSaveCheck}>✓</Text>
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
            {NOTEBOOKS.map((nb) => {
              const isSelected = selectedNotebook === nb;
              return (
                <TouchableOpacity
                  key={nb}
                  style={[
                    styles.notebookOptionItem,
                    isSelected && styles.notebookOptionSelected,
                  ]}
                  onPress={() => {
                    setSelectedNotebook(nb);
                    setNotebookModalVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.notebookOptionText,
                      isSelected && styles.notebookOptionTextSelected,
                    ]}
                  >
                    {nb}
                  </Text>
                  {isSelected && (
                    <Text style={styles.notebookCheckmark}>✓</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Monochrome Mood Picker Modal (No colored emojis) */}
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
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Feeling</Text>
            <View style={styles.monoMoodGrid}>
              {MONO_MOODS.map((m) => {
                const isSelected = selectedMood === m.id;
                return (
                  <TouchableOpacity
                    key={m.id}
                    style={[
                      styles.monoMoodPill,
                      isSelected && styles.monoMoodPillSelected,
                    ]}
                    onPress={() => {
                      setSelectedMood(m.id);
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
                    >
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F2EB', // Warm gentle cream background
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
    fontFamily: 'Courier',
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
    fontFamily: 'Courier',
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

  // Add Title Pill
  addTitlePill: {
    alignSelf: 'flex-start',
    backgroundColor: '#ECE7DF',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 14,
    marginBottom: 16,
  },
  addTitleText: {
    fontSize: 12,
    color: '#7A7266',
    fontFamily: 'Courier',
    fontWeight: '600',
  },
  titleInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F1E8',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E6DFD3',
  },
  titleInput: {
    flex: 1,
    fontSize: 14,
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

  photoAttachedBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F7F3EA',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#ECE4D6',
  },
  photoAttachedText: {
    fontSize: 11,
    color: '#7A6B62',
    fontFamily: 'Courier',
  },
  photoRemoveText: {
    fontSize: 12,
    color: '#8A8177',
    padding: 2,
  },

  // Main Text Area
  mainTextArea: {
    flex: 1,
    minHeight: 260,
    fontSize: 16,
    color: '#2E2925',
    fontFamily: 'Courier',
    lineHeight: 26,
    paddingTop: 4,
  },

  // Active Highlight Input Strip (right above the bottom toolbar)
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
    fontFamily: 'Courier',
  },
  highlightActiveInput: {
    flex: 1,
    fontSize: 13,
    color: '#2E2925',
    fontFamily: 'Courier',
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
    gap: 12,
  },
  toolIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  toolIconBtnActive: {
    backgroundColor: '#EBE5DA',
  },
  toolIconBtnFilled: {
    backgroundColor: '#EFEBE3',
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
    backgroundColor: '#7A6B62',
  },

  // Single Save Button (Round Muted Brown Checkmark Button)
  circleSaveBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#7A6B62', // Muted brown tone matching screenshot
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
    fontFamily: 'Courier',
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
    fontFamily: 'Courier',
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

  // Monochrome Mood Grid
  monoMoodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'space-between',
  },
  monoMoodPill: {
    width: '30%',
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#F8F5EE',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ECE6DC',
  },
  monoMoodPillSelected: {
    borderColor: '#7A6B62',
    backgroundColor: '#EFEAE1',
  },
  monoMoodFace: {
    fontSize: 16,
    fontWeight: '700',
    color: '#3E3834',
    marginBottom: 4,
  },
  monoMoodLabel: {
    fontSize: 11,
    fontFamily: 'Courier',
    color: '#6E6760',
  },
  monoMoodTextSelected: {
    color: '#2E2925',
    fontWeight: '700',
  },
});
