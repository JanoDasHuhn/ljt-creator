import type { Question } from './quiz'
export type SavedStory = { id: string; model?: string; created: string; title: string; paragraphs: string[]; grammar: string; targets: { word: string; reading: string; meaning: string }[]; questions?: Question[]; answers: (number | null)[] }


const string = (value: unknown, max: number): value is string => typeof value === 'string' && value.length <= max
export function parseSavedStories(items: unknown): SavedStory[] {
  if (!Array.isArray(items)) return []
  const output: SavedStory[] = []
  for (const s of items) {
    if (!s || !string(s.id, 200) || !s.id || !string(s.title, 300) || !string(s.created, 100) || !Number.isFinite(Date.parse(s.created)) || !/^N[1-5]$/.test(s.grammar)) continue
    if (!Array.isArray(s.paragraphs) || !s.paragraphs.length || s.paragraphs.length > 20 || !s.paragraphs.every((p: unknown) => string(p, 20000)) || s.paragraphs.join('').length > 20000) continue
    if (!Array.isArray(s.targets) || s.targets.length > 40 || !s.targets.every((w: SavedStory['targets'][number]) => w && string(w.word,100) && string(w.reading,100) && string(w.meaning,500))) continue
    if (!Array.isArray(s.answers) || s.answers.length > 5 || !s.answers.every((a: unknown) => a === null || (Number.isInteger(a) && Number(a) >= 0 && Number(a) <= 2))) continue
    if (s.model !== undefined && !string(s.model,200)) continue
    if (s.questions !== undefined && (!Array.isArray(s.questions) || ![3,5].includes(s.questions.length) || !s.questions.every((q: Question) => q && string(q.question,250) && Array.isArray(q.options) && q.options.length === 3 && q.options.every(o => string(o,200)) && Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex <= 2 && (q.evidence === undefined || string(q.evidence,500))))) continue
    // Project onto known fields: imports cannot smuggle credentials or arbitrary properties into exports.
    output.push({ id:s.id, title:s.title, created:s.created, grammar:s.grammar,
      ...(s.model === undefined ? {} : {model:s.model}), paragraphs:[...s.paragraphs],
      targets:s.targets.map((w: SavedStory['targets'][number]) => ({word:w.word,reading:w.reading,meaning:w.meaning})),
      ...(s.questions === undefined ? {} : {questions:s.questions.map((q: Question) => ({question:q.question,options:[...q.options],correctIndex:q.correctIndex,evidence:q.evidence ?? ''}))}),
      answers:[...s.answers] })
  }
  return output
}
