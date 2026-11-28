export interface SampleAudio {
  paused: boolean;
  currentTime: number;
  play(): Promise<void>;
  pause(): void;
}

export function createSamplePlayback(onChange: (id: string | null) => void) {
  let current: { id: string; audio: SampleAudio } | null = null;
  return {
    async toggle(id: string, audio: SampleAudio): Promise<void> {
      if (current?.id === id && !audio.paused) {
        audio.pause();
        onChange(null);
        return;
      }
      if (current && current.audio !== audio) {
        current.audio.pause();
        current.audio.currentTime = 0;
      }
      const request = { id, audio };
      current = request;
      onChange(null);
      try {
        await audio.play();
        if (current !== request) {
          if (current?.audio !== audio) audio.pause();
          return;
        }
        onChange(id);
      } catch (error) {
        if (current !== request) return;
        current = null;
        onChange(null);
        throw error;
      }
    },
    stop(id?: string): void {
      if (id && current?.id !== id) return;
      if (current) {
        current.audio.pause();
        current.audio.currentTime = 0;
      }
      current = null;
      onChange(null);
    },
  };
}
