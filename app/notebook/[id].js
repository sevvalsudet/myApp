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
import { Feather } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import {
  getNotebookById,
  getEntriesByNotebook,
  getEventsByNotebook,
  updateNotebook,
  deleteNotebook,
  getAllNotebooks,
  toggleEventCompleted,
  deleteEvent,
} from '../../database/db';
import NotebookFormModal, { NotebookCoverPattern } from '../../components/NotebookFormModal';
import EventFormModal from '../../components/EventFormModal';
import EmptyState from '../../components/EmptyState';
import { parsePhotoUris } from '../../utils/fileUtils';
import { cancelEventReminder } from '../../utils/notificationUtils';
import { formatRelativeEventDate, getRepeatLabel } from '../../utils/dateUtils';

function formatEntryDate(isoString) {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  } catch (_) {
    return '';
  }
}

function formatEntryTime(isoString) {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch (_) {
    return '';
  }
}

/**
 * Notebook Detail Screen
 * Shows journal entries for Journal Notebooks, or events/tasks for Planner Notebooks.
 */
export default function NotebookDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [notebook, setNotebook] = useState(null);
  const [entries, setEntries] = useState([]);
  const [events, setEvents] = useState([]);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [eventModalVisible, setEventModalVisible] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);

  const loadData = useCallback(() => {
    if (!id) return;
    try {
      const nb = getNotebookById(id);
      setNotebook(nb);
      if (nb?.type === 'planner') {
        setEvents(getEventsByNotebook(id));
        setEntries([]);
      } else {
        setEntries(getEntriesByNotebook(id));
        setEvents([]);
      }
    } catch (err) {
      console.error('Failed to load notebook detail:', err);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleEdit = () => setEditModalVisible(true);

  const handleSaveEdit = ({ name, coverColor, type, coverDesign }) => {
    try {
      updateNotebook(id, { name, coverColor, type, coverDesign });
      setEditModalVisible(false);
      loadData();
    } catch (err) {
      Alert.alert('Error', 'Could not update notebook.');
    }
  };

  const handleDelete = () => {
    try {
      const nbType = notebook?.type || 'journal';
      const allNotebooks = getAllNotebooks(nbType);
      if (nbType === 'journal' && allNotebooks.length <= 1) {
        Alert.alert(
          'Cannot Delete',
          'You need at least one journal notebook to keep your entries organized.'
        );
        return;
      }
      const fallback = allNotebooks.find((n) => String(n.id) !== String(id));
      const count = nbType === 'planner' ? events.length : entries.length;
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
          ? `This notebook has ${count} ${itemNoun}. They will be moved to "${fallback.name}" before deletion.`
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

  const handleToggleEvent = (eventId) => {
    try {
      toggleEventCompleted(eventId);
      loadData();
    } catch (err) {
      console.error('Failed to toggle event:', err);
    }
  };

  const handleDeleteEvent = (ev) => {
    Alert.alert('Delete Event', `Delete "${ev.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (ev.notificationId) {
            await cancelEventReminder(ev.notificationId);
          }
          deleteEvent(ev.id);
          loadData();
        },
      },
    ]);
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

  const isPlanner = notebook.type === 'planner';
  const count = notebook.noteCount || 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.circleBtn} onPress={() => router.back()}>
          <Text style={styles.backArrow}>‹</Text>
        </TouchableOpacity>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.circleBtn} onPress={handleEdit}>
            <Feather name="edit-2" size={15} color="#3E3834" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.circleBtn} onPress={handleDelete}>
            <Text style={[styles.actionIcon, { color: '#C0392B' }]}>✕</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Notebook Banner */}
      <View style={[styles.banner, { backgroundColor: notebook.coverColor }]}>
        <NotebookCoverPattern design={notebook.coverDesign} />
        <View style={styles.bannerSpine} />
        <Text style={styles.bannerType}>
          {isPlanner ? 'planner notebook' : 'journal notebook'}
        </Text>
        <Text style={styles.bannerTitle}>{notebook.name}</Text>
        <Text style={styles.bannerMeta}>
          {count}{' '}
          {isPlanner
            ? count === 1
              ? 'event'
              : 'events'
            : count === 1
            ? 'entry'
            : 'entries'}
        </Text>
      </View>

      {/* Content List */}
      <ScrollView
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {isPlanner ? (
          events.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyBoxText}>
                no events in this planner yet
              </Text>
            </View>
          ) : (
            events.map((ev) => {
              const isDone = Boolean(ev.isCompleted);
              return (
                <View
                  key={ev.id}
                  style={[styles.eventCard, isDone && styles.eventCardDone]}
                >
                  <TouchableOpacity
                    style={[styles.checkbox, isDone && styles.checkboxChecked]}
                    onPress={() => handleToggleEvent(ev.id)}
                  >
                    {isDone && <Text style={styles.checkboxTick}>✓</Text>}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.eventBody}
                    onPress={() => {
                      setEditingEvent(ev);
                      setEventModalVisible(true);
                    }}
                  >
                    <View style={styles.eventMetaRow}>
                      <Text style={styles.eventMeta}>
                        {formatRelativeEventDate(ev.date)} · {ev.time}
                      </Text>
                      {ev.repeat && ev.repeat !== 'none' && (
                        <>
                          <Feather name="repeat" size={10} color={Colors.textMuted} />
                          <Text style={styles.eventMetaMuted}>
                            {getRepeatLabel(ev.repeat).toLowerCase()}
                          </Text>
                        </>
                      )}
                      {Boolean(ev.reminder) && (
                        <Feather name="bell" size={10} color={Colors.textMuted} />
                      )}
                    </View>
                    <Text
                      style={[
                        styles.eventTitle,
                        isDone && styles.eventTitleDone,
                      ]}
                    >
                      {ev.title}
                    </Text>
                    {ev.description ? (
                      <Text style={styles.eventDesc} numberOfLines={2}>
                        {ev.description}
                      </Text>
                    ) : null}
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => handleDeleteEvent(ev)}
                    style={{ padding: 4 }}
                  >
                    <Text style={{ color: Colors.danger, fontWeight: '700' }}>
                      ✕
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })
          )
        ) : entries.length === 0 ? (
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

      {/* Primary Action FAB */}
      <TouchableOpacity
        style={styles.writeFab}
        activeOpacity={0.85}
        onPress={() => {
          if (isPlanner) {
            setEditingEvent(null);
            setEventModalVisible(true);
          } else {
            router.push({
              pathname: '/entry/create',
              params: { notebookId: String(notebook.id) },
            });
          }
        }}
      >
        <Text style={styles.writeFabText}>
          {isPlanner ? '+ add event' : '+ write'}
        </Text>
      </TouchableOpacity>

      <NotebookFormModal
        visible={editModalVisible}
        initialNotebook={notebook}
        onClose={() => setEditModalVisible(false)}
        onSave={handleSaveEdit}
      />

      <EventFormModal
        visible={eventModalVisible}
        initialEvent={editingEvent}
        defaultNotebookId={String(notebook.id)}
        onClose={() => {
          setEventModalVisible(false);
          setEditingEvent(null);
        }}
        onSaved={loadData}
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
  bannerType: {
    fontSize: 10,
    color: '#6B5F58',
    fontFamily: 'System',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  bannerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#3E3834',
    fontFamily: 'System',
  },
  bannerMeta: {
    fontSize: 12,
    color: '#6B5F58',
    fontFamily: 'System',
    marginTop: 4,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  emptyBox: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyBoxText: {
    fontSize: 13,
    color: Colors.textMuted,
    fontFamily: 'System',
  },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  eventCardDone: {
    opacity: 0.65,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: Colors.primaryDark,
    borderColor: Colors.primaryDark,
  },
  checkboxTick: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  eventBody: {
    flex: 1,
  },
  eventMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 3,
  },
  eventMeta: {
    fontSize: 11,
    color: Colors.primary,
    fontFamily: 'System',
    fontWeight: '700',
  },
  eventMetaMuted: {
    fontSize: 11,
    color: Colors.textMuted,
    fontFamily: 'System',
  },
  eventTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'System',
  },
  eventTitleDone: {
    textDecorationLine: 'line-through',
    color: Colors.textMuted,
  },
  eventDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontFamily: 'System',
    marginTop: 3,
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
    fontFamily: 'System',
  },
  entryTime: {
    fontSize: 11,
    color: '#8C8078',
    fontFamily: 'System',
  },
  entryTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3E3834',
    fontFamily: 'System',
    marginBottom: 4,
  },
  entryContent: {
    fontSize: 13,
    color: '#5C5248',
    lineHeight: 20,
    fontFamily: 'System',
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
    fontFamily: 'System',
  },
});
