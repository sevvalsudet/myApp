import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

// 7 clearly distinct warm/aesthetic tones for Journal Notebooks
export const JOURNAL_COLORS = [
  '#D5C1A5', // warm kraft
  '#C4D9BE', // sage green
  '#BDD3E8', // powder blue
  '#E8C2BC', // dusty rose
  '#DBD0EA', // soft lavender
  '#F2DFB4', // butter yellow
  '#C9C2BC', // warm stone
];

// 7 clearly distinct modern agenda tones for Planner Notebooks
export const PLANNER_COLORS = [
  '#2C2C2E', // charcoal black
  '#DCDCE0', // cool stone
  '#34495E', // midnight navy
  '#4E6B58', // forest green
  '#9A3E46', // deep burgundy
  '#B6916E', // caramel leather
  '#5E5370', // muted plum
];

export const JOURNAL_DESIGNS = [
  { id: 'classic', label: 'classic' },
  { id: 'plain', label: 'plain' },
  { id: 'framed', label: 'framed' },
  { id: 'ribbon', label: 'ribbon' },
];

export const PLANNER_DESIGNS = [
  { id: 'banded', label: 'elastic' },
  { id: 'spiral', label: 'spiral' },
  { id: 'minimal', label: 'classic' },
  { id: 'tabbed', label: 'tabbed' },
];

function isDarkHex(hex) {
  if (!hex || typeof hex !== 'string') return false;
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  return luminance < 135;
}

/**
 * Realistic Notebook Cover Component
 * Clean, timeless stationery designs:
 * - Journal: classic cloth/kraft covers (classic stamped, plain, framed, ribbon)
 * - Planner: structured agendas (plain with elastic band, spiral, classic 2026, tabbed)
 */
