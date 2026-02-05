import { useCallback, useRef, useEffect } from "react";

type SoundType = 
  | "cardPlay"
  | "cardDraw"
  | "uno"
  | "yourTurn"
  | "gameStart"
  | "gameWin"
  | "gameLose"
  | "playerJoin"
  | "playerLeave"
  | "tick"
  | "buzz"
  | "notification";

const SOUND_FREQUENCIES: Record<SoundType, { frequency: number; duration: number; type: OscillatorType }[]> = {
  cardPlay: [
    { frequency: 400, duration: 0.05, type: "square" },
    { frequency: 600, duration: 0.05, type: "square" },
  ],
  cardDraw: [
    { frequency: 300, duration: 0.08, type: "triangle" },
  ],
  uno: [
    { frequency: 523, duration: 0.15, type: "square" },
    { frequency: 659, duration: 0.15, type: "square" },
    { frequency: 784, duration: 0.2, type: "square" },
  ],
  yourTurn: [
    { frequency: 440, duration: 0.1, type: "sine" },
    { frequency: 550, duration: 0.1, type: "sine" },
    { frequency: 660, duration: 0.15, type: "sine" },
  ],
  gameStart: [
    { frequency: 262, duration: 0.1, type: "square" },
    { frequency: 330, duration: 0.1, type: "square" },
    { frequency: 392, duration: 0.1, type: "square" },
    { frequency: 523, duration: 0.2, type: "square" },
  ],
  gameWin: [
    { frequency: 523, duration: 0.15, type: "sine" },
    { frequency: 659, duration: 0.15, type: "sine" },
    { frequency: 784, duration: 0.15, type: "sine" },
    { frequency: 1047, duration: 0.3, type: "sine" },
  ],
  gameLose: [
    { frequency: 392, duration: 0.2, type: "sawtooth" },
    { frequency: 330, duration: 0.2, type: "sawtooth" },
    { frequency: 262, duration: 0.3, type: "sawtooth" },
  ],
  playerJoin: [
    { frequency: 440, duration: 0.08, type: "sine" },
    { frequency: 550, duration: 0.1, type: "sine" },
  ],
  playerLeave: [
    { frequency: 440, duration: 0.08, type: "sine" },
    { frequency: 350, duration: 0.1, type: "sine" },
  ],
  tick: [
    { frequency: 800, duration: 0.03, type: "square" },
  ],
  buzz: [
    { frequency: 150, duration: 0.1, type: "sawtooth" },
    { frequency: 100, duration: 0.15, type: "sawtooth" },
  ],
  notification: [
    { frequency: 600, duration: 0.08, type: "sine" },
    { frequency: 800, duration: 0.1, type: "sine" },
  ],
};

export function useSound() {
  const audioContextRef = useRef<AudioContext | null>(null);
  const enabledRef = useRef(true);

  useEffect(() => {
    const saved = localStorage.getItem("soundEnabled");
    enabledRef.current = saved !== "false";
  }, []);

  const getAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return audioContextRef.current;
  }, []);

  const playSound = useCallback((type: SoundType) => {
    if (!enabledRef.current) return;

    try {
      const ctx = getAudioContext();
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      const notes = SOUND_FREQUENCIES[type];
      let startTime = ctx.currentTime;

      notes.forEach((note) => {
        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscillator.type = note.type;
        oscillator.frequency.setValueAtTime(note.frequency, startTime);

        gainNode.gain.setValueAtTime(0.15, startTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + note.duration);

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.start(startTime);
        oscillator.stop(startTime + note.duration);

        startTime += note.duration;
      });
    } catch (e) {
      console.warn("Sound playback failed:", e);
    }
  }, [getAudioContext]);

  const setEnabled = useCallback((enabled: boolean) => {
    enabledRef.current = enabled;
    localStorage.setItem("soundEnabled", String(enabled));
  }, []);

  const isEnabled = useCallback(() => enabledRef.current, []);

  return { playSound, setEnabled, isEnabled };
}
