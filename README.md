<p align="center">
  <img src="assets/icon.png" alt="Planory App Icon" width="88" />
</p>

# Planory

> Plan your days & Write your story.

Planory is a mobile planner and personal journal app built with React Native and Expo. Developed as a final project for the Mobile Application Development course.

## 1. Project Description

Planory combines a daily planner and a personal journal in a single offline-first mobile app. Users can schedule events with reminders and repeating routines, write journal entries with photos, music previews, movies, and quotes, organize content into custom notebooks, export entries as shareable image cards, and use optional Gemini AI tools for writing prompts and schedule suggestions.

All user data (entries, events, notebooks, photos, and settings) is stored locally on the device using SQLite and the local file system, with no account required.

## 2. Problem and Motivation

Most mobile apps treat planning and journaling as completely separate tasks:
- Task managers focus only on schedules and checklists, without space for daily reflection.
- Diary apps are disconnected from what happened during the user's day, which often makes it hard to decide what to write.

Planory connects both workflows in one place:
- Daily planner events can be used to generate relevant journal writing prompts.
- Recent journal notes and schedule load help suggest breaks or lighter schedules on low-energy days.
- Photos, music previews, movie posters, and exportable image cards make it easy to save and share daily memories.

### Target User Group
Planory is built for busy young adults (ages 18 to 35), digital journaling and culture lovers, and anyone looking for a calmer alternative to rigid task apps who wants to organize daily routines while capturing personal moments, songs, movies, and photos in one private space.

## 3. Technologies Used

### Core Framework & Navigation
- **React Native (`0.88.1`) & React (`19.3.0`)**: Cross-platform mobile UI
- **Expo (`~58.1.0`) & Expo Go**: Development environment and native modules
- **Expo Router (`~58.0.33`)**: File-based stack and tab navigation
- **@expo/vector-icons (`^15.0.2`)**: Feather, Ionicons, and MaterialCommunityIcons

### Local Storage, Media & Device Features
- **Expo SQLite (`~58.0.18`)**: Local relational database (`notebooks`, `entries`, `events`, `settings`)
- **Expo FileSystem (`~58.0.15`)**: Local image persistence and iOS container path resolution
- **Expo ImagePicker (`~58.0.10`)**: Multi-photo selection from the device gallery (up to 5 photos per note)
- **Expo Audio (`~58.0.12`)**: 10-second in-app music preview playback
- **Expo Notifications (`~58.1.10`)**: Local reminder notifications for scheduled events
- **Expo Linear Gradient**: Smooth fade transitions and share card backgrounds
- **React Native View Shot, Expo Media Library & Expo Sharing**: Capturing share cards as PNG images, saving to the photo library, and sharing to other apps

### External APIs
- **Google Gemini Interactions API (`v1`, `gemini-3.5-flash-lite` / `gemini-4-hydrogen`)**: Journal prompts, natural-language event parsing, energy-based day rebalancing, and care suggestions (`store: false`)
- **iTunes Search API**: Song search, album covers, and audio preview URLs
- **TMDB API (`/3/search/multi`)**: Movie and TV series search and poster images

## 4. Implemented Features

### Journal & Media
- **Timeline Journal**: Date-grouped entries with a 14-day date strip, keyword search, sorting, notebook filtering, and backdated entry support.
- **Photos, Music, Movies & Quotes**: Attach up to 5 local photos, search songs with 10-second audio previews (iTunes), search movies/series with posters (TMDB), and add quotes. Entries can be saved with media only.
- **Reading & Editing**: Tap an entry to open reading mode, and tap the note area to switch to edit mode.
- **Calendar Archive Grid**: Full-screen archive with `All`, `Movie`, and `Music` views.

### Planner & Routines
- **Monthly Calendar**: Marks today, selected days, days with pending events, and days where all events are completed.
- **Relative Dates & Repeating Events**: Displays nearby dates as `Today`, `Tomorrow`, `In 2 days`, or `Yesterday`, and supports `Daily`, `Weekdays`, `Weekly`, and `Monthly` routines that auto-create the next occurrence when completed.
- **Completed Drawer & Reminders**: Expandable upcoming list, collapsible `completed` section, optional time wheel picker, swipe-to-delete with Undo, and local notification reminders.

### Gemini AI Features
- **Journal Prompts**: Suggests a writing question based on today's events, attached media, or time of day, with a refresh option that avoids repeating previous prompts.
- **Natural-Language Quick Add**: Parses a single sentence into event fields (title, date, time, repeat, and reminder).
- **Energy Rebalancer**: Suggests postponing or simplifying today's pending tasks based on the selected energy level.
- **Care Suggestion**: Uses recent journal entries and upcoming events to suggest a break that can be added to the planner in one tap.

