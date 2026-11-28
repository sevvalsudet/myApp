import { View, Text, StyleSheet } from 'react-native';

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Fragments</Text>
      <Text style={styles.subtitle}>Mobile Journaling Application</Text>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>Environment Setup Complete</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6c757d',
    marginBottom: 24,
  },
  badge: {
    backgroundColor: '#e7f5ea',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#c3e6cb',
  },
  badgeText: {
    color: '#155724',
    fontSize: 14,
    fontWeight: '500',
  },
});
