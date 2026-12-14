/**
 * Audio Notification & Alert Sound Synthesizer
 * Uses the native Web Audio API for zero-latency, dependency-free audio alerts.
 */

let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

// Unlock audio context on user interaction
if (typeof window !== 'undefined') {
  const unlockAudio = () => {
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    window.removeEventListener('click', unlockAudio);
    window.removeEventListener('keydown', unlockAudio);
    window.removeEventListener('touchstart', unlockAudio);
  };
  window.addEventListener('click', unlockAudio, { passive: true });
  window.addEventListener('keydown', unlockAudio, { passive: true });
  window.addEventListener('touchstart', unlockAudio, { passive: true });
}

/**
 * Play synthesized alert sound based on severity or type
 * @param {'critical'|'high'|'info'|'success'|'live'} type - Type of sound to produce
 * @param {number} volume - Volume multiplier between 0.0 and 1.0 (default 0.7)
 */
export function playAlertSound(type = 'critical', volume = 0.7) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const masterGain = ctx.createGain();
    const safeVolume = Math.max(0, Math.min(1, typeof volume === 'number' ? volume : 0.7));
    masterGain.gain.setValueAtTime(safeVolume, ctx.currentTime);
    masterGain.connect(ctx.destination);

    const now = ctx.currentTime;

    switch (type.toLowerCase()) {
      case 'critical':
      case 'crit': {
        // High-urgency dual-pulse alert chime with harmonic overtones
        // Pulse 1
        createTone(ctx, masterGain, 880, 'sine', now, 0.16, 0.6);
        createTone(ctx, masterGain, 440, 'triangle', now, 0.16, 0.35);

        // Pulse 2 (Higher pitch, urgent follow-up)
        createTone(ctx, masterGain, 988, 'sine', now + 0.18, 0.28, 0.7);
        createTone(ctx, masterGain, 494, 'triangle', now + 0.18, 0.28, 0.4);
        break;
      }

      case 'high':
      case 'warn':
      case 'warning': {
        // Two-tone ascending cyber alert chime
        createTone(ctx, masterGain, 587.33, 'sine', now, 0.14, 0.5); // D5
        createTone(ctx, masterGain, 880.00, 'sine', now + 0.12, 0.25, 0.65); // A5
        break;
      }

      case 'info':
      case 'medium': {
        // Crisp, clean crystal notification ping
        createTone(ctx, masterGain, 1046.5, 'sine', now, 0.22, 0.5); // C6
        break;
      }

      case 'success': {
        // Ascending harmonic triad
        createTone(ctx, masterGain, 523.25, 'sine', now, 0.12, 0.4); // C5
        createTone(ctx, masterGain, 659.25, 'sine', now + 0.10, 0.12, 0.45); // E5
        createTone(ctx, masterGain, 783.99, 'sine', now + 0.20, 0.24, 0.55); // G5
        break;
      }

      case 'live':
      case 'tick': {
        // Very subtle radar blip for real-time mempool telemetry
        createTone(ctx, masterGain, 720, 'sine', now, 0.06, 0.18);
        break;
      }

      default: {
        createTone(ctx, masterGain, 880, 'sine', now, 0.18, 0.5);
        break;
      }
    }
  } catch (err) {
    console.warn('CryptoTrace Audio Synthesizer note:', err);
  }
}

/**
 * Helper to build an oscillator with an exponential decay gain envelope
 */
function createTone(ctx, destination, freq, type, startTime, duration, peakGain) {
  const osc = ctx.createOscillator();
  const gainNode = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  // Attack-decay envelope
  gainNode.gain.setValueAtTime(0.001, startTime);
  gainNode.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.02);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gainNode);
  gainNode.connect(destination);

  osc.start(startTime);
  osc.stop(startTime + duration);
}

export default {
  playAlertSound,
  getAudioContext
};
