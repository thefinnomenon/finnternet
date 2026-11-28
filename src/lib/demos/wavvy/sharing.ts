export async function shareOrDownload(
  share: (() => Promise<void>) | undefined,
  download: () => void,
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  if (share) {
    try {
      await share();
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError')
        return 'cancelled';
    }
  }
  download();
  return 'downloaded';
}
