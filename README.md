# Planory

> **Plan your days & Write your story.**

A calm, offline-first mobile **Planner & Personal Journal** application built with React Native and Expo.  
Developed as a Final Project for the **Mobile Application Development** university course.

---

## 1. Project Description

**Planory** brings daily planning and personal journaling together inside one cohesive, minimalist mobile application. Instead of splitting schedules and memories across separate tools, users can plan their day with repeating routines and reminders, reflect through rich multimedia journal entries (photos, playable music snippets, movies/series, and quotes), organize everything into customizable notebooks, export aesthetic shareable story cards, and receive gentle, context-aware assistance powered by the **Gemini API**.

All user data—journals, photos, events, notebooks, and preferences—is stored **locally on the device** using SQLite and the local file system, ensuring fast offline access and complete privacy without requiring an account.

---

## 2. Problem and Motivation

Most productivity and reflection apps force users into one of two extremes:
- **Rigid task managers** that focus purely on checklists and deadlines while ignoring emotional context, energy levels, and personal reflection.
- **Standalone diary apps** that are disconnected from what actually happened during the user's day, leaving users staring at a blank page wondering what to write.

**Planory** bridges these two worlds:
- Daily schedules directly inspire personal reflection (e.g., AI-generated journaling prompts tailored to today's completed or upcoming events).
- Recent journal entries inform gentler planning (e.g., proactive self-care break suggestions and an energy-aware day rebalancer when the user feels low on energy).
- Media memories (songs with 10-second audio previews and movie/TV posters) and shareable image templates turn everyday notes into lasting keepsakes.

---

## 3. Technologies Used

### Core Framework & Navigation
- **React Native (`0.88.1`) & React (`19.3.0`)** — Cross-platform mobile UI framework
- **Expo (`~58.1.0`) & Expo Go** — Rapid development, native module ecosystem, and mobile testing
- **Expo Router (`~58.0.33`)** — File-based stack and bottom-tab navigation
- **@expo/vector-icons (`^15.0.2`)** — Monochrome Feather, Ionicons, and MaterialCommunityIcons

### Local Storage, Media & Native Capabilities
- **Expo SQLite (`~58.0.18`)** — Synchronous local relational database (`notebooks`, `entries`, `events`, `settings`)
- **Expo FileSystem (`~58.0.15`)** — Permanent local storage of attached photos with automatic iOS container path rebasing
- **Expo ImagePicker (`~58.0.10`)** — Multi-photo gallery selection (up to 5 photos per journal entry)
- **Expo Audio (`~58.0.12`)** — 10-second in-app music preview playback
- **Expo Notifications (`~58.1.10`)** — Scheduled local push reminders for planner events
- **Expo Linear Gradient** — Native GPU-smoothed bottom fade transitions and collage card backdrops
- **React Native View Shot, Expo Media Library & Expo Sharing** — High-resolution PNG card capture, direct save to Photos, and native social sharing

### External APIs
- **Google Gemini Interactions API (`v1`, `gemini-3.5-flash-lite` / `gemini-4-hydrogen`)** — Context-aware journal prompts, natural-language event parsing, energy-based day rebalancing, and journal-to-planner care suggestions (`store: false` for privacy)
- **iTunes Search API** — Live song search, album artwork, and audio preview URLs
- **TMDB API (`/3/search/multi`)** — Live movie & TV series search and poster artwork

---

## 4. Implemented Features

### Personal Journaling & Rich Media
- **Timeline Journal**: Warm cream paper aesthetic with a horizontal 14-day date strip, entry indicator dots, live keyword search, sort order toggle, and notebook filtering.
- **Backdated Entries**: Select any past date from the date strip or full-screen calendar archive to write entries directly on that date.
- **Multi-Photo Attachments**: Attach up to 5 photos per note stored permanently in the device's document directory; automatic adaptive sizing (single photo vs. multi-photo horizontal strip).
- **Live Music Search & 10s Preview**: Search tracks via iTunes API, attach album cover art, and play a 10-second preview directly on the card.
- **Live Movie & Series Search**: Search films and TV shows via TMDB API and display 2:3 poster cards.
- **Quotes & Media-Only Entries**: Add styled italic quotes with live preview before saving; entries can be saved with media alone (no text required).
- **Reading & Quick-Edit Flow**: Tap any note in Journal to open reading mode; tap anywhere on the reading canvas to enter edit mode.
- **Full-Screen Calendar Archive Grid**: Switch between `All` (7-column monthly grid showing photos or content-type icons), `Movie` (3-column poster archive), and `Music` (4-column album archive).

### Planner & Routines
- **Interactive Monthly Calendar**: Apple Calendar-inspired layout with a red circle for today, dark charcoal for the selected day, subtle red dots for pending days, and **green dots** when all events on a day are completed.
- **Relative Date Formatting**: Nearby dates automatically display as `Today`, `Tomorrow`, `In 2 days`, or `Yesterday`.
- **iPhone Reminders-Style Repeating Routines**: Supports `Never`, `Daily`, `Weekdays`, `Weekly`, and `Monthly`. Completing a repeating event marks today's instance done and automatically creates the next occurrence.
- **Collapsible Completed Drawer**: Active upcoming events stay clean while all completed events (today and past) collapse neatly under `completed (X)`.
- **Swipe-to-Delete with Undo**: Swipe left on any event to delete with a 4-second Undo toast.
- **Local Notifications**: Schedule and cancel reminder alerts per event.

### Gemini AI Companion
- **Context-Aware Daily Journal Prompts (`✦ prompt me`)**: Generates a tailored reflection question using today's planner events, falling back to attached music/movies or time-of-day reflection, with one-tap refresh that avoids repeating previous questions.
- **Natural-Language Quick Add (`✦ fill`)**: Type a sentence like *"Her hafta içi 08:30 vitamin iç"* or *"Tomorrow 15:00 dentist"* inside the event form to auto-fill title, date, time, repeat schedule, and automatically enable reminder notifications.
- **Energy-Aware Day Rebalancer (`✦ Balance Today`)**: Choose `Low energy`, `Balanced`, or `Energized` to get supportive one-tap suggestions to postpone tasks to tomorrow or lighten them into 10-minute mini versions.
- **Journal + Planner Care Suggestion (`✦ care`)**: On the Home screen, Gemini reads recent journal fragments and schedule density to suggest a personalized self-care pause that can be added to Planner in one tap.

### Social Share Card Studio
- **4 Swipeable Image Templates**: Transform any journal entry into shareable **`polaroid`**, **`collage`**, **`photostrip`**, or **`paper note`** cards.
- **Customise & Export**: Toggle date, location, and text visibility, switch frame tones (`White`, `Cream`, `Charcoal`), and export via **Save to Image** (device Photos gallery), **Share Image** (Instagram Stories, WhatsApp, AirDrop), or **Share Text Only**.

### Notebooks & Settings
- **Journal & Planner Notebooks**: Create, customize (cover color + realistic cover designs), filter, edit, and safely delete notebooks with automatic entry/event reassignment.
- **Settings Screen**: Personalize your name for the Home screen greeting, toggle Gemini AI features on/off, select AI response language (`Auto`, `Türkçe`, `English`), and view Privacy Policy, Terms of Use, and Contact Us.

---

## 5. Application Screens

| Screen | Route | Purpose |
| :--- | :--- | :--- |
| **Home** | `app/(tabs)/index.js` | Personalized typewriter greeting, single-line daily summary (`plans left · notes today`), `✦ care` AI check-in, today's plans (up to 4), and horizontal Journal-styled memory cards. |
| **Journal** | `app/(tabs)/journal.js` | Warm cream timeline of entries, notebook picker modal, 14-day date strip, keyword search, archive grid trigger, and share studio trigger. |
| **Planner** | `app/(tabs)/planner.js` | Monthly calendar with red/green status dots, planner notebook switcher, `✦` energy rebalancer, selected-day events, upcoming events, and collapsible completed drawer. |
| **Notebooks** | `app/(tabs)/notebooks.js` | Shelf-style gallery of Journal and Planner notebooks with realistic covers and creation/editing modal. |
| **Create / Edit Entry** | `app/entry/create.js` | Distraction-free writing screen with transparent title input, Gemini `✦ prompt me` card, multi-photo picker, live iTunes music & TMDB movie search, and quote drawer. |
| **Entry Detail** | `app/entry/[id].js` | Seamless reading mode with playable 10s song preview, movie poster, multi-photo strip, tap-anywhere-to-edit, and share card studio trigger. |
| **Notebook Detail** | `app/notebook/[id].js` | Scoped view displaying all entries or planner events belonging to a specific notebook. |
| **Settings** | `app/settings.js` | Profile name for daily greeting, Gemini AI toggle & language selector, Privacy Policy, Terms of Use, and Contact Us. |

---

## 6. Local Database Structure

Planory uses **Expo SQLite** (`fragments.db`) with automatic schema initialization and safe `ALTER TABLE` column migrations in `database/db.js`.

### `notebooks`
| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `INTEGER PRIMARY KEY AUTOINCREMENT` | Unique notebook ID |
| `name` | `TEXT NOT NULL` | Display name of the notebook |
| `coverColor` | `TEXT NOT NULL` | Hex cover color (default `#E6DCBF`) |
| `type` | `TEXT NOT NULL` | `'journal'` or `'planner'` |
| `coverDesign` | `TEXT NOT NULL` | Cover style (`minimal`, `lined`, `frame`, `grid`, etc.) |
| `createdAt` | `TEXT NOT NULL` | ISO 8601 creation timestamp |

### `entries` (Journal)
| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `INTEGER PRIMARY KEY AUTOINCREMENT` | Unique entry ID |
| `title` | `TEXT` | Optional entry title |
| `content` | `TEXT NOT NULL` | Main journal text (may be empty for media-only entries) |
| `createdAt` | `TEXT NOT NULL` | ISO 8601 timestamp (supports backdated entries) |
| `mood` | `TEXT` | Optional mood tag |
| `notebookId` | `TEXT` | Reference to parent journal notebook ID |
| `photoUri` | `TEXT` | JSON array string of local photo file URIs |
| `songOfTheDay` | `TEXT` | Selected song label (`Title - Artist`) |
| `songCoverUri` | `TEXT` | Album artwork URL |
| `songPreviewUrl` | `TEXT` | 10-second audio preview URL |
| `movieOfTheDay` | `TEXT` | Selected movie/series label |
| `movieCoverUri` | `TEXT` | TMDB poster URL |
| `quote` | `TEXT` | Optional quote text |

### `events` (Planner)
| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `INTEGER PRIMARY KEY AUTOINCREMENT` | Unique event ID |
| `title` | `TEXT NOT NULL` | Event title |
| `description` | `TEXT` | Optional notes or lighter-version instructions |
| `date` | `TEXT NOT NULL` | Local date key (`YYYY-MM-DD`) |
| `time` | `TEXT NOT NULL` | 24-hour time (`HH:MM`) |
| `reminder` | `INTEGER NOT NULL` | `0` (off) or `1` (notification enabled) |
| `notificationId` | `TEXT` | Expo Notifications identifier for cancellation |
| `isCompleted` | `INTEGER NOT NULL` | `0` (pending) or `1` (completed) |
| `notebookId` | `TEXT` | Reference to parent planner notebook ID |
| `repeat` | `TEXT NOT NULL` | `'none'`, `'daily'`, `'weekdays'`, `'weekly'`, or `'monthly'` |
| `createdAt` | `TEXT NOT NULL` | ISO 8601 creation timestamp |

### `settings`
| Column | Type | Description |
| :--- | :--- | :--- |
| `key` | `TEXT PRIMARY KEY` | Setting key (`userName`, `aiEnabled`, `aiLanguage`) |
| `value` | `TEXT` | Stored string value |

> **Local Photo Storage**: Selected images are copied into `FileSystem.documentDirectory` via `utils/fileUtils.js`. On load, `resolveLocalImageUri` automatically rebases stored paths onto the active app container directory so photos remain accessible across iOS / Expo Go container updates.

---

## 7. Installation Instructions

### Prerequisites
- **Node.js** v18 or newer ([nodejs.org](https://nodejs.org/))
- **npm** (included with Node.js)
- **Expo Go** installed on your iOS or Android device

### Setup Steps
1. **Clone the repository**
   ```bash
   git clone https://github.com/sevvalsudet/myApp.git
   cd myApp
   ```

2. **Install dependencies**
   ```bash
   npm install --legacy-peer-deps
   ```

3. **Configure environment variables (Optional for live TMDB & Gemini APIs)**  
   Create a `.env` file in the project root (`.env` is gitignored):
   ```env
   EXPO_PUBLIC_TMDB_API_KEY=your_tmdb_api_key_here
   EXPO_PUBLIC_GEMINI_API_KEY=your_gemini_api_key_here
   ```
   > Without API keys, the app still runs fully offline using curated fallback prompts and local functionality; iTunes music search works without an API key.

---

## 8. How to Run with Expo Go

1. **Start the Expo development server** (clear cache after editing `.env` or installing packages):
   ```bash
   npx expo start -c
   ```

2. **Open on your physical device**:
   - **iOS**: Install [Expo Go](https://apps.apple.com/app/expo-go/id982107779) from the App Store, open the iOS Camera app, and scan the QR code shown in the terminal.
   - **Android**: Install [Expo Go](https://play.google.com/store/apps/details?id=host.exp.exponent) from Google Play, open Expo Go, and tap **Scan QR code**.

3. **Or run on a local simulator**:
   - Press `i` in the terminal to launch **iOS Simulator** (macOS with Xcode).
   - Press `a` in the terminal to launch **Android Emulator**.

> Ensure your computer and mobile device are connected to the **same Wi-Fi network** (or run `npx expo start --tunnel` if on restricted networks).

---

## 9. Project Structure

```text
myApp/
├── app/                                 # Expo Router file-based navigation screens
│   ├── _layout.js                       # Root stack navigator & database initialization
│   ├── settings.js                      # Settings screen (profile, Gemini AI, legal/support)
│   ├── (tabs)/                          # Main 4-tab bottom navigator
│   │   ├── _layout.js                   # Tab bar styling (Home, Journal, Planner, Notebooks)
│   │   ├── index.js                     # Home dashboard (greeting, care AI, plans, memory cards)
│   │   ├── journal.js                   # Journal timeline, date strip, search & archive trigger
│   │   ├── planner.js                   # Monthly calendar, upcoming & collapsible completed events
│   │   └── notebooks.js                 # Journal & Planner notebook bookshelf gallery
│   ├── entry/
│   │   ├── create.js                    # Create / edit journal entry (AI prompt, photos, media)
│   │   └── [id].js                      # Entry reading view (tap-to-edit, audio preview, share)
│   ├── notebook/
│   │   └── [id].js                      # Notebook detail view (entries or planner events)
│   └── calendar/
│       └── [date].js                    # Date-specific detail route
├── components/                          # Reusable UI components & modals
│   ├── BottomFadeOverlay.js             # Native LinearGradient fade above bottom tab bar
│   ├── CustomButton.js                  # Reusable styled button
│   ├── EmptyState.js                    # Minimal empty state placeholder
│   ├── EnergyRebalanceModal.js          # Gemini energy-aware day rebalancing modal
│   ├── EventFormModal.js                # Event create/edit modal with AI Quick Fill & Repeat
│   ├── JournalArchiveGridModal.js       # Full-screen All / Movie (3-col) / Music (4-col) grid
│   ├── JournalCard.js                   # Reusable journal card component
│   ├── JournalShareModal.js             # Share card studio (Polaroid, Collage, Photostrip, Paper)
│   ├── MoviePreviewCard.js              # Borderless 2:3 movie/series poster card
│   ├── NotebookFormModal.js             # 2-step notebook creation & customization modal
│   ├── RealisticNotebookCover.js        # Tactile notebook cover renderer
│   ├── SongPreviewCard.js               # Borderless album cover with 10s expo-audio player
│   └── SwipeableEventRow.js             # Swipe-to-delete wrapper for planner events
├── constants/
│   ├── colors.js                        # Shared color palette (#F6F4F0, charcoal, taupe, accents)
│   ├── moods.js                         # Mood definitions
│   └── mockData.js                      # Reference sample data
├── database/
│   └── db.js                            # SQLite connection, migrations & CRUD operations
├── utils/
│   ├── dateUtils.js                     # Calendar grid builder, relative dates & repeat math
│   ├── fileUtils.js                     # Local photo saving, URI parsing & iOS path rebasing
│   ├── geminiService.js                 # Gemini Interactions API client & offline fallbacks
│   ├── mediaCatalog.js                  # iTunes Search API & TMDB API integration
│   └── notificationUtils.js             # Expo Notifications permission & reminder scheduling
├── assets/                              # App icons and splash screen images
├── app.json                             # Expo configuration (Planory)
├── package.json                         # Dependencies and scripts
└── README.md                            # Project documentation
```
