import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../constants/colors';
import { MOCK_MOODS, MOCK_ENTRIES } from '../../constants/mockData';

/**
 * 1. Home Screen
 * Aesthetic personal diary home inspired by EMMO & Footnotes
 */
export default function HomeScreen() {
  const router = useRouter();
  const [selectedMood, setSelectedMood] = useState('calm');

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.appName}>fragments</Text>
            <Text style={styles.dateSubtitle}>Saturday, 28 November</Text>
          </View>
          <TouchableOpacity
            style={styles.profileBadge}
            activeOpacity={0.7}
            onPress={() => router.push('/entry/create')}
          >
            <Text style={styles.profileEmoji}>✏️</Text>
          </TouchableOpacity>
        </View>

        {/* EMMO-Inspired Mood Wheel / Reflection Area */}
        <View style={styles.moodCard}>
          <Text style={styles.greetingTitle}>Hi, how was your day?</Text>
          <Text style={styles.greetingSubtitle}>
            Select a feeling to capture the moment
          </Text>

          {/* Floating Mood Bubbles */}
          <View style={styles.moodGrid}>
            {MOCK_MOODS.map((mood) => {
              const isSelected = selectedMood === mood.id;
              return (
                <TouchableOpacity
                  key={mood.id}
                  style={[
                    styles.moodBubble,
                    { backgroundColor: mood.color },
                    isSelected && styles.selectedMoodBubble,
                  ]}
                  onPress={() => setSelectedMood(mood.id)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.moodFace}>{mood.face}</Text>
                  <Text style={styles.moodLabel}>{mood.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Quick Action: New Entry Button */}
        <TouchableOpacity
          style={styles.newEntryButton}
          onPress={() => router.push('/entry/create')}
          activeOpacity={0.85}
        >
          <Text style={styles.newEntryButtonIcon}>✏️</Text>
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
              <Text style={styles.locationTag}>📍 {entry.location}</Text>
              {entry.imagePlaceholder && (
                <Text style={styles.photoTag}>📷 photo attached</Text>
              )}
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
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
    paddingTop: 12,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  appName: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.5,
  },
  dateSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  profileBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.accentPill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  profileEmoji: {
    fontSize: 18,
  },
  moodCard: {
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
  },
  greetingTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  greetingSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 18,
  },
  moodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
  },
  moodBubble: {
    width: 86,
    height: 82,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  selectedMoodBubble: {
    borderColor: Colors.primaryDark,
    transform: [{ scale: 1.05 }],
  },
  moodFace: {
    fontSize: 22,
    color: Colors.primaryDark,
    fontWeight: '700',
    marginBottom: 4,
  },
  moodLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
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
    marginRight: 8,
  },
  newEntryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    letterSpacing: -0.2,
  },
  seeAllText: {
    fontSize: 13,
    color: Colors.accent,
    fontWeight: '600',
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
  },
  entryTime: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  entryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 4,
  },
  entrySnippet: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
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
  },
  photoTag: {
    fontSize: 11,
    color: Colors.accent,
    fontWeight: '500',
  },
});