export default function RealisticNotebookCover({
  type = 'journal',
  coverColor = '#D5C1A5',
  coverDesign = 'classic',
  width = 132,
  height = 176,
}) {
  const isPlanner = type === 'planner';
  const dark = isDarkHex(coverColor);
  const inkColor = dark ? 'rgba(255, 255, 255, 0.78)' : 'rgba(54, 46, 40, 0.65)';
  const subtleLine = dark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(54, 46, 40, 0.14)';

  const design = coverDesign || (isPlanner ? 'banded' : 'classic');

  return (
    <View style={[styles.outerShadow, { width, height }]}>
      {/* Realistic right-edge paper thickness */}
      <View style={[styles.paperEdge, { height: height - 6 }]} />

      {/* Main Cover Body */}
      <View
        style={[
          styles.coverBody,
          {
            width: width - 2,
            height,
            backgroundColor: coverColor,
          },
          isPlanner && styles.plannerCoverShape,
        ]}
      >
        <View style={styles.topSheen} pointerEvents="none" />

        {/* Left Binding: Spiral Rings for Planner (spiral), Classic Book Spine for all others */}
        {isPlanner && design === 'spiral' ? (
          <View style={styles.spiralColumn} pointerEvents="none">
            {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
              <View key={idx} style={styles.spiralRingWrap}>
                <View style={styles.spiralHole} />
                <View style={styles.spiralWire} />
              </View>
            ))}
          </View>
        ) : (
          <>
            <View style={styles.spineShadow} pointerEvents="none" />
            <View style={styles.spineCrease} pointerEvents="none" />
            <View style={styles.spineHighlight} pointerEvents="none" />
          </>
        )}

        {/* ── JOURNAL DESIGNS (CLEAN & CLASSIC) ──────────────────── */}
        {!isPlanner &&
          (design === 'classic' || design === 'kraft' || design === 'minimal' || design === 'collage') && (
            <View style={styles.stampTopRight} pointerEvents="none">
              <Text style={[styles.stampText, { color: inkColor }]}>JOURNAL</Text>
            </View>
          )}

        {/* 'plain' intentionally renders a completely clean cover with only spine crease */}

        {!isPlanner &&
          (design === 'framed' || design === 'linen' || design === 'frame' || design === 'botanical') && (
            <View
              style={[styles.cleanFrame, { borderColor: subtleLine }]}
              pointerEvents="none"
            />
          )}

        {!isPlanner && (design === 'ribbon' || design === 'polaroid') && (
          <View
            style={[
              styles.ribbonStrip,
              { backgroundColor: dark ? 'rgba(255,255,255,0.16)' : 'rgba(69,56,49,0.14)' },
            ]}
            pointerEvents="none"
          />
        )}

        {/* ── PLANNER DESIGNS (CLEAN & CLASSIC) ──────────────────── */}
        {/* Plain cover with classic vertical elastic band */}
        {isPlanner && (design === 'banded' || design === 'elastic') && (
          <View style={styles.elasticBand} pointerEvents="none" />
        )}

        {/* Plain spiral agenda with subtle 2026 stamp */}
        {isPlanner && design === 'spiral' && (
          <View style={styles.stampTopRight} pointerEvents="none">
            <Text style={[styles.stampText, { color: inkColor }]}>2026</Text>
          </View>
        )}

        {/* Classic minimal agenda with subtle horizontal rule + 2026 */}
        {isPlanner && (design === 'minimal' || design === 'architect' || design === 'grid') && (
          <View style={styles.classicPlannerHeader} pointerEvents="none">
            <Text style={[styles.plannerYear, { color: inkColor }]}>2026</Text>
            <View style={[styles.plannerRule, { backgroundColor: subtleLine }]} />
          </View>
        )}

        {/* Plain agenda with clean side index tabs */}
        {isPlanner && (design === 'tabbed' || design === 'frame') && (
          <View style={styles.indexTabsCol} pointerEvents="none">
            <View style={[styles.indexTab, { backgroundColor: '#ff4245' }]} />
            <View style={[styles.indexTab, { backgroundColor: '#D5C1A5' }]} />
            <View style={[styles.indexTab, { backgroundColor: '#8FA79A' }]} />
            <View style={[styles.indexTab, { backgroundColor: '#8EA2BC' }]} />
          </View>
        )}

        <View style={styles.bottomEdgeShade} pointerEvents="none" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerShadow: {
    position: 'relative',
    shadowColor: '#2A2118',
    shadowOpacity: 0.16,
    shadowOffset: { width: 2, height: 4 },
    shadowRadius: 6,
    elevation: 4,
  },
  paperEdge: {
    position: 'absolute',
    right: 0,
    top: 3,
    width: 4,
    backgroundColor: '#EFECE6',
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
    borderWidth: 0.5,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  coverBody: {
    borderTopLeftRadius: 3,
    borderBottomLeftRadius: 3,
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  plannerCoverShape: {
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
  },
  topSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1.5,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  bottomEdgeShade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: 'rgba(0,0,0,0.08)',
  },
  spineShadow: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 9,
    backgroundColor: 'rgba(0,0,0,0.06)',
  },
  spineCrease: {
    position: 'absolute',
    left: 9,
    top: 0,
    bottom: 0,
    width: 1.5,
    backgroundColor: 'rgba(0,0,0,0.12)',
  },
  spineHighlight: {
    position: 'absolute',
    left: 10.5,
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  spiralColumn: {
    position: 'absolute',
    left: 4,
    top: 12,
    bottom: 12,
    justifyContent: 'space-between',
    zIndex: 4,
  },
  spiralRingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  spiralHole: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  spiralWire: {
    position: 'absolute',
    left: -4,
    width: 8,
    height: 2.2,
    borderRadius: 1,
    backgroundColor: '#B8B8BE',
  },
  stampTopRight: {
    position: 'absolute',
    top: 14,
    right: 12,
  },
  stampText: {
    fontSize: 7.5,
    fontWeight: '700',
    letterSpacing: 1.2,
    fontFamily: 'System',
  },
  cleanFrame: {
    position: 'absolute',
    top: 12,
    bottom: 12,
    left: 18,
    right: 10,
    borderWidth: 1,
    borderRadius: 4,
  },
  ribbonStrip: {
    position: 'absolute',
    right: 20,
    top: 0,
    bottom: 0,
    width: 12,
  },
  elasticBand: {
    position: 'absolute',
    right: 13,
    top: 0,
    bottom: 0,
    width: 9,
    backgroundColor: 'rgba(28, 28, 30, 0.72)',
  },
  classicPlannerHeader: {
    position: 'absolute',
    top: 22,
    left: 22,
    right: 14,
  },
  plannerYear: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.6,
    fontFamily: 'System',
  },
  plannerRule: {
    height: 1,
    marginTop: 6,
    width: '60%',
  },
  indexTabsCol: {
    position: 'absolute',
    right: 0,
    top: 26,
    gap: 8,
  },
  indexTab: {
    width: 6,
    height: 18,
    borderTopLeftRadius: 3,
    borderBottomLeftRadius: 3,
  },
});
