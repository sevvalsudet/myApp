import { useState, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '../../constants/colors';
import CustomButton from '../../components/CustomButton';
import EmptyState from '../../components/EmptyState';

/**
 * Journal List Screen (Skeleton)
 * Main screen showing all journal entries stored in SQLite
 */
export default function JournalListScreen() {
  const router = useRouter();

  // Basic state management using standard React useState
  const [entries, setEntries] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // Standard useEffect hook for lifecycle management
  useEffect(() => {
    // Database loading logic will be connected here
  }, []);

  return (
    <View style={styles.container}>
      <EmptyState
        icon="📓"
        message="Your Journal is Empty"
        description="Capture your thoughts, daily moments, and photos securely on your device."
      />

      <CustomButton
        title="Write First Entry"
        onPress={() => router.push('/entry/create')}
        style={styles.actionButton}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionButton: {
    width: '100%',
    maxWidth: 240,
    marginTop: 16,
  },
});
