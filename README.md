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
- **Timeline Journal**: Date-grouped journal feed with a 14-day date strip, keyword search, sorting, notebook filtering, and backdated entry support.
- **Multi-Photo Attachments**: Attach up to 5 locally persisted photos per entry.
- **Music, Movies & Quotes**: Search songs via iTunes API with 10-second audio previews, search movies/series via TMDB API with poster cards, and attach styled quotes (media-only entries supported).
- **Reading & Quick-Edit Flow**: Tap any note to read and tap the content area to edit directly.
- **Calendar Archive Grid**: Full-screen archive with `All`, `Movie`, and `Music` views.

### Planner & Routines
- **Interactive Monthly Calendar**: Highlights today, selected days, pending event days, and fully completed days.
- **Relative Dates & Repeating Routines**: Human-friendly date labels (`Today`, `Tomorrow`, `Yesterday`) and recurring schedules (`Daily`, `Weekdays`, `Weekly`, `Monthly`) that automatically create the next occurrence upon completion.
- **Completed Drawer & Notifications**: Collapsible completed events section, swipe-to-delete with Undo, and scheduled local reminders.

### Gemini AI Companion
- **Context-Aware Journal Prompts**: Generates personalized writing questions based on today's events, attached media, or time of day, with non-repeating refresh.
- **Natural-Language Quick Add**: Parses plain text into structured event fields (title, date, time, repeat, and reminder).
- **Energy-Aware Day Rebalancer**: Suggests postponing or lightening today's tasks based on the user's selected energy level.
- **Care Suggestions**: Combines recent journal notes and schedule density to recommend a self-care break that can be added to the planner in one tap.

### Social Share Studio, Notebooks & Settings
- **Shareable Story Cards**: Convert any journal entry into customizable `polaroid`, `collage`, `photostrip`, or `paper note` cards and export via **Save to Image** or native sharing.
- **Notebooks & Settings**: Create and customize Journal/Planner notebooks, personalize the home greeting name, configure AI language/visibility, and access Privacy Policy, Terms of Use, and Contact info.

---

## 5. Application Screens

| Screen | Route | Purpose |
| :--- | :--- | :--- |
| **Home** | `app/(tabs)/index.js` | Daily greeting, plan/note summary, AI care check-in, today's plans, and recent journal cards. |
| **Journal** | `app/(tabs)/journal.js` | Journal timeline with date strip, notebook filter, keyword search, archive grid, and card sharing. |
| **Planner** | `app/(tabs)/planner.js` | Monthly calendar, planner switcher, AI energy rebalancer, upcoming events, and completed drawer. |
| **Notebooks** | `app/(tabs)/notebooks.js` | Shelf view of Journal and Planner notebooks with creation and customization controls. |
| **Create / Edit Entry** | `app/entry/create.js` | Note editor with AI writing prompts, multi-photo picker, music/movie search, and quotes. |
| **Entry Detail** | `app/entry/[id].js` | Reading view with audio preview, media cards, tap-to-edit, and share studio access. |
| **Notebook Detail** | `app/notebook/[id].js` | Scoped list of journal entries or planner events inside a selected notebook. |
| **Settings** | `app/settings.js` | User name personalization, Gemini AI preferences (toggle & language), and legal/support info. |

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
│   ├── EmptyState.js                    # Minimal empty state placeholder
│   ├── EnergyRebalanceModal.js          # Gemini energy-aware day rebalancing modal
│   ├── EventFormModal.js                # Event create/edit modal with AI Quick Fill & Repeat
│   ├── JournalArchiveGridModal.js       # Full-screen All / Movie (3-col) / Music (4-col) grid
│   ├── JournalShareModal.js             # Share card studio (Polaroid, Collage, Photostrip, Paper)
│   ├── MoviePreviewCard.js              # Borderless 2:3 movie/series poster card
│   ├── NotebookFormModal.js             # 2-step notebook creation & customization modal
│   ├── RealisticNotebookCover.js        # Tactile notebook cover renderer
│   ├── SongPreviewCard.js               # Borderless album cover with 10s expo-audio player
│   └── SwipeableEventRow.js             # Swipe-to-delete wrapper for planner events
├── constants/
│   ├── colors.js                        # Shared color palette (#F6F4F0, charcoal, taupe, accents)
│   └── moods.js                         # Mood definitions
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
