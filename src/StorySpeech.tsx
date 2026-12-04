import { useEffect, useRef, useState } from 'react'

export default function StorySpeech({ text, english }: { text: string; english: boolean }) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [rate, setRate] = useState(1)
  const [status, setStatus] = useState<'idle' | 'playing' | 'paused'>('idle')
  const [error, setError] = useState(false)
  const current = useRef<SpeechSynthesisUtterance | null>(null)
  const startTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  function clearStartTimer() {
    if (startTimer.current !== null) clearTimeout(startTimer.current)
    startTimer.current = null
  }
  const tr = (de: string, en: string) => english ? en : de
  function cancel() {
    clearStartTimer()
    const owned = current.current !== null
    current.current = null
    if (supported && owned) window.speechSynthesis.cancel()
  }
  useEffect(() => {
    if (!supported) return
    const synth = window.speechSynthesis
    const update = () => setVoices(synth.getVoices().filter(v => /^ja(?:-|_|$)/i.test(v.lang)))
    update()
    synth.addEventListener('voiceschanged', update)
    return () => { clearStartTimer(); if (current.current) { current.current = null; synth.cancel() } synth.removeEventListener('voiceschanged', update) }
  }, [supported])
  function play() {
    const synth = window.speechSynthesis
    if (status === 'paused') { synth.resume(); setStatus('playing'); return }
    cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'ja-JP'
    const available = synth.getVoices().filter(v => /^ja(?:-|_|$)/i.test(v.lang))
    const voice = available.find(v => v.localService) ?? available[0]
    if (voice) utterance.voice = voice
    utterance.rate = rate
    current.current = utterance
    utterance.onstart = () => { if (current.current === utterance) clearStartTimer() }
    utterance.onend = () => { if (current.current === utterance) { clearStartTimer(); current.current = null; setStatus('idle') } }
    utterance.onerror = () => { if (current.current === utterance) { clearStartTimer(); current.current = null; setStatus('idle'); setError(true) } }
    setError(false); setStatus('playing')
    startTimer.current = setTimeout(() => {
      if (current.current !== utterance) return
      cancel(); setStatus('idle'); setError(true)
    }, 12000)
    // Keep speak synchronous with the tap: iOS requires user activation.
    try { synth.speak(utterance) }
    catch { cancel(); setStatus('idle'); setError(true) }
  }
  if (!supported) return <p>{tr('Vorlesen wird von diesem Browser nicht unterstützt.', 'Read aloud is not supported by this browser.')}</p>
  return <div className="story-speech">
    <button onClick={() => { if (status === 'playing') { clearStartTimer(); window.speechSynthesis.pause(); setStatus('paused') } else play() }}><svg className="speech-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">{status === 'playing' ? <><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></> : <path d="M7 4v16l13-8Z" />}</svg>{status === 'playing' ? tr('Pause', 'Pause') : status === 'paused' ? tr('Fortsetzen', 'Resume') : tr('Vorlesen', 'Read aloud')}</button>
    <button disabled={status === 'idle'} onClick={() => { cancel(); setStatus('idle') }}><svg className="speech-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><rect x="5" y="5" width="14" height="14" rx="2" /></svg>{tr('Stopp', 'Stop')}</button>
    <label>{tr('Tempo', 'Speed')} <select value={rate} onChange={e => { cancel(); setStatus('idle'); setRate(Number(e.target.value)) }}><option value={1}>1×</option><option value={0.75}>0.75×</option><option value={0.5}>0.5×</option><option value={0.25}>0.25×</option></select></label>
    <small>{tr('Tempo ändern startet beim nächsten Abspielen von vorne.', 'Changing speed restarts from the beginning on next play.')}</small>
    <span role="status">{error ? tr('Vorlesen fehlgeschlagen. Prüfe die japanische Sprachausgabe in den Systemeinstellungen oder versuche einen anderen Browser.', 'Read aloud failed. Check Japanese text-to-speech in system settings or try another browser.') : !voices.length ? tr('Der Browser meldet keine japanische Stimme. Du kannst Vorlesen trotzdem versuchen; gegebenenfalls muss eine japanische Systemstimme installiert werden.', 'The browser reports no Japanese voice. You can still try reading aloud; a Japanese system voice may need to be installed.') : ''}</span>
  </div>
}
