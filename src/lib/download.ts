type Downloads = { save: (r: { filename: string; data: Blob }) => Promise<unknown> };
type Claude = { use: (name: 'downloads') => Promise<Downloads | null> };

/**
 * Saves a file. Inside a Claude artifact the host has to do the saving;
 * everywhere else a normal browser download is used.
 * Returns a message to show the user, or null when there is nothing to report.
 */
export async function saveFile(filename: string, data: Blob): Promise<string | null> {
  const claude = (window as unknown as { claude?: Claude }).claude;
  if (claude?.use) {
    try {
      const downloads = await claude.use('downloads');
      if (!downloads) return 'Downloads are not available in this view. Open the app in a browser on your computer or phone.';
      await downloads.save({ filename, data });
      return `Saved ${filename}`;
    } catch (e) {
      return (e as { code?: string }).code === 'declined' ? null : 'The file could not be saved. Please try again.';
    }
  }
  const url = URL.createObjectURL(data);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return `Downloaded ${filename}`;
}
