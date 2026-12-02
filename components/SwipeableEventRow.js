import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  PanResponder,
  TouchableOpacity,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors } from '../constants/colors';

const ACTION_WIDTH = 68;
const FULL_SWIPE_THRESHOLD = 135;

/**
 * Compact iOS Reminders-style swipe-to-delete wrapper.
 * Height is strictly determined by children — never expands on swipe.
 * Only reveals a compact action pill on the swiped side.
 */
export default function SwipeableEventRow({
  children,
  onDelete,
  borderRadius = 10,
  marginBottom = 8,
}) {
  const translateX = useRef(new Animated.Value(0)).current;
  const openSide = useRef(0); // 0 = closed, -1 = swiped left (right pill visible), 1 = swiped right (left pill visible)

  const closeRow = () => {
    openSide.current = 0;
    Animated.spring(translateX, {
      toValue: 0,
      useNativeDriver: true,
      bounciness: 3,
    }).start();
  };

  const triggerDelete = (direction = -1) => {
    Animated.timing(translateX, {
      toValue: direction * 260,
      duration: 160,
      useNativeDriver: true,
    }).start(() => {
      translateX.setValue(0);
      openSide.current = 0;
      if (onDelete) onDelete();
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 10 &&
        Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.4,
      onPanResponderMove: (_, gesture) => {
        const base = openSide.current * ACTION_WIDTH;
        const clamped = Math.max(-150, Math.min(150, base + gesture.dx));
        translateX.setValue(clamped);
      },
      onPanResponderRelease: (_, gesture) => {
        const totalDx = openSide.current * ACTION_WIDTH + gesture.dx;

        if (totalDx <= -FULL_SWIPE_THRESHOLD) {
          triggerDelete(-1);
          return;
        }
        if (totalDx >= FULL_SWIPE_THRESHOLD) {
          triggerDelete(1);
          return;
        }

        if (totalDx <= -ACTION_WIDTH / 1.6) {
          openSide.current = -1;
          Animated.spring(translateX, {
            toValue: -ACTION_WIDTH - 6,
            useNativeDriver: true,
            bounciness: 3,
          }).start();
        } else if (totalDx >= ACTION_WIDTH / 1.6) {
          openSide.current = 1;
          Animated.spring(translateX, {
            toValue: ACTION_WIDTH + 6,
            useNativeDriver: true,
            bounciness: 3,
          }).start();
        } else {
          closeRow();
        }
      },
      onPanResponderTerminate: () => {
        closeRow();
      },
    })
  ).current;

  // Right pill shows only when swiping left (translateX < 0)
  const rightPillOpacity = translateX.interpolate({
    inputRange: [-ACTION_WIDTH, -8, 0],
    outputRange: [1, 0, 0],
    extrapolate: 'clamp',
  });

  // Left pill shows only when swiping right (translateX > 0)
  const leftPillOpacity = translateX.interpolate({
    inputRange: [0, 8, ACTION_WIDTH],
    outputRange: [0, 0, 1],
    extrapolate: 'clamp',
  });

  return (
    <View style={[styles.container, { marginBottom }]}>
      {/* Left compact delete pill (visible when swiping right) */}
      <Animated.View
        style={[
          styles.actionPill,
          styles.leftPill,
          { borderRadius, opacity: leftPillOpacity },
        ]}
      >
        <TouchableOpacity
          style={styles.actionTouch}
          activeOpacity={0.8}
          onPress={() => triggerDelete(1)}
        >
          <Feather name="trash-2" size={14} color="#FFFFFF" />
          <Text style={styles.deleteLabel}>Delete</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Right compact delete pill (visible when swiping left) */}
      <Animated.View
        style={[
          styles.actionPill,
          styles.rightPill,
          { borderRadius, opacity: rightPillOpacity },
        ]}
      >
        <TouchableOpacity
          style={styles.actionTouch}
          activeOpacity={0.8}
          onPress={() => triggerDelete(-1)}
        >
          <Feather name="trash-2" size={14} color="#FFFFFF" />
          <Text style={styles.deleteLabel}>Delete</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Foreground Event Card (solely dictates row height) */}
      <Animated.View
        style={[
          styles.foreground,
          { borderRadius, transform: [{ translateX }] },
        ]}
        {...panResponder.panHandlers}
      >
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  actionPill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: ACTION_WIDTH,
    backgroundColor: Colors.danger,
    justifyContent: 'center',
    alignItems: 'center',
  },
  leftPill: {
    left: 0,
  },
  rightPill: {
    right: 0,
  },
  actionTouch: {
    flex: 1,
    width: ACTION_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  deleteLabel: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
    fontFamily: 'System',
  },
  foreground: {
    backgroundColor: Colors.background,
  },
});
