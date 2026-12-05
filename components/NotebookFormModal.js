import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import RealisticNotebookCover, {
  JOURNAL_COLORS,
  PLANNER_COLORS,
  JOURNAL_DESIGNS,
  PLANNER_DESIGNS,
} from './RealisticNotebookCover';

/**
 * Backward-compatible subtle pattern helper for detail banner.
 */
export function NotebookCoverPattern({ design = 'minimal' }) {
  if (design === 'grid' || design === 'lined' || design === 'sketch') {
    return (
      <View style={patternStyles.overlay} pointerEvents="none">
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={patternStyles.line} />
        ))}
      </View>
    );
  }
  return null;
}

const patternStyles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-evenly',
    paddingVertical: 14,
    paddingHorizontal: 14,
    opacity: 0.35,
  },
  line: {
    height: 1,
    backgroundColor: 'rgba(62, 56, 52, 0.14)',
  },
});

/**
 * Reusable modal for creating or editing a notebook.
 * Step 1 (on create): Choose Notebook Type (Journal Notebook vs Planner Notebook).
 * Step 2: Customize name, type-specific cover design, and type-specific color palette.
 */
export default function NotebookFormModal({
  visible,
  initialNotebook,
  onClose,
  onSave,
}) {
  const isEditing = Boolean(initialNotebook);
  const [step, setStep] = useState(1);
  const [type, setType] = useState('journal');
  const [name, setName] = useState('');
  const [coverColor, setCoverColor] = useState(JOURNAL_COLORS[0]);
  const [coverDesign, setCoverDesign] = useState(JOURNAL_DESIGNS[0].id);

  useEffect(() => {
    if (visible) {
      if (initialNotebook) {
        const nbType = initialNotebook.type === 'planner' ? 'planner' : 'journal';
        const palette = nbType === 'planner' ? PLANNER_COLORS : JOURNAL_COLORS;
        const designs = nbType === 'planner' ? PLANNER_DESIGNS : JOURNAL_DESIGNS;
        setStep(2);
        setType(nbType);
        setName(initialNotebook.name || '');
        setCoverColor(initialNotebook.coverColor || palette[0]);
        setCoverDesign(
          designs.some((d) => d.id === initialNotebook.coverDesign)
            ? initialNotebook.coverDesign
            : designs[0].id
        );
      } else {
        setStep(1);
        setType('journal');
        setName('');
        setCoverColor(JOURNAL_COLORS[0]);
        setCoverDesign(JOURNAL_DESIGNS[0].id);
      }
    }
  }, [visible, initialNotebook]);

  const handleSelectType = (chosenType) => {
    setType(chosenType);
    if (chosenType === 'planner') {
      setCoverColor(PLANNER_COLORS[0]);
      setCoverDesign(PLANNER_DESIGNS[0].id);
    } else {
      setCoverColor(JOURNAL_COLORS[0]);
      setCoverDesign(JOURNAL_DESIGNS[0].id);
    }
    setStep(2);
  };

  const handleSave = () => {
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      coverColor,
      type,
      coverDesign,
    });
  };

  const activeDesigns = type === 'planner' ? PLANNER_DESIGNS : JOURNAL_DESIGNS;
  const activeColors = type === 'planner' ? PLANNER_COLORS : JOURNAL_COLORS;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.backdrop}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity
          style={styles.sheet}
          activeOpacity={1}
          onPress={() => {}}
        >
          {step === 1 ? (
            <View>
              <Text style={styles.title}>Choose Notebook Type</Text>
              <Text style={styles.subtitle}>
                Select how you want to organize this notebook
              </Text>

              <TouchableOpacity
                style={styles.typeCard}
                onPress={() => handleSelectType('journal')}
                activeOpacity={0.8}
              >
                <View style={styles.typeBadgeJournal}>
                  <Feather name="book-open" size={18} color="#3E3834" />
                </View>
                <View style={styles.typeTextWrap}>
                  <Text style={styles.typeTitle}>Journal Notebook</Text>
                  <Text style={styles.typeDesc}>
                    For journal entries, memories, photos and personal thoughts.
                  </Text>
                </View>
                <Feather name="chevron-right" size={18} color="#8C8078" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.typeCard}
                onPress={() => handleSelectType('planner')}
                activeOpacity={0.8}
              >
                <View style={styles.typeBadgePlanner}>
                  <Feather name="calendar" size={18} color="#FFFFFF" />
                </View>
                <View style={styles.typeTextWrap}>
                  <Text style={styles.typeTitle}>Planner Notebook</Text>
                  <Text style={styles.typeDesc}>
                    For events, schedules, reminders and tasks.
                  </Text>
                </View>
                <Feather name="chevron-right" size={18} color="#8C8078" />
              </TouchableOpacity>

              <TouchableOpacity style={styles.cancelFullBtn} onPress={onClose}>
                <Text style={styles.cancelText}>cancel</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.step2Header}>
                {!isEditing ? (
                  <TouchableOpacity
                    style={styles.backStepBtn}
                    onPress={() => setStep(1)}
                  >
                    <Feather name="chevron-left" size={16} color="#5C5248" />
                    <Text style={styles.backStepText}>type</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={{ width: 48 }} />
                )}
                <Text style={styles.titleNoMargin}>
                  {isEditing
                    ? 'Edit Notebook'
                    : type === 'planner'
                    ? 'New Planner'
                    : 'New Journal'}
                </Text>
                <View style={{ width: 48 }} />
              </View>

              {/* Realistic Live Book Preview */}
              <View style={styles.previewContainer}>
                <RealisticNotebookCover
                  type={type}
                  coverColor={coverColor}
                  coverDesign={coverDesign}
                  width={96}
                  height={128}
                />
              </View>

              {/* Name input */}
              <TextInput
                style={styles.nameInput}
                placeholder={
                  type === 'planner' ? 'planner name...' : 'notebook name...'
                }
                placeholderTextColor="#9A948D"
                value={name}
                onChangeText={setName}
                maxLength={40}
                autoFocus
              />

              {/* Cover Design picker (specific to Journal or Planner) */}
              <Text style={styles.sectionLabel}>cover style</Text>
              <View style={styles.designRow}>
                {activeDesigns.map((d) => {
                  const selected = coverDesign === d.id;
                  return (
                    <TouchableOpacity
                      key={d.id}
                      style={[
                        styles.designPill,
                        selected && styles.designPillSelected,
                      ]}
                      onPress={() => setCoverDesign(d.id)}
                    >
                      <Text
                        style={[
                          styles.designPillText,
                          selected && styles.designPillTextSelected,
                        ]}
                      >
                        {d.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Color picker (specific to Journal or Planner) */}
              <Text style={styles.sectionLabel}>cover color</Text>
              <View style={styles.colorGrid}>
                {activeColors.map((color) => (
                  <TouchableOpacity
                    key={color}
                    style={[
                      styles.colorSwatch,
                      { backgroundColor: color },
                      coverColor === color && styles.colorSwatchSelected,
                    ]}
                    onPress={() => setCoverColor(color)}
                    activeOpacity={0.8}
                  />
                ))}
              </View>

              {/* Action buttons */}
              <View style={styles.buttonRow}>
                <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
                  <Text style={styles.cancelText}>cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveBtn, !name.trim() && styles.saveBtnDisabled]}
                  onPress={handleSave}
                  disabled={!name.trim()}
                >
                  <Text style={styles.saveText}>save</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          )}
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.38)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
  },
  sheet: {
    width: '100%',
    maxHeight: '88%',
    backgroundColor: '#F6F4F0',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1C1C1E',
    fontFamily: 'System',
    marginBottom: 6,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 12.5,
    color: '#6E6E73',
    fontFamily: 'System',
    textAlign: 'center',
    marginBottom: 18,
  },
  typeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    marginBottom: 12,
    gap: 12,
  },
  typeBadgeJournal: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#F0E9DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeBadgePlanner: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeTextWrap: {
    flex: 1,
  },
  typeTitle: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#1C1C1E',
    fontFamily: 'System',
    marginBottom: 3,
  },
  typeDesc: {
    fontSize: 12,
    color: '#6E6E73',
    fontFamily: 'System',
    lineHeight: 17,
  },
  cancelFullBtn: {
    marginTop: 6,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    alignItems: 'center',
  },
  step2Header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  backStepBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 48,
  },
  backStepText: {
    fontSize: 13,
    color: '#6E6E73',
    fontFamily: 'System',
    fontWeight: '600',
  },
  titleNoMargin: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1C1C1E',
    fontFamily: 'System',
  },
  previewContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  nameInput: {
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 12,
    padding: 13,
    fontSize: 14,
    color: '#1C1C1E',
    fontFamily: 'System',
    backgroundColor: '#FFFFFF',
    marginBottom: 14,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6E6E73',
    fontFamily: 'System',
    marginBottom: 8,
  },
  designRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  designPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  designPillSelected: {
    backgroundColor: '#1C1C1E',
    borderColor: '#1C1C1E',
  },
  designPillText: {
    fontSize: 11.5,
    fontFamily: 'System',
    color: '#6E6E73',
  },
  designPillTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  colorSwatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorSwatchSelected: {
    borderColor: '#1C1C1E',
    transform: [{ scale: 1.14 }],
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 14,
    color: '#6E6E73',
    fontFamily: 'System',
    fontWeight: '600',
  },
  saveBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 24,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
  },
  saveBtnDisabled: {
    backgroundColor: '#C7C7CC',
  },
  saveText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: 'System',
  },
});
