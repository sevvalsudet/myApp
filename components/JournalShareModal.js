import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Image,
  FlatList,
  Alert,
  Share,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { captureRef } from 'react-native-view-shot';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { LinearGradient } from 'expo-linear-gradient';
import { parsePhotoUris } from '../utils/fileUtils';
import { MONTH_NAMES } from '../utils/dateUtils';
import { resolveMovieCover, resolveSongCover } from '../utils/mediaCatalog';

const STUDIO_BG = '#EFEAE0';
const TEMPLATES = [
  { id: 'polaroid', label: 'polaroid' },
  { id: 'collage', label: 'collage' },
  { id: 'photostrip', label: 'photostrip' },
  { id: 'editorial', label: 'paper note' },
];

const FRAME_THEMES = [
  { id: 'white', label: 'White', bg: '#FFFFFF', text: '#2C2724', muted: '#7A7269', border: '#EAE5DC' },
  { id: 'cream', label: 'Cream', bg: '#FAF7F1', text: '#2C2724', muted: '#8A8077', border: '#E5DED3' },
  { id: 'dark', label: 'Charcoal', bg: '#1F1D1B', text: '#F5F1E8', muted: '#A69E95', border: '#33302D' },
];

function formatDotDateTime(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}.${mm}.${yy} ${hh}:${min}`;
}

function formatMonthDayShort(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const m = MONTH_NAMES[d.getMonth()].slice(0, 3).toLowerCase();
  return `${m} ${d.getDate()}`;
}

/**
 * Journal Share Studio Modal
 * Converts any journal entry into shareable image templates (polaroid, collage, photostrip, paper note)
 * with Customise controls and Share / Save to Image export.
 */
export default function JournalShareModal({
  visible,
  entry = null,
  location = 'Pendik',
  onClose,
}) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const [activeIndex, setActiveIndex] = useState(0);
  const [customiseOpen, setCustomiseOpen] = useState(false);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Customisation options
  const [showDate, setShowDate] = useState(true);
  const [showLocation, setShowLocation] = useState(true);
  const [showText, setShowText] = useState(true);
  const [frameThemeId, setFrameThemeId] = useState('white');

  // Refs for capturing each template slide
  const cardRefs = useRef({});
  const listRef = useRef(null);

  useEffect(() => {
    if (visible) {
      setActiveIndex(0);
      setCustomiseOpen(false);
      setShareMenuOpen(false);
      setExporting(false);
    }
  }, [visible]);

  const theme = useMemo(
    () => FRAME_THEMES.find((t) => t.id === frameThemeId) || FRAME_THEMES[0],
    [frameThemeId]
  );

  // Extract entry media & copy cleanly
  const photos = useMemo(() => parsePhotoUris(entry?.photoUri), [entry]);
  const movieCover = useMemo(
    () =>
      entry?.movieOfTheDay
        ? resolveMovieCover(entry.movieOfTheDay, entry.movieCoverUri)
        : null,
    [entry]
  );
  const songCover = useMemo(
    () =>
      entry?.songOfTheDay
        ? resolveSongCover(entry.songOfTheDay, entry.songCoverUri)
        : null,
    [entry]
  );

  const primaryImage = photos[0] || movieCover || songCover || null;
  const secondaryImage =
    photos[1] ||
    (photos[0] ? movieCover || songCover : null) ||
    null;

  const displayTitle =
    entry?.title &&
    entry.title.trim() !== '' &&
    entry.title !== 'Untitled Fragment'
      ? entry.title.trim()
      : '';

  const noteSnippet = useMemo(() => {
    const body = (entry?.content || '').trim();
    if (body) return body;
    if (entry?.quote?.trim()) return `“${entry.quote.trim()}”`;
    if (displayTitle) return displayTitle;
    if (entry?.songOfTheDay?.trim()) return entry.songOfTheDay.trim();
    if (entry?.movieOfTheDay?.trim()) return entry.movieOfTheDay.trim();
    return 'planory';
  }, [entry, displayTitle]);

  const dotDateTime = formatDotDateTime(entry?.createdAt);
  const shortMonthDay = formatMonthDayShort(entry?.createdAt);

  // Responsive card dimensions fitting cleanly inside the studio viewport
  const cardWidth = Math.min(screenWidth - 72, 304);
  const polaroidCardHeight = Math.min(Math.round(cardWidth * 1.24), screenHeight * 0.56);
  const tallCardHeight = Math.min(Math.round(cardWidth * 1.62), screenHeight * 0.62);

  const waitForFrame = () =>
    new Promise((resolve) => setTimeout(resolve, 140));

  const captureActiveCard = async () => {
    const activeTemplate = TEMPLATES[activeIndex]?.id || 'polaroid';
    const targetRef = cardRefs.current[activeTemplate];
    if (!targetRef) {
      throw new Error('Preview is not ready yet.');
    }
    await waitForFrame();
    return await captureRef(targetRef, {
      format: 'png',
      quality: 1,
      result: 'tmpfile',
    });
  };

  const handleSaveToImage = async () => {
    if (exporting) return;
    setShareMenuOpen(false);
    setExporting(true);
    try {
      const uri = await captureActiveCard();

      // Request write-only photo library permission (safe fallback for Expo Go)
      let perm;
      try {
        perm = await MediaLibrary.requestPermissionsAsync(true);
      } catch (_) {
        perm = await MediaLibrary.requestPermissionsAsync();
      }

      if (perm?.granted || perm?.status === 'granted') {
        try {
          await MediaLibrary.saveToLibraryAsync(uri);
          Alert.alert(
            'Saved to Photos',
            'Your journal card has been saved to your photo library.'
          );
          return;
        } catch (saveErr) {
          console.warn('MediaLibrary.saveToLibraryAsync fallback:', saveErr);
        }
      }

      // Graceful fallback (e.g., Expo Go limited media-library permissions):
      // open native share sheet where iOS/Android offers "Save Image" directly.
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: 'Save Planory Card',
          UTI: 'public.png',
        });
      } else {
        Alert.alert(
          'Permission Needed',
          'Please allow photo library access in Settings to save images.'
        );
      }
    } catch (error) {
      console.error('Save to image failed:', error);
      Alert.alert(
        'Could Not Save',
        error?.message || 'Something went wrong while saving the image.'
      );
    } finally {
      setExporting(false);
    }
  };

  const handleShareImage = async () => {
    if (exporting) return;
    setShareMenuOpen(false);
    setExporting(true);
    try {
      const uri = await captureActiveCard();
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: 'Share Planory Card',
          UTI: 'public.png',
        });
      } else {
        await Share.share({ url: uri, message: noteSnippet });
      }
    } catch (error) {
      console.error('Share image failed:', error);
      Alert.alert(
        'Share Failed',
        error?.message || 'Could not prepare the image for sharing.'
      );
    } finally {
      setExporting(false);
    }
  };

  const handleShareTextOnly = async () => {
    setShareMenuOpen(false);
    try {
      const prefix = displayTitle ? `${displayTitle}\n\n` : '';
      await Share.share({
        message: `${prefix}${entry?.content || noteSnippet}`,
      });
    } catch (error) {
      console.error('Share text failed:', error);
    }
  };

  // ── Template 1: Polaroid ──────────────────────────────────────────────────
  const renderPolaroidTemplate = () => (
    <View
      ref={(node) => {
        cardRefs.current.polaroid = node;
      }}
      collapsable={false}
      style={[
        styles.captureCanvas,
        {
          width: cardWidth,
          height: polaroidCardHeight,
          backgroundColor: theme.bg,
        },
      ]}
    >
      {/* Centered Tilted Polaroid Frame */}
      <View style={styles.polaroidStage}>
        <View style={styles.polaroidFrame}>
          <View style={styles.polaroidImageBox}>
            {primaryImage ? (
              <Image
                source={{ uri: primaryImage }}
                style={styles.fillImage}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.emptyPaperInner}>
                <Text style={styles.emptyPaperText} numberOfLines={5}>
                  {noteSnippet}
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* Thin Hairline + Classic Polaroid Footer */}
      {(showDate || showLocation || showText) && (
        <View style={styles.polaroidFooterWrap}>
          <View style={[styles.thinDivider, { backgroundColor: theme.border }]} />
          <View style={styles.footerColumns}>
            <View style={styles.footerLeftCol}>
              {showDate && (
                <Text style={[styles.courierTiny, { color: theme.muted }]}>
                  {dotDateTime}
                </Text>
              )}
              {showLocation && (
                <Text style={[styles.courierTiny, { color: theme.muted }]}>
                  {location}
                </Text>
              )}
            </View>
            {showText && (
              <View style={styles.footerRightCol}>
                <Text
                  style={[styles.courierTinyRight, { color: theme.text }]}
                  numberOfLines={2}
                >
                  {noteSnippet}
                </Text>
              </View>
            )}
          </View>
        </View>
      )}
    </View>
  );

  // ── Template 2: Collage ───────────────────────────────────────────────────
  const renderCollageTemplate = () => (
    <View
      ref={(node) => {
        cardRefs.current.collage = node;
      }}
      collapsable={false}
      style={[
        styles.captureCanvas,
        {
          width: cardWidth,
          height: tallCardHeight,
          backgroundColor: '#D8CFC2',
        },
      ]}
    >
      {/* Full-bleed Photo or Soft Gradient Backdrop */}
      {primaryImage ? (
        <Image
          source={{ uri: primaryImage }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      ) : (
        <LinearGradient
          colors={['#D7CEBF', '#ECE5D8', '#C9BBA8']}
          style={StyleSheet.absoluteFill}
        />
      )}

      {/* Subtle vignette for text legibility */}
      <LinearGradient
        colors={['rgba(0,0,0,0.06)', 'rgba(0,0,0,0.02)', 'rgba(0,0,0,0.18)']}
        style={StyleSheet.absoluteFill}
      />

      {/* Center Collage Composition */}
      <View style={styles.collageCenterStage}>
        {/* Rotated Paper-Tape Text Strip */}
        {showText && (
          <View style={styles.collageTextTape}>
            <Text style={styles.collageTextTapeCopy} numberOfLines={2}>
              {noteSnippet}
            </Text>
          </View>
        )}

        {/* Secondary Sticker (2nd photo, album cover, or movie poster) */}
        {secondaryImage ? (
          <View style={styles.collageStickerWrap}>
            <Image
              source={{ uri: secondaryImage }}
              style={styles.collageStickerImg}
              resizeMode="cover"
            />
          </View>
        ) : null}

        {/* Crisp White Date Stamp */}
        {showDate && (
          <View
            style={[
              styles.collageDateStamp,
              secondaryImage && { marginTop: -12, alignSelf: 'flex-end', marginRight: 24 },
            ]}
          >
            <Text style={styles.collageDateText}>{shortMonthDay}</Text>
          </View>
        )}
      </View>

      {/* Bottom-right Tilted Location Tape */}
      {showLocation && (
        <View style={styles.collageLocationTag}>
          <Text style={styles.collageLocationText}>
            {location.toUpperCase()}
          </Text>
        </View>
      )}
    </View>
  );

  // ── Template 3: Photostrip ────────────────────────────────────────────────
  const renderPhotostripTemplate = () => {
    const stripImages =
      photos.length >= 2
        ? photos.slice(0, 3)
        : primaryImage
        ? [primaryImage]
        : [];

    return (
      <View
        ref={(node) => {
          cardRefs.current.photostrip = node;
        }}
        collapsable={false}
        style={[
          styles.captureCanvas,
          styles.photostripCanvas,
          {
            width: cardWidth,
            height: tallCardHeight,
            backgroundColor: theme.bg,
          },
        ]}
      >
        <View style={styles.photostripBody}>
          {stripImages.length > 0 ? (
            stripImages.map((uri, idx) => (
              <View key={`${uri}-${idx}`} style={styles.photostripFrame}>
                <Image
                  source={{ uri }}
                  style={styles.fillImage}
                  resizeMode="cover"
                />
              </View>
            ))
          ) : (
            <View style={[styles.photostripFrame, styles.emptyPaperInner]}>
              <Text style={styles.emptyPaperText} numberOfLines={6}>
                {noteSnippet}
              </Text>
            </View>
          )}
        </View>

        {(showDate || showLocation || showText) && (
          <View style={styles.photostripFooter}>
            <View style={styles.footerLeftCol}>
              {showDate && (
                <Text style={[styles.courierTiny, { color: theme.muted }]}>
                  {dotDateTime}
                </Text>
              )}
              {showLocation && (
                <Text style={[styles.courierTiny, { color: theme.muted }]}>
                  {location}
                </Text>
              )}
            </View>
            {showText && (
              <View style={styles.footerRightCol}>
                <Text
                  style={[styles.courierTinyRight, { color: theme.text }]}
                  numberOfLines={2}
                >
                  {noteSnippet}
                </Text>
              </View>
            )}
          </View>
        )}
      </View>
    );
  };

  // ── Template 4: Paper Note (Editorial) ────────────────────────────────────
  const renderEditorialTemplate = () => {
    const paperBg = frameThemeId === 'dark' ? '#1F1D1B' : '#FAF7F1';
    const paperText = frameThemeId === 'dark' ? '#F5F1E8' : '#2C2724';
    const paperMuted = frameThemeId === 'dark' ? '#A69E95' : '#8A8077';

    return (
      <View
        ref={(node) => {
          cardRefs.current.editorial = node;
        }}
        collapsable={false}
        style={[
          styles.captureCanvas,
          styles.editorialCanvas,
          {
            width: cardWidth,
            height: polaroidCardHeight,
            backgroundColor: paperBg,
          },
        ]}
      >
        {/* Top editorial meta */}
        <View style={styles.editorialTopRow}>
          {showDate ? (
            <Text style={[styles.editorialMeta, { color: paperMuted }]}>
              {shortMonthDay} · {dotDateTime.split(' ')[1] || ''}
            </Text>
          ) : (
            <View />
          )}
          <Text style={[styles.editorialMeta, { color: paperMuted }]}>
            {entry?.notebookName || 'fragments'}
          </Text>
        </View>

        <View style={[styles.thinDivider, { backgroundColor: theme.border, marginBottom: 14 }]} />

        {/* Optional compact photo/media header */}
        {primaryImage && (
          <View style={styles.editorialImageWrap}>
            <Image
              source={{ uri: primaryImage }}
              style={styles.fillImage}
              resizeMode="cover"
            />
          </View>
        )}

        {/* Title & Body */}
        <View style={{ flex: 1 }}>
          {showText && displayTitle ? (
            <Text style={[styles.editorialTitle, { color: paperText }]} numberOfLines={2}>
              {displayTitle}
            </Text>
          ) : null}
          {showText ? (
            <Text
              style={[styles.editorialBody, { color: paperText }]}
              numberOfLines={primaryImage ? 4 : 9}
            >
              {noteSnippet}
            </Text>
          ) : null}
        </View>

        {/* Bottom signature */}
        <View style={styles.editorialFooterRow}>
          {entry?.songOfTheDay ? (
            <View style={styles.editorialMediaTag}>
              <Feather name="music" size={10} color={paperMuted} />
              <Text style={[styles.editorialMediaText, { color: paperMuted }]} numberOfLines={1}>
                {entry.songOfTheDay}
              </Text>
            </View>
          ) : entry?.movieOfTheDay ? (
            <View style={styles.editorialMediaTag}>
              <MaterialCommunityIcons name="movie-open-outline" size={11} color={paperMuted} />
              <Text style={[styles.editorialMediaText, { color: paperMuted }]} numberOfLines={1}>
                {entry.movieOfTheDay}
              </Text>
            </View>
          ) : showLocation ? (
            <Text style={[styles.editorialMeta, { color: paperMuted }]}>{location}</Text>
          ) : (
            <View />
          )}
          <Text style={[styles.editorialBrand, { color: paperMuted }]}>planory</Text>
        </View>
      </View>
    );
  };

  const renderSlide = ({ item }) => (
    <View style={[styles.slideWrap, { width: screenWidth }]}>
      <View style={styles.cardShadowWrap}>
        {item.id === 'polaroid' && renderPolaroidTemplate()}
        {item.id === 'collage' && renderCollageTemplate()}
        {item.id === 'photostrip' && renderPhotostripTemplate()}
        {item.id === 'editorial' && renderEditorialTemplate()}
      </View>
    </View>
  );

  if (!entry) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
        {/* Top Bar: Close button */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={onClose}
            activeOpacity={0.7}
          >
            <Feather name="x" size={20} color="#2C2724" />
          </TouchableOpacity>
          <View style={{ width: 42 }} />
        </View>

        {/* Active Template Label */}
        <Text style={styles.templateHeading}>
          {TEMPLATES[activeIndex]?.label || 'polaroid'}
        </Text>

        {/* Swipeable Template Carousel */}
        <View style={styles.carouselArea}>
          <FlatList
            ref={listRef}
            data={TEMPLATES}
            keyExtractor={(item) => item.id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            renderItem={renderSlide}
            onMomentumScrollEnd={(e) => {
              const nextIdx = Math.round(
                e.nativeEvent.contentOffset.x / screenWidth
              );
              if (nextIdx >= 0 && nextIdx < TEMPLATES.length) {
                setActiveIndex(nextIdx);
              }
            }}
          />
        </View>

        {/* Pagination Dots */}
        <View style={styles.dotsRow}>
          {TEMPLATES.map((tpl, idx) => (
            <TouchableOpacity
              key={tpl.id}
              onPress={() => {
                setActiveIndex(idx);
                listRef.current?.scrollToIndex({ index: idx, animated: true });
              }}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            >
              <View
                style={[
                  styles.dot,
                  idx === activeIndex && styles.dotActive,
                ]}
              />
            </TouchableOpacity>
          ))}
        </View>

        {/* Bottom Action Buttons: Customise & Share */}
        <View style={styles.bottomActions}>
          <TouchableOpacity
            style={styles.customiseBtn}
            onPress={() => {
              setShareMenuOpen(false);
              setCustomiseOpen((prev) => !prev);
            }}
            activeOpacity={0.8}
          >
            <Feather name="sliders" size={16} color="#2C2724" />
            <Text style={styles.customiseText}>Customise</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.shareBtn}
            onPress={() => {
              setCustomiseOpen(false);
              setShareMenuOpen(true);
            }}
            activeOpacity={0.85}
            disabled={exporting}
          >
            {exporting ? (
              <ActivityIndicator size="small" color="#FAF7F1" />
            ) : (
              <>
                <Feather name="send" size={16} color="#FAF7F1" />
                <Text style={styles.shareText}>Share</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Customise Overlay Sheet (in-tree overlay to avoid iOS nested-Modal issues) */}
        {customiseOpen && (
          <TouchableOpacity
            style={styles.sheetBackdrop}
            activeOpacity={1}
            onPress={() => setCustomiseOpen(false)}
          >
            <TouchableOpacity
              style={styles.bottomSheet}
              activeOpacity={1}
              onPress={() => {}}
            >
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>Customise Card</Text>
                <TouchableOpacity onPress={() => setCustomiseOpen(false)}>
                  <Feather name="x" size={18} color="#73685E" />
                </TouchableOpacity>
              </View>

              <Text style={styles.sheetLabel}>ELEMENTS</Text>
              <View style={styles.toggleRow}>
                {[
                  { label: 'Date', active: showDate, toggle: () => setShowDate((v) => !v) },
                  { label: 'Location', active: showLocation, toggle: () => setShowLocation((v) => !v) },
                  { label: 'Text', active: showText, toggle: () => setShowText((v) => !v) },
                ].map((opt) => (
                  <TouchableOpacity
                    key={opt.label}
                    style={[
                      styles.toggleChip,
                      opt.active && styles.toggleChipActive,
                    ]}
                    onPress={opt.toggle}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.toggleChipText,
                        opt.active && styles.toggleChipTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.sheetLabel}>FRAME TONE</Text>
              <View style={styles.toggleRow}>
                {FRAME_THEMES.map((t) => {
                  const active = frameThemeId === t.id;
                  return (
                    <TouchableOpacity
                      key={t.id}
                      style={[
                        styles.toggleChip,
                        active && styles.toggleChipActive,
                      ]}
                      onPress={() => setFrameThemeId(t.id)}
                      activeOpacity={0.75}
                    >
                      <Text
                        style={[
                          styles.toggleChipText,
                          active && styles.toggleChipTextActive,
                        ]}
                      >
                        {t.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        )}

        {/* Share Action Sheet Overlay: Save to Image / Share Image / Share Text */}
        {shareMenuOpen && (
          <TouchableOpacity
            style={styles.sheetBackdrop}
            activeOpacity={1}
            onPress={() => setShareMenuOpen(false)}
          >
            <TouchableOpacity
              style={styles.bottomSheet}
              activeOpacity={1}
              onPress={() => {}}
            >
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>Share Story Card</Text>
                <TouchableOpacity onPress={() => setShareMenuOpen(false)}>
                  <Feather name="x" size={18} color="#73685E" />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.actionSheetRow}
                onPress={handleSaveToImage}
                activeOpacity={0.75}
              >
                <View style={styles.actionIconCircle}>
                  <Feather name="download" size={17} color="#2C2724" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.actionRowTitle}>Save to Image</Text>
                  <Text style={styles.actionRowSub}>
                    Save this card directly to your Photos
                  </Text>
                </View>
                <Feather name="chevron-right" size={17} color="#A69D93" />
              </TouchableOpacity>

              <View style={styles.sheetDivider} />

              <TouchableOpacity
                style={styles.actionSheetRow}
                onPress={handleShareImage}
                activeOpacity={0.75}
              >
                <View style={styles.actionIconCircle}>
                  <Feather name="share" size={17} color="#2C2724" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.actionRowTitle}>Share Image</Text>
                  <Text style={styles.actionRowSub}>
                    Instagram Stories, WhatsApp, AirDrop & more
                  </Text>
                </View>
                <Feather name="chevron-right" size={17} color="#A69D93" />
              </TouchableOpacity>

              <View style={styles.sheetDivider} />

              <TouchableOpacity
                style={styles.actionSheetRow}
                onPress={handleShareTextOnly}
                activeOpacity={0.75}
              >
                <View style={styles.actionIconCircle}>
                  <Feather name="align-left" size={16} color="#73685E" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.actionRowTitle}>Share Text Only</Text>
                  <Text style={styles.actionRowSub}>
                    Send plain journal note text
                  </Text>
                </View>
                <Feather name="chevron-right" size={17} color="#A69D93" />
              </TouchableOpacity>
            </TouchableOpacity>
          </TouchableOpacity>
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: STUDIO_BG,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  closeBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FAF7F1',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2C2724',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
  },
  templateHeading: {
    fontSize: 17,
    fontWeight: '500',
    color: '#2C2724',
    fontFamily: 'System',
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 14,
  },
  carouselArea: {
    flex: 1,
    justifyContent: 'center',
  },
  slideWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardShadowWrap: {
    shadowColor: '#2C2724',
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 22,
    elevation: 6,
  },
  captureCanvas: {
    overflow: 'hidden',
    position: 'relative',
  },
  fillImage: {
    width: '100%',
    height: '100%',
  },

  // ── Template 1: Polaroid ──
  polaroidStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 18,
    paddingBottom: 10,
  },
  polaroidFrame: {
    width: '62%',
    aspectRatio: 0.72,
    backgroundColor: '#FFFFFF',
    paddingTop: 10,
    paddingHorizontal: 10,
    paddingBottom: 30,
    borderWidth: 1,
    borderColor: '#F0ECE4',
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
    elevation: 5,
    transform: [{ rotate: '-1deg' }],
  },
  polaroidImageBox: {
    flex: 1,
    backgroundColor: '#EFEAE0',
    overflow: 'hidden',
  },
  polaroidFooterWrap: {
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  thinDivider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
    marginBottom: 8,
  },
  footerColumns: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  footerLeftCol: {
    flexShrink: 0,
  },
  footerRightCol: {
    flex: 1,
    alignItems: 'flex-end',
  },
  courierTiny: {
    fontSize: 8.5,
    lineHeight: 12,
    fontFamily: 'Courier',
  },
  courierTinyRight: {
    fontSize: 8.5,
    lineHeight: 12,
    fontFamily: 'Courier',
    textAlign: 'right',
  },
  emptyPaperInner: {
    flex: 1,
    backgroundColor: '#FAF7F1',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
  },
  emptyPaperText: {
    fontSize: 12,
    lineHeight: 19,
    color: '#3E3834',
    fontFamily: 'Courier',
    textAlign: 'center',
  },

  // ── Template 2: Collage ──
  collageCenterStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  collageTextTape: {
    backgroundColor: '#FAF7F1',
    paddingHorizontal: 12,
    paddingVertical: 7,
    maxWidth: '90%',
    transform: [{ rotate: '1.8deg' }],
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
    marginBottom: 18,
  },
  collageTextTapeCopy: {
    fontSize: 11,
    color: '#2C2724',
    fontFamily: 'Courier',
    textAlign: 'center',
  },
  collageStickerWrap: {
    width: 116,
    height: 116,
    borderRadius: 28,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    backgroundColor: '#FAF7F1',
    transform: [{ rotate: '-4deg' }],
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 12,
    elevation: 6,
  },
  collageStickerImg: {
    width: '100%',
    height: '100%',
  },
  collageDateStamp: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 5,
  },
  collageDateText: {
    fontSize: 16,
    fontFamily: 'Courier',
    color: '#2C2724',
    letterSpacing: 0.5,
  },
  collageLocationTag: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    backgroundColor: 'rgba(250, 247, 241, 0.92)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    transform: [{ rotate: '2deg' }],
  },
  collageLocationText: {
    fontSize: 8.5,
    fontFamily: 'Courier',
    color: '#6E665E',
    letterSpacing: 1.2,
  },

  // ── Template 3: Photostrip ──
  photostripCanvas: {
    padding: 8,
    paddingBottom: 12,
  },
  photostripBody: {
    flex: 1,
    gap: 6,
  },
  photostripFrame: {
    flex: 1,
    backgroundColor: '#EFEAE0',
    overflow: 'hidden',
  },
  photostripFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingTop: 9,
    paddingHorizontal: 2,
    gap: 12,
  },

  // ── Template 4: Editorial Paper Note ──
  editorialCanvas: {
    padding: 18,
  },
  editorialTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  editorialMeta: {
    fontSize: 10,
    fontFamily: 'System',
    fontWeight: '600',
  },
  editorialImageWrap: {
    width: '100%',
    height: 126,
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 12,
    backgroundColor: '#EBE5DC',
  },
  editorialTitle: {
    fontSize: 14,
    fontWeight: '700',
    fontFamily: 'Courier',
    marginBottom: 6,
  },
  editorialBody: {
    fontSize: 12.5,
    lineHeight: 19,
    fontFamily: 'Courier',
  },
  editorialFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    gap: 8,
  },
  editorialMediaTag: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  editorialMediaText: {
    fontSize: 10,
    fontFamily: 'System',
    flexShrink: 1,
  },
  editorialBrand: {
    fontSize: 10,
    fontFamily: 'Courier',
    letterSpacing: 0.6,
  },

  // ── Dots & Bottom Buttons ──
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 16,
    marginBottom: 20,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D6CFC2',
  },
  dotActive: {
    backgroundColor: '#2C2724',
  },
  bottomActions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 12,
  },
  customiseBtn: {
    flex: 1,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FAF7F1',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#2C2724',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
  },
  customiseText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#2C2724',
    fontFamily: 'System',
  },
  shareBtn: {
    flex: 1,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#73685E',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#2C2724',
    shadowOpacity: 0.14,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
  },
  shareText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FAF7F1',
    fontFamily: 'System',
  },

  // ── Overlays (Customise & Share Action Sheet) ──
  sheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 50,
    backgroundColor: 'rgba(0,0,0,0.32)',
    justifyContent: 'flex-end',
  },
  bottomSheet: {
    backgroundColor: '#FAF7F1',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 34,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2C2724',
    fontFamily: 'System',
  },
  sheetLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#8A8077',
    fontFamily: 'System',
    letterSpacing: 0.6,
    marginBottom: 8,
    marginTop: 6,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  toggleChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#EFEAE0',
    alignItems: 'center',
  },
  toggleChipActive: {
    backgroundColor: '#73685E',
  },
  toggleChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#5C5248',
    fontFamily: 'System',
  },
  toggleChipTextActive: {
    color: '#FAF7F1',
  },
  actionSheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  actionIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#EFEAE0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionRowTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#2C2724',
    fontFamily: 'System',
  },
  actionRowSub: {
    fontSize: 12,
    color: '#8A8077',
    fontFamily: 'System',
    marginTop: 1,
  },
  sheetDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#E5DED3',
    marginLeft: 50,
  },
});
