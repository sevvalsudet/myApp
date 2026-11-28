import { Tabs } from 'expo-router';
import { Text, StyleSheet, Platform, View } from 'react-native';
import { Colors } from '../../constants/colors';

/**
 * Bottom Tab Navigator
 * 4 Tabs: Home, Journal, Notebooks, Calendar
 * Uses flat, minimalist, monochrome symbols instead of emojis.
 */
export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primaryDark,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabBarLabel,
      }}
    >
      {/* 1. Home Tab */}
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarLabel: 'Home',
          tabBarIcon: ({ focused }) => (
            <Text style={[styles.tabIcon, focused && styles.activeTabIcon]}>
              ⌂
            </Text>
          ),
        }}
      />

      {/* 2. Journal Tab */}
      <Tabs.Screen
        name="journal"
        options={{
          title: 'Journal',
          tabBarLabel: 'Journal',
          tabBarIcon: ({ focused }) => (
            <Text style={[styles.tabIcon, focused && styles.activeTabIcon]}>
              ≡
            </Text>
          ),
        }}
      />

      {/* 3. Notebooks Tab */}
      <Tabs.Screen
        name="notebooks"
        options={{
          title: 'Notebooks',
          tabBarLabel: 'Notebooks',
          tabBarIcon: ({ focused }) => (
            <Text style={[styles.tabIcon, focused && styles.activeTabIcon]}>
              ☵
            </Text>
          ),
        }}
      />

      {/* 4. Calendar Tab */}
      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Calendar',
          tabBarLabel: 'Calendar',
          tabBarIcon: ({ focused }) => (
            <Text style={[styles.tabIcon, focused && styles.activeTabIcon]}>
              ▦
            </Text>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#FAF7F0',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    elevation: 0,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: -2 },
    shadowRadius: 6,
    height: Platform.OS === 'ios' ? 84 : 64,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 24 : 10,
  },
  tabBarLabel: {
    fontSize: 11,
    fontWeight: '600',
    fontFamily: 'Courier',
    marginTop: 2,
  },
  tabIcon: {
    fontSize: 22,
    color: Colors.textMuted,
    lineHeight: 24,
  },
  activeTabIcon: {
    color: Colors.primaryDark,
    fontWeight: 'bold',
    transform: [{ scale: 1.1 }],
  },
});
