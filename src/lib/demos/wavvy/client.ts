import { createSamplePlayback } from './playback';
import { samples } from './samples';
import { shareOrDownload } from './sharing';

function required<T extends HTMLElement>(
  selector: string,
  constructor: { new (): T },
): T {
  const node = document.querySelector(selector);
  if (!(node instanceof constructor))
    throw new Error(`Wavvy element missing: ${selector}`);
  return node;
}

const message = required('#action-message', HTMLParagraphElement);
const cards = samples.map((sample) => {
  const prefix = `[data-sample="${sample.id}"]`;
  return {
    ...sample,
    audio: required(`${prefix} audio`, HTMLAudioElement),
    play: required(`${prefix} .play-button`, HTMLButtonElement),
    share: required(`${prefix} .share-button`, HTMLButtonElement),
  };
});

const player = createSamplePlayback((activeId) => {
  for (const sample of cards) {
    const playing = sample.id === activeId;
    sample.play.dataset.playing = String(playing);
    sample.play.setAttribute('aria-pressed', String(playing));
    sample.play.setAttribute(
      'aria-label',
      `${playing ? 'Pause' : 'Play'} ${sample.title}`,
    );
  }
});

for (const sample of cards) {
  sample.play.addEventListener('click', async () => {
    message.textContent = '';
    try {
      await player.toggle(sample.id, sample.audio);
    } catch {
      message.textContent = `Could not play ${sample.title}. Try again or download the audio.`;
    }
  });
  sample.audio.addEventListener('ended', () => player.stop(sample.id));
  sample.audio.addEventListener('error', () => {
    player.stop(sample.id);
    message.textContent = `Could not load ${sample.title}. Reload the demo and try again.`;
  });
  sample.share.addEventListener('click', async () => {
    sample.share.disabled = true;
    message.textContent = '';
    try {
      let nativeShare: (() => Promise<void>) | undefined;
      if (navigator.share && navigator.canShare) {
        const response = await fetch(sample.audioUrl);
        if (!response.ok) throw new Error('Sample unavailable');
        const file = new File([await response.blob()], `${sample.id}.mp3`, {
          type: 'audio/mpeg',
        });
        if (navigator.canShare({ files: [file] })) {
          nativeShare = () =>
            navigator.share({ files: [file], title: sample.title });
        }
      }
      const result = await shareOrDownload(nativeShare, () => {
        const link = document.createElement('a');
        link.href = sample.audioUrl;
        link.download = `${sample.id}.mp3`;
        document.body.append(link);
        link.click();
        link.remove();
      });
      if (result === 'shared') message.textContent = `${sample.title} shared.`;
      if (result === 'downloaded')
        message.textContent = `Downloading ${sample.title}.`;
    } catch {
      message.textContent = `Could not load ${sample.title}. Reload the demo and try again.`;
    } finally {
      sample.share.disabled = false;
    }
  });
}

window.addEventListener('pagehide', () => player.stop());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) player.stop();
});
window.addEventListener('message', (event: MessageEvent<unknown>) => {
  if (event.origin !== window.location.origin || event.source !== window.parent)
    return;
  const data = event.data;
  if (
    !data ||
    typeof data !== 'object' ||
    !('type' in data) ||
    data.type !== 'wavvy:theme' ||
    !('theme' in data)
  )
    return;
  if (data.theme === 'light' || data.theme === 'dark')
    document.documentElement.dataset.theme = data.theme;
});
