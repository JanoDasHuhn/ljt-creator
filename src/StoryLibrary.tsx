import { Context, useStoryLibrary } from './libraryContext'
import LibraryBackup from './LibraryBackup'
import StoryText from './StoryText'
import { mergeStories } from './storyBackup'
import { parseSavedStories, type SavedStory } from './savedStories'
import { storyModels } from './storyModels'
import VocabularyList from './VocabularyList'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Question } from './quiz'
import ReadingQuiz from './ReadingQuiz'
import StorySpeech from './StorySpeech'


const key = 'ljt-stories-v1'
const prefix = 'ljt-story:'
function load(): SavedStory[] {
  try {
    const raw = localStorage.getItem(key)
    let legacy: unknown = []
    try { if (raw && raw.length <= 5000000) legacy = JSON.parse(raw) } catch { /* A broken legacy record must not hide current stories. */ }
    const records = Object.keys(localStorage).filter(k => k.startsWith(prefix)).map(k => { try { return JSON.parse(localStorage.getItem(k)!) } catch { return null } })
    const items: unknown = mergeStories(parseSavedStories(records), parseSavedStories(legacy))
    if (!Array.isArray(items)) return []
    return parseSavedStories(items)
  } catch { return [] }
}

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
  return <Context.Provider value={{ stories, error, importStories: incoming => persist(mergeStories(latest.current, incoming)), save: story => persist([story, ...latest.current.filter(s => s.id !== story.id)]), answer: (id, answers) => persist(latest.current.map(s => s.id === id ? { ...s, answers } : s)), remove: id => persist(latest.current.filter(s => s.id !== id)) }}>{children}</Context.Provider>
}
export function SavedQuiz({ id, questions, english = false }: { english?: boolean; id: string; questions: Question[] }) {
  const library = useStoryLibrary()
  const saved = library.stories.find(s => s.id === id)
  return <ReadingQuiz english={english} questions={questions} savedAnswers={saved?.answers} onAnswers={answers => library.answer(id, answers)} />
}
export default function StoryLibrary({ english }: { english: boolean }) {
  const { stories, remove, importStories } = useStoryLibrary()
  const [selected, setSelected] = useState<string | null>(null)
  const story = stories.find(s => s.id === selected)
  const tr = (de: string, en: string) => english ? en : de
  const modelName = (s: SavedStory) => typeof s.model === 'string' ? storyModels.find(m => m.id === s.model)?.name ?? s.model : tr('Modell nicht gespeichert', 'Model not recorded')
  return <section className="story-library"><h1>{tr('Meine Geschichten', 'My stories')}</h1><p hidden={Boolean(story)}>{tr('Automatisch auf diesem Browser gespeichert. Ohne neue KI-Anfrage weiterlesen und üben. Beim Löschen der Website-Daten geht die Sammlung verloren.', 'Automatically saved in this browser. Read and practise without another AI request. Clearing site data deletes this collection.')}</p>
    {!story && <LibraryBackup stories={stories} importStories={importStories} english={english} />}
    {story ? <><button className="library-back" onClick={() => setSelected(null)}>← {tr('Alle Geschichten', 'All stories')}</button><article className="saved-reader"><div className="reader-bar">{story.grammar} · {new Date(story.created).toLocaleDateString(english ? 'en' : 'de')}</div><p className="story-model">{modelName(story)}</p><StorySpeech key={story.id} text={[story.title, ...story.paragraphs].join('\n')} english={english} /><h2 lang="ja">{story.title || tr('Ohne Titel', 'Untitled')}</h2><StoryText paragraphs={story.paragraphs} targets={story.targets} /><details><summary>{tr('Lernwörter', 'Target words')} ({story.targets.length})</summary><VocabularyList key={story.id} words={story.targets} english={english} /></details>{story.questions ? <SavedQuiz english={english} key={story.id} id={story.id} questions={story.questions} /> : <p className="quiz-unavailable">{tr('Für diesen Text ist leider kein Quiz verfügbar.', 'No quiz is available for this story.')}</p>}</article></> : <div className="story-cards">{!stories.length && <p>{tr('Hier erscheinen deine nächsten generierten Geschichten automatisch.', 'Your next generated stories will appear here automatically.')}</p>}{stories.map(s => <div className="story-card" key={s.id}><span>{s.grammar} · {new Date(s.created).toLocaleDateString(english ? 'en' : 'de')}</span><p className="story-model">{modelName(s)}</p><h2 lang="ja">{s.title || tr('Ohne Titel', 'Untitled')}</h2><p className="story-excerpt" lang="ja">{s.paragraphs[0]?.slice(0,100)}</p><p>{s.questions ? `${s.questions.filter((q,i) => s.answers[i] === q.correctIndex).length}/${s.questions.length} ${tr('richtig', 'correct')}` : tr('Ohne Quiz', 'No quiz')}</p><button className="primary" onClick={() => setSelected(s.id)}>{tr('Lesen & Quiz', 'Read & quiz')}</button> <button className="delete-story" onClick={() => { if (window.confirm(tr('Diese Geschichte samt Quiz löschen?', 'Delete this story and quiz?'))) remove(s.id) }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M9 6V4h6v2M5 6l1 14h12l1-14M10 10v6M14 10v6"/></svg>{tr('Löschen', 'Delete')}</button></div>)}</div>}
  </section>
}
