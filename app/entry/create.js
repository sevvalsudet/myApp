import { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '../../constants/colors';
import CustomButton from '../../components/CustomButton';

/**
 * Create Entry Screen (Skeleton)
 * Form for writing a new journal entry and attaching an image
 */
export default function CreateEntryScreen() {
  const router = useRouter();

  // Basic local state for form input handling
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageUri, setImageUri] = useState(null);

  return (
    <View style={styles.container}>
      <Text style={styles.badge}>Create Entry Screen (Skeleton)</Text>
      <Text style={styles.description}>
        Input fields for entry title, journal body text, and the photo picker will be implemented here.
      </Text>

      <CustomButton
        title="Cancel"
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
