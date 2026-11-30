import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Colors } from '../../constants/colors';
import {
  getNotebookById,
  getEntriesByNotebook,
  updateNotebook,
  deleteNotebook,
  getAllNotebooks,
} from '../../database/db';
import NotebookFormModal from '../../components/NotebookFormModal';
import EmptyState from '../../components/EmptyState';
import { parsePhotoUris } from '../../utils/fileUtils';

function formatEntryDate(isoString) {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  } catch (_) { return ''; }
}

function formatEntryTime(isoString) {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch (_) { return ''; }
}

/**
 * Notebook Detail Screen
 * Shows all entries in a specific notebook with edit / delete.
 */
export default function NotebookDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [notebook, setNotebook] = useState(null);
  const [entries, setEntries] = useState([]);
  const [editModalVisible, setEditModalVisible] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [id])
  );

  const loadData = () => {
    if (!id) return;
    try {
      const nb = getNotebookById(id);
      setNotebook(nb);
      const ents = getEntriesByNotebook(id);
      setEntries(ents);
    } catch (err) {
      console.error('Failed to load notebook detail:', err);
    }
  };

  const handleEdit = () => setEditModalVisible(true);

  const handleSaveEdit = ({ name, coverColor }) => {
    try {
      updateNotebook(id, { name, coverColor });
      setEditModalVisible(false);
      loadData();
    } catch (err) {
      Alert.alert('Error', 'Could not update notebook.');
    }
  };

  const handleDelete = () => {
    try {
      const allNotebooks = getAllNotebooks();
      if (allNotebooks.length <= 1) {
        Alert.alert('Cannot Delete', 'You need at least one notebook.');
        return;
      }
      const fallback = allNotebooks.find((n) => String(n.id) !== String(id));
      const count = entries.length;
      const msg =
        count > 0
          ? `This notebook has ${count} ${count === 1 ? 'entry' : 'entries'}. They will be moved to "${fallback?.name || 'another notebook'}" before deletion.`
          : `Are you sure you want to delete "${notebook?.name}"?`;

      Alert.alert('Delete Notebook', msg, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteNotebook(id);
            router.back();
          },
        },
      ]);
    } catch (err) {
      Alert.alert('Error', 'Could not delete notebook.');
    }
  };

  if (!notebook) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.circleBtn} onPress={() => router.back()}>
            <Text style={styles.backArrow}>‹</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.circleBtn} onPress={() => router.back()}>
          <Text style={styles.backArrow}>‹</Text>
        </TouchableOpacity>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.circleBtn} onPress={handleEdit}>
            <Text style={styles.actionIcon}>✎</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.circleBtn} onPress={handleDelete}>
            <Text style={[styles.actionIcon, { color: '#C0392B' }]}>✕</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Notebook banner */}
      <View style={[styles.banner, { backgroundColor: notebook.coverColor }]}>
        <View style={styles.bannerSpine} />
        <Text style={styles.bannerTitle}>{notebook.name}</Text>
        <Text style={styles.bannerMeta}>
          {notebook.noteCount || 0}{' '}
          {(notebook.noteCount || 0) === 1 ? 'entry' : 'entries'}
        </Text>
      </View>

      {/* Entries list */}
      <ScrollView
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {entries.length === 0 ? (
          <EmptyState />
        ) : (
          entries.map((entry) => {
            const photos = parsePhotoUris(entry.photoUri);
            return (
              <TouchableOpacity
                key={entry.id}
                style={styles.entryCard}
                activeOpacity={0.8}
                onPress={() => router.push(`/entry/${entry.id}`)}
              >
                <View style={styles.entryMeta}>
                  <Text style={styles.entryDate}>
                    {formatEntryDate(entry.createdAt)}
                  </Text>
                  <Text style={styles.entryTime}>
                    {formatEntryTime(entry.createdAt)}
                  </Text>
                </View>
                {entry.title ? (
                  <Text style={styles.entryTitle} numberOfLines={1}>
                    {entry.title}
                  </Text>
                ) : null}
                <Text style={styles.entryContent} numberOfLines={2}>
                  {entry.content}
                </Text>
                {photos.length > 0 && (
                  <Image
                    source={{ uri: photos[0] }}
                    style={styles.entryThumb}
                    resizeMode="cover"
                  />
                )}
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Write button */}
      <TouchableOpacity
        style={styles.writeFab}
        activeOpacity={0.85}
        onPress={() =>
          router.push({
            pathname: '/entry/create',
            params: { notebookId: String(notebook.id) },
          })
        }
      >
        <Text style={styles.writeFabText}>+ write</Text>
      </TouchableOpacity>

      <NotebookFormModal
        visible={editModalVisible}
        initialNotebook={notebook}
        onClose={() => setEditModalVisible(false)}
        onSave={handleSaveEdit}
      />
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
    paddingVertical: 10,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FAF7F0',
    borderWidth: 1,
    borderColor: '#ECE7DF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  backArrow: {
    fontSize: 26,
    color: '#3E3834',
    lineHeight: 28,
  },
  actionIcon: {
    fontSize: 16,
    color: '#3E3834',
  },
  banner: {
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 20,
    paddingLeft: 28,
    marginBottom: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  bannerSpine: {
    position: 'absolute',
    left: 10,
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: 'rgba(0,0,0,0.08)',
  },
  bannerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#3E3834',
    fontFamily: 'Courier',
  },
  bannerMeta: {
    fontSize: 12,
    color: '#6B5F58',
    fontFamily: 'Courier',
    marginTop: 4,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  entryCard: {
    backgroundColor: '#FBF8F2',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#ECE7DF',
  },
  entryMeta: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 6,
  },
  entryDate: {
    fontSize: 11,
    color: '#8C8078',
    fontFamily: 'Courier',
  },
  entryTime: {
    fontSize: 11,
    color: '#8C8078',
    fontFamily: 'Courier',
  },
  entryTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3E3834',
    fontFamily: 'Courier',
    marginBottom: 4,
  },
  entryContent: {
    fontSize: 13,
    color: '#5C5248',
    lineHeight: 20,
    fontFamily: 'Courier',
  },
  entryThumb: {
    width: '100%',
    height: 120,
    borderRadius: 10,
    marginTop: 10,
  },
  writeFab: {
    position: 'absolute',
    bottom: 28,
    right: 24,
    backgroundColor: '#3E3834',
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 28,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
  },
  writeFabText: {
    color: '#FAF7F0',
    fontSize: 15,
    fontWeight: '700',
    fontFamily: 'Courier',
  },
});
