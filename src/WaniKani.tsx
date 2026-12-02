import { frequentMistakeIds } from './mistakeWords'
import { useEffect, useRef, useState } from 'react'
import Generator from './Generator'
import { wanikaniUrl, readLimitedJson, validToken } from './security'

type Entry = { id: number; data: { subject_id?: number; subject_type?: string; meaning_incorrect?: number; reading_incorrect?: number; hidden?: boolean; available_at?: string | null; characters?: string; level?: number; meanings?: { meaning: string; primary: boolean }[]; readings?: { reading: string; primary: boolean }[] } }
export default function WaniKani({ english }: { english: boolean }) {
  const tr = (de: string, en: string) => english ? en : de
  const cache = useRef(new Map<string, { data: any; pages?: { next_url: string | null } }>())
  const [knownKanji, setKnownKanji] = useState('')
  const [input, setInput] = useState('')
  const [token, setToken] = useState(() => { try { const saved = localStorage.getItem('ljt-wk-token') ?? ''; return validToken(saved) ? saved : '' } catch { return '' } })
  useEffect(() => { cache.current.clear() }, [token])
  const [connectionOpen, setConnectionOpen] = useState(false)
  const demoAnchor = useRef<HTMLDivElement>(null)
  const [remember, setRemember] = useState(false)
  const [profile, setProfile] = useState<{ username: string; level: number; subscription: { max_level_granted: number } } | null>(null)
  const [source, setSource] = useState('reviews')
  const [level, setLevel] = useState(1)
  const [words, setWords] = useState<Entry[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    async function request(path: string) {
      const url = wanikaniUrl(path)
      const cached = cache.current.get(url.href)
      if (cached) return cached
      const response = await fetch(url, { headers: { Authorization: `Bearer ${token}`, 'Wanikani-Revision': '20170710' }, signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]), redirect: 'error', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' })
      if (!response.ok) throw new Error(response.status === 401 || response.status === 403 ? 'auth' : response.status === 429 ? 'limit' : 'network')
      const result = await readLimitedJson(response) as { data: any; pages?: { next_url: string | null } }
      if (!controller.signal.aborted) cache.current.set(url.href, result)
      return result
    }
    async function collect(path: string): Promise<Entry[]> {
      const items: Entry[] = []
      let next: string | null = path
      const visited = new Set<string>()
      while (next) {
        if (visited.has(next) || visited.size >= 100 || items.length > 30000) throw new Error('response')
        visited.add(next)
        const page = await request(next)
        if (!Array.isArray(page.data) || page.data.length > 2000 || !page.pages || !(page.pages.next_url === null || typeof page.pages.next_url === 'string')) throw new Error('response')
        if (!page.data.every(item => item && Number.isSafeInteger(item.id) && item.data && typeof item.data === 'object')) throw new Error('response')
        items.push(...page.data)
        next = page.pages.next_url
      }
      return items
    }
    async function load() {
      setBusy(true); setError(''); setWords([])
      try {
        const user = (await request('user')).data
        if (controller.signal.aborted) return
        if (!user || typeof user.username !== 'string' || user.username.length > 200 || !Number.isInteger(user.level) || user.level < 1 || user.level > 60 || !Number.isInteger(user.subscription?.max_level_granted) || user.subscription.max_level_granted < 1 || user.subscription.max_level_granted > 60) throw new Error('response')
        setProfile(user)
        const selected = source === 'current' ? user.level : Math.min(level, user.level, user.subscription.max_level_granted)
        const kanjiAssignments = await collect('assignments?subject_types=kanji&hidden=false&unlocked=true')
        const kanjiIds = kanjiAssignments.map(a => a.data.subject_id!).filter(id => Number.isSafeInteger(id) && id > 0)
        const known: Entry[] = []
        for (let i = 0; i < kanjiIds.length; i += 100) known.push(...await collect(`subjects?ids=${kanjiIds.slice(i, i + 100).join(',')}`))
        if (!controller.signal.aborted) setKnownKanji(known.filter(k => !k.data.hidden).map(k => k.data.characters ?? '').join(''))
        const assignments = await collect(`assignments?subject_types=vocabulary,kana_vocabulary&hidden=false&unlocked=true${source === 'reviews' ? `&immediately_available_for_review=true` : ''}`)
        let ids = assignments.filter(a => !a.data.hidden && (source !== 'reviews' || (a.data.available_at && Date.parse(a.data.available_at) <= Date.now()))).map(a => a.data.subject_id!).filter(id => Number.isSafeInteger(id) && id > 0)
        if (source === 'mistakes') {
          const statistics = await collect('review_statistics?subject_types=vocabulary,kana_vocabulary&hidden=false')
          ids = frequentMistakeIds(statistics, ids)
        }
        const result: Entry[] = []
        for (let i = 0; i < ids.length; i += 100) {
          result.push(...await collect(`subjects?ids=${ids.slice(i, i + 100).join(',')}${source === 'reviews' || source === 'mistakes' ? '' : `&levels=${selected}`}`))
        }
        if (!controller.signal.aborted) setWords(result.filter(w => typeof w.data.characters === 'string' && w.data.characters.length > 0 && w.data.characters.length <= 100 && !w.data.hidden && Array.isArray(w.data.meanings) && w.data.meanings.every(m => typeof m.meaning === 'string' && m.meaning.length <= 500) && (!w.data.readings || (Array.isArray(w.data.readings) && w.data.readings.every(r => typeof r.reading === 'string' && r.reading.length <= 100)))))
      } catch (e) {
        if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'network')
      } finally { if (!controller.signal.aborted) setBusy(false) }
    }
    void load()
    return () => controller.abort()
  }, [token, source, level, attempt])
  return <section className="reading-app">
    {!token && <div className="welcome-intro"><h1>{tr('Dein Wortschatz. Deine Geschichte.', 'Your vocabulary. Your story.')}</h1><p>{tr('Lies japanische Geschichten mit deinem WaniKani-Wortschatz und teste dein Verständnis im Quiz.', 'Read Japanese stories with your WaniKani vocabulary and test your understanding with a quiz.')}</p><div><button className="primary" onClick={() => { setConnectionOpen(false); demoAnchor.current?.focus(); demoAnchor.current?.scrollIntoView({block:'start'}) }}>{tr('Demo ausprobieren', 'Try the demo')}</button><button className="library-back" onClick={() => setConnectionOpen(true)}>{tr('WaniKani verbinden', 'Connect WaniKani')}</button></div></div>}
    <details className="account-panel" open={connectionOpen} onToggle={event => setConnectionOpen(event.currentTarget.open)}>
    <summary>{profile ? `${profile.username} · Level ${profile.level}` : tr('WaniKani verbinden · Demo unten verfügbar', 'Connect WaniKani · Demo below')}</summary>
    {!token ? <form onSubmit={e => { e.preventDefault(); if (!validToken(input.trim())) { setError('auth'); return } if (input.trim()) { if (remember) { try { localStorage.setItem('ljt-wk-token', input.trim()) } catch { setError('storage'); return } } setToken(input.trim()); setInput('') } }}>
      <p>{tr('Verbinde deinen persönlichen API-Token. Ohne „Auf diesem Gerät merken“ bleibt er nur im Arbeitsspeicher. Gespeicherte Tokens sind für Skripte dieser Website zugänglich – nur auf deinem eigenen Gerät verwenden.', 'Connect your personal API token. Without “Remember on this device”, it stays in memory. Saved tokens are accessible to scripts on this website – only use this on your own device.')}</p>
      <a href="https://www.wanikani.com/settings/personal_access_tokens" target="_blank" rel="noreferrer">{tr('Token bei WaniKani erstellen (Leserechte genügen) ↗', 'Create a WaniKani token (read access is sufficient) ↗')}</a>
      <label htmlFor="wk-token">WaniKani API Token</label><input id="wk-token" type="password" autoComplete="off" maxLength={256} spellCheck={false} autoCapitalize="none" value={input} onChange={e => setInput(e.target.value)} required />
      <label className="remember-choice"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} />{tr('Auf diesem Gerät merken', 'Remember on this device')}</label><button className="primary" type="submit">{tr('Verbinden', 'Connect')}</button>
    </form> : <>
      <div className="connection-toolbar"><strong>{profile ? `${profile.username} · Level ${profile.level}` : tr('Verbindung wird hergestellt…', 'Connecting…')}</strong><button onClick={() => { try { localStorage.removeItem('ljt-wk-token') } catch { setError('storage'); return } setRemember(false); setToken(''); setKnownKanji(''); setProfile(null); setWords([]); setError(''); setBusy(false) }}>{tr('Trennen', 'Disconnect')}</button></div>
    </>}
    </details>
    <div ref={demoAnchor} tabIndex={-1} className="demo-anchor" aria-label={tr('Leseprobe', 'Reading sample')} />
    <Generator key={`${Boolean(token)}`} english={english} loadingWords={busy} knownKanji={knownKanji} demo={!token} words={busy || error ? [] : words.map(w => ({ word: w.data.characters!, reading: w.data.readings?.find(r => r.primary)?.reading ?? '', meaning: w.data.meanings?.find(m => m.primary)?.meaning ?? '' }))} controls={<>
      <div className="source-tabs">{[['reviews', 'Fällige Reviews', 'Due reviews'], ['mistakes', 'Häufigste Fehler', 'Frequent mistakes'], ['current', 'Aktuelles Level', 'Current level'], ['level', 'Level auswählen', 'Select level']].map(([id, de, en]) => <button key={id} disabled={!token} className={source === id ? 'active' : ''} aria-pressed={source === id} onClick={() => setSource(id)}>{tr(de, en)}</button>)}</div>
      {source === 'mistakes' && <p className="mistakes-note">{tr('Übe Vokabeln, die dir bei WaniKani besonders schwerfallen.', 'Practise vocabulary you find challenging on WaniKani.')}</p>}
      {source === 'level' && profile && <label className="wk-level-picker"><span className="wk-level-symbol" aria-hidden="true">段</span><span className="wk-level-caption">WaniKani<small>{tr('Level auswählen', 'Select level')}</small></span><span className="wk-level-select"><select aria-label={tr('WaniKani-Level auswählen', 'Select WaniKani level')} value={Math.min(level, profile.level, profile.subscription.max_level_granted)} onChange={e => setLevel(Number(e.target.value))}>{Array.from({ length: Math.min(profile.level, profile.subscription.max_level_granted) }, (_, i) => <option key={i} value={i + 1}>Level {i + 1}</option>)}</select><svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 7 5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg></span></label>}
      <div role="status">{busy ? tr('Vokabeln werden geladen…', 'Loading vocabulary…') : error ? tr(error === 'storage' ? 'Browser-Speicher ist nicht verfügbar. Bitte deaktiviere die Speicherung oder lösche die Website-Daten im Browser.' : error === 'auth' ? 'Token ungültig oder Zugriff verweigert.' : error === 'limit' ? 'Zu viele Anfragen. Bitte warte kurz und versuche es erneut.' : 'Laden fehlgeschlagen. Prüfe deine Verbindung und versuche es erneut.', error === 'storage' ? 'Browser storage is unavailable. Disable remembering or clear site data in your browser.' : error === 'auth' ? 'Invalid token or access denied.' : error === 'limit' ? 'Too many requests. Wait a moment and retry.' : 'Loading failed. Check your connection and retry.') : words.length ? `${words.length} ${tr('Vokabeln · Bedeutungen von WaniKani auf Englisch', 'words · meanings supplied by WaniKani in English')}` : tr(!token ? 'Demo · Ohne Anmeldung ausprobieren' : 'Keine freigeschalteten Vokabeln für diese Auswahl. Bei Reviews: aktuell nichts fällig.', !token ? 'Demo · Try without signing in' : 'No unlocked vocabulary for this selection. For reviews: nothing is currently due.')}</div>
      <button disabled={busy || !token} onClick={() => { cache.current.clear(); setAttempt(n => n + 1) }}>{tr('Aktualisieren', 'Refresh')}</button>
    </>} />
  </section>
}
