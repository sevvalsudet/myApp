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

const NOTEBOOK_COVER_COLORS = [
  '#E6DCBF', '#DCE6DC', '#CFDBEC', '#E8D2C2',
  '#F0E6F6', '#D4EAE4', '#F5E6CC', '#DDE4F0',
  '#F4D9D9', '#D9F0F0', '#E8E8D8', '#EDD9C0',
];

const COVER_DESIGNS = [
  { id: 'minimal', label: 'minimal' },
  { id: 'lined', label: 'lined' },
  { id: 'grid', label: 'grid' },
  { id: 'frame', label: 'frame' },
];

/**
 * Renders subtle cover design pattern inside a notebook cover preview/card.
 */
export function NotebookCoverPattern({ design = 'minimal' }) {
  if (design === 'lined') {
    return (
      <View style={patternStyles.overlay} pointerEvents="none">
        {[0, 1, 2, 3, 4].map((i) => (
          <View key={i} style={patternStyles.line} />
        ))}
      </View>
    );
  }
  if (design === 'grid') {
    return (
      <View style={patternStyles.overlay} pointerEvents="none">
        {[0, 1, 2, 3].map((i) => (
          <View key={`h-${i}`} style={patternStyles.line} />
        ))}
        <View style={patternStyles.gridCols}>
          {[0, 1, 2].map((i) => (
            <View key={`v-${i}`} style={patternStyles.vLine} />
          ))}
        </View>
      </View>
    );
  }
  if (design === 'frame') {
    return (
      <View style={patternStyles.frameBox} pointerEvents="none" />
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
    opacity: 0.45,
  },
  line: {
    height: 1,
    backgroundColor: 'rgba(62, 56, 52, 0.14)',
  },
  gridCols: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    paddingHorizontal: 18,
  },
  vLine: {
    width: 1,
    height: '100%',
    backgroundColor: 'rgba(62, 56, 52, 0.12)',
  },
  frameBox: {
    position: 'absolute',
    top: 10,
    bottom: 10,
    left: 16,
    right: 10,
    borderWidth: 1,
    borderColor: 'rgba(62, 56, 52, 0.2)',
    borderRadius: 6,
  },
});

/**
 * Reusable modal for creating or editing a notebook.
 * Step 1 (on create): Choose Notebook Type (Journal Notebook vs Planner Notebook).
 * Step 2: Enter name, choose cover design, and select background color.
 */
