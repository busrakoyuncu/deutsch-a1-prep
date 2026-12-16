const files = import.meta.glob<string>('/content/a1/audio/*.mp3', { eager: true, query: '?url', import: 'default' });

/** Address of the recording for a listening exercise. `npm run audio` makes the files. */
export const recordingOf = (id: string): string => files[`/content/a1/audio/${id}.mp3`] ?? '';
