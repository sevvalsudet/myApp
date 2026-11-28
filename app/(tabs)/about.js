import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../../constants/colors';

/**
 * About Screen (Skeleton)
 * Displays project information, features, and offline status
 */
export default function AboutScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Fragments 📓</Text>
        <Text style={styles.subtitle}>Mobile Journaling Application</Text>
        
        <Text style={styles.description}>
          A private, offline-first personal diary created for the university Mobile Application Development final project.
        </Text>

        <View style={styles.divider} />

        <Text style={styles.sectionHeader}>Key Highlights:</Text>
        <Text style={styles.featureItem}>• 100% Local SQLite database storage</Text>
        <Text style={styles.featureItem}>• Photo memories stored on-device</Text>
        <Text style={styles.featureItem}>• No backend, no accounts, fully offline</Text>
        <Text style={styles.featureItem}>• Built with React Native & Expo Router</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: 20,
  },
  card: {
    backgroundColor: Colors.surface,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '600',
    marginBottom: 12,
  },
  description: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: 16,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 12,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 8,
  },
  featureItem: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 6,
  },
});
