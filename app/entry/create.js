import React, { useState } from 'react';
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

/**
 * 5. New Entry Screen
 * Directly inspired by the Footnotes editor screenshot
 */
export default function CreateEntryScreen() {
  const router = useRouter();

  // Local state for basic input management
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [showTitleInput, setShowTitleInput] = useState(false);
  const [notebook, setNotebook] = useState('daily things');
  const [hasPhoto, setHasPhoto] = useState(false);

  const handleSave = () => {
    // Basic navigation feedback without SQLite (as requested)
    Alert.alert(
      'Fragment Created 📓',
      'Your entry UI flow is working! (Database persistence will be connected in the next step)',
      [{ text: 'OK', onPress: () => router.back() }]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Top Header Bar */}
        <View style={styles.header}>
          {/* Back Button */}
          <TouchableOpacity
            style={styles.circleButton}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Text style={styles.backArrow}>‹</Text>
          </TouchableOpacity>

          {/* Center Notebook & Timestamp Info */}
          <View style={styles.centerHeader}>
            <TouchableOpacity style={styles.notebookSelector} activeOpacity={0.7}>
              <Text style={styles.notebookName}>{notebook}</Text>
              <Text style={styles.dropdownChevron}>▾</Text>
            </TouchableOpacity>
            <Text style={styles.timeLocationText}>13:23 · pendik</Text>
          </View>

          {/* Camera Button */}
          <TouchableOpacity
            style={styles.circleButton}
            onPress={() => setHasPhoto(!hasPhoto)}
            activeOpacity={0.7}
          >
            <Text style={styles.cameraIcon}>📷</Text>
          </TouchableOpacity>
        </View>

        {/* Main Writing Canvas (Rounded Card) */}
        <ScrollView
          contentContainerStyle={styles.canvasScroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.canvasCard}>
            {/* Title Section */}
            {showTitleInput ? (
              <TextInput
                style={styles.titleInput}
                placeholder="Enter title..."
                placeholderTextColor={Colors.textMuted}
                value={title}
                onChangeText={setTitle}
                autoFocus
              />
            ) : (
              <TouchableOpacity
                style={styles.addTitleBadge}
                onPress={() => setShowTitleInput(true)}
                activeOpacity={0.7}
              >
                <Text style={styles.addTitleText}>
                  {title ? title : '+ add title'}
                </Text>
              </TouchableOpacity>
            )}

            {/* Optional Photo Attachment Preview */}
            {hasPhoto && (
              <View style={styles.attachedPhotoCard}>
                <Text style={styles.attachedPhotoEmoji}>📷</Text>
                <Text style={styles.attachedPhotoText}>
                  Sample Photo Attached (Tap camera to toggle)
                </Text>
              </View>
            )}

            {/* Main Content Area */}
            <TextInput
              style={styles.bodyInput}
              placeholder="what's here right now?"
              placeholderTextColor={Colors.textMuted}
              multiline
              textAlignVertical="top"
              value={content}
              onChangeText={setContent}
            />
          </View>
        </ScrollView>

        {/* Bottom Formatting & Attachment Toolbar */}
        <View style={styles.bottomToolbar}>
          <View style={styles.toolIconsRow}>
            <TouchableOpacity style={styles.toolIconBtn}>
              <Text style={styles.toolIcon}>🎙️</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.toolIconBtn}
              onPress={() => setHasPhoto(!hasPhoto)}
            >
              <Text style={styles.toolIcon}>🖼️</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.toolIconBtn}>
              <Text style={styles.toolIcon}>🔲</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.toolIconBtn}>
              <Text style={styles.toolIcon}>🎵</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.toolIconBtn}>
              <Text style={styles.toolIcon}>🔗</Text>
            </TouchableOpacity>
          </View>

          {/* Save / Checkmark Button */}
          <TouchableOpacity
            style={styles.saveCheckButton}
            onPress={handleSave}
            activeOpacity={0.8}
          >
            <Text style={styles.checkIcon}>✓</Text>
          </TouchableOpacity>
        </View>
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
  cameraIcon: {
    fontSize: 18,
  },
  centerHeader: {
    alignItems: 'center',
  },
  notebookSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  notebookName: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
  },
  dropdownChevron: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  timeLocationText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontFamily: 'Courier',
    marginTop: 2,
    textDecorationLine: 'underline',
  },
  canvasScroll: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 20,
    flexGrow: 1,
  },
  canvasCard: {
    flex: 1,
    minHeight: 460,
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 10,
  },
  addTitleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.accentPill,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 16,
  },
  addTitleText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontFamily: 'Courier',
    fontWeight: '600',
  },
  titleInput: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
    marginBottom: 16,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  attachedPhotoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceWarm,
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  attachedPhotoEmoji: {
    fontSize: 20,
  },
  attachedPhotoText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontFamily: 'Courier',
  },
  bodyInput: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
    fontFamily: 'Courier',
    lineHeight: 24,
    paddingTop: 4,
  },
  bottomToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
    backgroundColor: Colors.background,
  },
  toolIconsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  toolIconBtn: {
    padding: 6,
  },
  toolIcon: {
    fontSize: 18,
    color: Colors.textSecondary,
  },
  saveCheckButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.primary, // Warm chocolate brown button from Footnotes screenshot
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primaryDark,
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
  },
  checkIcon: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
});
