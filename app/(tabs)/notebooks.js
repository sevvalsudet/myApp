import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '../../constants/colors';
import { MOCK_NOTEBOOKS } from '../../constants/mockData';

/**
 * 3. Notebooks Screen
 * Footnotes-inspired cozy wooden bookshelf displaying personal journals
 */
export default function NotebooksScreen() {
  const router = useRouter();

  // Divide notebooks into shelves of 2 items each
  const shelf1 = [MOCK_NOTEBOOKS[0], MOCK_NOTEBOOKS[1]];
  const shelf2 = [MOCK_NOTEBOOKS[2], { isNew: true }];

  const renderNotebook = (item) => {
    if (item.isNew) {
      return (
        <TouchableOpacity
          key="new-notebook"
          style={styles.notebookWrapper}
          activeOpacity={0.7}
          onPress={() => router.push('/entry/create')}
        >
          {/* Empty Book Card */}
          <View style={styles.newBookCover}>
            <Text style={styles.plusSign}>+</Text>
            <Text style={styles.newBookLabel}>new</Text>
          </View>
          {/* Label under the shelf */}
          <View style={styles.bookLabelContainer}>
            <Text style={styles.bookTitle}>new notebook</Text>
            <Text style={styles.bookMeta}>tap to create</Text>
          </View>
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity
        key={item.id}
        style={styles.notebookWrapper}
        activeOpacity={0.8}
        onPress={() => router.push('/(tabs)/journal')}
      >
        {/* Book Cover */}
        <View style={[styles.bookCover, { backgroundColor: item.coverColor }]}>
          {/* Spine crease line */}
          <View style={styles.bookSpine} />

          {/* Book Content Preview */}
          <View style={styles.bookCoverContent}>
            <Text style={styles.bookCoverTitle} numberOfLines={2}>
              {item.title}
            </Text>
            <View style={styles.bookBadge}>
              <Text style={styles.bookBadgeText}>{item.noteCount} notes</Text>
            </View>
          </View>
        </View>

        {/* Label under the shelf */}
        <View style={styles.bookLabelContainer}>
          <Text style={styles.bookTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.bookMeta}>
            {item.noteCount} note{item.noteCount > 1 ? 's' : ''} ···
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>footnotes</Text>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.headerIcon}>
              <Text style={styles.headerEmoji}>🔔</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerIcon}>
              <Text style={styles.headerEmoji}>⚙️</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Shelf 1 */}
        <View style={styles.shelfRowContainer}>
          <View style={styles.booksRow}>
            {shelf1.map(renderNotebook)}
          </View>
          {/* 3D Wooden Shelf Plank */}
          <View style={styles.woodenShelf}>
            <View style={styles.shelfTopEdge} />
            <View style={styles.shelfFrontEdge} />
            <View style={styles.shelfShadow} />
          </View>
        </View>

        {/* Shelf 2 */}
        <View style={styles.shelfRowContainer}>
          <View style={styles.booksRow}>
            {shelf2.map(renderNotebook)}
          </View>
          {/* 3D Wooden Shelf Plank */}
          <View style={styles.woodenShelf}>
            <View style={styles.shelfTopEdge} />
            <View style={styles.shelfFrontEdge} />
            <View style={styles.shelfShadow} />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
    letterSpacing: -0.5,
  },
  headerRight: {
    flexDirection: 'row',
    gap: 10,
  },
  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  headerEmoji: {
    fontSize: 16,
  },
  shelfRowContainer: {
    marginBottom: 36,
  },
  booksRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    paddingHorizontal: 10,
  },
  notebookWrapper: {
    width: 140,
    alignItems: 'center',
  },
  bookCover: {
    width: 130,
    height: 180,
    borderRadius: 10,
    borderTopRightRadius: 14,
    borderBottomRightRadius: 14,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowOffset: { width: 3, height: 4 },
    shadowRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
    overflow: 'hidden',
    position: 'relative',
  },
  bookSpine: {
    position: 'absolute',
    left: 8,
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: 'rgba(0,0,0,0.08)',
  },
  bookCoverContent: {
    flex: 1,
    padding: 14,
    paddingLeft: 18,
    justifyContent: 'space-between',
  },
  bookCoverTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primaryDark,
    fontFamily: 'Courier',
    marginTop: 8,
  },
  bookBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.6)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  bookBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.primaryDark,
  },
  newBookCover: {
    width: 130,
    height: 180,
    borderRadius: 10,
    backgroundColor: 'rgba(235, 226, 212, 0.45)',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusSign: {
    fontSize: 32,
    color: Colors.textMuted,
    fontWeight: '300',
  },
  newBookLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    fontFamily: 'Courier',
    marginTop: 4,
  },
  woodenShelf: {
    width: '100%',
    marginTop: -2,
  },
  shelfTopEdge: {
    height: 6,
    backgroundColor: '#D1B28C', // Highlight top of wooden shelf
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  shelfFrontEdge: {
    height: 10,
    backgroundColor: Colors.shelfWood,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  shelfShadow: {
    height: 8,
    backgroundColor: 'rgba(80, 50, 20, 0.15)',
  },
  bookLabelContainer: {
    alignItems: 'center',
    marginTop: 10,
  },
  bookTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    fontFamily: 'Courier',
  },
  bookMeta: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontFamily: 'Courier',
    marginTop: 2,
  },
});
