import { parseSavedStories, type SavedStory } from './savedStories'
export const BACKUP_LIMIT = 5_000_000
// Export only story fields, never browser storage, tokens or SDK credentials.
export function encodeBackup(stories: SavedStory[]) {
  return JSON.stringify({ application: 'LJT Creator', version: 1, stories: parseSavedStories(stories) }, null, 2)
}
export function decodeBackup(text: string): SavedStory[] {
  if (new TextEncoder().encode(text).length > BACKUP_LIMIT) throw new Error('size')
  const data: unknown = JSON.parse(text)
  if (!data || typeof data !== 'object') throw new Error('format')
  const backup = data as Record<string, unknown>
  if (backup.application !== 'LJT Creator' || backup.version !== 1 || !Array.isArray(backup.stories) || backup.stories.length > 500) throw new Error('format')
  const stories = parseSavedStories(backup.stories)
  if (stories.length !== backup.stories.length || new Set(stories.map(s => s.id)).size !== stories.length) throw new Error('format')
  return stories
}
export function mergeStories(existing: SavedStory[], incoming: SavedStory[]) {
  const ids = new Set(existing.map(s => s.id))
  return [...existing, ...incoming.filter(s => !ids.has(s.id))]
}
