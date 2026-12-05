import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { updateEvent } from '../database/db';
import { rebalanceDayByEnergy } from '../utils/geminiService';
import { formatRelativeEventDate } from '../utils/dateUtils';

const ENERGY_LEVELS = [
  { id: 'low', label: 'Low energy', color: '#5856D6' },
  { id: 'balanced', label: 'Balanced', color: '#007AFF' },
  { id: 'energized', label: 'Energized', color: '#34C759' },
];

/**
 * Apple-inspired Energy-Aware Day Rebalancer Modal ("Low Energy Mode").
 * Lets the user soften, postpone, or keep today's remaining plans based on their energy.
 */
export default function EnergyRebalanceModal({
  visible,
  todayEvents = [],
  todayKey,
  language = 'auto',
  onClose,
  onUpdated,
}) {
  const [energyLevel, setEnergyLevel] = useState('low');
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState(null);
  const [appliedIds, setAppliedIds] = useState({});

  const runRebalance = useCallback(
    async (level) => {
      setLoading(true);
      try {
        const res = await rebalanceDayByEnergy({
          events: todayEvents,
          energyLevel: level,
          todayKey,
          language,
        });
        setPlan(res);
      } catch (error) {
        console.error('Energy rebalance failed:', error);
      } finally {
        setLoading(false);
      }
    },
    [todayEvents, todayKey]
  );

  useEffect(() => {
    if (!visible) return;
    setEnergyLevel('low');
    setAppliedIds({});
    setPlan(null);
    runRebalance('low');
  }, [visible, runRebalance]);

  const handleSelectLevel = (levelId) => {
    if (levelId === energyLevel && plan) return;
    setEnergyLevel(levelId);
    setAppliedIds({});
    runRebalance(levelId);
  };

  const handleApplySuggestion = (suggestion) => {
    const target = todayEvents.find(
      (ev) => Number(ev.id) === Number(suggestion.eventId)
    );
    if (!target) return;

    try {
      if (suggestion.action === 'postpone' && suggestion.newDate) {
        updateEvent(target.id, {
          title: target.title,
          description: target.description || '',
          date: suggestion.newDate,
          time: target.time,
          reminder: target.reminder ? 1 : 0,
          notificationId: target.notificationId || null,
          isCompleted: target.isCompleted ? 1 : 0,
          notebookId: target.notebookId || null,
          repeat: target.repeat || 'none',
        });
      } else if (suggestion.action === 'lighten') {
        updateEvent(target.id, {
          title: suggestion.newTitle || `${target.title} (mini)`,
          description: suggestion.newDescription || target.description || '',
          date: target.date,
          time: target.time,
          reminder: target.reminder ? 1 : 0,
          notificationId: target.notificationId || null,
          isCompleted: target.isCompleted ? 1 : 0,
          notebookId: target.notebookId || null,
          repeat: target.repeat || 'none',
        });
      }

      setAppliedIds((prev) => ({ ...prev, [suggestion.eventId]: true }));
      if (onUpdated) onUpdated();
    } catch (error) {
      console.error('Failed to apply suggestion:', error);
    }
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
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.titleRow}>
              <Text style={styles.sparkle}>✦</Text>
              <Text style={styles.modalTitle}>Balance Today</Text>
            </View>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <Feather name="x" size={16} color="#8E8E93" />
            </TouchableOpacity>
          </View>

          <Text style={styles.subtitle}>
            How is your energy feeling right now?
          </Text>

          {/* Apple-style Segmented Energy Selector */}
          <View style={styles.segmentedBar}>
            {ENERGY_LEVELS.map((lvl) => {
              const active = energyLevel === lvl.id;
              return (
                <TouchableOpacity
                  key={lvl.id}
                  style={[
                    styles.segmentBtn,
                    active && styles.segmentBtnActive,
                  ]}
                  onPress={() => handleSelectLevel(lvl.id)}
                  activeOpacity={0.75}
                >
                  <View
                    style={[
                      styles.segmentDot,
                      { backgroundColor: active ? lvl.color : '#C7C7CC' },
                    ]}
                  />
                  <Text
                    style={[
                      styles.segmentText,
                      active && styles.segmentTextActive,
                    ]}
                  >
                    {lvl.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Results */}
          <ScrollView
            style={styles.resultsScroll}
            showsVerticalScrollIndicator={false}
          >
            {loading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="small" color="#007AFF" />
                <Text style={styles.loadingText}>
                  adjusting today's pace...
                </Text>
              </View>
            ) : plan ? (
              <>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryText}>{plan.summary}</Text>
                </View>

                {plan.suggestions && plan.suggestions.length > 0 && (
                  <View style={styles.listGroup}>
                    {plan.suggestions.map((item, idx) => {
                      const isApplied = Boolean(appliedIds[item.eventId]);
                      const isPostpone = item.action === 'postpone';
                      const isLighten = item.action === 'lighten';

                      return (
                        <View
                          key={`${item.eventId}-${idx}`}
                          style={[
                            styles.suggestionRow,
                            idx > 0 && styles.suggestionRowBorder,
                          ]}
                        >
                          <View style={styles.suggestionInfo}>
                            <Text style={styles.suggestionTitle}>
                              {item.title}
                            </Text>
                            {item.reason ? (
                              <Text style={styles.suggestionReason}>
                                {item.reason}
                              </Text>
                            ) : null}
                            {isLighten && item.newTitle ? (
                              <Text style={styles.suggestionPreview}>
                                → {item.newTitle}
                              </Text>
                            ) : null}
                          </View>

                          {item.action === 'keep' ? (
                            <View style={styles.keepPill}>
                              <Text style={styles.keepPillText}>Keep</Text>
                            </View>
                          ) : isApplied ? (
                            <View style={styles.appliedPill}>
                              <Feather name="check" size={12} color="#34C759" />
                              <Text style={styles.appliedPillText}>Done</Text>
                            </View>
                          ) : (
                            <TouchableOpacity
                              style={[
                                styles.applyBtn,
                                isLighten && styles.applyBtnLighten,
                              ]}
                              onPress={() => handleApplySuggestion(item)}
                              activeOpacity={0.75}
                            >
                              <Text
                                style={[
                                  styles.applyBtnText,
                                  isLighten && styles.applyBtnTextLighten,
                                ]}
                              >
                                {isPostpone
                                  ? `Move to ${formatRelativeEventDate(item.newDate)}`
                                  : 'Lighten'}
                              </Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      );
                    })}
                  </View>
                )}
              </>
            ) : null}
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  sheet: {
    width: '100%',
    maxHeight: '82%',
    backgroundColor: '#F2F2F7',
    borderRadius: 20,
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sparkle: {
    fontSize: 16,
    color: '#007AFF',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1C1C1E',
    fontFamily: 'System',
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E5E5EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: '#636366',
    fontFamily: 'System',
    marginBottom: 14,
  },
  segmentedBar: {
    flexDirection: 'row',
    backgroundColor: '#E5E5EA',
    borderRadius: 12,
    padding: 3,
    gap: 3,
    marginBottom: 14,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 9,
  },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 3,
    elevation: 1,
  },
  segmentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#636366',
    fontFamily: 'System',
  },
  segmentTextActive: {
    color: '#1C1C1E',
    fontWeight: '600',
  },
  resultsScroll: {
    maxHeight: 360,
  },
  loadingBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 28,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: '#8E8E93',
    fontFamily: 'System',
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  summaryText: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#1C1C1E',
    fontFamily: 'System',
  },
  listGroup: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    overflow: 'hidden',
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 13,
    gap: 10,
  },
  suggestionRowBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E5E5EA',
  },
  suggestionInfo: {
    flex: 1,
  },
  suggestionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1C1C1E',
    fontFamily: 'System',
  },
  suggestionReason: {
    fontSize: 12,
    color: '#636366',
    fontFamily: 'System',
    marginTop: 2,
    lineHeight: 17,
  },
  suggestionPreview: {
    fontSize: 12,
    color: '#5856D6',
    fontWeight: '500',
    fontFamily: 'System',
    marginTop: 3,
  },
  applyBtn: {
    backgroundColor: '#EAF3FF',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  applyBtnLighten: {
    backgroundColor: '#EFEFFD',
  },
  applyBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#007AFF',
    fontFamily: 'System',
  },
  applyBtnTextLighten: {
    color: '#5856D6',
  },
  keepPill: {
    backgroundColor: '#F2F2F7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  keepPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#8E8E93',
    fontFamily: 'System',
  },
  appliedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EAF8EE',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  appliedPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#34C759',
    fontFamily: 'System',
  },
});
