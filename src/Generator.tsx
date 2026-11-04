import { storyThemes, type StoryTheme } from './storyThemes'
import { useStoryLibrary, SavedQuiz } from './StoryLibrary'
import StorySpeech from './StorySpeech'
import { storyPrompt } from './storyPrompt'
import ReadingQuiz from './ReadingQuiz'
import { demoQuestions, type Question } from './quiz'
import ReadingLoader from './ReadingLoader'
import { generateStory } from './storyGeneration'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { sampleWords, allowedCharacters } from './storyRules'

type Word = { word: string; reading: string; meaning: string }
type Puter = { auth: { signIn(): Promise<unknown>; isSignedIn(): boolean }; ai: { chat(prompt: string, options: { model: string; normalize: boolean; max_tokens: number; signal: AbortSignal }): Promise<{ message?: { content?: string }; finish_reason?: string }> } }
declare global { interface Window { puter?: Puter } }
let sdk: Promise<Puter> | undefined
function loadPuter() {
  if (window.puter) return Promise.resolve(window.puter)
  if (!sdk) sdk = new Promise<Puter>((resolve, reject) => {
    const script = document.createElement('script')
    const timer = window.setTimeout(() => { script.remove(); sdk = undefined; reject(new Error('sdk')) }, 20000)
    script.src = 'https://js.puter.com/v2/'; script.async = true
    script.onload = () => { clearTimeout(timer); if (window.puter) resolve(window.puter); else { sdk = undefined; reject(new Error('sdk')) } }
    script.onerror = () => { clearTimeout(timer); script.remove(); sdk = undefined; reject(new Error('sdk')) }
    document.head.append(script)
  })
  return sdk
}
export default function Generator({ words, english, knownKanji, controls, demo = false, loadingWords = false }: { words: Word[]; english: boolean; knownKanji: string; controls: ReactNode; demo?: boolean; loadingWords?: boolean }) {
  const library = useStoryLibrary()
  const tr = (de: string, en: string) => english ? en : de
  const [rememberPuter, setRememberPuter] = useState(() => { try { return localStorage.getItem('ljt-puter-auto') === 'true' } catch { return false } })
  const [ready, setReady] = useState(false)
  const [signed, setSigned] = useState(false)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(8)
  const [error, setError] = useState('')
  const [theme, setTheme] = useState<StoryTheme>('auto')
  const [grammar, setGrammar] = useState('N5')
  const [story, setStory] = useState<{ id: string; title: string; paragraphs: string[]; questions?: Question[]; targets: Word[]; grammar: string; warning: boolean } | null>(null)
  const pending = useRef<AbortController | null>(null)
  useEffect(() => () => pending.current?.abort(), [])
  useEffect(() => {
    if (demo || !rememberPuter) return
    let active = true
    void loadPuter().then(p => { if (active) { setReady(true); setSigned(p.auth.isSignedIn()) } }).catch(() => { if (active) setError('sdk') })
    return () => { active = false }
  }, [demo, rememberPuter])
  async function prepare() {
    setProgress(8); setBusy(true); setError('')
    try { const p = await loadPuter(); setReady(true); setSigned(p.auth.isSignedIn()) } catch { setError('sdk') } finally { setBusy(false) }
  }
  async function login() {
    setProgress(8); setBusy(true); setError('')
    try { await window.puter!.auth.signIn(); setSigned(window.puter!.auth.isSignedIn()) } catch { setError('login') } finally { setBusy(false) }
  }
  async function generate() {
    if (busy || pending.current || words.length === 0) return
    const controller = new AbortController(); pending.current = controller
    setProgress(8); setBusy(true); setError('')
    try {
      const targets = sampleWords(words)
      const allowed = allowedCharacters(grammar, knownKanji, targets)
      setProgress(15)
      const result = await generateStory({
        prompt: storyPrompt(grammar, targets, allowedCharacters(grammar, knownKanji, []), theme), allowed, targets, chooseTargets: true, requireQuestions: true, allowedForTargets: chosen => allowedCharacters(grammar, knownKanji, chosen),
        request: async prompt => {
          if (controller.signal.aborted) throw new Error('cancelled')
          const timer = window.setTimeout(() => controller.abort(), 90000)
          try {
            const response = await window.puter!.ai.chat(prompt, { model: 'claude-sonnet-5', normalize: true, max_tokens: 6500, signal: controller.signal })
            const content = response.message?.content
            if (typeof content !== 'string') throw new Error('format')
            return content.slice(0, 20000)
          } finally { clearTimeout(timer) }
        },
      })
      if (controller.signal.aborted) return
      setProgress(100)
      await new Promise(resolve => setTimeout(resolve, 350))
      if (controller.signal.aborted) return
      const nextStory = { ...result.draft, id: crypto.randomUUID(), targets: targets.filter(w => result.draft.selectedWords?.includes(w.word)), grammar, warning: result.warning }
      setStory(nextStory)
      library.save({ ...nextStory, created: new Date().toISOString(), answers: [null, null, null] })
    } catch (e) { setError(controller.signal.aborted ? 'timeout' : e instanceof Error && ['kanji','missing','format'].includes(e.message) ? 'validation' : 'generation') } finally { pending.current = null; setBusy(false) }
  }
  function highlight(text: string) {
    const targets = [...(story?.targets ?? [])].sort((a,b) => b.word.length - a.word.length)
    const pattern = targets.map(w => w.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
    return pattern ? text.split(new RegExp(`(${pattern})`, 'g')).map((part, i) => { const w = targets.find(w => w.word === part); return w ? <mark key={i} title={`${w.reading} · ${w.meaning}`}>{part}</mark> : part }) : text
  }
  return <div className="reading-layout">
    <aside className="grammar-sidebar"><h2>{tr('Dein Niveau', 'Your level')}</h2><p className="level-note">{tr('An JLPT orientiert', 'JLPT-inspired')}</p><div className="grammar-list">{['N5','N4','N3','N2','N1'].map((n,i) => <button key={n} disabled={busy} className={grammar === n ? 'selected' : ''} aria-pressed={grammar === n} onClick={() => setGrammar(n)}><strong>{n}</strong><span>{(english ? ['Basics','Simple conversations','Everyday language','Advanced','Complex texts'] : ['Grundlagen','Einfache Gespräche','Alltagssprache','Fortgeschritten','Komplexe Texte'])[i]}</span></button>)}</div><p className="sidebar-hint">{tr('Erlaubte Kanji: JLPT-Niveau (inkl. einfacherer Stufen) + dein WaniKani-Wissen + Lernwörter.', 'Allowed kanji: JLPT level (including easier levels) + your WaniKani knowledge + target words.')}</p></aside>
    <section className="focused-reader" aria-busy={busy || loadingWords} aria-label={tr('Geschichte','Story')}>
      <div className="reader-bar"><span>LJT CREATOR / {demo ? 'DEMO' : tr('LESEZEIT','READING TIME')}</span><span>{story?.grammar ?? grammar} · 日本語</span></div>
      {(busy || loadingWords || (!demo && !story)) && <ReadingLoader english={english} progress={progress} active={busy || loadingWords} />}
      {!(busy || loadingWords) && (demo ? <article><h2 lang="ja">山の近くで</h2><StorySpeech english={english} text="山の近くで。今日はいい天気です。友だちと山の近くに行きます。小さい川があります。川の水はとてもきれいです。大きい木の下で、少し休みます。友だちは本を読みます。わたしは水を飲みます。空を見ます。白い雲がゆっくり動きます。静かで、いい一日です。またここに来たいです。" /><div className="story-text" lang="ja"><p>今日はいい天気です。友だちと山の近くに行きます。小さい川があります。川の水はとてもきれいです。大きい木の下で、少し休みます。</p><p>友だちは本を読みます。わたしは水を飲みます。空を見ます。白い雲がゆっくり動きます。静かで、いい一日です。またここに来たいです。</p></div><p className="demo-note">{tr('Vorbereiteter Beispieltext. Verbinde WaniKani für persönliche Geschichten mit bis zu 10 Lernwörtern.', 'Prewritten sample. Connect WaniKani for personal stories with up to 10 target words.')}</p><ReadingQuiz english={english} questions={demoQuestions} /></article> : story ? <article><h2 lang="ja">{story.title}</h2><StorySpeech key={JSON.stringify([story.title, story.paragraphs])} english={english} text={[story.title, ...story.paragraphs].join("。\n")} /><div className="story-text" lang="ja">{story.paragraphs.map((p,i) => <p key={i}>{highlight(p)}</p>)}</div><details><summary>{story.targets.length} {tr('ausgewählte Lernwörter','selected target words')}</summary><div className="vocab-chips">{story.targets.map(w => <span key={w.word} title={`${w.reading} · ${w.meaning}`}>{w.word}</span>)}</div></details>{story.questions && <SavedQuiz english={english} key={story.id} id={story.id} questions={story.questions} />}</article> : null)}
      {error && <div className="reader-feedback" role="status">{tr('Das hat gerade nicht geklappt. Bitte versuche es erneut.', 'Something went wrong. Please try again.')}</div>}
    </section>
    <section className="reading-controls"><div className="source-controls">{controls}<fieldset className="theme-options" disabled={busy}><legend>{tr('Thema der Geschichte', 'Story theme')}</legend><div className="theme-grid">{storyThemes.map(t => <label key={t.id} className={`theme-option ${theme === t.id ? 'is-selected' : ''}`}><input type="radio" name="story-theme" value={t.id} checked={theme === t.id} onChange={() => setTheme(t.id)} /><span className="theme-symbol" aria-hidden="true">{{auto:'✦',everyday:'日',food:'食',travel:'旅',friends:'友',nature:'森'}[t.id]}</span><span>{english ? t.en : t.de}</span><span className="theme-check" aria-hidden="true">{theme === t.id ? '✓' : ''}</span></label>)}</div></fieldset></div><div className="generate-actions">
    {!demo && words.length === 0 && <p>{tr('Keine Wörter verfügbar. Wähle eine andere Quelle.', 'No words available. Choose another source.')}</p>}
    {!demo && (!ready ? <button className="primary" disabled={busy || words.length === 0} onClick={prepare}>{tr('Puter laden','Load Puter')}</button> : !signed ? <button className="primary" disabled={busy} onClick={login}>{tr('Bei Puter anmelden','Sign in to Puter')}</button> : <button className="primary" disabled={busy || words.length === 0} onClick={generate}>{busy ? tr('Wird geschrieben…','Writing…') : story ? tr('Neu generieren ↻','Regenerate ↻') : tr('Geschichte starten →','Start story →')}</button>)}
    {!demo && <label className="remember-choice"><input type="checkbox" checked={rememberPuter} onChange={e => { const enabled = e.target.checked; setRememberPuter(enabled); try { if (enabled) localStorage.setItem('ljt-puter-auto', 'true'); else localStorage.removeItem('ljt-puter-auto') } catch { setError('storage') } }} />{tr('Puter beim Öffnen automatisch laden', 'Automatically load Puter on opening')}</label>}
    <small>{tr(`Bis zu ${Math.min(40, new Set(words.map(w => w.word)).size)} Kandidaten → ${Math.min(10, new Set(words.map(w => w.word)).size)} Lernwörter · eine Geschichte`, `Up to ${Math.min(40, new Set(words.map(w => w.word)).size)} candidates → ${Math.min(10, new Set(words.map(w => w.word)).size)} target words · one story`)}</small></div>
    {!demo && <details className="usage-details"><summary>{tr('Zur KI-Nutzung','About AI usage')}</summary><p>Claude Sonnet 5 · {tr('Eine Anfrage pro Geschichte', 'One request per story')}</p><p>{tr('Lernwörter, erlaubte Kanji und Niveau gehen an Puter. Abrechnung über dein Puter-Konto. JLPT-Zuordnungen sind Lernlisten, keine offizielle Prüfungsliste.', 'Target words, allowed kanji and level are sent to Puter. Usage is billed to your Puter account. JLPT mappings are study lists, not official exam lists.')}</p></details>}
    </section>
  </div>
}
