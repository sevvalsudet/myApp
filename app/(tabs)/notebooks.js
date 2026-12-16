import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import {
  getAllNotebooks,
  createNotebook,
  updateNotebook,
  deleteNotebook,
} from '../../database/db';
import NotebookFormModal from '../../components/NotebookFormModal';
import RealisticNotebookCover from '../../components/RealisticNotebookCover';
import BottomFadeOverlay from '../../components/BottomFadeOverlay';

const BOOK_WIDTH = 132;
const BOOK_HEIGHT = 176;

/**
 * 4. Notebooks Screen
 * Wooden bookshelf layout inspired by the reference design:
 * realistic Journal (kraft/bound) & Planner (spiral/elastic/tabbed) covers resting on shelves,
 * with clean labels and "X notes ···" directly beneath each shelf.
 */
export default function NotebooksScreen() {
  const router = useRouter();
  const { filter: paramFilter } = useLocalSearchParams();
  const [notebooks, setNotebooks] = useState([]);
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'journal' | 'planner'
  const [modalVisible, setModalVisible] = useState(false);
  const [editingNotebook, setEditingNotebook] = useState(null);

  useEffect(() => {
    if (paramFilter === 'journal' || paramFilter === 'planner' || paramFilter === 'all') {
      setTypeFilter(paramFilter);
    }
  }, [paramFilter]);

  // Open selected notebook directly inside Journal or Planner tab (no extra screen)
  const handleOpenNotebook = (notebook) => {
    if (notebook.type === 'planner') {
      router.push({
        pathname: '/(tabs)/planner',
        params: { notebookId: String(notebook.id) },
      });
    } else {
      router.push({
        pathname: '/(tabs)/journal',
        params: { notebookId: String(notebook.id) },
      });
    }
  };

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

  const handleSaveNotebook = ({ name, coverColor, type, coverDesign }) => {
    try {
      if (editingNotebook) {
        updateNotebook(editingNotebook.id, {
          name,
          coverColor,
          type,
          coverDesign,
        });
      } else {
        createNotebook({ name, coverColor, type, coverDesign });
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
    const nbType = notebook.type || 'journal';
    const sameTypeOthers = notebooks.filter(
      (n) => n.id !== notebook.id && (n.type || 'journal') === nbType
    );

    if (nbType === 'journal' && sameTypeOthers.length === 0) {
      Alert.alert(
        'Cannot Delete',
        'You need at least one journal notebook to keep your entries organized.'
      );
      return;
    }

    const fallback = sameTypeOthers[0];
    const count = notebook.noteCount || 0;
    const itemNoun =
      nbType === 'planner'
        ? count === 1
          ? 'event'
          : 'events'
        : count === 1
        ? 'entry'
        : 'entries';
    const msg =
      count > 0 && fallback
        ? `This notebook has ${count} ${itemNoun}. Deleting "${notebook.name}" will move them to "${fallback.name}".`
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
        onPress: () => handleOpenNotebook(notebook),
      },
      {
        text: 'Edit Notebook',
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

  const filteredNotebooks = notebooks.filter((nb) => {
    if (typeFilter === 'all') return true;
    return (nb.type || 'journal') === typeFilter;
  });

  // Group into shelves of 2 items (with the translucent "new notebook" slot at the end)
  const shelfItems = [...filteredNotebooks, { isNew: true }];
  const shelves = [];
  for (let i = 0; i < shelfItems.length; i += 2) {
    shelves.push(shelfItems.slice(i, i + 2));
  }

  const renderBookTop = (item) => {
    if (item.isNew) {
      return (
        <TouchableOpacity
          key="new-book-cover"
          style={styles.bookSlot}
          activeOpacity={0.7}
          onPress={handleOpenCreate}
        >
          <View style={styles.newBookGhost}>
            <Feather name="plus" size={26} color="#8C8078" />
          </View>
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity
        key={`cover-${item.id}`}
        style={styles.bookSlot}
        activeOpacity={0.85}
        onPress={() => handleOpenNotebook(item)}
        onLongPress={() => handleNotebookOptions(item)}
      >
        <RealisticNotebookCover
          type={item.type || 'journal'}
          coverColor={item.coverColor}
          coverDesign={item.coverDesign}
          width={BOOK_WIDTH}
          height={BOOK_HEIGHT}
        />
      </TouchableOpacity>
    );
  };

  const renderBookLabel = (item) => {
    if (item.isNew) {
      return (
        <TouchableOpacity
          key="new-book-label"
          style={styles.labelSlot}
          activeOpacity={0.7}
          onPress={handleOpenCreate}
        >
          <Text style={styles.bookTitle}>new notebook</Text>
        </TouchableOpacity>
      );
    }

    const noteCount = item.noteCount || 0;
    const isPlanner = item.type === 'planner';
    const countLabel =
      noteCount === 0
        ? isPlanner
          ? 'no events'
          : 'no notes'
        : `${noteCount} ${
            isPlanner
              ? noteCount === 1
                ? 'event'
                : 'events'
              : noteCount === 1
              ? 'note'
              : 'notes'
          }`;

    return (
      <View key={`label-${item.id}`} style={styles.labelSlot}>
        <TouchableOpacity
          onPress={() => handleOpenNotebook(item)}
          activeOpacity={0.7}
        >
          <Text style={styles.bookTitle} numberOfLines={2}>
            {item.name}
          </Text>
        </TouchableOpacity>

        <View style={styles.metaRow}>
          <Text style={styles.bookMeta}>{countLabel}</Text>
          <TouchableOpacity
            style={styles.moreDotsBtn}
            onPress={() => handleNotebookOptions(item)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="more-horizontal" size={14} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Minimal Header (no top-right + new button) */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>notebooks</Text>
        </View>

        {/* Type Filter Strip */}
        <View style={styles.filterRow}>
          {[
            { id: 'all', label: 'all notebooks' },
            { id: 'journal', label: 'journals' },
            { id: 'planner', label: 'planners' },
          ].map((tab) => {
            const active = typeFilter === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => setTypeFilter(tab.id)}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    active && styles.filterPillTextActive,
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Wooden Bookshelves */}
        {shelves.map((shelf, index) => (
          <View key={`shelf-${index}`} style={styles.shelfSection}>
            {/* Books resting directly on top of the shelf */}
            <View style={styles.booksRow}>
              {shelf.map(renderBookTop)}
              {shelf.length === 1 && <View style={styles.bookSlot} />}
            </View>

            {/* 3-Layer Realistic Wooden Shelf */}
            <View style={styles.woodenShelf}>
              <View style={styles.shelfTopPlane} />
              <View style={styles.shelfFrontFace} />
              <View style={styles.shelfBottomShadow} />
            </View>

            {/* Labels underneath the shelf */}
            <View style={styles.labelsRow}>
              {shelf.map(renderBookLabel)}
              {shelf.length === 1 && <View style={styles.labelSlot} />}
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Subtle Bottom Fade into Tab Bar */}
      <BottomFadeOverlay height={12} />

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
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 48,
  },
  header: {
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'System',
    letterSpacing: -0.4,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 28,
    paddingHorizontal: 4,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  filterPillActive: {
    backgroundColor: Colors.primaryDark,
    borderColor: Colors.primaryDark,
  },
  filterPillText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontFamily: 'System',
    fontWeight: '500',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  shelfSection: {
    marginBottom: 34,
  },
  booksRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    paddingHorizontal: 10,
    zIndex: 2,
    marginBottom: -2,
  },
  bookSlot: {
    width: BOOK_WIDTH,
    alignItems: 'center',
  },
  newBookGhost: {
    width: BOOK_WIDTH,
    height: BOOK_HEIGHT,
    borderTopLeftRadius: 3,
    borderBottomLeftRadius: 3,
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    backgroundColor: 'rgba(155, 145, 134, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  woodenShelf: {
    width: '100%',
    borderRadius: 3,
    overflow: 'hidden',
    shadowColor: '#3A2614',
    shadowOpacity: 0.24,
    shadowOffset: { width: 0, height: 5 },
    shadowRadius: 7,
    elevation: 5,
  },
  shelfTopPlane: {
    height: 6,
    backgroundColor: '#CCA982',
  },
  shelfFrontFace: {
    height: 8,
    backgroundColor: '#A67C52',
  },
  shelfBottomShadow: {
    height: 3,
    backgroundColor: '#765434',
  },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 10,
    marginTop: 12,
  },
  labelSlot: {
    width: BOOK_WIDTH + 16,
    alignItems: 'center',
  },
  bookTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    fontFamily: 'System',
    textAlign: 'center',
    lineHeight: 19,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 3,
  },
  bookMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontFamily: 'System',
  },
  moreDotsBtn: {
    paddingHorizontal: 2,
    paddingVertical: 1,
  },
});
