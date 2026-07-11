let audioContext: AudioContext | null = null;

type WindowWithWebkitAudio = typeof window & {
    webkitAudioContext?: typeof AudioContext;
};

function getContext(): AudioContext | null {
    if (typeof window === 'undefined') {
        return null;
    }

    const Ctor =
        window.AudioContext ??
        (window as WindowWithWebkitAudio).webkitAudioContext;

    if (!Ctor) {
        return null;
    }

    if (!audioContext) {
        audioContext = new Ctor();
    }

    return audioContext;
}

/**
 * Browsers keep an AudioContext suspended until the page receives a user
 * gesture. Sound that fires from a background poll never has one, so we resume
 * (and create) the context on the first interaction. Call once on app load.
 */
export function armNotificationSound(): void {
    if (typeof window === 'undefined') {
        return;
    }

    const unlock = () => {
        const ctx = getContext();

        if (ctx && ctx.state === 'suspended') {
            void ctx.resume();
        }
    };

    const opts = { once: true, passive: true } as const;
    window.addEventListener('pointerdown', unlock, opts);
    window.addEventListener('keydown', unlock, opts);
    window.addEventListener('touchstart', unlock, opts);
}

/**
 * Play a short two-note marimba for an incoming message. Synthesised on the fly
 * so there's no audio asset to load. Browsers may block playback until the user
 * has interacted with the page, which is fine — by the time a reply arrives the
 * user has already been typing.
 */
export function playNotificationSound(): void {
    const ctx = getContext();

    if (!ctx) {
        return;
    }

    // Resume in case the context was auto-suspended before user interaction.
    if (ctx.state === 'suspended') {
        void ctx.resume();
    }

    const now = ctx.currentTime;
    const notes = [
        { freq: 523.25, at: 0, dur: 0.22, peak: 0.24 }, // C5
        { freq: 783.99, at: 0.1, dur: 0.26, peak: 0.22 }, // G5
    ];

    for (const { freq, at, dur, peak } of notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.value = freq;

        // Fast attack + quick exponential decay gives the plucked, wooden feel.
        gain.gain.setValueAtTime(0.0001, now + at);
        gain.gain.linearRampToValueAtTime(peak, now + at + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + at + dur);

        osc.connect(gain).connect(ctx.destination);
        osc.start(now + at);
        osc.stop(now + at + dur + 0.02);
    }
}
