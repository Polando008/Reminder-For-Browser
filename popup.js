document.addEventListener('DOMContentLoaded', () => {
    const WEEKDAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    // DOM Elements
    const elements = {
        tabBtns: document.querySelectorAll('.tab-btn'),
        tabPanes: document.querySelectorAll('.tab-pane'),
        remindersContainer: document.getElementById('reminders-list-container'),
        countActive: document.getElementById('count-active'),
        
        // Modal
        modalReminder: document.getElementById('modal-reminder'),
        reminderForm: document.getElementById('reminder-form'),
        modalTitle: document.getElementById('modal-title'),
        reminderId: document.getElementById('reminder-id'),
        inputTitle: document.getElementById('input-title'),
        inputDesc: document.getElementById('input-desc'),
        inputTime: document.getElementById('input-time'),
        inputRepeatType: document.getElementById('input-repeat-type'),
        inputIntervalVal: document.getElementById('input-interval-val'),
        inputIntervalMinVal: document.getElementById('input-interval-min-val'),
        groupIntervalValue: document.getElementById('group-interval-value'),
        groupIntervalMinutes: document.getElementById('group-interval-minutes'),
        weekdayCheckboxes: document.querySelectorAll('input[name="weekday"]'),
        summaryText: document.getElementById('summary-text'),

        // Buttons
        btnOpenCreate: document.getElementById('btn-open-create'),
        btnCloseModal: document.getElementById('btn-close-modal'),
        btnCancelModal: document.getElementById('btn-cancel-modal'),
        btnClearLogs: document.getElementById('btn-clear-logs'),

        // Chips
        chipAll: document.getElementById('chip-all'),
        chipWeekdays: document.getElementById('chip-weekdays'),
        chipWeekends: document.getElementById('chip-weekends'),

        // Settings
        settingsForm: document.getElementById('settings-form'),
        settingSoundEnabled: document.getElementById('setting-sound-enabled'),
        settingVolumeSlider: document.getElementById('setting-volume-slider'),
        volumeValDisplay: document.getElementById('volume-val-display'),
        btnTestSound: document.getElementById('btn-test-sound'),

        // History
        logsContainer: document.getElementById('logs-list-container'),
        toastBox: document.getElementById('toast-box')
    };

    let state = { reminders: [], logs: [], settings: { sound_enabled: true, sound_volume: 50 } };

    init();

    function init() {
        setupListeners();
        loadData();
    }

    function setupListeners() {
        // Tab switching
        elements.tabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const tab = btn.dataset.tab;
                elements.tabBtns.forEach(b => b.classList.remove('active'));
                elements.tabPanes.forEach(p => p.classList.remove('active'));

                btn.classList.add('active');
                document.getElementById(`pane-${tab}`).classList.add('active');

                if (tab === 'history') renderLogs();
                if (tab === 'settings') renderSettings();
            });
        });

        // Modal Open / Close
        elements.btnOpenCreate.addEventListener('click', () => openModal());
        elements.btnCloseModal.addEventListener('click', () => closeModal());
        elements.btnCancelModal.addEventListener('click', () => closeModal());

        // Repeat Type Change
        elements.inputRepeatType.addEventListener('change', () => {
            const val = elements.inputRepeatType.value;
            elements.groupIntervalMinutes.style.display = (val === 'interval_minutes') ? 'block' : 'none';
            elements.groupIntervalValue.style.display = (val === 'interval_hours') ? 'block' : 'none';
            updatePreview();
        });

        elements.inputTime.addEventListener('input', updatePreview);
        elements.inputIntervalVal.addEventListener('change', updatePreview);
        if (elements.inputIntervalMinVal) {
            elements.inputIntervalMinVal.addEventListener('change', updatePreview);
        }
        elements.weekdayCheckboxes.forEach(cb => cb.addEventListener('change', updatePreview));

        // Chips
        elements.chipAll.addEventListener('click', () => {
            elements.weekdayCheckboxes.forEach(cb => cb.checked = true);
            updatePreview();
        });

        elements.chipWeekdays.addEventListener('click', () => {
            elements.weekdayCheckboxes.forEach(cb => {
                const val = parseInt(cb.value);
                cb.checked = (val >= 0 && val <= 4);
            });
            updatePreview();
        });

        elements.chipWeekends.addEventListener('click', () => {
            elements.weekdayCheckboxes.forEach(cb => {
                const val = parseInt(cb.value);
                cb.checked = (val === 5 || val === 6);
            });
            updatePreview();
        });

        // Form Submit
        elements.reminderForm.addEventListener('submit', handleSaveReminder);

        // Volume Slider Live Update
        elements.settingVolumeSlider.addEventListener('input', (e) => {
            elements.volumeValDisplay.textContent = `${e.target.value}%`;
        });

        // Test Sound Button
        elements.btnTestSound.addEventListener('click', () => {
            const vol = parseInt(elements.settingVolumeSlider.value) / 100;
            playSoftChime(vol);
            showToast('Playing sound preview...', 'info');
        });

        // Save Settings Form
        elements.settingsForm.addEventListener('submit', handleSaveSettings);

        elements.btnClearLogs.addEventListener('click', handleClearLogs);
    }

    async function loadData() {
        const data = await chrome.storage.local.get(['reminders', 'logs', 'settings']);
        state.reminders = data.reminders || [];
        state.logs = data.logs || [];
        state.settings = data.settings || { sound_enabled: true, sound_volume: 50 };

        renderReminders();
        renderSettings();
        renderLogs();
    }

    function renderReminders() {
        const activeCount = state.reminders.filter(r => r.enabled).length;
        elements.countActive.textContent = activeCount;

        if (state.reminders.length === 0) {
            elements.remindersContainer.innerHTML = `<div class="empty-msg">No schedules created yet.<br>Click <strong>+ Add New</strong> above!</div>`;
            return;
        }

        elements.remindersContainer.innerHTML = state.reminders.map(r => {
            const weekdaysArr = (r.weekdays || '0,1,2,3,4,5,6').split(',').map(Number);
            const dayBadges = WEEKDAY_NAMES.map((name, i) => {
                const active = weekdaysArr.includes(i) ? 'active' : '';
                return `<span class="day-badge ${active}">${name[0]}</span>`;
            }).join('');

            let repeatLabel = 'Hourly';
            if (r.repeat_type === 'interval_minutes') repeatLabel = `Every ${r.interval_value}m`;
            if (r.repeat_type === 'interval_hours') repeatLabel = `Every ${r.interval_value}h`;
            if (r.repeat_type === 'daily') repeatLabel = 'Daily';

            return `
                <div class="card-item ${r.enabled ? '' : 'disabled'}" data-id="${r.id}">
                    <div class="card-top">
                        <div>
                            <div class="card-title">${escapeHtml(r.title)}</div>
                            <span class="card-time-badge"><i class="fa-regular fa-clock"></i> ${r.time_of_day} (${repeatLabel})</span>
                        </div>
                        <label class="switch">
                            <input type="checkbox" class="toggle-switch" data-id="${r.id}" ${r.enabled ? 'checked' : ''}>
                            <span class="slider"></span>
                        </label>
                    </div>

                    <div class="card-days">
                        ${dayBadges}
                    </div>

                    <div class="card-actions">
                        <button class="btn btn-secondary btn-icon btn-trigger" data-id="${r.id}" title="Test Notification">
                            <i class="fa-solid fa-paper-plane"></i>
                        </button>
                        <button class="btn btn-secondary btn-icon btn-edit" data-id="${r.id}" title="Edit">
                            <i class="fa-solid fa-pen"></i>
                        </button>
                        <button class="btn btn-danger btn-icon btn-delete" data-id="${r.id}" title="Delete">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        // Action listeners
        document.querySelectorAll('.toggle-switch').forEach(sw => {
            sw.addEventListener('change', (e) => handleToggleReminder(e.target.dataset.id));
        });
        document.querySelectorAll('.btn-trigger').forEach(btn => {
            btn.addEventListener('click', (e) => handleTriggerReminder(e.currentTarget.dataset.id));
        });
        document.querySelectorAll('.btn-edit').forEach(btn => {
            btn.addEventListener('click', (e) => openModal(e.currentTarget.dataset.id));
        });
        document.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', (e) => handleDeleteReminder(e.currentTarget.dataset.id));
        });
    }

    function renderSettings() {
        elements.settingSoundEnabled.checked = state.settings.sound_enabled !== false;
        const vol = state.settings.sound_volume !== undefined ? state.settings.sound_volume : 50;
        elements.settingVolumeSlider.value = vol;
        elements.volumeValDisplay.textContent = `${vol}%`;
    }

    function renderLogs() {
        if (state.logs.length === 0) {
            elements.logsContainer.innerHTML = `<div class="empty-msg">No notification logs recorded yet.</div>`;
            return;
        }

        elements.logsContainer.innerHTML = state.logs.map(l => `
            <div class="log-item ${l.status}">
                <div><strong>${escapeHtml(l.reminder_title)}</strong> - <span style="color: var(--green)">${l.status}</span></div>
                <div>${escapeHtml(l.details)}</div>
                <div class="log-time">${l.timestamp}</div>
            </div>
        `).join('');
    }

    // Modal Helpers
    function openModal(reminderId = null) {
        elements.reminderForm.reset();
        
        if (reminderId) {
            const rem = state.reminders.find(r => r.id == reminderId);
            if (rem) {
                elements.modalTitle.innerHTML = `<i class="fa-solid fa-pen"></i> Edit Schedule`;
                elements.reminderId.value = rem.id;
                elements.inputTitle.value = rem.title;
                elements.inputDesc.value = rem.description || '';
                elements.inputTime.value = rem.time_of_day || '00:50';
                elements.inputRepeatType.value = rem.repeat_type || 'hourly';

                if (rem.repeat_type === 'interval_minutes' && elements.inputIntervalMinVal) {
                    elements.inputIntervalMinVal.value = rem.interval_value || 15;
                } else {
                    elements.inputIntervalVal.value = rem.interval_value || 4;
                }

                const days = (rem.weekdays || '0,1,2,3,4,5,6').split(',');
                elements.weekdayCheckboxes.forEach(cb => {
                    cb.checked = days.includes(cb.value);
                });
            }
        } else {
            elements.modalTitle.innerHTML = `<i class="fa-solid fa-plus-circle"></i> Create Schedule`;
            elements.reminderId.value = '';
            elements.inputTime.value = '00:50';
            elements.weekdayCheckboxes.forEach(cb => cb.checked = true);
        }

        const repType = elements.inputRepeatType.value;
        elements.groupIntervalMinutes.style.display = (repType === 'interval_minutes') ? 'block' : 'none';
        elements.groupIntervalValue.style.display = (repType === 'interval_hours') ? 'block' : 'none';
        updatePreview();
        elements.modalReminder.classList.add('active');
    }

    function closeModal() {
        elements.modalReminder.classList.remove('active');
    }

    function updatePreview() {
        const time = elements.inputTime.value || '00:00';
        const [h, m] = time.split(':');
        const repeatType = elements.inputRepeatType.value;

        const selectedDays = Array.from(elements.weekdayCheckboxes)
            .filter(cb => cb.checked)
            .map(cb => WEEKDAY_NAMES[parseInt(cb.value)]);

        let daysText = 'on selected days';
        if (selectedDays.length === 7) daysText = 'on all days';
        else if (selectedDays.length === 5 && !selectedDays.includes('Sat') && !selectedDays.includes('Sun')) daysText = 'on Mon-Fri';
        else if (selectedDays.length === 2 && selectedDays.includes('Sat') && selectedDays.includes('Sun')) daysText = 'on Sat-Sun';
        else if (selectedDays.length > 0) daysText = `on ${selectedDays.join(', ')}`;
        else daysText = '<strong style="color: var(--red)">No days selected</strong>';

        let ruleText = '';
        if (repeatType === 'hourly') {
            ruleText = `Triggers <strong>every hour at min ${m}</strong> ${daysText}.`;
        } else if (repeatType === 'interval_minutes') {
            const minVal = elements.inputIntervalMinVal ? elements.inputIntervalMinVal.value : 15;
            const mNum = parseInt(m) || 0;
            const n1 = (mNum + parseInt(minVal)) % 60;
            const n2 = (mNum + parseInt(minVal) * 2) % 60;
            const pad = n => String(n).padStart(2, '0');
            ruleText = `Triggers <strong>every ${minVal} min</strong> (e.g. :${pad(mNum)}, :${pad(n1)}, :${pad(n2)}...) ${daysText}.`;
        } else if (repeatType === 'interval_hours') {
            const intervalVal = parseInt(elements.inputIntervalVal.value) || 4;
            const hNum = parseInt(h) || 0;
            const sampleTimes = [];
            for (let i = 0; i < 4; i++) {
                const sampleH = (hNum + i * intervalVal) % 24;
                sampleTimes.push(`${String(sampleH).padStart(2, '0')}:${m}`);
            }
            ruleText = `Triggers <strong>every ${intervalVal} hours</strong> (at ${sampleTimes.join(', ')}...) ${daysText}.`;
        } else {
            ruleText = `Triggers <strong>daily at ${time}</strong> ${daysText}.`;
        }

        elements.summaryText.innerHTML = ruleText;
    }

    // Gentle Soft Chime Sound Synthesizer (Web Audio API)
    function playSoftChime(volume = 0.5) {
        if (volume <= 0) return;
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            const ctx = new AudioContext();

            const freqs = [523.25, 659.25, 783.99];
            const maxVolume = Math.min(1.0, Math.max(0.0, volume)) * 0.22;

            freqs.forEach((freq, index) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();

                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, ctx.currentTime);

                const startTime = ctx.currentTime + index * 0.08;

                gain.gain.setValueAtTime(0, startTime);
                gain.gain.linearRampToValueAtTime(maxVolume, startTime + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.75);

                osc.connect(gain);
                gain.connect(ctx.destination);

                osc.start(startTime);
                osc.stop(startTime + 0.8);
            });
        } catch (err) {
            console.error("Chime audio playback error:", err);
        }
    }

    // Actions
    async function handleSaveReminder(e) {
        e.preventDefault();

        const reminderId = elements.reminderId.value;
        const selectedWeekdays = Array.from(elements.weekdayCheckboxes)
            .filter(cb => cb.checked)
            .map(cb => cb.value)
            .join(',');

        if (!selectedWeekdays) {
            showToast('Select at least one day', 'error');
            return;
        }

        let intervalVal = 1;
        if (elements.inputRepeatType.value === 'interval_minutes' && elements.inputIntervalMinVal) {
            intervalVal = parseInt(elements.inputIntervalMinVal.value);
        } else if (elements.inputRepeatType.value === 'interval_hours') {
            intervalVal = parseInt(elements.inputIntervalVal.value);
        }

        const newReminder = {
            id: reminderId ? parseInt(reminderId) : Date.now(),
            title: elements.inputTitle.value.trim(),
            description: elements.inputDesc.value.trim(),
            time_of_day: elements.inputTime.value,
            repeat_type: elements.inputRepeatType.value,
            interval_value: intervalVal,
            weekdays: selectedWeekdays,
            enabled: 1,
            last_run: reminderId ? (state.reminders.find(r => r.id == reminderId)?.last_run || null) : null,
            created_at: new Date().toISOString()
        };

        if (reminderId) {
            state.reminders = state.reminders.map(r => r.id == reminderId ? newReminder : r);
        } else {
            state.reminders.unshift(newReminder);
        }

        await chrome.storage.local.set({ reminders: state.reminders });
        showToast(reminderId ? 'Schedule updated' : 'Schedule created', 'success');
        closeModal();
        renderReminders();
    }

    async function handleToggleReminder(id) {
        state.reminders = state.reminders.map(r => {
            if (r.id == id) r.enabled = r.enabled ? 0 : 1;
            return r;
        });
        await chrome.storage.local.set({ reminders: state.reminders });
        renderReminders();
    }

    async function handleTriggerReminder(id) {
        const rem = state.reminders.find(r => r.id == id);
        if (!rem) return;

        showToast('Sending browser notification...', 'info');

        if (state.settings.sound_enabled !== false) {
            const vol = (state.settings.sound_volume !== undefined ? state.settings.sound_volume : 50) / 100;
            playSoftChime(vol);
        }

        if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
            try { await Notification.requestPermission(); } catch (e) {}
        }

        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            new Notification(`[TEST] ${rem.title}`, {
                body: rem.description || "This is your test browser reminder notification.",
                icon: chrome.runtime.getURL('icon128.png')
            });
        }

        chrome.runtime.sendMessage({
            action: 'TEST_TRIGGER',
            reminder_id: rem.id,
            title: rem.title,
            description: rem.description
        }, (response) => {
            showToast('Notification sent!', 'success');
            loadData();
        });
    }

    async function handleDeleteReminder(id) {
        state.reminders = state.reminders.filter(r => r.id != id);
        await chrome.storage.local.set({ reminders: state.reminders });
        showToast('Schedule deleted', 'success');
        renderReminders();
    }

    async function handleSaveSettings(e) {
        e.preventDefault();
        state.settings = {
            sound_enabled: elements.settingSoundEnabled.checked,
            sound_volume: parseInt(elements.settingVolumeSlider.value)
        };
        await chrome.storage.local.set({ settings: state.settings });
        showToast('Sound settings saved!', 'success');
    }

    async function handleClearLogs() {
        state.logs = [];
        await chrome.storage.local.set({ logs: [] });
        renderLogs();
        showToast('Logs cleared', 'info');
    }

    function showToast(msg, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = msg;
        elements.toastBox.appendChild(toast);
        setTimeout(() => toast.remove(), 2500);
    }

    function escapeHtml(str) {
        if (!str) return '';
        return str.replace(/[&<>"']/g, match => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[match]));
    }
});
