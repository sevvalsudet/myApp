import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../constants/colors';

/**
 * Reusable Empty State Component
 * Displayed when there are no journal entries or search results
 * @param {string} icon - Emoji or symbol to display
 * @param {string} message - Primary headline text
 * @param {string} description - Secondary description text
 */
export default function EmptyState({
  icon = '📓',
  message = 'No Entries Yet',
  description = 'Tap the button below to write your first journal entry.',
}) {
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>{icon}</Text>
      <Text style={styles.message}>{message}</Text>
      <Text style={styles.description}>{description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  icon: {
    fontSize: 48,
    marginBottom: 16,
  },
  message: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 8,
    textAlign: 'center',
  },
  description: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 280,
  },
});
