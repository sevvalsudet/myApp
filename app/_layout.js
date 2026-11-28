import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

/**
 * Root Layout Navigator
 * Sets up global status bar and stack navigation for the application
 */
export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: '#FFFFFF',
          },
          headerTintColor: '#1A1A1A',
          headerTitleStyle: {
            fontWeight: '600',
          },
          contentStyle: {
            backgroundColor: '#F8F9FA',
          },
        }}
      >
        {/* Main Tabs Screen */}
        <Stack.Screen
          name="(tabs)"
          options={{
            headerShown: false,
          }}
        />

        {/* Create Entry Screen (Modal presentation) */}
        <Stack.Screen
          name="entry/create"
          options={{
            title: 'New Entry',
            presentation: 'modal',
          }}
        />

        {/* View / Edit Entry Screen */}
        <Stack.Screen
          name="entry/[id]"
          options={{
            title: 'Journal Entry',
          }}
        />
      </Stack>
    </>
  );
}
