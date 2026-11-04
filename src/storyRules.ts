import jlpt from './data/jlpt.json'
export type Word = { word: string; reading: string; meaning: string }
export function sampleWords(words: Word[], random = Math.random): Word[] {
  const pool = [...new Map(words.map(w => [w.word, w])).values()]
  if (pool.length === 0) throw new Error('few')
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]] }
  return pool.slice(0, 40)
}
export function allowedCharacters(grammar: string, known: string, words: Word[]) {
  return new Set([...(jlpt[grammar.slice(1) as keyof typeof jlpt] ?? ''), ...known, ...words.flatMap(w => [...w.word])])
}
export function validateStory(value: unknown, allowed: Set<string>, words: Word[]): { title: string; paragraphs: string[] } {
  const v = value as { title?: unknown; paragraphs?: unknown }
  if (!v || typeof v.title !== 'string' || !v.title.trim() || !Array.isArray(v.paragraphs) || v.paragraphs.length !== 2 || !v.paragraphs.every(p => typeof p === 'string' && p.trim()) ) throw new Error('format')
  const text = v.paragraphs.join('\n')
  if ([...v.title + text].some(c => /\p{Script=Han}/u.test(c) && !allowed.has(c))) throw new Error('kanji')
  // Require all 20 surface forms. Conservative: inflections may trigger a retry.
  if (words.some(w => !text.includes(w.word))) throw new Error('missing')
  return { title: v.title, paragraphs: v.paragraphs }
}
