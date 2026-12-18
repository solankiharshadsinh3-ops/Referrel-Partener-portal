import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { playSoftClickSound, unlockUiAudio } from '../utils/uiSound';

const SOUND_STORAGE_KEY = 'digweb_ui_sound_enabled';

interface SoundContextValue {
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
  toggleSound: () => void;
  playClick: () => void;
}

const SoundContext = createContext<SoundContextValue | undefined>(undefined);

function getInitialSoundPreference(): boolean {
  try {
    const saved = window.localStorage.getItem(SOUND_STORAGE_KEY);
    if (saved === 'false') return false;
    if (saved === 'true') return true;
  } catch {
    // Ignore storage access errors
  }
  return true;
}

const INTERACTIVE_SELECTOR = [
  'button:not(:disabled):not([aria-disabled="true"])',
  'a[href]',
  'select:not(:disabled)',
  'summary',
  '[role="button"]:not([aria-disabled="true"])',
  '[role="tab"]:not([aria-disabled="true"])',
  'input[type="checkbox"]:not(:disabled)',
  'input[type="radio"]:not(:disabled)',
  'input[type="date"]:not(:disabled)',
  'label',
  '.card-interactive',
].join(', ');

function findInteractiveTarget(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  return target.closest<HTMLElement>(INTERACTIVE_SELECTOR);
}

export const SoundProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(getInitialSoundPreference);
  const soundEnabledRef = useRef(soundEnabled);
  const lastSoundAtRef = useRef(0);
  const lastPointerSoundAtRef = useRef(0);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEY, String(soundEnabled));
    } catch {
      // Ignore storage access errors
    }
  }, [soundEnabled]);

  const playClick = useCallback(() => {
    if (!soundEnabledRef.current) return;
    const now = performance.now();
    if (now - lastSoundAtRef.current < 45) return;
    lastSoundAtRef.current = now;
    playSoftClickSound();
  }, []);

  const setSoundEnabled = useCallback((enabled: boolean) => {
    soundEnabledRef.current = enabled;
    setSoundEnabledState(enabled);
    if (enabled) {
      unlockUiAudio();
      lastSoundAtRef.current = performance.now();
      playSoftClickSound();
    }
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled(!soundEnabledRef.current);
  }, [setSoundEnabled]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (!soundEnabledRef.current) return;
      unlockUiAudio();

      // Mouse clicks play immediately on pointerdown for zero perceived latency.
      // Touch/pen waits for click so scrolling never triggers accidental sounds.
      if (e.pointerType !== 'mouse' || e.button !== 0) return;

      const interactive = findInteractiveTarget(e.target);
      if (!interactive || interactive.closest('[data-sound-toggle="true"]')) return;

      const now = performance.now();
      lastPointerSoundAtRef.current = now;
      if (now - lastSoundAtRef.current < 45) return;
      lastSoundAtRef.current = now;
      playSoftClickSound();
    };

    const onClick = (e: MouseEvent) => {
      if (!soundEnabledRef.current) return;
      unlockUiAudio();

      const interactive = findInteractiveTarget(e.target);
      if (!interactive || interactive.closest('[data-sound-toggle="true"]')) return;

      const now = performance.now();
      // Skip duplicate click if mouse pointerdown already played for this interaction
      if (e.detail > 0 && now - lastPointerSoundAtRef.current < 450) return;
      if (now - lastSoundAtRef.current < 45) return;

      lastSoundAtRef.current = now;
      playSoftClickSound();
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('click', onClick, true);
    };
  }, []);

  return (
    <SoundContext.Provider value={{ soundEnabled, setSoundEnabled, toggleSound, playClick }}>
      {children}
    </SoundContext.Provider>
  );
};

export function useSound(): SoundContextValue {
  const ctx = useContext(SoundContext);
  if (!ctx) {
    return {
      soundEnabled: true,
      setSoundEnabled: () => {},
      toggleSound: () => {},
      playClick: () => {},
    };
  }
  return ctx;
}

export const SoundToggle: React.FC<{ variant?: 'dark' | 'light' }> = ({ variant = 'light' }) => {
  const { soundEnabled, toggleSound } = useSound();
  const { t } = useLanguage();

  return (
    <button
      type="button"
      data-sound-toggle="true"
      onClick={toggleSound}
      aria-pressed={soundEnabled}
      aria-label={soundEnabled ? t.soundMuteAria : t.soundUnmuteAria}
      title={soundEnabled ? t.soundMuteAria : t.soundUnmuteAria}
      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24A] ${
        variant === 'dark'
          ? 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10 hover:text-white'
          : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200/70 hover:text-[#0B1426]'
      }`}
    >
      {soundEnabled ? (
        <Volume2 className="h-3.5 w-3.5 text-[#C9A24A]" />
      ) : (
        <VolumeX className="h-3.5 w-3.5 text-slate-400" />
      )}
      <span>{soundEnabled ? t.soundOnLabel : t.soundOffLabel}</span>
    </button>
  );
};
