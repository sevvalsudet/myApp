# Fragments 📓

**Fragments** is a personal, offline-first mobile journaling application designed to help users capture daily thoughts, reflections, and photo memories simply and privately.

Developed as a Final Project for the **Mobile Application Development** university course.

---

## 🌟 Key Features (Planned)
- **Daily Journaling**: Write and organize personal journal entries with timestamps.
- **Photo Attachments**: Attach photos from the device camera roll using Expo ImagePicker.
- **100% Offline & Private**: All data and images are stored locally on the device (no cloud backend, no account required).
- **Local SQLite Database**: Fast and reliable structured data storage with Expo SQLite.
- **Intuitive UI & Navigation**: Clean, minimal, distraction-free interface built with Expo Router.

---

## 🛠️ Tech Stack
- **Framework**: [React Native](https://reactnative.dev/) with [Expo](https://expo.dev/) (SDK 58)
- **Language**: JavaScript (ES6+)
- **Navigation**: [Expo Router](https://docs.expo.dev/router/introduction/) (File-based routing)
- **Database / Local Storage**: [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/)
- **Media & File Storage**: [Expo ImagePicker](https://docs.expo.dev/versions/latest/sdk/imagepicker/) & [Expo FileSystem](https://docs.expo.dev/versions/latest/sdk/filesystem/)

---

## 📂 Project Structure
```text
myApp/
├── app/                  # Expo Router file-based screens and layouts
│   ├── _layout.js        # Root navigation stack configuration
│   ├── (tabs)/           # Bottom tab screens
│   │   ├── _layout.js    # Tab bar configuration (Journal & About)
│   │   ├── index.js      # Journal timeline screen
│   │   └── about.js      # About / Project info screen
│   └── entry/            # Entry creation & detail flows
│       ├── create.js     # New entry form screen
│       └── [id].js       # View & edit entry screen
├── components/           # Reusable UI components (CustomButton, JournalCard, EmptyState)
├── constants/            # Theme, colors and styling constants
├── database/             # SQLite database operations & schema (db.js)
├── utils/                # Helper utilities (dateUtils, fileUtils)
├── assets/               # Static assets (app icon, splash images)
├── app.json              # Expo application configuration
├── package.json          # Project metadata and installed dependencies
└── README.md             # Project documentation
```

---

## 🚀 Getting Started

### Prerequisites
1. Install [Node.js](https://nodejs.org/) (v18 or newer recommended).
2. Install the **Expo Go** application on your mobile device:
   - [iOS (App Store)](https://apps.apple.com/app/expo-go/id982107779)
   - [Android (Google Play Store)](https://play.google.com/store/apps/details?id=host.exp.exponent)

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/sevvalsudet/myApp.git
   cd myApp
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the Expo development server:
   ```bash
   npx expo start
   ```

4. Run the app:
   - **On iPhone / Android**: Open the Camera app (iOS) or Expo Go app (Android) and scan the QR code displayed in your terminal.
   - **On iOS Simulator** (Mac): Press `i` in the terminal.
