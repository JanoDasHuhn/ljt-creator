import type { Question } from './quiz'
export type SavedStory = { id: string; model?: string; created: string; title: string; paragraphs: string[]; grammar: string; targets: { word: string; reading: string; meaning: string }[]; questions?: Question[]; answers: (number | null)[] }

// Accept legacy three-question quizzes without rewriting stored stories.
export function parseSavedStories(items: unknown): SavedStory[] {
  if (!Array.isArray(items)) return []
  return items.filter((s): s is SavedStory => s && typeof s.id === 'string' && typeof s.title === 'string' && typeof s.created === 'string' && /^N[1-5]$/.test(s.grammar) && Array.isArray(s.paragraphs) && s.paragraphs.every((p: unknown) => typeof p === 'string') && Array.isArray(s.targets) && s.targets.every((w: SavedStory['targets'][number]) => w && typeof w.word === 'string' && typeof w.reading === 'string' && typeof w.meaning === 'string') && Array.isArray(s.answers) && s.answers.length <= 5 && s.answers.every((a: unknown) => a === null || (Number.isInteger(a) && Number(a) >= 0 && Number(a) <= 2)) && (s.questions === undefined || (Array.isArray(s.questions) && [3, 5].includes(s.questions.length) && s.questions.every((q: Question) => q && typeof q.question === 'string' && Array.isArray(q.options) && q.options.length === 3 && q.options.every(o => typeof o === 'string') && Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex <= 2))))
}
