import { createContext, useContext } from 'react'
import type { SavedStory } from './savedStories'
export const Context = createContext<{ stories: SavedStory[]; error: boolean; importStories: (stories: SavedStory[]) => void; save: (story: SavedStory) => void; answer: (id: string, answers: (number | null)[]) => void; remove: (id: string) => void } | null>(null)
export function useStoryLibrary() {
  const value = useContext(Context)
  if (!value) throw new Error('Story library missing')
  return value
}
