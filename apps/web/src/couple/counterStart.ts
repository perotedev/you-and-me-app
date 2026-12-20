/**
 * The date the Home counter counts from: the chapter chosen in Settings, else the space's
 * "Together since" date. A chosen chapter that is not loaded (just deleted) counts as none.
 */
export function counterStart(
  startedOn: string,
  counterChapterId: string | null,
  chapters: readonly { id: string; startedOn: string }[],
): string {
  if (counterChapterId === null) return startedOn;
  return chapters.find((chapter) => chapter.id === counterChapterId)?.startedOn ?? startedOn;
}
