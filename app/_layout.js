import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { initDatabase } from '../database/db';

/**
 * Root Stack Navigator
 * Hosts the bottom tab navigator and the standalone modal screens (Create & Detail)
 */
export default function RootLayout() {
  useEffect(() => {
    initDatabase();
  }, []);

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: '#F7F4EB',
          },
        }}
      >
        {/* Main 4-Tab Navigator */}
        <Stack.Screen name="(tabs)" />

        {/* New Entry Screen (Slide up / modal animation) */}
        <Stack.Screen
          name="entry/create"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />

        {/* Entry Detail Screen */}
        <Stack.Screen
          name="entry/[id]"
          options={{
            animation: 'slide_from_right',
          }}
        />

        {/* Notebook Detail Screen */}
        <Stack.Screen
          name="notebook/[id]"
          options={{
            animation: 'slide_from_right',
          }}
        />

        {/* Calendar Date Detail Screen */}
        <Stack.Screen
          name="calendar/[date]"
          options={{
            animation: 'slide_from_right',
          }}
        />

        {/* Settings Screen */}
        <Stack.Screen
          name="settings"
          options={{
            animation: 'slide_from_right',
          }}
        />
      </Stack>
    </>
  );
}
