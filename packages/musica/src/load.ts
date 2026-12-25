/** Fetches and opens one file. Null when it is not there: the test page has no files, and a page opened from the disk can not fetch. */
export async function load(context: BaseAudioContext, url: string): Promise<AudioBuffer | null> {
  try {
    const answer = await fetch(url);
    if (!answer.ok) return null;
    return await context.decodeAudioData(await answer.arrayBuffer());
  } catch {
    return null;
  }
}
