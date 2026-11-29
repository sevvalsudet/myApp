import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../constants/colors';
import { createEntry } from '../../database/db';

// Available notebooks
const NOTEBOOKS = [
  'daily things',
  'i dont know',
  'movie / book',
  'travel & thoughts',
];

// Moods with expressive faces/emojis as requested
const MOODS = [
  { id: 'calm', emoji: '☁️', face: '˘◡˘', label: 'calm' },
  { id: 'happy', emoji: '✨', face: '◠‿◠', label: 'happy' },
  { id: 'sleepy', emoji: '🌙', face: '—‿—', label: 'sleepy' },
  { id: 'thoughtful', emoji: '☕', face: '•‿•', label: 'thoughtful' },
  { id: 'peaceful', emoji: '🌿', face: 'ᵕ̈', label: 'peaceful' },
  { id: 'tired', emoji: '🕯️', face: '·_·', label: 'tired' },
];

/**
 * New Entry Screen
 * Allows users to write a personal journal entry and save it to SQLite.
 */
export default function CreateEntryScreen() {
  const router = useRouter();

  // Form input states
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedNotebook, setSelectedNotebook] = useState('daily things');
  const [selectedMood, setSelectedMood] = useState('calm');
  const [hasPhoto, setHasPhoto] = useState(false);

  // Optional daily highlights states
  const [song, setSong] = useState('');
  const [movie, setMovie] = useState('');
  const [quote, setQuote] = useState('');
  const [showHighlights, setShowHighlights] = useState(false);

  // Automatically formatted date and time for display
  const [formattedDate, setFormattedDate] = useState('');
  const [formattedTime, setFormattedTime] = useState('');

  useEffect(() => {
    const now = new Date();

    const dateStr = now.toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const timeStr = now.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    setFormattedDate(dateStr);
    setFormattedTime(timeStr);
  }, []);

  /**
   * Save journal entry to SQLite database
   */
  const handleSave = () => {
    const trimmedContent = content.trim();
    const trimmedTitle = title.trim();

    // Validation: make sure user writes at least something in content or title
    if (!trimmedContent && !trimmedTitle) {
      Alert.alert(
        'Empty Entry',
        'Please write your thoughts or memories before saving.',
        [{ text: 'OK' }]
      );
      return;
    }

    try {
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

      // Navigate directly to Journal screen to see the newly saved entry
      router.replace('/(tabs)/journal');
    } catch (error) {
      console.error('Save entry failed:', error);
      Alert.alert('Error', 'Could not save your entry. Please try again.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 12 : 0}
      >
        {/* Top Navigation Bar - Clean, flat monochrome symbols */}
        <View style={styles.navBar}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Text style={styles.backButtonText}>‹</Text>
          </TouchableOpacity>

          <View style={styles.navCenter}>
            <Text style={styles.navTitle}>New Entry</Text>
            <Text style={styles.navSubtitle}>
              {formattedDate ? `${formattedDate} · ${formattedTime}` : ''}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.saveHeaderButton}
            onPress={handleSave}
            activeOpacity={0.8}
          >
            <Text style={styles.saveHeaderText}>Save</Text>
          </TouchableOpacity>
        </View>

        {/* Scrollable Writing Canvas */}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Notebook Selector */}
          <View style={styles.sectionBlock}>
            <Text style={styles.sectionLabel}>Notebook</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.selectorRow}
            >
              {NOTEBOOKS.map((nb) => {
                const isSelected = selectedNotebook === nb;
                return (
                  <TouchableOpacity
                    key={nb}
                    style={[
                      styles.selectorPill,
                      isSelected && styles.selectedSelectorPill,
                    ]}
                    onPress={() => setSelectedNotebook(nb)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.selectorPillText,
                        isSelected && styles.selectedSelectorPillText,
                      ]}
                    >
                      {nb}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Mood Selector - Retains expressive faces & emojis as requested */}
          <View style={styles.sectionBlock}>
            <Text style={styles.sectionLabel}>Mood (Optional)</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.selectorRow}
            >
              {MOODS.map((m) => {
                const isSelected = selectedMood === m.id;
                return (
                  <TouchableOpacity
                    key={m.id}
                    style={[
                      styles.moodPill,
                      isSelected && styles.selectedMoodPill,
                    ]}
                    onPress={() => setSelectedMood(m.id)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.moodEmoji}>{m.emoji}</Text>
                    <Text
                      style={[
                        styles.moodLabel,
                        isSelected && styles.selectedMoodLabel,
                      ]}
                    >
                      {m.face} {m.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Main Card: Title & Memory Content Canvas */}
          <View style={styles.paperCard}>
            {/* Title Input */}
            <TextInput
              style={styles.titleInput}
              placeholder="Title (optional)..."
              placeholderTextColor={Colors.textMuted}
              value={title}
              onChangeText={setTitle}
              maxLength={80}
            />

            <View style={styles.cardDivider} />

            {/* Photo Attachment Placeholder */}
            {hasPhoto && (
              <View style={styles.photoAttachmentBox}>
                <View style={styles.photoThumbPlaceholder}>
                  <Text style={styles.photoThumbSymbol}>[ photo ]</Text>
                </View>
                <View style={styles.photoInfo}>
                  <Text style={styles.photoTitle}>Memory photo attached</Text>
                  <Text style={styles.photoSub}>Ready to be saved locally</Text>
                </View>
                <TouchableOpacity
                  style={styles.removePhotoBtn}
                  onPress={() => setHasPhoto(false)}
                >
                  <Text style={styles.removePhotoText}>✕</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Main Content Area */}
            <TextInput
              style={styles.mainTextArea}
              placeholder="Write your memories, thoughts, reflections..."
              placeholderTextColor={Colors.textMuted}
              multiline
              textAlignVertical="top"
              value={content}
              onChangeText={setContent}
              scrollEnabled={false}
            />

            {/* Bottom Card Actions: Add Photo & Word Count */}
            <View style={styles.cardBottomBar}>
              <TouchableOpacity
                style={[
                  styles.addPhotoPill,
                  hasPhoto && styles.addPhotoPillActive,
                ]}
                onPress={() => setHasPhoto(!hasPhoto)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.addPhotoPillText,
                    hasPhoto && styles.addPhotoPillTextActive,
                  ]}
                >
                  {hasPhoto ? '✓ photo attached' : '+ add photo'}
                </Text>
              </TouchableOpacity>

              <Text style={styles.characterCount}>
                {content.length > 0 ? `${content.length} chars` : ''}
              </Text>
            </View>
          </View>

          {/* Optional Daily Highlights Section */}
          <View style={styles.highlightsContainer}>
            <TouchableOpacity
              style={styles.highlightsToggleHeader}
              onPress={() => setShowHighlights(!showHighlights)}
              activeOpacity={0.7}
            >
              <Text style={styles.highlightsToggleTitle}>
                Daily Highlights (Optional)
              </Text>
              <Text style={styles.highlightsToggleSymbol}>
                {showHighlights ? '−' : '+'}
              </Text>
            </TouchableOpacity>

            {showHighlights && (
              <View style={styles.highlightsBody}>
                {/* Song of the Day */}
                <View style={styles.highlightRow}>
                  <Text style={styles.highlightTag}>song</Text>
                  <TextInput
                    style={styles.highlightInput}
                    placeholder="Song of the day / artist..."
                    placeholderTextColor={Colors.textMuted}
                    value={song}
                    onChangeText={setSong}
                  />
                </View>

                {/* Movie of the Day */}
                <View style={styles.highlightRow}>
                  <Text style={styles.highlightTag}>movie</Text>
                  <TextInput
                    style={styles.highlightInput}
                    placeholder="Movie, show or episode..."
                    placeholderTextColor={Colors.textMuted}
                    value={movie}
                    onChangeText={setMovie}
                  />
                </View>

                {/* Quote of the Day */}
                <View style={styles.highlightRow}>
                  <Text style={styles.highlightTag}>quote</Text>
                  <TextInput
                    style={styles.highlightInput}
                    placeholder="Memorable quote or thought..."
                    placeholderTextColor={Colors.textMuted}
                    value={quote}
                    onChangeText={setQuote}
                  />
                </View>
              </View>
            )}
          </View>

          {/* Bottom Save Action Button */}
          <TouchableOpacity
            style={styles.primarySaveButton}
            onPress={handleSave}
            activeOpacity={0.85}
          >
            <Text style={styles.primarySaveButtonText}>Save Entry</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  keyboardContainer: {
    flex: 1,
  },
  navBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
    backgroundColor: Colors.background,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: {
    fontSize: 24,
    color: Colors.text,
    lineHeight: 26,
  },
  navCenter: {
    alignItems: 'center',
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
  },
  navSubtitle: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontFamily: 'Courier',
    marginTop: 2,
  },
  saveHeaderButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
  },
  saveHeaderText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    fontFamily: 'Courier',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 50,
  },
  sectionBlock: {
    marginBottom: 16,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    fontFamily: 'Courier',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  selectorRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  selectorPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  selectedSelectorPill: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  selectorPillText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontFamily: 'Courier',
    fontWeight: '600',
  },
  selectedSelectorPillText: {
    color: '#FFFFFF',
  },
  moodPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  selectedMoodPill: {
    backgroundColor: Colors.accentPill,
    borderColor: Colors.primary,
  },
  moodEmoji: {
    fontSize: 14,
  },
  moodLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontFamily: 'Courier',
  },
  selectedMoodLabel: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  paperCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 300,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
  },
  titleInput: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
    paddingVertical: 4,
  },
  cardDivider: {
    height: 1,
    backgroundColor: Colors.borderSubtle,
    marginVertical: 12,
  },
  photoAttachmentBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceWarm,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 12,
  },
  photoThumbPlaceholder: {
    width: 60,
    height: 44,
    borderRadius: 6,
    backgroundColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  photoThumbSymbol: {
    fontSize: 10,
    color: Colors.textSecondary,
    fontFamily: 'Courier',
  },
  photoInfo: {
    flex: 1,
  },
  photoTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
    fontFamily: 'Courier',
  },
  photoSub: {
    fontSize: 10,
    color: Colors.textMuted,
    fontFamily: 'Courier',
    marginTop: 2,
  },
  removePhotoBtn: {
    padding: 8,
  },
  removePhotoText: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  mainTextArea: {
    fontSize: 15,
    color: Colors.text,
    fontFamily: 'Courier',
    lineHeight: 24,
    minHeight: 180,
    paddingTop: 4,
  },
  cardBottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  addPhotoPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: Colors.surfaceWarm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  addPhotoPillActive: {
    backgroundColor: Colors.accentPill,
    borderColor: Colors.primary,
  },
  addPhotoPillText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontFamily: 'Courier',
    fontWeight: '600',
  },
  addPhotoPillTextActive: {
    color: Colors.primaryDark,
  },
  characterCount: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: 'Courier',
  },
  highlightsContainer: {
    backgroundColor: Colors.surfaceWarm,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 20,
  },
  highlightsToggleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  highlightsToggleTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
  },
  highlightsToggleSymbol: {
    fontSize: 18,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  highlightsBody: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 12,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
  },
  highlightTag: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
    fontFamily: 'Courier',
    width: 48,
    textTransform: 'uppercase',
  },
  highlightInput: {
    flex: 1,
    fontSize: 13,
    color: Colors.text,
    fontFamily: 'Courier',
    paddingVertical: 10,
  },
  primarySaveButton: {
    backgroundColor: Colors.primary,
    borderRadius: 28,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primaryDark,
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    marginTop: 4,
    marginBottom: 20,
  },
  primarySaveButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    fontFamily: 'Courier',
    letterSpacing: 0.5,
  },
});
