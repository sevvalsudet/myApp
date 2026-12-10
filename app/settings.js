import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Modal,
  Linking,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Colors } from '../constants/colors';
import { getAppSettings, setSetting } from '../database/db';

const AI_LANGUAGES = [
  { id: 'auto', label: 'Auto' },
  { id: 'tr', label: 'Türkçe' },
  { id: 'en', label: 'English' },
];

const INFO_DOCS = {
  privacy: {
    title: 'Privacy Policy',
    body: [
      'Your memories belong only to you. All journal entries, photos, notebooks, and planner events in Fragments are stored locally on your device in an on-device SQLite database.',
      'Fragments does not require an account, does not sell or share personal data, and does not sync your private notes to external servers.',
      'When you explicitly tap a Gemini AI feature (such as prompt suggestions, care check-ins, or energy rebalancing), only the minimal text needed for that request is sent to the Gemini API with server-side storage disabled (store: false). You can turn AI features off anytime from Settings.',
    ],
  },
  terms: {
    title: 'Terms of Use',
    body: [
      'Fragments is a personal journaling and daily planning companion designed for everyday reflection and organization.',
      'You retain full ownership of all text, photos, and plans created in the app. Because data is stored locally on your device, please keep device backups enabled so you never lose your entries.',
      'AI-generated prompts and schedule suggestions are provided for creative inspiration and convenience and should not be treated as medical or professional advice.',
    ],
  },
  contact: {
    title: 'Contact Us',
    body: [
      'Have a question, idea, or feedback for Fragments? We would love to hear from you.',
      'Email: hello@fragmentsapp.io\nInstagram: @fragments.journal\nResponse time: usually within 24–48 hours.',
    ],
    email: 'hello@fragmentsapp.io',
  },
};

/**
 * Apple-inspired Settings Screen
 * - Personalization (Name shown in Home greeting)
 * - Gemini AI Preferences (Toggle + Language)
 * - Support & Legal (Privacy Policy, Terms of Use, Contact Us)
 */