### Share Cards, Notebooks & Settings
- **Image Share Studio**: Exports any journal entry as a `polaroid`, `collage`, `photostrip`, or `paper note` card with customization toggles, **Save to Image**, and native sharing.
- **Notebooks & Settings**: Manage Journal and Planner notebooks, set a display name for the home greeting, toggle AI features, choose AI response language (`Auto`, `Türkçe`, `English`), and view Privacy Policy, Terms of Use, and Contact info.

## 5. Application Screens

| Screen | Route | Purpose |
| :--- | :--- | :--- |
| **Home** | `app/(tabs)/index.js` | Daily greeting, plan/note summary, AI care suggestion, today's plans, and recent journal cards. |
| **Journal** | `app/(tabs)/journal.js` | Journal timeline, date strip, notebook filter, search, archive grid, and card sharing. |
| **Planner** | `app/(tabs)/planner.js` | Monthly calendar, planner switcher, AI energy rebalancer, upcoming events, and completed list. |
| **Notebooks** | `app/(tabs)/notebooks.js` | Shelf view of Journal and Planner notebooks with create and edit modals. |
| **Create / Edit Entry** | `app/entry/create.js` | Entry editor with AI prompts, multi-photo picker, music/movie search, and quotes. |
| **Entry Detail** | `app/entry/[id].js` | Reading view with audio preview, media cards, tap-to-edit, and share studio. |
| **Notebook Detail** | `app/notebook/[id].js` | List of journal entries or planner events inside a selected notebook. |
| **Settings** | `app/settings.js` | Profile name, Gemini AI toggle and language setting, Privacy Policy, Terms, and Contact info. |

## 6. Local Database Structure

Planory stores structured data in an on-device SQLite database (`fragments.db`) initialized and migrated in `database/db.js`.

### `notebooks`
| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `INTEGER PRIMARY KEY AUTOINCREMENT` | Unique notebook ID |
| `name` | `TEXT NOT NULL` | Notebook title |
| `coverColor` | `TEXT NOT NULL` | Hex cover color |
| `type` | `TEXT NOT NULL` | `'journal'` or `'planner'` |
| `coverDesign` | `TEXT NOT NULL` | Cover style (`classic`, `plain`, `framed`, `ribbon`, `banded`, `spiral`, `minimal`, `tabbed`) |
| `createdAt` | `TEXT NOT NULL` | ISO 8601 timestamp |

### `entries`
| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `INTEGER PRIMARY KEY AUTOINCREMENT` | Unique entry ID |
| `title` | `TEXT` | Optional entry title |
| `content` | `TEXT NOT NULL` | Main journal text (can be empty for media-only entries) |
| `createdAt` | `TEXT NOT NULL` | ISO 8601 timestamp (supports backdated entries) |
| `mood` | `TEXT` | Optional mood tag |
| `notebookId` | `TEXT` | Parent journal notebook ID |
| `photoUri` | `TEXT` | JSON array of local photo file URIs |
| `songOfTheDay` | `TEXT` | Song label (`Title - Artist`) |
| `songCoverUri` | `TEXT` | Album artwork URL |
| `songPreviewUrl` | `TEXT` | 10-second audio preview URL |
| `movieOfTheDay` | `TEXT` | Movie or series title |
| `movieCoverUri` | `TEXT` | TMDB poster URL |
| `quote` | `TEXT` | Optional quote text |

### `events`
| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `INTEGER PRIMARY KEY AUTOINCREMENT` | Unique event ID |
| `title` | `TEXT NOT NULL` | Event title |
| `description` | `TEXT` | Optional notes |
| `date` | `TEXT NOT NULL` | Local date key (`YYYY-MM-DD`) |
| `time` | `TEXT NOT NULL` | Optional 24-hour time (`HH:MM`) or empty string |
| `reminder` | `INTEGER NOT NULL` | `0` (off) or `1` (on) |
| `notificationId` | `TEXT` | Expo Notifications ID |
| `isCompleted` | `INTEGER NOT NULL` | `0` (pending) or `1` (completed) |
| `notebookId` | `TEXT` | Parent planner notebook ID |
| `repeat` | `TEXT NOT NULL` | `'none'`, `'daily'`, `'weekdays'`, `'weekly'`, or `'monthly'` |
| `createdAt` | `TEXT NOT NULL` | ISO 8601 timestamp |

