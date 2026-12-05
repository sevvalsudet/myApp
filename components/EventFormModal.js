import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Modal,
  Switch,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors } from '../constants/colors';
import { createEvent, updateEvent, getAllNotebooks, getAppSettings } from '../database/db';
import { parseNaturalLanguageEvent } from '../utils/geminiService';
import {
  MONTH_NAMES,
  WEEKDAY_LABELS,
  REPEAT_OPTIONS,
  toLocalDateKey,
  shiftMonth,
  getMonthCalendarCells,
  formatRelativeEventDate,
} from '../utils/dateUtils';
import {
  scheduleEventReminder,
  cancelEventReminder,
  requestNotificationPermission,
} from '../utils/notificationUtils';

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

/**
 * Reusable modal for creating or editing a Planner Event.
 * Includes an inline mini monthly calendar picker and a scrollable hour/minute picker.
 */
export default function EventFormModal({
  visible,
  initialEvent = null,
  defaultDate = null,
  defaultNotebookId = null,
  onClose,
  onSaved,
}) {
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toLocalDateKey(today), [today]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(todayKey);
  const [time, setTime] = useState('09:00');
  const [repeat, setRepeat] = useState('none');
  const [reminder, setReminder] = useState(false);
  const [plannerNotebooks, setPlannerNotebooks] = useState([]);
  const [selectedNotebookId, setSelectedNotebookId] = useState(null);
  const [saving, setSaving] = useState(false);

  // Natural-language AI quick fill state
  const [aiEnabled, setAiEnabled] = useState(true);
  const [quickText, setQuickText] = useState('');
  const [parsingQuick, setParsingQuick] = useState(false);
  const [quickFilledHint, setQuickFilledHint] = useState('');

  // Picker toggles
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [pickerYear, setPickerYear] = useState(today.getFullYear());
  const [pickerMonth, setPickerMonth] = useState(today.getMonth());

  const [showTimePicker, setShowTimePicker] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const loadedPlanners = getAllNotebooks('planner');
    setPlannerNotebooks(loadedPlanners);
    setShowDatePicker(false);
    setShowTimePicker(false);
    setAiEnabled(getAppSettings().aiEnabled);
    setQuickText('');
    setQuickFilledHint('');

    const targetDateStr = initialEvent?.date || defaultDate || todayKey;
    const [y, m] = targetDateStr.split('-').map(Number);
    if (y && m) {
      setPickerYear(y);
      setPickerMonth(m - 1);
    }

    if (initialEvent) {
      setTitle(initialEvent.title || '');
      setDescription(initialEvent.description || '');
      setDate(initialEvent.date || todayKey);
      setTime(initialEvent.time || '09:00');
      setRepeat(initialEvent.repeat || 'none');
      setReminder(Boolean(initialEvent.reminder));
      setSelectedNotebookId(
        initialEvent.notebookId
          ? String(initialEvent.notebookId)
          : loadedPlanners[0]
          ? String(loadedPlanners[0].id)
          : null
      );
    } else {
      setTitle('');
      setDescription('');
      setDate(defaultDate || todayKey);
      setTime('09:00');
      setRepeat('none');
      setReminder(false);
      setSelectedNotebookId(
        defaultNotebookId
          ? String(defaultNotebookId)
          : loadedPlanners[0]
          ? String(loadedPlanners[0].id)
          : null
      );
    }
  }, [visible, initialEvent, defaultDate, defaultNotebookId, todayKey]);

  const miniCells = useMemo(
    () => getMonthCalendarCells(pickerYear, pickerMonth, today),
    [pickerYear, pickerMonth, today]
  );

  const [selectedHour, selectedMinute] = useMemo(() => {
    const parts = (time || '09:00').split(':');
    return [parts[0] || '09', parts[1] || '00'];
  }, [time]);

  const formattedDateDisplay = useMemo(() => {
    if (!date) return 'Select date';
    const [y, m, d] = date.split('-').map(Number);
    if (!y || !m || !d) return date;
    const rel = formatRelativeEventDate(date);
    const full = new Date(y, m - 1, d).toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
    if (['Today', 'Tomorrow', 'In 2 days', 'Yesterday'].includes(rel)) {
      return `${rel} · ${full}`;
    }
    return new Date(y, m - 1, d).toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }, [date]);

  const handleToggleReminder = async (nextVal) => {
    if (nextVal) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        Alert.alert(
          'Notification Permission',
          'Please enable notifications in your device settings to receive event reminders.'
        );
      }
    }
    setReminder(nextVal);
  };

  const handleQuickFill = async () => {
    const trimmed = quickText.trim();
    if (!trimmed || parsingQuick) return;
    setParsingQuick(true);
    setQuickFilledHint('');
    try {
      const parsed = await parseNaturalLanguageEvent(trimmed, new Date());
      if (parsed) {
        setTitle(parsed.title || '');
        if (parsed.description) setDescription(parsed.description);
        if (parsed.date) {
          setDate(parsed.date);
          const [y, m] = parsed.date.split('-').map(Number);
          if (y && m) {
            setPickerYear(y);
            setPickerMonth(m - 1);
          }
        }
        if (parsed.time) setTime(parsed.time);
        if (parsed.repeat) setRepeat(parsed.repeat);
        // Automatically enable reminder notification as requested
        if (parsed.reminder !== false) {
          await requestNotificationPermission();
          setReminder(true);
        } else {
          setReminder(false);
        }
        setQuickText('');
        setQuickFilledHint('filled automatically · reminder on');
      }
    } catch (error) {
      console.error('Quick fill failed:', error);
    } finally {
      setParsingQuick(false);
    }
  };

  const handleSave = async () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      Alert.alert('Missing Title', 'Please enter a title for this event.');
      return;
    }

    setSaving(true);
    try {
      if (initialEvent?.notificationId) {
        await cancelEventReminder(initialEvent.notificationId);
      }

      let newNotificationId = null;
      if (reminder) {
        newNotificationId = await scheduleEventReminder({
          title: trimmedTitle,
          description: description.trim(),
          date,
          time,
        });
      }

      const payload = {
        title: trimmedTitle,
        description: description.trim(),
        date,
        time,
        repeat,
        reminder: reminder ? 1 : 0,
        notificationId: newNotificationId,
        isCompleted: initialEvent ? initialEvent.isCompleted : 0,
        notebookId: selectedNotebookId,
      };

      if (initialEvent) {
        updateEvent(initialEvent.id, payload);
      } else {
        createEvent(payload);
      }

      if (onSaved) onSaved();
      onClose();
    } catch (error) {
      console.error('Failed to save event:', error);
      Alert.alert('Error', 'Could not save event. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity
          style={styles.backdropTouch}
          activeOpacity={1}
          onPress={onClose}
        >
          <TouchableOpacity
            style={styles.sheet}
            activeOpacity={1}
            onPress={() => {}}
          >
            {/* Sticky Modal Header: X (cancel) on left, Title center, ✓ (save) on right */}
            <View style={styles.modalHeaderBar}>
              <TouchableOpacity
                style={styles.headerCancelBtn}
                onPress={onClose}
                disabled={saving}
                activeOpacity={0.7}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Feather name="x" size={17} color="#6E6E73" />
              </TouchableOpacity>

              <Text style={styles.modalTitle}>
                {initialEvent ? 'Edit Event' : 'New Event'}
              </Text>

              <TouchableOpacity
                style={[
                  styles.headerSaveBtn,
                  saving && styles.saveBtnDisabled,
                ]}
                onPress={handleSave}
                disabled={saving}
                activeOpacity={0.8}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                {saving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Feather name="check" size={17} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 6 }}
            >

              {/* Natural-Language AI Quick Fill (Apple Blue Calm Styling) */}
              {!initialEvent && aiEnabled && (
                <View style={styles.quickFillWrap}>
                  <View style={styles.quickFillBar}>
                    <Text style={styles.quickFillSparkle}>✦</Text>
                    <TextInput
                      style={styles.quickFillInput}
                      placeholder="Tomorrow 15:00 dentist, or every weekday 08:30..."
                      placeholderTextColor="#8E8E93"
                      value={quickText}
                      onChangeText={setQuickText}
                      returnKeyType="done"
                      onSubmitEditing={handleQuickFill}
                      editable={!parsingQuick}
                    />
                    <TouchableOpacity
                      style={[
                        styles.quickFillBtn,
                        (!quickText.trim() || parsingQuick) &&
                          styles.quickFillBtnDisabled,
                      ]}
                      onPress={handleQuickFill}
                      disabled={!quickText.trim() || parsingQuick}
                      activeOpacity={0.75}
                    >
                      {parsingQuick ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Text style={styles.quickFillBtnText}>fill</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                  {quickFilledHint ? (
                    <Text style={styles.quickFilledHint}>
                      ✦ {quickFilledHint}
                    </Text>
                  ) : null}
                </View>
              )}

              {/* Title */}
              <Text style={styles.fieldLabel}>title *</Text>
              <TextInput
                style={styles.input}
                placeholder="event title..."
                placeholderTextColor={Colors.textMuted}
                value={title}
                onChangeText={setTitle}
                maxLength={60}
              />

              {/* Description (optional) */}
              <Text style={styles.fieldLabel}>description (optional)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="notes or details..."
                placeholderTextColor={Colors.textMuted}
                value={description}
                onChangeText={setDescription}
                multiline
                maxLength={200}
              />

              {/* Date Picker Button + Mini Calendar */}
              <Text style={styles.fieldLabel}>date</Text>
              <TouchableOpacity
                style={styles.selectorButton}
                onPress={() => {
                  setShowDatePicker((prev) => !prev);
                  setShowTimePicker(false);
                }}
                activeOpacity={0.75}
              >
                <Text style={styles.selectorButtonText}>
                  {formattedDateDisplay}
                </Text>
                <Text style={styles.selectorChevron}>
                  {showDatePicker ? '⌃' : '⌄'}
                </Text>
              </TouchableOpacity>

              {showDatePicker && (
                <View style={styles.miniCalContainer}>
                  <View style={styles.miniCalHeader}>
                    <TouchableOpacity
                      style={styles.miniNavBtn}
                      onPress={() => {
                        const next = shiftMonth(pickerYear, pickerMonth, -1);
                        setPickerYear(next.year);
                        setPickerMonth(next.monthIndex);
                      }}
                    >
                      <Text style={styles.miniNavArrow}>‹</Text>
                    </TouchableOpacity>
                    <Text style={styles.miniCalTitle}>
                      {MONTH_NAMES[pickerMonth]} {pickerYear}
                    </Text>
                    <TouchableOpacity
                      style={styles.miniNavBtn}
                      onPress={() => {
                        const next = shiftMonth(pickerYear, pickerMonth, 1);
                        setPickerYear(next.year);
                        setPickerMonth(next.monthIndex);
                      }}
                    >
                      <Text style={styles.miniNavArrow}>›</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.miniWeekRow}>
                    {WEEKDAY_LABELS.map((w) => (
                      <Text key={w} style={styles.miniWeekLabel}>
                        {w.slice(0, 2)}
                      </Text>
                    ))}
                  </View>

                  <View style={styles.miniGrid}>
                    {miniCells.map((cell) => {
                      if (cell.type === 'empty') {
                        return <View key={cell.key} style={styles.miniCell} />;
                      }
                      const isSel = date === cell.dateKey;
                      return (
                        <TouchableOpacity
                          key={cell.key}
                          style={[
                            styles.miniCell,
                            cell.isToday && !isSel && styles.miniCellToday,
                            isSel && styles.miniCellSelected,
                          ]}
                          onPress={() => {
                            setDate(cell.dateKey);
                            setShowDatePicker(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.miniCellText,
                              isSel && styles.miniCellTextSelected,
                            ]}
                          >
                            {cell.day}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* Time Picker Button + Scrollable Hour/Minute Wheel */}
              <Text style={styles.fieldLabel}>time</Text>
              <TouchableOpacity
                style={styles.selectorButton}
                onPress={() => {
                  setShowTimePicker((prev) => !prev);
                  setShowDatePicker(false);
                }}
                activeOpacity={0.75}
              >
                <Text style={styles.selectorButtonText}>{time}</Text>
                <Text style={styles.selectorChevron}>
                  {showTimePicker ? '⌃' : '⌄'}
                </Text>
              </TouchableOpacity>

              {showTimePicker && (
                <View style={styles.timePickerContainer}>
                  <View style={styles.timeColumnWrapper}>
                    <Text style={styles.timeColLabel}>hour</Text>
                    <ScrollView
                      style={styles.timeScrollCol}
                      nestedScrollEnabled
                      showsVerticalScrollIndicator={false}
                    >
                      {HOURS.map((hr) => {
                        const isSel = selectedHour === hr;
                        return (
                          <TouchableOpacity
                            key={hr}
                            style={[
                              styles.timeOption,
                              isSel && styles.timeOptionSelected,
                            ]}
                            onPress={() => setTime(`${hr}:${selectedMinute}`)}
                          >
                            <Text
                              style={[
                                styles.timeOptionText,
                                isSel && styles.timeOptionTextSelected,
                              ]}
                            >
                              {hr}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>

                  <Text style={styles.timeColon}>:</Text>

                  <View style={styles.timeColumnWrapper}>
                    <Text style={styles.timeColLabel}>minute</Text>
                    <ScrollView
                      style={styles.timeScrollCol}
                      nestedScrollEnabled
                      showsVerticalScrollIndicator={false}
                    >
                      {MINUTES.map((mn) => {
                        const isSel = selectedMinute === mn;
                        return (
                          <TouchableOpacity
                            key={mn}
                            style={[
                              styles.timeOption,
                              isSel && styles.timeOptionSelected,
                            ]}
                            onPress={() => setTime(`${selectedHour}:${mn}`)}
                          >
                            <Text
                              style={[
                                styles.timeOptionText,
                                isSel && styles.timeOptionTextSelected,
                              ]}
                            >
                              {mn}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                </View>
              )}

              {/* Repeat (Yinele) Selection */}
              <Text style={styles.fieldLabel}>repeat</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.notebookRow}
              >
                {REPEAT_OPTIONS.map((opt) => {
                  const isSel = repeat === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      style={[
                        styles.notebookChip,
                        isSel && styles.notebookChipSelected,
                      ]}
                      onPress={() => setRepeat(opt.id)}
                      activeOpacity={0.75}
                    >
                      <Text
                        style={[
                          styles.notebookChipText,
                          isSel && styles.notebookChipTextSelected,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Planner Notebook Selection */}
              {plannerNotebooks.length > 0 && (
                <>
                  <Text style={styles.fieldLabel}>planner notebook</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.notebookRow}
                  >
                    {plannerNotebooks.map((nb) => {
                      const isSel = String(selectedNotebookId) === String(nb.id);
                      return (
                        <TouchableOpacity
                          key={nb.id}
                          style={[
                            styles.notebookChip,
                            isSel && styles.notebookChipSelected,
                          ]}
                          onPress={() => setSelectedNotebookId(String(nb.id))}
                        >
                          <View
                            style={[
                              styles.notebookDot,
                              {
                                backgroundColor:
                                  nb.coverColor || Colors.accentPill,
                              },
                            ]}
                          />
                          <Text
                            style={[
                              styles.notebookChipText,
                              isSel && styles.notebookChipTextSelected,
                            ]}
                          >
                            {nb.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </>
              )}

              {/* Reminder Toggle */}
              <View style={styles.reminderRow}>
                <View>
                  <Text style={styles.reminderTitle}>reminder notification</Text>
                  <Text style={styles.reminderSub}>
                    notify at scheduled date & time
                  </Text>
                </View>
                <Switch
                  value={reminder}
                  onValueChange={handleToggleReminder}
                  trackColor={{ false: '#E5E5EA', true: '#34C759' }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  backdropTouch: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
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
  modalHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerCancelBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSaveBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#1C1C1E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1C1C1E',
    fontFamily: 'System',
    textAlign: 'center',
  },
  quickFillWrap: {
    marginBottom: 6,
  },
  quickFillBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D6E6FF',
    borderRadius: 12,
    paddingLeft: 11,
    paddingRight: 5,
    paddingVertical: 5,
    gap: 7,
  },
  quickFillSparkle: {
    fontSize: 14,
    color: '#007AFF',
  },
  quickFillInput: {
    flex: 1,
    fontSize: 13,
    color: Colors.text,
    fontFamily: 'System',
    paddingVertical: 4,
  },
  quickFillBtn: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickFillBtnDisabled: {
    opacity: 0.45,
  },
  quickFillBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
    fontFamily: 'System',
  },
  quickFilledHint: {
    fontSize: 11,
    color: '#007AFF',
    fontFamily: 'System',
    marginTop: 5,
    marginLeft: 4,
  },
  fieldLabel: {
    fontSize: 11,
    color: '#6E6E73',
    fontFamily: 'System',
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: '#1C1C1E',
    fontFamily: 'System',
  },
  textArea: {
    minHeight: 60,
    textAlignVertical: 'top',
  },
  selectorButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  selectorButtonText: {
    fontSize: 14,
    color: '#1C1C1E',
    fontFamily: 'System',
    fontWeight: '600',
  },
  selectorChevron: {
    fontSize: 16,
    color: '#8E8E93',
  },
  miniCalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  miniCalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  miniNavBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F6F4F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniNavArrow: {
    fontSize: 18,
    color: '#1C1C1E',
    lineHeight: 20,
  },
  miniCalTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1C1C1E',
    fontFamily: 'System',
  },
  miniWeekRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  miniWeekLabel: {
    width: '14.2857%',
    textAlign: 'center',
    fontSize: 10,
    color: '#8E8E93',
    fontFamily: 'System',
  },
  miniGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  miniCell: {
    width: '14.2857%',
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  miniCellToday: {
    backgroundColor: '#EAE6DF',
  },
  miniCellSelected: {
    backgroundColor: '#1C1C1E',
  },
  miniCellText: {
    fontSize: 12,
    color: '#1C1C1E',
    fontFamily: 'System',
  },
  miniCellTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  timePickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    gap: 12,
  },
  timeColumnWrapper: {
    flex: 1,
    alignItems: 'center',
  },
  timeColLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    fontFamily: 'System',
    marginBottom: 6,
  },
  timeScrollCol: {
    height: 140,
    width: '100%',
  },
  timeOption: {
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 10,
    marginVertical: 2,
  },
  timeOptionSelected: {
    backgroundColor: '#1C1C1E',
  },
  timeOptionText: {
    fontSize: 15,
    color: '#6E6E73',
    fontFamily: 'System',
  },
  timeOptionTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  timeColon: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1C1C1E',
    marginTop: 14,
  },
  notebookRow: {
    marginTop: 2,
    marginBottom: 4,
  },
  notebookChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E5EA',
    marginRight: 8,
  },
  notebookChipSelected: {
    borderColor: '#1C1C1E',
    backgroundColor: '#1C1C1E',
  },
  notebookDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  notebookChipText: {
    fontSize: 12,
    fontFamily: 'System',
    color: '#6E6E73',
  },
  notebookChipTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  reminderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  reminderTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1C1C1E',
    fontFamily: 'System',
  },
  reminderSub: {
    fontSize: 11,
    color: '#8E8E93',
    fontFamily: 'System',
    marginTop: 2,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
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
    opacity: 0.6,
  },
  saveText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: 'System',
  },
});