export default function SettingsScreen() {
  const router = useRouter();

  const [userName, setUserName] = useState('');
  const [aiEnabled, setAiEnabled] = useState(true);
  const [aiLanguage, setAiLanguage] = useState('auto');
  const [savedIndicator, setSavedIndicator] = useState(false);
  const [activeDocKey, setActiveDocKey] = useState(null);

  useEffect(() => {
    const current = getAppSettings();
    setUserName(current.userName);
    setAiEnabled(current.aiEnabled);
    setAiLanguage(current.aiLanguage);
  }, []);

  const handleNameChange = (text) => {
    setUserName(text);
    setSetting('userName', text.trim());
    setSavedIndicator(true);
  };

  useEffect(() => {
    if (!savedIndicator) return;
    const t = setTimeout(() => setSavedIndicator(false), 1600);
    return () => clearTimeout(t);
  }, [savedIndicator, userName]);

  const handleToggleAi = (nextVal) => {
    setAiEnabled(nextVal);
    setSetting('aiEnabled', nextVal ? 'true' : 'false');
  };

  const handleSelectLanguage = (langId) => {
    setAiLanguage(langId);
    setSetting('aiLanguage', langId);
  };

  const activeDoc = activeDocKey ? INFO_DOCS[activeDocKey] : null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Top Bar */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="chevron-left" size={22} color="#1C1C1E" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Settings</Text>
          <View style={{ width: 38 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* 1. Profile / Greeting Personalization */}
          <Text style={styles.sectionLabel}>PROFILE</Text>
          <View style={styles.cardGroup}>
            <View style={styles.inputRow}>
              <View style={styles.rowIconWrap}>
                <Feather name="user" size={16} color="#1C1C1E" />
              </View>
              <View style={styles.inputCol}>
                <View style={styles.inputLabelRow}>
                  <Text style={styles.rowTitle}>Your Name</Text>
                  {savedIndicator && (
                    <Text style={styles.savedBadge}>Saved</Text>
                  )}
                </View>
                <TextInput
                  style={styles.nameInput}
                  placeholder="Add your name for daily greeting..."
                  placeholderTextColor="#AEAEB2"
                  value={userName}
                  onChangeText={handleNameChange}
                  maxLength={28}
                  returnKeyType="done"
                />
              </View>
            </View>
          </View>
          <Text style={styles.sectionHint}>
            {userName.trim()
              ? `Home greeting preview: "Good Evening, ${userName.trim()}"`
              : 'Shown on your Home screen greeting when set.'}
          </Text>

          {/* 2. Gemini AI Preferences */}
          <Text style={styles.sectionLabel}>GEMINI AI</Text>
          <View style={styles.cardGroup}>
            <View style={styles.settingRow}>
              <View style={[styles.rowIconWrap, styles.aiIconWrap]}>
                <Text style={styles.aiSparkleIcon}>✦</Text>
              </View>
              <View style={styles.rowTextCol}>
                <Text style={styles.rowTitle}>AI Assistant</Text>
                <Text style={styles.rowSub}>
                  Smart prompts, quick add, care & energy balance
                </Text>
              </View>
              <Switch
                value={aiEnabled}
                onValueChange={handleToggleAi}
                trackColor={{ false: '#E5E5EA', true: '#34C759' }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View style={styles.rowDivider} />

            <View style={styles.languageBlock}>
              <View style={styles.languageHeader}>
                <Text style={styles.rowTitle}>Response Language</Text>
                <Text style={styles.rowSubSmall}>
                  {aiLanguage === 'auto'
                    ? 'Matches your notes'
                    : aiLanguage === 'tr'
                    ? 'Always Turkish'
                    : 'Always English'}
                </Text>
              </View>

              <View style={styles.segmentedBar}>
                {AI_LANGUAGES.map((lang) => {
                  const active = aiLanguage === lang.id;
                  return (
                    <TouchableOpacity
                      key={lang.id}
                      style={[
                        styles.segmentBtn,
                        active && styles.segmentBtnActive,
                      ]}
                      onPress={() => handleSelectLanguage(lang.id)}
                      activeOpacity={0.75}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          active && styles.segmentTextActive,
                        ]}
                      >
                        {lang.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>

          {/* 3. Support & Legal */}
          <Text style={styles.sectionLabel}>SUPPORT & LEGAL</Text>
          <View style={styles.cardGroup}>
            <TouchableOpacity
              style={styles.settingRow}
              activeOpacity={0.7}
              onPress={() => setActiveDocKey('privacy')}
            >
              <View style={styles.rowIconWrap}>
                <Feather name="shield" size={16} color="#1C1C1E" />
              </View>
              <Text style={[styles.rowTitle, { flex: 1 }]}>Privacy Policy</Text>
              <Feather name="chevron-right" size={17} color="#C7C7CC" />
            </TouchableOpacity>

            <View style={styles.rowDivider} />

            <TouchableOpacity
              style={styles.settingRow}
              activeOpacity={0.7}
              onPress={() => setActiveDocKey('terms')}
            >
              <View style={styles.rowIconWrap}>
                <Feather name="file-text" size={16} color="#1C1C1E" />
              </View>
              <Text style={[styles.rowTitle, { flex: 1 }]}>Terms of Use</Text>
              <Feather name="chevron-right" size={17} color="#C7C7CC" />
            </TouchableOpacity>

            <View style={styles.rowDivider} />

            <TouchableOpacity
              style={styles.settingRow}
              activeOpacity={0.7}
              onPress={() => setActiveDocKey('contact')}
            >
              <View style={styles.rowIconWrap}>
                <Feather name="mail" size={16} color="#1C1C1E" />
              </View>
              <Text style={[styles.rowTitle, { flex: 1 }]}>Contact Us</Text>
              <Feather name="chevron-right" size={17} color="#C7C7CC" />
            </TouchableOpacity>
          </View>

          {/* Footer Version */}
          <View style={styles.footer}>
            <Text style={styles.footerBrand}>Planory</Text>
            <Text style={styles.footerVersion}>Plan your days & Write your story. · v1.0.0</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Info Modal (Privacy Policy / Terms / Contact Us) */}
      <Modal
        visible={Boolean(activeDoc)}
        transparent
        animationType="fade"
        onRequestClose={() => setActiveDocKey(null)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setActiveDocKey(null)}
        >
          <TouchableOpacity
            style={styles.modalSheet}
            activeOpacity={1}
            onPress={() => {}}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{activeDoc?.title}</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setActiveDocKey(null)}
                activeOpacity={0.7}
              >
                <Feather name="x" size={16} color="#6E6E73" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {activeDoc?.body?.map((para, idx) => (
                <Text key={idx} style={styles.modalParagraph}>
                  {para}
                </Text>
              ))}
            </ScrollView>

            {activeDoc?.email && (
              <TouchableOpacity
                style={styles.emailActionBtn}
                activeOpacity={0.8}
                onPress={() => {
                  Linking.openURL(`mailto:${activeDoc.email}?subject=Fragments%20Feedback`).catch(
                    () => {}
                  );
                }}
              >
                <Feather name="mail" size={15} color="#FFFFFF" />
                <Text style={styles.emailActionText}>Send Email</Text>
              </TouchableOpacity>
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
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1C1C1E',
    fontFamily: 'System',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 44,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#8E8E93',
    fontFamily: 'System',
    letterSpacing: 0.6,
    marginTop: 18,
    marginBottom: 8,
    marginLeft: 6,
  },
  sectionHint: {
    fontSize: 12,
    color: '#8E8E93',
    fontFamily: 'System',
    marginTop: 7,
    marginLeft: 6,
  },
  cardGroup: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EBE8E2',
    overflow: 'hidden',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  inputCol: {
    flex: 1,
  },
  inputLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  savedBadge: {
    fontSize: 11,
    fontWeight: '600',
    color: '#34C759',
    fontFamily: 'System',
  },
  nameInput: {
    fontSize: 15,
    color: '#1C1C1E',
    fontFamily: 'System',
    paddingVertical: 4,
    marginTop: 2,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 12,
  },
  rowIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: '#F6F4F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiIconWrap: {
    backgroundColor: '#EAF3FF',
  },
  aiSparkleIcon: {
    fontSize: 15,
    color: '#007AFF',
  },
  rowTextCol: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: '#1C1C1E',
    fontFamily: 'System',
  },
  rowSub: {
    fontSize: 12,
    color: '#8E8E93',
    fontFamily: 'System',
    marginTop: 2,
  },
  rowSubSmall: {
    fontSize: 12,
    color: '#8E8E93',
    fontFamily: 'System',
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#E5E5EA',
    marginLeft: 58,
  },
  languageBlock: {
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  languageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  segmentedBar: {
    flexDirection: 'row',
    backgroundColor: '#F2F2F7',
    borderRadius: 10,
    padding: 3,
    gap: 3,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 3,
    elevation: 1,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6E6E73',
    fontFamily: 'System',
  },
  segmentTextActive: {
    color: '#1C1C1E',
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
    marginTop: 34,
    gap: 3,
  },
  footerBrand: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6E6E73',
    fontFamily: 'System',
  },
  footerVersion: {
    fontSize: 12,
    color: '#AEAEB2',
    fontFamily: 'System',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
  },
  modalSheet: {
    width: '100%',
    maxHeight: '72%',
    backgroundColor: '#F6F4F0',
    borderRadius: 20,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1C1C1E',
    fontFamily: 'System',
  },
  modalCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalParagraph: {
    fontSize: 14,
    lineHeight: 21,
    color: '#3A3A3C',
    fontFamily: 'System',
    marginBottom: 12,
  },
  emailActionBtn: {
    marginTop: 8,
    backgroundColor: '#1C1C1E',
    borderRadius: 22,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emailActionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'System',
  },
});
