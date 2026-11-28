import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '../../constants/colors';
import { MOCK_ENTRIES } from '../../constants/mockData';

/**
 * 6. Entry Detail Screen
 * Aesthetic reading view of a single journal fragment
 */
export default function EntryDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  // Find matching mock entry or use the first entry
  const entry =
    MOCK_ENTRIES.find((item) => item.id === id) || MOCK_ENTRIES[0];

  const handleDelete = () => {
    Alert.alert(
      'Delete Fragment',
      'Are you sure you want to delete this memory? (Database operation will be connected in SQLite phase)',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => router.back() },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.circleButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Text style={styles.backArrow}>‹</Text>
        </TouchableOpacity>

        {/* Notebook Tag */}
        <View style={styles.notebookBadge}>
          <Text style={styles.notebookBadgeText}>{entry.notebookTitle}</Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.circleButton}
            onPress={() => router.push('/entry/create')}
            activeOpacity={0.7}
          >
            <Text style={styles.actionEmoji}>✏️</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.circleButton}
            onPress={handleDelete}
            activeOpacity={0.7}
          >
            <Text style={styles.actionEmoji}>🗑️</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Journal Page Card */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.pageCard}>
          {/* Metadata Row */}
          <View style={styles.metaRow}>
            <Text style={styles.metaText}>
              {entry.date} · {entry.time}
            </Text>
            <View style={styles.moodPill}>
              <Text style={styles.moodPillText}>☁️ {entry.mood}</Text>
            </View>
          </View>

          {/* Title */}
          <Text style={styles.entryTitle}>{entry.title}</Text>

          {/* Location Badge */}
          <Text style={styles.locationText}>📍 {entry.location}</Text>

          <View style={styles.divider} />

          {/* Attached Photo Card (Footnotes aesthetic) */}
          {entry.imagePlaceholder && (
            <View style={styles.photoContainer}>
              <View style={styles.photoBox}>
                <Text style={styles.photoEmoji}>📷</Text>
                <Text style={styles.photoText}>Attached Memory</Text>
              </View>
            </View>
          )}

          {/* Body Content */}
          <Text style={styles.bodyText}>{entry.content}</Text>

          <View style={styles.cardFooter}>
            <Text style={styles.endStamp}>— fragment end —</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  circleButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  backArrow: {
    fontSize: 26,
    color: Colors.text,
    lineHeight: 28,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionEmoji: {
    fontSize: 16,
  },
  notebookBadge: {
    backgroundColor: Colors.accentPill,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  notebookBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primaryDark,
    fontFamily: 'Courier',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 40,
  },
  pageCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  metaText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontFamily: 'Courier',
    fontWeight: '600',
  },
  moodPill: {
    backgroundColor: Colors.moodBlue,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  moodPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.primaryDark,
  },
  entryTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
    marginBottom: 6,
  },
  locationText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontFamily: 'Courier',
    marginBottom: 14,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderSubtle,
    marginBottom: 18,
  },
  photoContainer: {
    marginBottom: 18,
    borderRadius: 16,
    overflow: 'hidden',
  },
  photoBox: {
    height: 220,
    backgroundColor: '#8C3838', // Warm red tone from Footnotes sample
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  photoEmoji: {
    fontSize: 32,
    marginBottom: 4,
  },
  photoText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    fontFamily: 'Courier',
  },
  bodyText: {
    fontSize: 15,
    color: Colors.text,
    lineHeight: 26,
    fontFamily: 'Courier',
  },
  cardFooter: {
    marginTop: 32,
    alignItems: 'center',
  },
  endStamp: {
    fontSize: 12,
    color: Colors.textMuted,
    fontFamily: 'Courier',
    fontStyle: 'italic',
  },
});
