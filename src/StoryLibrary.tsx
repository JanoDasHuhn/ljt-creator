import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Question } from './quiz'
import ReadingQuiz from './ReadingQuiz'
import StorySpeech from './StorySpeech'

export type SavedStory = { id: string; created: string; title: string; paragraphs: string[]; grammar: string; targets: { word: string; reading: string; meaning: string }[]; questions?: Question[]; answers: (number | null)[] }
const key = 'ljt-stories-v1'
const prefix = 'ljt-story:'
function load(): SavedStory[] {
  try {
    const raw = localStorage.getItem(key)
    if (raw && raw.length > 5000000) return []
    const legacy: unknown = JSON.parse(raw ?? '[]')
    const records = Object.keys(localStorage).filter(k => k.startsWith(prefix)).map(k => { try { return JSON.parse(localStorage.getItem(k)!) } catch { return null } })
    const items: unknown = records.length ? records : legacy
    if (!Array.isArray(items)) return []
    return items.filter((s): s is SavedStory => s && typeof s.id === 'string' && typeof s.title === 'string' && typeof s.created === 'string' && /^N[1-5]$/.test(s.grammar) && Array.isArray(s.paragraphs) && s.paragraphs.every((p: unknown) => typeof p === 'string') && Array.isArray(s.targets) && s.targets.every((w: SavedStory['targets'][number]) => w && typeof w.word === 'string' && typeof w.reading === 'string' && typeof w.meaning === 'string') && Array.isArray(s.answers) && s.answers.length === 3 && s.answers.every((a: unknown) => a === null || (Number.isInteger(a) && Number(a) >= 0 && Number(a) <= 2)) && (s.questions === undefined || (Array.isArray(s.questions) && s.questions.length === 3 && s.questions.every((q: Question) => q && typeof q.question === 'string' && Array.isArray(q.options) && q.options.length === 3 && q.options.every(o => typeof o === 'string') && Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex <= 2))))
  } catch { return [] }
}
const Context = createContext<{ stories: SavedStory[]; error: boolean; save: (story: SavedStory) => void; answer: (id: string, answers: (number | null)[]) => void; remove: (id: string) => void } | null>(null)
export function StoryLibraryProvider({ children }: { children: ReactNode }) {
  const [stories, setStories] = useState(load)
  const latest = useRef(stories)
  const [error, setError] = useState(false)
  useEffect(() => {
    const sync = () => { const next = load(); latest.current = next; setStories(next) }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  function persist(next: SavedStory[]) {
    const previous = latest.current
    latest.current = next
    setStories(next)
    try { for (const story of next) { if (previous.find(s => s.id === story.id) !== story || localStorage.getItem(prefix + story.id) === null) localStorage.setItem(prefix + story.id, JSON.stringify(story)) } for (const story of previous) { if (!next.some(s => s.id === story.id)) localStorage.removeItem(prefix + story.id) } localStorage.removeItem(key); setError(false) } catch { setError(true) }
  }
  return <Context.Provider value={{ stories, error, save: story => persist([story, ...latest.current.filter(s => s.id !== story.id)]), answer: (id, answers) => persist(latest.current.map(s => s.id === id ? { ...s, answers } : s)), remove: id => persist(latest.current.filter(s => s.id !== id)) }}>{children}</Context.Provider>
}
export function useStoryLibrary() {
  const value = useContext(Context)
  if (!value) throw new Error('Story library missing')
  return value
}
export function SavedQuiz({ id, questions, english = false }: { english?: boolean; id: string; questions: Question[] }) {
  const library = useStoryLibrary()
  const saved = library.stories.find(s => s.id === id)
  return <ReadingQuiz english={english} questions={questions} savedAnswers={saved?.answers} onAnswers={answers => library.answer(id, answers)} />
}
export default function StoryLibrary({ english }: { english: boolean }) {
  const { stories, remove } = useStoryLibrary()
  const [selected, setSelected] = useState<string | null>(null)
  const story = stories.find(s => s.id === selected)
  const tr = (de: string, en: string) => english ? en : de
  return <section className="story-library"><h1>{tr('Meine Geschichten', 'My stories')}</h1><p hidden={Boolean(story)}>{tr('Automatisch auf diesem Browser gespeichert. Ohne neue KI-Anfrage weiterlesen und üben. Beim Löschen der Website-Daten geht die Sammlung verloren.', 'Automatically saved in this browser. Read and practise without another AI request. Clearing site data deletes this collection.')}</p>
    {story ? <><button className="library-back" onClick={() => setSelected(null)}>← {tr('Alle Geschichten', 'All stories')}</button><article className="saved-reader"><div className="reader-bar">{story.grammar} · {new Date(story.created).toLocaleDateString(english ? 'en' : 'de')}</div><h2 lang="ja">{story.title || tr('Ohne Titel', 'Untitled')}</h2><StorySpeech key={story.id} text={[story.title, ...story.paragraphs].join('\n')} english={english} /><div className="story-text" lang="ja">{story.paragraphs.map((p,i) => <p key={i}>{p}</p>)}</div><details><summary>{tr('Lernwörter', 'Target words')} ({story.targets.length})</summary><div className="vocab-chips">{story.targets.map(w => <span key={w.word} title={`${w.reading} · ${w.meaning}`}>{w.word}</span>)}</div></details>{story.questions && <SavedQuiz english={english} key={story.id} id={story.id} questions={story.questions} />}</article></> : <div className="story-cards">{!stories.length && <p>{tr('Hier erscheinen deine nächsten generierten Geschichten automatisch.', 'Your next generated stories will appear here automatically.')}</p>}{stories.map(s => <div className="story-card" key={s.id}><span>{s.grammar} · {new Date(s.created).toLocaleDateString(english ? 'en' : 'de')}</span><h2 lang="ja">{s.title || tr('Ohne Titel', 'Untitled')}</h2><p className="story-excerpt" lang="ja">{s.paragraphs[0]?.slice(0,100)}</p><p>{s.questions ? `${s.questions.filter((q,i) => s.answers[i] === q.correctIndex).length}/3 ${tr('richtig', 'correct')}` : tr('Ohne Quiz', 'No quiz')}</p><button className="primary" onClick={() => setSelected(s.id)}>{tr('Lesen & Quiz', 'Read & quiz')}</button> <button className="delete-story" onClick={() => { if (window.confirm(tr('Diese Geschichte samt Quiz löschen?', 'Delete this story and quiz?'))) remove(s.id) }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M9 6V4h6v2M5 6l1 14h12l1-14M10 10v6M14 10v6"/></svg>{tr('Löschen', 'Delete')}</button></div>)}</div>}
  </section>
}
