import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { Colors } from '../../constants/colors';

/**
 * Tab Navigation Layout
 * Configures the bottom tab bar between Journal and About screens
 */
export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textSecondary,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: Colors.border,
        },
        headerStyle: {
          backgroundColor: '#FFFFFF',
        },
        headerTintColor: Colors.text,
        headerTitleStyle: {
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Fragments',
          tabBarLabel: 'Journal',
          tabBarIcon: () => <Text style={{ fontSize: 18 }}>📓</Text>,
        }}
      />
      <Tabs.Screen
        name="about"
        options={{
          title: 'About',
          tabBarLabel: 'About',
          tabBarIcon: () => <Text style={{ fontSize: 18 }}>ℹ️</Text>,
        }}
      />
    </Tabs>
  );
}
