// Offscreen Audio Player for Manifest V3 Background Worker

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'PLAY_CHIME') {
        const volume = message.volume !== undefined ? message.volume : 0.5;
        playSoftChime(volume);
        sendResponse({ success: true });
    }
});

function playSoftChime(volume = 0.5) {
    if (volume <= 0) return;
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();

        // Soothing warm chord frequencies (C5: 523.25Hz, E5: 659.25Hz, G5: 783.99Hz)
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
        console.error("Offscreen audio playback error:", err);
    }
}
