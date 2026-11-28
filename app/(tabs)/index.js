import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../constants/colors';
import { MOCK_ENTRIES } from '../../constants/mockData';

// 8 Mood options (All in English): 4 in top row, 4 in bottom row
const DEFAULT_MOODS = [
  // Top Row (4 items)
  { id: 'happy', label: 'happy', face: '◠‿◠', color: '#FDE5B5' },
  { id: 'amazing', label: 'amazing', face: '＾◡＾', color: '#FAD5C0' },
  { id: 'sad', label: 'sad', face: '·︵·', color: '#D8E2ED' },
  { id: 'tired', label: 'tired', face: '—‿—', color: '#E8DEFA' },

  // Bottom Row (4 items)
  { id: 'calm', label: 'calm', face: '˘◡˘', color: '#D1E5F8' },
  { id: 'thoughtful', label: 'thoughtful', face: '•‿•', color: '#D3EBD5' },
  { id: 'skip', label: 'skip', face: '—', color: '#EBE7E1' },
];

/**
 * 1. Home Screen
 * Aesthetic personal diary home with prominent SF Pro date & 4x2 English mood grid
 */
export default function HomeScreen() {
  const router = useRouter();

  // Selected mood state
  const [selectedMood, setSelectedMood] = useState('calm');

  // Custom mood state
  const [customMood, setCustomMood] = useState('');
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [modalInputText, setModalInputText] = useState('');

  // Handle standard mood selection
  const handleSelectStandardMood = (moodId) => {
    setSelectedMood(moodId);
  };

  // Open modal to type / edit custom mood
  const handleOpenCustomModal = () => {
    setModalInputText(customMood);
    setIsModalVisible(true);
  };

  // Save custom mood from modal
  const handleSaveCustomMood = () => {
    const trimmed = modalInputText.trim();
    if (trimmed) {
      setCustomMood(trimmed.toLowerCase());
      setSelectedMood('custom');
    }
    setIsModalVisible(false);
  };

  const isCustomSelected = selectedMood === 'custom';

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Minimal Header */}
        <View style={styles.topBar}>
          <Text style={styles.appName}>fragments</Text>
          <TouchableOpacity
            style={styles.profileBadge}
            activeOpacity={0.7}
            onPress={() => router.push('/entry/create')}
          >
            <Text style={styles.profilePlus}>+</Text>
          </TouchableOpacity>
        </View>

        {/* Centered Large Date Section: SF Pro / System font */}
        <View style={styles.dateCenteredSection}>
          <Text style={styles.dayDateCombinedText}>
            Saturday, 28 November 2026
          </Text>
        </View>

        {/* Mood Reflection Card */}
        <View style={styles.moodCard}>
          <Text style={styles.greetingTitle}>Hi, how was your day?</Text>
          <Text style={styles.greetingSubtitle}>
            Select a feeling to capture the moment
          </Text>

          {/* 4x2 Mood Grid */}
          <View style={styles.moodGrid}>
            {/* 1 to 7: Standard Moods */}
            {DEFAULT_MOODS.map((mood) => {
              const isSelected = selectedMood === mood.id;
              return (
                <TouchableOpacity
                  key={mood.id}
                  style={[
                    styles.moodBubble,
                    { backgroundColor: mood.color },
                    isSelected && styles.selectedMoodBubble,
                  ]}
                  onPress={() => handleSelectStandardMood(mood.id)}
                  activeOpacity={0.75}
                >
                  <Text style={styles.moodFace}>{mood.face}</Text>
                  <Text
                    style={[
                      styles.moodLabel,
                      isSelected && styles.selectedMoodLabel,
                    ]}
                    numberOfLines={1}
                  >
                    {mood.label}
                  </Text>
                </TouchableOpacity>
              );
            })}

            {/* 8: Custom Mood Bubble (Can be tapped anytime to set or change) */}
            <TouchableOpacity
              style={[
                styles.moodBubble,
                styles.customMoodBubble,
                isCustomSelected && styles.selectedMoodBubble,
              ]}
              onPress={handleOpenCustomModal}
              activeOpacity={0.75}
            >
              <Text style={styles.moodFace}>
                {customMood ? '✦' : '✎'}
              </Text>
              <Text
                style={[
                  styles.moodLabel,
                  isCustomSelected && styles.selectedMoodLabel,
                ]}
                numberOfLines={1}
              >
                {customMood ? customMood : '+ custom'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Action: New Entry Button */}
        <TouchableOpacity
          style={styles.newEntryButton}
          onPress={() => router.push('/entry/create')}
          activeOpacity={0.85}
        >
          <Text style={styles.newEntryButtonIcon}>+</Text>
          <Text style={styles.newEntryButtonText}>write today's fragment</Text>
        </TouchableOpacity>

        {/* Recent Fragments Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>recent fragments</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/journal')}>
            <Text style={styles.seeAllText}>see all →</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Entries Preview */}
        {MOCK_ENTRIES.map((entry) => (
          <TouchableOpacity
            key={entry.id}
            style={styles.entryCard}
            onPress={() => router.push(`/entry/${entry.id}`)}
            activeOpacity={0.7}
          >
            <View style={styles.entryCardTop}>
              <View style={styles.notebookPill}>
                <Text style={styles.notebookPillText}>
                  {entry.notebookTitle}
                </Text>
              </View>
              <Text style={styles.entryTime}>
                {entry.date} · {entry.time}
              </Text>
            </View>

            <Text style={styles.entryTitle}>{entry.title}</Text>
            <Text style={styles.entrySnippet} numberOfLines={2}>
              {entry.content}
            </Text>

            <View style={styles.entryCardBottom}>
              <Text style={styles.locationTag}>· {entry.location}</Text>
              {entry.imagePlaceholder && (
                <Text style={styles.photoTag}>[photo attached]</Text>
              )}
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Modal for Typing / Changing Custom Mood */}
      <Modal
        visible={isModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>How are you feeling?</Text>
            <Text style={styles.modalSubtitle}>
              Type your own mood or emotion for today
            </Text>

            <TextInput
              style={styles.modalTextInput}
              placeholder="e.g. grateful, excited, nostalgic..."
              placeholderTextColor={Colors.textMuted}
              value={modalInputText}
              onChangeText={setModalInputText}
              autoFocus
              maxLength={24}
              returnKeyType="done"
              onSubmitEditing={handleSaveCustomMood}
            />

            <View style={styles.modalButtonsRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setIsModalVisible(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handleSaveCustomMood}
                activeOpacity={0.8}
              >
                <Text style={styles.modalSaveBtnText}>Set Mood</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 40,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  appName: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
    letterSpacing: -0.5,
  },
  profileBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  profilePlus: {
    fontSize: 18,
    color: Colors.text,
    fontWeight: '600',
  },
  dateCenteredSection: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    marginBottom: 28,
  },
  dayDateCombinedText: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: Platform.select({
      ios: 'System',
      default: 'Helvetica Neue',
    }),
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  moodCard: {
    backgroundColor: Colors.surface,
    borderRadius: 22,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
  },
  greetingTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 2,
    fontFamily: 'Courier',
  },
  greetingSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 16,
    fontFamily: 'Courier',
  },
  moodGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  moodBubble: {
    width: '23%',
    height: 68,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  customMoodBubble: {
    backgroundColor: Colors.surfaceWarm,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  selectedMoodBubble: {
    borderColor: Colors.primaryDark,
    borderWidth: 2,
    transform: [{ scale: 1.05 }],
  },
  moodFace: {
    fontSize: 16,
    color: Colors.primaryDark,
    fontWeight: '700',
    marginBottom: 4,
  },
  moodLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textSecondary,
    fontFamily: 'Courier',
    textAlign: 'center',
  },
  selectedMoodLabel: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
  newEntryButton: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 30,
    marginBottom: 24,
    shadowColor: Colors.primaryDark,
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
  },
  newEntryButtonIcon: {
    fontSize: 16,
    color: '#FFFFFF',
    marginRight: 8,
    fontWeight: 'bold',
  },
  newEntryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'Courier',
    letterSpacing: 0.2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
  },
  seeAllText: {
    fontSize: 12,
    color: Colors.accent,
    fontWeight: '600',
    fontFamily: 'Courier',
  },
  entryCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  entryCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  notebookPill: {
    backgroundColor: Colors.accentPill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  notebookPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.primaryDark,
    fontFamily: 'Courier',
  },
  entryTime: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: 'Courier',
  },
  entryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
    marginBottom: 4,
  },
  entrySnippet: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
    fontFamily: 'Courier',
    marginBottom: 10,
  },
  entryCardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  locationTag: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: 'Courier',
  },
  photoTag: {
    fontSize: 11,
    color: Colors.accent,
    fontWeight: '500',
    fontFamily: 'Courier',
  },

  // Modal styles for custom mood input
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: 22,
    padding: 22,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontFamily: 'Courier',
    marginBottom: 16,
  },
  modalTextInput: {
    height: 44,
    backgroundColor: Colors.surfaceWarm,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 14,
    color: Colors.text,
    fontFamily: 'Courier',
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 18,
  },
  modalButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: Colors.surfaceWarm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalCancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
    fontFamily: 'Courier',
  },
  modalSaveBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: Colors.primary,
  },
  modalSaveBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: 'Courier',
  },
});