### `settings`
| Column | Type | Description |
| :--- | :--- | :--- |
| `key` | `TEXT PRIMARY KEY` | Setting name (`userName`, `aiEnabled`, `aiLanguage`) |
| `value` | `TEXT` | Stored value |

Selected photos are copied to `FileSystem.documentDirectory` in `utils/fileUtils.js`. Stored paths are automatically rebased to the active app container directory on load so photos stay accessible across iOS / Expo Go container updates.

## 7. Installation Instructions

### Prerequisites
- Node.js v18 or newer
- npm
- Expo Go app on iOS or Android

### Setup
1. Clone the repository:
   ```bash
   git clone https://github.com/sevvalsudet/myApp.git
   cd myApp
   ```
2. Install dependencies:
   ```bash
   npm install --legacy-peer-deps
   ```
3. (Optional) Create a `.env` file in the project root for live TMDB and Gemini features:
   ```env
   EXPO_PUBLIC_TMDB_API_KEY=your_tmdb_api_key_here
   EXPO_PUBLIC_GEMINI_API_KEY=your_gemini_api_key_here
   ```
   Without API keys, the app runs offline with local fallback prompts and iTunes music search still works without a key.

## 8. How to Run with Expo Go

1. Start the Expo development server:
   ```bash
   npx expo start -c
   ```
2. Open on a physical device (same Wi-Fi network, or use `npx expo start --tunnel`):
   - **iOS**: Scan the terminal QR code with the Camera app to open in [Expo Go](https://apps.apple.com/app/expo-go/id982107779).
   - **Android**: Open [Expo Go](https://play.google.com/store/apps/details?id=host.exp.exponent) and scan the QR code.
3. Or launch a simulator from the terminal (`i` for iOS Simulator, `a` for Android Emulator).
4. Run unit tests:
   ```bash
   npm test
   ```

## 9. Project Structure

```text
myApp/
├── app/                                 # Expo Router screens and layouts
│   ├── _layout.js                       # Root stack navigator and DB initialization
│   ├── settings.js                      # Settings screen (profile, AI options, legal)
│   ├── (tabs)/                          # Bottom tab navigator
│   │   ├── _layout.js                   # Tab bar configuration
│   │   ├── index.js                     # Home screen
│   │   ├── journal.js                   # Journal timeline screen
│   │   ├── planner.js                   # Planner calendar and events screen
│   │   └── notebooks.js                 # Notebooks gallery screen
│   ├── entry/
│   │   ├── create.js                    # Create and edit entry screen
│   │   └── [id].js                      # Entry detail reading screen
│   ├── notebook/
│   │   └── [id].js                      # Notebook detail screen
│   └── calendar/
│       └── [date].js                    # Date detail route
├── components/                          # Reusable UI components and modals
│   ├── BottomFadeOverlay.js             # LinearGradient fade above tab bar
│   ├── EmptyState.js                    # Empty state placeholder
│   ├── EnergyRebalanceModal.js          # AI energy-based day rebalancing modal
│   ├── EventFormModal.js                # Event create/edit modal with Quick Fill and Repeat
│   ├── JournalArchiveGridModal.js       # Full-screen All / Movie / Music archive grid
│   ├── JournalShareModal.js             # Share card studio (4 templates + image export)
│   ├── MoviePreviewCard.js              # Movie/series poster card
│   ├── NotebookFormModal.js             # Notebook create/edit modal
│   ├── RealisticNotebookCover.js        # Notebook cover renderer
│   ├── SongPreviewCard.js               # Album cover with 10s audio preview player
│   └── SwipeableEventRow.js             # Swipe-to-delete event row
├── constants/
│   ├── colors.js                        # App color palette
│   └── moods.js                         # Mood definitions
├── database/
│   └── db.js                            # SQLite schema, migrations, and CRUD helpers
├── utils/
│   ├── dateUtils.js                     # Calendar grid, relative dates, and repeat logic
│   ├── fileUtils.js                     # Local photo storage and iOS path resolution
│   ├── geminiService.js                 # Gemini Interactions API client and fallbacks
│   ├── mediaCatalog.js                  # iTunes and TMDB API search helpers
│   └── notificationUtils.js             # Local notification scheduling
├── tests/
│   └── utils.test.mjs                   # Unit tests for date, repeat, and AI helpers
├── assets/                              # App icons and splash images
├── app.json                             # Expo configuration
├── package.json                         # Dependencies and scripts
└── README.md                            # Project documentation
```
