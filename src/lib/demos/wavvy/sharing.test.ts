import assert from 'node:assert/strict';
import test from 'node:test';
import { shareOrDownload } from './sharing.ts';

test('a rejected native share falls back to one audio download', async () => {
  let downloads = 0;
  const result = await shareOrDownload(
    async () => {
      throw new DOMException('Sharing is blocked', 'NotAllowedError');
    },
    () => {
      downloads += 1;
    },
  );
  assert.equal(result, 'downloaded');
  assert.equal(downloads, 1);
});

test('cancelling the share sheet does not start an unwanted download', async () => {
  let downloads = 0;
  const result = await shareOrDownload(
    async () => {
      throw new DOMException('Cancelled', 'AbortError');
    },
    () => {
      downloads += 1;
    },
  );
  assert.equal(result, 'cancelled');
  assert.equal(downloads, 0);
});

test('successful native sharing does not also download the file', async () => {
  let downloads = 0;
  const result = await shareOrDownload(
    async () => {},
    () => {
      downloads += 1;
    },
  );
  assert.equal(result, 'shared');
  assert.equal(downloads, 0);
});

test('browsers without native file sharing download the sample', async () => {
  let downloads = 0;
  const result = await shareOrDownload(undefined, () => {
    downloads += 1;
  });
  assert.equal(result, 'downloaded');
  assert.equal(downloads, 1);
});
