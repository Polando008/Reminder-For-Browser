# 🔔 Reminder - Smart Scheduled Browser Notifications

> A lightweight, open-source Google Chrome Extension (Manifest V3) for scheduling automated browser notification reminders with custom repeat rules, sound volume control, and 100% local privacy.

[![Chrome Web Store](https://img.shields.io/badge/Chrome-Extension-blue?logo=googlechrome)](https://github.com/Polando008/Reminder-For-Browser)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-success)](https://developer.chrome.com/docs/extensions/mv3/intro/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## ✨ Features

- **🔔 Native Desktop Notifications:** Uses Chrome's native notification engine (`chrome.notifications` API) to deliver system banner alerts across all desktop apps.
- **🔊 Soft Chime Sound & Volume Control:** Built-in Web Audio API warm chime synthesizer with adjustable volume slider (0% – 100%) and instant sound preview.
- **⏰ Flexible Repeat Rules:**
  - **Every X Minutes:** `5m`, `10m`, `15m`, `20m`, `30m`, `45m` (e.g. repeat every 15 mins relative to `:02`).
  - **Hourly:** Every hour at your target minute (e.g. `00:50`).
  - **Every X Hours:** `2h`, `3h`, `4h`, `6h`, `8h`, `12h` (e.g. every 4 hours starting at `03:50`).
  - **Daily:** Once per day at a specific 24-hour time.
- **📅 Weekday Selector:** Choose active days (All Days, Weekdays Mon-Fri, Weekends Sat-Sun, or custom days).
- **⏱️ Live Schedule Preview:** Calculates and displays sample upcoming trigger times before you save.
- **🔒 100% Privacy & Local Storage:** Stores all schedules and logs locally in `chrome.storage.local`. No analytics, no tracking, no external servers.
- **⚡ Manifest V3 Background Worker:** Uses `chrome.alarms` and background `offscreen` audio documents to guarantee on-time delivery even when Chrome is minimized or closed in the background.

---

## 🛠️ How to Install in Google Chrome

1. Clone or download this repository:
   ```bash
   git clone https://github.com/Polando008/Reminder-For-Browser.git
   ```
2. Open Google Chrome and navigate to **`chrome://extensions/`**
3. Enable **Developer mode** toggle in the top-right corner.
4. Click **Load unpacked** in the top-left corner.
5. Select the `chrome_extension` folder from the cloned repository.

---

## 🚀 Usage

1. Click the **Reminder** icon in your Chrome toolbar.
2. Click **+ Add New** to create a reminder schedule.
3. Choose your 24-hour time (`HH:MM`), select repeat frequency, and pick active weekdays.
4. Click **Save Schedule**.
5. Customize volume settings under the **Settings** tab and test your sound preview anytime!

---

## 📂 Project Structure

```
Reminder-For-Browser/
├── chrome_extension/
│   ├── manifest.json       # Manifest V3 extension configuration
│   ├── background.js      # Service worker & background alarm dispatcher
│   ├── offscreen.html      # Offscreen Audio Document container
│   ├── offscreen.js        # Web Audio API chime synthesizer
│   ├── popup.html          # Extension popup UI template
│   ├── popup.css           # Dark Discord-inspired UI stylesheet
│   ├── popup.js            # Main controller & CRUD schedule manager
│   ├── icon16.png          # 16x16 icon
│   ├── icon32.png          # 32x32 icon
│   ├── icon48.png          # 48x48 icon
│   ├── icon128.png         # 128x128 icon
│   ├── cover_1200x800.png  # Chrome Web Store promo marquee banner
│   └── PRIVACY_POLICY.md   # Privacy Policy
└── PRIVACY_POLICY.md       # Root Privacy Policy
```

---

## 🔒 Privacy Policy

This extension respects your privacy. All schedules and logs remain strictly on your local machine. Read the complete [Privacy Policy](PRIVACY_POLICY.md).

---

## 📜 License

Distributed under the MIT License. See `LICENSE` for more information.