export default function NotebookFormModal({
  visible,
  initialNotebook,
  onClose,
  onSave,
}) {
  const isEditing = Boolean(initialNotebook);
  const [step, setStep] = useState(1); // 1 = type selection, 2 = customize
  const [type, setType] = useState('journal');
  const [name, setName] = useState('');
  const [coverColor, setCoverColor] = useState(NOTEBOOK_COVER_COLORS[0]);
  const [coverDesign, setCoverDesign] = useState('minimal');

  useEffect(() => {
    if (visible) {
      if (initialNotebook) {
        setStep(2);
        setType(initialNotebook.type || 'journal');
        setName(initialNotebook.name || '');
        setCoverColor(initialNotebook.coverColor || NOTEBOOK_COVER_COLORS[0]);
        setCoverDesign(initialNotebook.coverDesign || 'minimal');
      } else {
        setStep(1);
        setType('journal');
        setName('');
        setCoverColor(NOTEBOOK_COVER_COLORS[0]);
        setCoverDesign('minimal');
      }
    }
  }, [visible, initialNotebook]);

  const handleSelectType = (chosenType) => {
    setType(chosenType);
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
                  <Text style={styles.typeIcon}>≡</Text>
                </View>
                <View style={styles.typeTextWrap}>
                  <Text style={styles.typeTitle}>Journal Notebook</Text>
                  <Text style={styles.typeDesc}>
                    For journal entries, memories, photos and personal thoughts.
                  </Text>
                </View>
                <Text style={styles.typeChevron}>›</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.typeCard}
                onPress={() => handleSelectType('planner')}
                activeOpacity={0.8}
              >
                <View style={styles.typeBadgePlanner}>
                  <Text style={styles.typeIcon}>▦</Text>
                </View>
                <View style={styles.typeTextWrap}>
                  <Text style={styles.typeTitle}>Planner Notebook</Text>
                  <Text style={styles.typeDesc}>
                    For events, schedules, reminders and tasks.
                  </Text>
                </View>
                <Text style={styles.typeChevron}>›</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.cancelFullBtn} onPress={onClose}>
                <Text style={styles.cancelText}>cancel</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.step2Header}>
                {!isEditing ? (
                  <TouchableOpacity onPress={() => setStep(1)}>
                    <Text style={styles.backStepText}>‹ type</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={{ width: 42 }} />
                )}
                <Text style={styles.titleNoMargin}>
                  {isEditing ? 'Edit Notebook' : 'New Notebook'}
                </Text>
                <View style={styles.typeTag}>
                  <Text style={styles.typeTagText}>{type}</Text>
                </View>
              </View>

              {/* Mini book preview */}
              <View style={[styles.bookPreview, { backgroundColor: coverColor }]}>
                <NotebookCoverPattern design={coverDesign} />
                <View style={styles.bookSpine} />
                <Text style={styles.bookPreviewType}>{type}</Text>
                <Text style={styles.bookPreviewText} numberOfLines={2}>
                  {name || 'notebook name'}
                </Text>
              </View>

              {/* Name input */}
              <TextInput
                style={styles.nameInput}
                placeholder="notebook name..."
                placeholderTextColor="#A8A398"
                value={name}
                onChangeText={setName}
                maxLength={40}
                autoFocus
              />

              {/* Cover Design picker */}
              <Text style={styles.colorLabel}>cover design</Text>
              <View style={styles.designRow}>
                {COVER_DESIGNS.map((d) => {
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

              {/* Color picker */}
              <Text style={styles.colorLabel}>background color</Text>
              <View style={styles.colorGrid}>
                {NOTEBOOK_COVER_COLORS.map((color) => (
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
    backgroundColor: '#FAF7F0',
    borderRadius: 20,
    padding: 22,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#3E3834',
    fontFamily: 'System',
    marginBottom: 6,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 12,
    color: '#8C8078',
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
    borderColor: '#ECE7DF',
    marginBottom: 12,
    gap: 12,
  },
  typeBadgeJournal: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#E6DCBF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeBadgePlanner: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#CFDBEC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeIcon: {
    fontSize: 18,
    color: '#3E3834',
  },
  typeTextWrap: {
    flex: 1,
  },
  typeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3E3834',
    fontFamily: 'System',
    marginBottom: 3,
  },
  typeDesc: {
    fontSize: 11,
    color: '#7C7269',
    fontFamily: 'System',
    lineHeight: 16,
  },
  typeChevron: {
    fontSize: 20,
    color: '#8C8078',
  },
  cancelFullBtn: {
    marginTop: 6,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#ECE7DF',
    alignItems: 'center',
  },
  step2Header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  backStepText: {
    fontSize: 13,
    color: '#7b6960',
    fontFamily: 'System',
    fontWeight: '700',
  },
  titleNoMargin: {
    fontSize: 17,
    fontWeight: '700',
    color: '#3E3834',
    fontFamily: 'System',
  },
  typeTag: {
    backgroundColor: '#EFE9DE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  typeTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#453831',
    fontFamily: 'System',
  },
  bookPreview: {
    width: 84,
    height: 114,
    borderRadius: 8,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    alignSelf: 'center',
    marginBottom: 16,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 2, height: 3 },
    shadowRadius: 5,
    justifyContent: 'space-between',
    padding: 8,
    paddingLeft: 13,
  },
  bookSpine: {
    position: 'absolute',
    left: 6,
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: 'rgba(0,0,0,0.08)',
  },
  bookPreviewType: {
    fontSize: 8,
    color: 'rgba(62, 56, 52, 0.7)',
    fontFamily: 'System',
    textTransform: 'uppercase',
  },
  bookPreviewText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#3E3834',
    fontFamily: 'System',
  },
  nameInput: {
    borderWidth: 1,
    borderColor: '#ECE7DF',
    borderRadius: 12,
    padding: 13,
    fontSize: 14,
    color: '#3E3834',
    fontFamily: 'System',
    backgroundColor: '#FFF',
    marginBottom: 14,
  },
  colorLabel: {
    fontSize: 11,
    color: '#8C8078',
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
    borderColor: '#ECE7DF',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  designPillSelected: {
    backgroundColor: '#3E3834',
    borderColor: '#3E3834',
  },
  designPillText: {
    fontSize: 11,
    fontFamily: 'System',
    color: '#7C7269',
  },
  designPillTextSelected: {
    color: '#FAF7F0',
    fontWeight: '700',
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
    borderColor: '#3E3834',
    transform: [{ scale: 1.15 }],
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#ECE7DF',
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 14,
    color: '#8C8078',
    fontFamily: 'System',
  },
  saveBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: '#3E3834',
    alignItems: 'center',
  },
  saveBtnDisabled: {
    backgroundColor: '#B8AFA8',
  },
  saveText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FAF7F0',
    fontFamily: 'System',
  },
});
