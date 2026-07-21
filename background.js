// Background Service Worker for Browser Notification Reminders

// Offscreen Document Manager for Playing Audio in Background Service Worker
async function ensureOffscreenDocument() {
    if (await chrome.offscreen.hasDocument()) {
        return;
    }
    try {
        await chrome.offscreen.createDocument({
            url: 'offscreen.html',
            reasons: ['AUDIO_PLAYBACK'],
            justification: 'Play soft notification sound chime when reminders trigger in background'
        });
    } catch (err) {
        console.error("Offscreen document creation error:", err);
    }
}

async function playBackgroundSound() {
    try {
        const { settings = {} } = await chrome.storage.local.get(['settings']);
        if (settings.sound_enabled === false) return;

        const vol = (settings.sound_volume !== undefined ? settings.sound_volume : 50) / 100;
        if (vol <= 0) return;

        await ensureOffscreenDocument();
        chrome.runtime.sendMessage({ action: 'PLAY_CHIME', volume: vol });
    } catch (err) {
        console.error("Background sound trigger error:", err);
    }
}

// Initialize default storage on install
chrome.runtime.onInstalled.addListener(async () => {
    console.log("[Background Worker] Reminder extension installed.");

    const { reminders, logs } = await chrome.storage.local.get(['reminders', 'logs']);

    if (!reminders || reminders.length === 0) {
        const defaultReminder = {
            id: Date.now(),
            title: "Hourly Reminder",
            description: "Automated hourly notification reminder",
            repeat_type: "hourly",
            interval_value: 1,
            time_of_day: "00:50",
            weekdays: "0,1,2,3,4,5,6",
            enabled: 1,
            last_run: null,
            created_at: new Date().toISOString()
        };
        await chrome.storage.local.set({ reminders: [defaultReminder] });
    }

    if (!logs) {
        await chrome.storage.local.set({ logs: [] });
    }

    // Set up repeating alarm every 1 minute
    chrome.alarms.create('check_reminders_alarm', { periodInMinutes: 1 });
});

// Alarm Listener
chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === 'check_reminders_alarm') {
        await checkDueReminders();
    }
});

// Check Due Reminders Logic
async function checkDueReminders() {
    const { reminders = [] } = await chrome.storage.local.get(['reminders']);
    const now = new Date();
    const currentDay = (now.getDay() + 6) % 7; // Convert 0=Sun..6=Sat to 0=Mon..6=Sun
    const currentHour = now.getHours();
    const currentMin = now.getMinutes();

    const minFormatted = String(currentMin).padStart(2, '0');
    const hourFormatted = String(currentHour).padStart(2, '0');
    const currentMinuteStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')} ${hourFormatted}:${minFormatted}`;

    let updated = false;

    for (let reminder of reminders) {
        if (!reminder.enabled) continue;

        const timeStr = reminder.time_of_day || "00:00";
        const [targetH, targetM] = timeStr.split(':').map(Number);
        const weekdays = (reminder.weekdays || "0,1,2,3,4,5,6").split(',').map(Number);

        // Check weekday match
        if (!weekdays.includes(currentDay)) continue;

        // Check frequency & minute match
        const repeatType = reminder.repeat_type || 'hourly';
        const intervalVal = Math.max(1, parseInt(reminder.interval_value || 1));

        if (repeatType === 'interval_minutes') {
            const minDiff = (currentMin - targetM + 60) % intervalVal;
            if (minDiff !== 0) continue;
        } else {
            if (currentMin !== targetM) continue;

            if (repeatType === 'daily') {
                if (currentHour !== targetH) continue;
            } else if (repeatType === 'interval_hours') {
                if (intervalVal > 1) {
                    if ((currentHour - targetH) % intervalVal !== 0) continue;
                }
            }
        }

        // Avoid duplicate send in the exact same minute
        if (reminder.last_run && reminder.last_run.startsWith(currentMinuteStr)) {
            continue;
        }

        // Dispatch Native Browser Notification & Sound
        console.log(`[Alarm Trigger] Sending browser notification & sound: ${reminder.title}`);
        
        // Play soft chime sound in background via Offscreen Document
        playBackgroundSound();

        // Dispatch Native Notification
        sendBrowserNotification(reminder.title, reminder.description);

        reminder.last_run = currentMinuteStr;
        updated = true;

        await recordLog(reminder.id, reminder.title, 'SUCCESS', 'Browser Notification Displayed');
    }

    if (updated) {
        await chrome.storage.local.set({ reminders });
    }
}

// Native Chrome Desktop Browser Notification Helper
function sendBrowserNotification(title, message = "") {
    const notificationId = 'reminder_' + Date.now();
    const options = {
        type: 'basic',
        iconUrl: chrome.runtime.getURL('icon128.png'),
        title: title,
        message: message || "This is your scheduled notification reminder.",
        priority: 2,
        requireInteraction: true
    };

    chrome.notifications.create(notificationId, options, (createdId) => {
        if (chrome.runtime.lastError) {
            console.warn("Primary notification failed, retrying without icon:", chrome.runtime.lastError.message);
            delete options.iconUrl;
            chrome.notifications.create(notificationId + '_fallback', options);
        } else {
            console.log("Chrome notification created with ID:", createdId);
        }
    });
}

// Log Recording Helper
async function recordLog(reminderId, reminderTitle, status, details) {
    const { logs = [] } = await chrome.storage.local.get(['logs']);
    const newLog = {
        id: Date.now(),
        reminder_id: reminderId,
        reminder_title: reminderTitle,
        status: status,
        details: details,
        timestamp: new Date().toLocaleString()
    };
    const updatedLogs = [newLog, ...logs].slice(0, 50);
    await chrome.storage.local.set({ logs: updatedLogs });
}

// Runtime Messages Listener from Popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'TEST_TRIGGER') {
        const { title, description } = request;
        playBackgroundSound();
        sendBrowserNotification(`[TEST] ${title}`, description);
        recordLog(request.reminder_id || 0, title, 'SUCCESS', 'Test Notification Displayed');
        sendResponse({ success: true, message: "Browser notification sent." });
        return true;
    }
});
