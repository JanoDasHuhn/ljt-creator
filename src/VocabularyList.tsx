import { useId, useState } from 'react'
import type { Word } from './storyRules'

export default function VocabularyList({ words, english }: { words: Word[]; english: boolean }) {
  const [selected, setSelected] = useState<string | null>(null)
  const panelId = useId()
  const word = words.find(w => w.word === selected)
  return <div className="vocabulary-list">
    <p className="vocabulary-hint">{english ? 'Tap a word to see its reading and meaning.' : 'Tippe ein Wort an, um Lesung und Bedeutung zu sehen.'}</p>
    <div className="vocab-chips">{words.map(w => <button type="button" className="vocabulary-chip" key={w.word} lang="ja" aria-expanded={selected === w.word} aria-controls={panelId} onClick={() => setSelected(selected === w.word ? null : w.word)}>{w.word}</button>)}</div>
    <div id={panelId} aria-live="polite" aria-atomic="true">{word && <div className="vocabulary-definition"><strong lang="ja">{word.word}</strong>{word.reading && <div lang="ja" className="vocabulary-reading">{word.reading}</div>}<p lang="en">{word.meaning || (english ? 'No meaning available.' : '')}</p>{!word.meaning && !english && <p>Keine Bedeutung verfügbar.</p>}<small>{english ? 'Meaning supplied by WaniKani (English).' : 'Bedeutung von WaniKani (Englisch).'}</small><button type="button" className="vocabulary-close" onClick={() => setSelected(null)}>{english ? 'Close' : 'Schließen'}</button></div>}</div>
  </div>
}
