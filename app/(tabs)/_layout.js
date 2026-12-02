import { Tabs } from 'expo-router';
import { Text, StyleSheet, Platform, View } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';

/**
 * Bottom Tab Navigator
 * 4 Tabs: Home, Journal, Planner, Notebooks
 * Uses flat, minimalist, monochrome symbols instead of emojis.
 */
export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: 'fade',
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
            <Feather
              name="home"
              size={20}
              color={focused ? Colors.primaryDark : Colors.textMuted}
            />
          ),
        }}
      />

      {/* 2. Journal Tab */}
      <Tabs.Screen
        name="journal"
        options={{
          title: 'Journal',
          tabBarLabel: 'Journal',
          tabBarStyle: [styles.tabBar, styles.journalTabBar],
          tabBarIcon: ({ focused }) => (
            <Feather
              name="book"
              size={20}
              color={focused ? Colors.primaryDark : Colors.textMuted}
            />
          ),
        }}
      />

      {/* 3. Planner Tab */}
      <Tabs.Screen
        name="planner"
        options={{
          title: 'Planner',
          tabBarLabel: 'Planner',
          tabBarIcon: ({ focused }) => (
            <Feather
              name="calendar"
              size={20}
              color={focused ? Colors.primaryDark : Colors.textMuted}
            />
          ),
        }}
      />

      {/* 4. Notebooks Tab */}
      <Tabs.Screen
        name="notebooks"
        options={{
          title: 'Notebooks',
          tabBarLabel: 'Notebooks',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name="library-outline"
              size={21}
              color={focused ? Colors.primaryDark : Colors.textMuted}
            />
          ),
        }}
      />

      {/* Hidden legacy calendar route (moved into Planner) */}
      <Tabs.Screen
        name="calendar"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#f5f5f7',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    elevation: 0,
    shadowColor: '#f5f5f7',
    shadowOffset: { width: 0, height: -2 },
    shadowRadius: 6,
    height: Platform.OS === 'ios' ? 84 : 64,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 24 : 10,
  },
  journalTabBar: {
    backgroundColor: '#F6F2EA',
    borderTopColor: '#EAE4DA',
    shadowColor: '#F6F2EA',
  },
  tabBarLabel: {
    fontSize: 11,
    fontWeight: '600',
    fontFamily: 'System',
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
