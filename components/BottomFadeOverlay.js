import React from 'react';
import { StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

/**
 * Native GPU-smoothed bottom fade overlay using expo-linear-gradient.
 * Softens scrolled content seamlessly into the bottom tab bar with zero banding.
 */
export default function BottomFadeOverlay({
  color = '246, 244, 240', // RGB for #F6F4F0
  height = 44,
}) {
  return (
    <LinearGradient
      pointerEvents="none"
      colors={[
        `rgba(${color}, 0)`,
        `rgba(${color}, 0.68)`,
        `rgba(${color}, 1)`,
      ]}
      locations={[0, 0.58, 1]}
      style={[styles.container, { height }]}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
  },
});
