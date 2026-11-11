import { parseQuestions, type Question } from './quiz'
import type { Word } from './storyRules'
export type Draft = { questions?: Question[]; title: string; paragraphs: string[]; selectedWords?: string[]; usages?: { word: string; surface: string }[] }
// Recover only complete top-level fields; never invent missing story or quiz text.
function parseStoryObject(text: string): unknown {
  try { return JSON.parse(text) } catch { /* Try the last complete field below. */ }
  if (!text.startsWith('{')) return null
  let depth = 0
  let quoted = false
  let escaped = false
  const boundaries: number[] = []
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (escaped) escaped = false
      else if (c === '\\') escaped = true
      else if (c === '"') quoted = false
      continue
    }
    if (c === '"') quoted = true
    else if (c === '{' || c === '[') depth++
    else if (c === '}' || c === ']') depth--
    else if (c === ',' && depth === 1) boundaries.push(i)
  }
  if (!quoted && depth === 1) boundaries.push(text.length)
  for (const end of boundaries.reverse()) {
    try { return JSON.parse(text.slice(0, end) + '}') } catch { /* Earlier fields may still be complete. */ }
  }
  return null
}
function readDraft(content: string): Draft | null {
  content = content.slice(0, 20000)
  if (!content.trim()) return null
  const cleaned = content.trim().replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '')
  try {
    const patch = parseStoryObject(cleaned)
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
      return /^[{[]/.test(cleaned) ? null : { title: '', paragraphs: [cleaned] }
    }
    const data = patch as Record<string, unknown>
    if (data && Array.isArray(data.paragraphs)) {
      const paragraphs = data.paragraphs.slice(0, 20).filter((p: unknown): p is string => typeof p === 'string' && !!p.trim())
      if (paragraphs.length) return { questions: parseQuestions(data.questions, paragraphs), title: typeof data.title === 'string' ? data.title.slice(0, 300) : '', paragraphs, selectedWords: Array.isArray(data.selectedWords) ? data.selectedWords.filter((w: unknown) => typeof w === 'string').slice(0, 40) : [], usages: Array.isArray(data.usages) ? data.usages.filter((u: {word?: unknown; surface?: unknown}) => u && typeof u.word === 'string' && typeof u.surface === 'string' && u.surface.length > 0 && u.surface.length <= 100).slice(0, 40) : [] }
    }
  } catch { /* Plain text remains readable even if the requested JSON is malformed. */ }
  return /^[{[]/.test(cleaned) ? null : { title: '', paragraphs: [cleaned] }
}
export function issuesFor(draft: Draft, allowed: Set<string>, targets: Word[]) {
  const text = draft.paragraphs.join('\n')
  const forbidden = [...new Set([...draft.title + text].filter(c => /\p{Script=Han}/u.test(c) && !allowed.has(c)))]
  const missing = targets.filter(w => !text.includes(w.word) && !draft.usages?.some(u => u.word === w.word && text.includes(u.surface))).map(w => w.word)
  return [!draft.title.trim() ? 'Return a Japanese title and paragraphs as valid JSON.' : '', (draft.paragraphs.length < 2 || draft.paragraphs.length > 4) ? 'Use two to four paragraphs.' : '', forbidden.length ? `Replace these forbidden kanji with kana: ${forbidden.join('')}` : '', missing.length ? `Include these missing target forms naturally: ${missing.join(', ')}` : ''].filter(Boolean)
}
export async function generateStory(options: {
  prompt: string; allowed: Set<string>; targets: Word[];
  request: (prompt: string) => Promise<string>;
  chooseTargets?: boolean;
  requireQuestions?: boolean;
  allowedForTargets?: (targets: Word[]) => Set<string>;
}): Promise<{ draft: Draft; warning: boolean }> {
  const targetCount = Math.min(10, new Set(options.targets.map(w => w.word)).size)
  const draft = readDraft(await options.request(options.prompt))
  if (!draft) throw new Error('empty')
  const selection = draft.selectedWords ?? []
  const chosen = options.chooseTargets ? options.targets.filter(w => selection.includes(w.word)) : options.targets
  const selectionInvalid = options.chooseTargets && (selection.length !== targetCount || new Set(selection).size !== targetCount || chosen.length !== targetCount)
  const warning = Boolean(selectionInvalid || issuesFor(draft, options.allowedForTargets?.(chosen) ?? options.allowed, chosen).length || (options.requireQuestions && !draft.questions))
  // Advisory only: always display the first readable response, without correction calls.
  return { draft, warning }
}
