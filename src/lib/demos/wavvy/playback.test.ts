import assert from 'node:assert/strict';
import test from 'node:test';
import { createSamplePlayback, type SampleAudio } from './playback.ts';

function sampleAudio(): SampleAudio {
  return {
    paused: true,
    currentTime: 0,
    async play() {
      this.paused = false;
    },
    pause() {
      this.paused = true;
    },
  };
}

test('playing another sample pauses and rewinds the previous clip', async () => {
  let active: string | null = null;
  const player = createSamplePlayback((id) => {
    active = id;
  });
  const first = sampleAudio();
  const second = sampleAudio();
  await player.toggle('first', first);
  first.currentTime = 1;
  await player.toggle('second', second);
  assert.equal(first.paused, true);
  assert.equal(first.currentTime, 0);
  assert.equal(second.paused, false);
  assert.equal(active, 'second');
});

test('the same sample pauses and resumes from its current position', async () => {
  const player = createSamplePlayback(() => {});
  const audio = sampleAudio();
  await player.toggle('sample', audio);
  audio.currentTime = 1;
  await player.toggle('sample', audio);
  assert.equal(audio.paused, true);
  await player.toggle('sample', audio);
  assert.equal(audio.paused, false);
  assert.equal(audio.currentTime, 1);
});

test('an older clip ending cannot stop the current sample', async () => {
  const player = createSamplePlayback(() => {});
  const first = sampleAudio();
  const second = sampleAudio();
  await player.toggle('first', first);
  await player.toggle('second', second);
  player.stop('first');
  assert.equal(second.paused, false);
  player.stop();
  assert.equal(second.paused, true);
  assert.equal(second.currentTime, 0);
});

test('playback failures clear the active state and reach the caller', async () => {
  let active: string | null = 'sample';
  const player = createSamplePlayback((id) => {
    active = id;
  });
  const audio = sampleAudio();
  audio.play = async () => {
    throw new Error('Audio unavailable');
  };
  await assert.rejects(player.toggle('sample', audio), /Audio unavailable/);
  assert.equal(active, null);
});

test('a delayed play request cannot restart a sample after leaving the page', async () => {
  const player = createSamplePlayback(() => {});
  const audio = sampleAudio();
  let finish: (() => void) | undefined;
  audio.play = () =>
    new Promise<void>((resolve) => {
      finish = () => {
        audio.paused = false;
        resolve();
      };
    });
  const pending = player.toggle('sample', audio);
  player.stop();
  assert.ok(finish);
  finish();
  await pending;
  assert.equal(audio.paused, true);
});
