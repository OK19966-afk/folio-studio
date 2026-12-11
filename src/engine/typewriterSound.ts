/**
 * Authentic sampled mechanical typewriter sound engine.
 * Plays real studio-recorded vintage mechanical typewriter WAV/MP3 samples
 * using a preloaded polyphonic Audio pool for 0ms latency and natural overlapping strokes.
 */

export type SoundPackId = 'classic' | 'daktilo' | 'selectric';

export interface SoundPackMeta {
  id: SoundPackId;
  label: string;
  keyUrl: string;
  spaceUrl: string;
  returnUrl: string;
  bellUrl: string;
  keyVolume: number;
  returnVolume: number;
}

export const SOUND_PACKS: Record<SoundPackId, SoundPackMeta> = {
  classic: {
    id: 'classic',
    label: '老式手动打字机',
    keyUrl: './sounds/vintage-key.wav',
    spaceUrl: './sounds/backspace.mp3',
    returnUrl: './sounds/vintage-return.wav',
    bellUrl: './sounds/ding.mp3',
    keyVolume: 0.72,
    returnVolume: 0.65,
  },
  daktilo: {
    id: 'daktilo',
    label: '清脆机械打字机',
    keyUrl: './sounds/keystroke.mp3',
    spaceUrl: './sounds/backspace.mp3',
    returnUrl: './sounds/newline.mp3',
    bellUrl: './sounds/ding.mp3',
    keyVolume: 0.75,
    returnVolume: 0.68,
  },
  selectric: {
    id: 'selectric',
    label: 'IBM 电动打字机',
    keyUrl: './sounds/selectric-type.wav',
    spaceUrl: './sounds/selectric-move.wav',
    returnUrl: './sounds/newline.mp3',
    bellUrl: './sounds/selectric-ping.wav',
    keyVolume: 0.68,
    returnVolume: 0.65,
  },
};

export const SOUND_PACK_LIST: SoundPackMeta[] = [
  SOUND_PACKS.classic,
  SOUND_PACKS.daktilo,
  SOUND_PACKS.selectric,
];

class SamplePool {
  private pool: HTMLAudioElement[] = [];
  private cursor = 0;

  constructor(url: string, size = 8) {
    if (typeof window === 'undefined') return;
    for (let i = 0; i < size; i++) {
      const el = new Audio(url);
      el.preload = 'auto';
      el.load();
      this.pool.push(el);
    }
  }

  public play(volume: number, pitchVariance = 0.04): void {
    if (this.pool.length === 0) return;
    const el = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % this.pool.length;

    try {
      el.pause();
      el.currentTime = 0;
      el.volume = Math.max(0, Math.min(1, volume));
      // Subtle organic pitch variation so rapid typing never sounds robotic
      const rate = 1 + (Math.random() * 2 - 1) * pitchVariance;
      el.playbackRate = rate;
      if ('preservesPitch' in el) {
        (el as HTMLAudioElement & { preservesPitch: boolean }).preservesPitch = false;
      }
      const p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // Ignore autoplay restriction before first user gesture
        });
      }
    } catch {
      // Ignore audio playback errors
    }
  }
}

class TypewriterSoundEngine {
  private enabled = true;
  private activePack: SoundPackId = 'classic';
  private pools = new Map<string, SamplePool>();

  public setEnabled(next: boolean): void {
    this.enabled = next;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getPack(): SoundPackId {
    return this.activePack;
  }

  public setPack(pack: SoundPackId): void {
    this.activePack = pack;
    this.preloadPack(pack);
  }

  public preloadPack(pack: SoundPackId = this.activePack): void {
    const meta = SOUND_PACKS[pack];
    this.getPool(meta.keyUrl, 10);
    this.getPool(meta.spaceUrl, 6);
    this.getPool(meta.returnUrl, 4);
    this.getPool(meta.bellUrl, 3);
  }

  private getPool(url: string, size: number): SamplePool {
    let pool = this.pools.get(url);
    if (!pool) {
      pool = new SamplePool(url, size);
      this.pools.set(url, pool);
    }
    return pool;
  }

  public playKeyStrike(): void {
    if (!this.enabled) return;
    const meta = SOUND_PACKS[this.activePack];
    const vol = meta.keyVolume * (0.92 + Math.random() * 0.14);
    this.getPool(meta.keyUrl, 10).play(vol, 0.045);
  }

  public playSpaceThump(): void {
    if (!this.enabled) return;
    const meta = SOUND_PACKS[this.activePack];
    this.getPool(meta.spaceUrl, 6).play(meta.keyVolume * 0.9, 0.03);
  }

  public playCarriageReturn(): void {
    if (!this.enabled) return;
    const meta = SOUND_PACKS[this.activePack];
    this.getPool(meta.returnUrl, 4).play(meta.returnVolume, 0.015);
  }

  public playSealStamp(): void {
    if (!this.enabled) return;
    const meta = SOUND_PACKS[this.activePack];
    this.getPool(meta.bellUrl, 3).play(0.5, 0.0);
  }
}

export const typewriterSound = new TypewriterSoundEngine();
