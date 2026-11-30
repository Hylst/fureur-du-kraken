// Sons locaux, generes pour le jeu : plus aucune requete vers actions.google.com.
type SoundKey = 'ambient' | 'fire' | 'click' | 'loot';

const SOUND_URLS: Record<SoundKey, string> = {
  ambient: './audio/ocean.ogg',
  fire: './audio/cannon.ogg',
  click: './audio/click.ogg',
  loot: './audio/coin.ogg',
};

const sounds = new Map<SoundKey, HTMLAudioElement>();
let muted = false;
let ambientRequested = false;

function getSound(key: SoundKey): HTMLAudioElement {
  let audio = sounds.get(key);
  if (!audio) {
    audio = new Audio(SOUND_URLS[key]);
    audio.preload = 'auto';
    if (key === 'ambient') audio.loop = true;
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
