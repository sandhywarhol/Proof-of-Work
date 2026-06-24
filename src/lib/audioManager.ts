export class AudioManager {
  private static instance: AudioManager;
  
  private bgmAudio: HTMLAudioElement | null = null;
  private sfxAudio: HTMLAudioElement | null = null;
  
  private isMuted: boolean = false;
  private globalVolume: number = 0.5;

  private currentBgmUrl: string | null = null;

  private constructor() {
    if (typeof window !== 'undefined') {
      this.bgmAudio = new Audio();
      this.bgmAudio.loop = true;
      this.sfxAudio = new Audio();
      
      // Attempt to load saved volume settings
      const savedMute = localStorage.getItem('pow_audio_muted');
      if (savedMute) this.isMuted = savedMute === 'true';
    }
  }

  public static getInstance(): AudioManager {
    if (!AudioManager.instance) {
      AudioManager.instance = new AudioManager();
    }
    return AudioManager.instance;
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (typeof window !== 'undefined') {
      localStorage.setItem('pow_audio_muted', this.isMuted.toString());
    }
    
    if (this.bgmAudio) {
      if (this.isMuted) {
        this.bgmAudio.volume = 0;
      } else {
        this.bgmAudio.volume = this.globalVolume;
      }
    }
    return this.isMuted;
  }

  public getMuteState(): boolean {
    return this.isMuted;
  }

  public playBGM(url: string) {
    if (!this.bgmAudio) return;
    if (this.currentBgmUrl === url) return;

    this.currentBgmUrl = url;
    
    // Fade out current BGM if playing
    if (!this.bgmAudio.paused) {
      this.fadeOut(() => {
        if (this.bgmAudio) {
          this.bgmAudio.src = url;
          this.bgmAudio.play().catch(e => console.warn("Audio play prevented:", e));
          this.fadeIn();
        }
      });
    } else {
      this.bgmAudio.src = url;
      this.bgmAudio.volume = this.isMuted ? 0 : this.globalVolume;
      this.bgmAudio.play().catch(e => console.warn("Audio play prevented:", e));
    }
  }

  public playSFX(url: string) {
    if (this.isMuted || !this.sfxAudio) return;
    
    // We create a new audio object for overlapping SFX
    const sfx = new Audio(url);
    sfx.volume = this.globalVolume;
    sfx.play().catch(e => console.warn("SFX play prevented:", e));
  }

  private fadeOut(callback: () => void) {
    if (!this.bgmAudio) return;
    
    let vol = this.bgmAudio.volume;
    const fadeAudio = setInterval(() => {
      if (this.isMuted || !this.bgmAudio) {
        clearInterval(fadeAudio);
        callback();
        return;
      }
      
      if (vol > 0.05) {
        vol -= 0.05;
        this.bgmAudio.volume = vol;
      } else {
        this.bgmAudio.volume = 0;
        clearInterval(fadeAudio);
        callback();
      }
    }, 100);
  }

  private fadeIn() {
    if (!this.bgmAudio || this.isMuted) return;
    
    let vol = 0;
    this.bgmAudio.volume = vol;
    
    const fadeAudio = setInterval(() => {
      if (!this.bgmAudio) {
        clearInterval(fadeAudio);
        return;
      }
      if (vol < this.globalVolume - 0.05) {
        vol += 0.05;
        this.bgmAudio.volume = vol;
      } else {
        this.bgmAudio.volume = this.globalVolume;
        clearInterval(fadeAudio);
      }
    }, 100);
  }
}

export const audioManager = AudioManager.getInstance();
