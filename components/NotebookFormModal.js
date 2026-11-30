import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
} from 'react-native';
import { Colors } from '../constants/colors';

const NOTEBOOK_COVER_COLORS = [
  '#E6DCBF', '#DCE6DC', '#CFDBEC', '#E8D2C2',
  '#F0E6F6', '#D4EAE4', '#F5E6CC', '#DDE4F0',
  '#F4D9D9', '#D9F0F0', '#E8E8D8', '#EDD9C0',
];

/**
 * Reusable modal for creating or editing a notebook.
 * Props:
 *   visible        – boolean
 *   initialNotebook – null | { name, coverColor } for editing
 *   onClose        – () => void
 *   onSave         – ({ name, coverColor }) => void
 */
export default function NotebookFormModal({
  visible,
  initialNotebook,
  onClose,
  onSave,
}) {
  const [name, setName] = useState(initialNotebook?.name || '');
  const [coverColor, setCoverColor] = useState(
    initialNotebook?.coverColor || NOTEBOOK_COVER_COLORS[0]
  );

  // Reset state when modal opens with new data
  React.useEffect(() => {
    if (visible) {
      setName(initialNotebook?.name || '');
      setCoverColor(initialNotebook?.coverColor || NOTEBOOK_COVER_COLORS[0]);
    }
  }, [visible, initialNotebook]);

  const handleSave = () => {
    if (!name.trim()) return;
    onSave({ name: name.trim(), coverColor });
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
          <Text style={styles.title}>
            {initialNotebook ? 'Edit Notebook' : 'New Notebook'}
          </Text>

          {/* Mini book preview */}
          <View style={[styles.bookPreview, { backgroundColor: coverColor }]}>
            <View style={styles.bookSpine} />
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

          {/* Color picker */}
          <Text style={styles.colorLabel}>cover color</Text>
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
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  sheet: {
    width: '100%',
    backgroundColor: '#FAF7F0',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#3E3834',
    fontFamily: 'Courier',
    marginBottom: 20,
    textAlign: 'center',
  },
  bookPreview: {
    width: 80,
    height: 110,
    borderRadius: 8,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    alignSelf: 'center',
    marginBottom: 20,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 2, height: 3 },
    shadowRadius: 5,
    justifyContent: 'flex-end',
    padding: 8,
    paddingLeft: 12,
  },
  bookSpine: {
    position: 'absolute',
    left: 6,
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: 'rgba(0,0,0,0.08)',
  },
  bookPreviewText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#3E3834',
    fontFamily: 'Courier',
  },
  nameInput: {
    borderWidth: 1,
    borderColor: '#ECE7DF',
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: '#3E3834',
    fontFamily: 'Courier',
    backgroundColor: '#FFF',
    marginBottom: 20,
  },
  colorLabel: {
    fontSize: 12,
    color: '#8C8078',
    fontFamily: 'Courier',
    marginBottom: 10,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 24,
  },
  colorSwatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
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
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#ECE7DF',
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 14,
    color: '#8C8078',
    fontFamily: 'Courier',
  },
  saveBtn: {
    flex: 1,
    paddingVertical: 14,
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
    fontFamily: 'Courier',
  },
});
