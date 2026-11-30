import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Colors } from '../../constants/colors';
import {
  getAllNotebooks,
  createNotebook,
  updateNotebook,
  deleteNotebook,
} from '../../database/db';
import NotebookFormModal from '../../components/NotebookFormModal';

/**
 * 3. Notebooks Screen
 * Cozy wooden bookshelf displaying all SQLite notebooks.
 * Supports creating, opening, editing, and safely deleting notebooks.
 */
export default function NotebooksScreen() {
  const router = useRouter();
  const [notebooks, setNotebooks] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingNotebook, setEditingNotebook] = useState(null);

  useFocusEffect(
    useCallback(() => {
      loadNotebooks();
    }, [])
  );

  const loadNotebooks = () => {
    try {
      const records = getAllNotebooks();
      setNotebooks(records);
    } catch (error) {
      console.error('Failed to load notebooks:', error);
    }
  };

  const handleOpenCreate = () => {
    setEditingNotebook(null);
    setModalVisible(true);
  };

  const handleOpenEdit = (notebook) => {
    setEditingNotebook(notebook);
    setModalVisible(true);
  };

  const handleSaveNotebook = ({ name, coverColor }) => {
    try {
      if (editingNotebook) {
        updateNotebook(editingNotebook.id, { name, coverColor });
      } else {
        createNotebook({ name, coverColor });
      }
      setModalVisible(false);
      setEditingNotebook(null);
      loadNotebooks();
    } catch (error) {
      console.error('Failed to save notebook:', error);
      Alert.alert('Error', 'Could not save notebook. Please try again.');
    }
  };

  const handleConfirmDelete = (notebook) => {
    if (notebooks.length <= 1) {
      Alert.alert(
        'Cannot Delete',
        'You need at least one notebook to keep your entries organized.'
      );
      return;
    }

    const fallback = notebooks.find((n) => n.id !== notebook.id);
    const count = notebook.noteCount || 0;
    const msg =
      count > 0
        ? `This notebook has ${count} ${count === 1 ? 'entry' : 'entries'}. Deleting "${notebook.name}" will NOT delete your entries — they will be moved to "${fallback?.name || 'another notebook'}".`
        : `Are you sure you want to delete "${notebook.name}"?`;

    Alert.alert('Delete Notebook', msg, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          try {
            deleteNotebook(notebook.id);
            loadNotebooks();
          } catch (err) {
            console.error('Failed to delete notebook:', err);
            Alert.alert('Error', 'Could not delete notebook.');
          }
        },
      },
    ]);
  };

  const handleNotebookOptions = (notebook) => {
    Alert.alert(notebook.name, 'Choose an action', [
      {
        text: 'Open Notebook',
        onPress: () => router.push(`/notebook/${notebook.id}`),
      },
      {
        text: 'Edit Name & Color',
        onPress: () => handleOpenEdit(notebook),
      },
      {
        text: 'Delete Notebook',
        style: 'destructive',
        onPress: () => handleConfirmDelete(notebook),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  // Build shelves of 2: real notebooks + "new" card
  const shelfItems = [...notebooks, { isNew: true }];
  const shelves = [];
  for (let i = 0; i < shelfItems.length; i += 2) {
    shelves.push(shelfItems.slice(i, i + 2));
  }

  const renderNotebook = (item) => {
    if (item.isNew) {
      return (
        <TouchableOpacity
          key="new-notebook"
          style={styles.notebookWrapper}
          activeOpacity={0.7}
          onPress={handleOpenCreate}
        >
          <View style={styles.newBookCover}>
            <Text style={styles.plusSign}>+</Text>
            <Text style={styles.newBookLabel}>new</Text>
          </View>
          <View style={styles.bookLabelContainer}>
            <Text style={styles.bookTitle}>new notebook</Text>
            <Text style={styles.bookMeta}>tap to create</Text>
          </View>
        </TouchableOpacity>
      );
    }

    const noteCount = item.noteCount || 0;

    return (
      <TouchableOpacity
        key={item.id}
        style={styles.notebookWrapper}
        activeOpacity={0.8}
        onPress={() => router.push(`/notebook/${item.id}`)}
        onLongPress={() => handleNotebookOptions(item)}
      >
        {/* Book Cover */}
        <View style={[styles.bookCover, { backgroundColor: item.coverColor }]}>
          <View style={styles.bookSpine} />

          {/* Options button */}
          <TouchableOpacity
            style={styles.bookMoreBtn}
            onPress={() => handleNotebookOptions(item)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.bookMoreText}>···</Text>
          </TouchableOpacity>

          <View style={styles.bookCoverContent}>
            <Text style={styles.bookCoverTitle} numberOfLines={2}>
              {item.name}
            </Text>
          </View>
        </View>

        {/* Label under the shelf */}
        <View style={styles.bookLabelContainer}>
          <Text style={styles.bookTitle} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.bookMeta}>
            {noteCount} {noteCount === 1 ? 'note' : 'notes'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>notebooks</Text>
            <Text style={styles.headerSub}>
              {notebooks.length}{' '}
              {notebooks.length === 1 ? 'collection' : 'collections'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.headerAddBtn}
            onPress={handleOpenCreate}
            activeOpacity={0.7}
          >
            <Text style={styles.headerAddText}>+ new</Text>
          </TouchableOpacity>
        </View>

        {/* Dynamic wooden shelves */}
        {shelves.map((shelf, index) => (
          <View key={`shelf-${index}`} style={styles.shelfRowContainer}>
            <View style={styles.booksRow}>
              {shelf.map(renderNotebook)}
              {shelf.length === 1 && <View style={styles.notebookSpacer} />}
            </View>
            <View style={styles.woodenShelf}>
              <View style={styles.shelfTopEdge} />
              <View style={styles.shelfFrontEdge} />
              <View style={styles.shelfShadow} />
            </View>
          </View>
        ))}
      </ScrollView>

      <NotebookFormModal
        visible={modalVisible}
        initialNotebook={editingNotebook}
        onClose={() => {
          setModalVisible(false);
          setEditingNotebook(null);
        }}
        onSave={handleSaveNotebook}
      />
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
    marginBottom: 28,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
    letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontFamily: 'Courier',
    marginTop: 2,
  },
  headerAddBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: Colors.accentPill,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  headerAddText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primaryDark,
    fontFamily: 'Courier',
  },
  shelfRowContainer: {
    marginBottom: 36,
  },
  booksRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    paddingHorizontal: 10,
  },
  notebookWrapper: {
    width: 140,
    alignItems: 'center',
  },
  notebookSpacer: {
    width: 140,
  },
  bookCover: {
    width: 130,
    height: 180,
    borderRadius: 10,
    borderTopRightRadius: 14,
    borderBottomRightRadius: 14,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowOffset: { width: 3, height: 4 },
    shadowRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
    overflow: 'hidden',
    position: 'relative',
  },
  bookSpine: {
    position: 'absolute',
    left: 8,
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: 'rgba(0,0,0,0.08)',
  },
  bookMoreBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 10,
    backgroundColor: 'rgba(255,255,255,0.55)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  bookMoreText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primaryDark,
    letterSpacing: 0.5,
  },
  bookCoverContent: {
    flex: 1,
    padding: 14,
    paddingLeft: 18,
    paddingTop: 28,
    justifyContent: 'space-between',
  },
  bookCoverTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primaryDark,
    fontFamily: 'Courier',
  },
  newBookCover: {
    width: 130,
    height: 180,
    borderRadius: 10,
    backgroundColor: 'rgba(235, 226, 212, 0.45)',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusSign: {
    fontSize: 32,
    color: Colors.textMuted,
    fontWeight: '300',
  },
  newBookLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    fontFamily: 'Courier',
    marginTop: 4,
  },
  woodenShelf: {
    width: '100%',
    marginTop: -2,
  },
  shelfTopEdge: {
    height: 6,
    backgroundColor: '#D1B28C',
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  shelfFrontEdge: {
    height: 10,
    backgroundColor: Colors.shelfWood,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  shelfShadow: {
    height: 8,
    backgroundColor: 'rgba(80, 50, 20, 0.15)',
  },
  bookLabelContainer: {
    alignItems: 'center',
    marginTop: 10,
  },
  bookTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
  },
  bookMeta: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontFamily: 'Courier',
    marginTop: 2,
  },
});
