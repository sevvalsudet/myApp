import { View, Text, StyleSheet } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '../../constants/colors';
import CustomButton from '../../components/CustomButton';

/**
 * Entry Detail / Edit Screen (Skeleton)
 * Dynamic route to view or edit a specific journal entry by its ID
 */
export default function EntryDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Text style={styles.badge}>Entry Detail Screen (Skeleton)</Text>
      <Text style={styles.entryNotice}>Viewing Entry ID: #{id}</Text>
      
      <Text style={styles.description}>
        Detailed journal view, attached photo display, and edit/delete actions will be placed here.
      </Text>

      <CustomButton
        title="Back to Journal"
        variant="outline"
        onPress={() => router.back()}
        style={styles.button}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badge: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 8,
  },
  entryNotice: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '600',
    marginBottom: 12,
  },
  description: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  button: {
    width: '100%',
    maxWidth: 200,
  },
});
