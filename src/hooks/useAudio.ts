// Sons locaux generes pour le jeu : mp3 en priorite, ogg en secours.
type SoundKey = 'ambient' | 'fire' | 'click' | 'loot' | 'kraken' | 'splash' | 'creak';

interface SoundSource {
  primary: string;
  fallback?: string;
}

const SOUND_URLS: Record<SoundKey, SoundSource> = {
  ambient: { primary: './audio/music_sea.mp3', fallback: './audio/ocean.ogg' },
  fire: { primary: './audio/cannon.mp3', fallback: './audio/cannon.ogg' },
  click: { primary: './audio/click.mp3', fallback: './audio/click.ogg' },
  loot: { primary: './audio/coin.mp3', fallback: './audio/coin.ogg' },
  kraken: { primary: './audio/kraken_roar.mp3' },
  splash: { primary: './audio/splash.mp3' },
  creak: { primary: './audio/creak.mp3' },
};

const sounds = new Map<SoundKey, HTMLAudioElement>();
let muted = false;
let ambientRequested = false;

function getSound(key: SoundKey): HTMLAudioElement {
  let audio = sounds.get(key);
  if (!audio) {
    const source = SOUND_URLS[key];
    audio = new Audio(source.primary);
    audio.preload = 'auto';
    if (key === 'ambient') audio.loop = true;
    if (source.fallback) {
      const fallback = source.fallback;
      audio.addEventListener('error', () => {
        if (audio && audio.src !== fallback) {
          audio.src = fallback;
          void audio.play().catch(() => {});
        }
      }, { once: true });
    }
    sounds.set(key, audio);
  }
  return audio;
}

export function isAudioMuted() {
  return muted;
}

export function setAudioMuted(next: boolean) {
  muted = next;
  if (muted) {
    sounds.get('ambient')?.pause();
  } else if (ambientRequested) {
    startAmbient();
  }
}

export function startAmbient(volume = 0.3) {
  ambientRequested = true;
  if (muted) return;
  const audio = getSound('ambient');
  audio.volume = Math.min(1, Math.max(0, volume));
  void audio.play().catch(() => {});
}

export function stopAmbient() {
  ambientRequested = false;
  sounds.get('ambient')?.pause();
}

export function playSound(key: SoundKey, volume = 1) {
  if (muted) return;
  const audio = getSound(key);
  audio.volume = Math.min(1, Math.max(0, volume));
  if (key !== 'ambient') audio.currentTime = 0;
  void audio.play().catch(() => {});
}

// Les composants gardent la meme API qu'avant : un seul gestionnaire partage.
export const useAudio = () => ({ play: playSound });
