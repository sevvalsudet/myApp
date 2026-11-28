import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { Colors } from '../constants/colors';

/**
 * Reusable Journal Card Component
 * Displays a summary of a journal entry in a list
 * @param {object} entry - The journal entry object { id, title, content, date, imageUri }
 * @param {function} onPress - Called when card is tapped
 */
export default function JournalCard({ entry, onPress }) {
  // Format the date for display (e.g., "Nov 28, 2026")
  const formattedDate = entry.date
    ? new Date(entry.date).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.headerRow}>
        <Text style={styles.title} numberOfLines={1}>
          {entry.title || 'Untitled Entry'}
        </Text>
        {entry.imageUri ? (
          <Text style={styles.photoIndicator}>[photo]</Text>
        ) : null}
      </View>

      <Text style={styles.snippet} numberOfLines={2}>
        {entry.content || 'No text preview available.'}
      </Text>

      <View style={styles.footerRow}>
        <Text style={styles.dateText}>{formattedDate}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
    marginRight: 8,
  },
  photoIndicator: {
    fontSize: 14,
  },
  snippet: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: 10,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
});
