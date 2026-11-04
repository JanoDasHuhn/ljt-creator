import { useEffect, useRef, useState } from 'react'

export default function StorySpeech({ text, english }: { text: string; english: boolean }) {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [rate, setRate] = useState(1)
  const [status, setStatus] = useState<'idle' | 'playing' | 'paused'>('idle')
  const [error, setError] = useState(false)
  const current = useRef<SpeechSynthesisUtterance | null>(null)
  const tr = (de: string, en: string) => english ? en : de
  function cancel() {
    current.current = null
    if (supported) window.speechSynthesis.cancel()
  }
  useEffect(() => {
    if (!supported) return
    const synth = window.speechSynthesis
    const update = () => setVoices(synth.getVoices().filter(v => /^ja(?:-|_|$)/i.test(v.lang)))
    update()
    synth.addEventListener('voiceschanged', update)
    return () => { current.current = null; synth.cancel(); synth.removeEventListener('voiceschanged', update) }
  }, [supported])
  function play() {
    const synth = window.speechSynthesis
    if (status === 'paused') { synth.resume(); setStatus('playing'); return }
    cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'ja-JP'
    utterance.voice = voices.find(v => v.localService) ?? voices[0]
    utterance.rate = rate
    current.current = utterance
    utterance.onend = () => { if (current.current === utterance) { current.current = null; setStatus('idle') } }
    utterance.onerror = () => { if (current.current === utterance) { current.current = null; setStatus('idle'); setError(true) } }
    setError(false); setStatus('playing'); synth.resume(); synth.speak(utterance)
  }
  if (!supported) return <p>{tr('Vorlesen wird von diesem Browser nicht unterstützt.', 'Read aloud is not supported by this browser.')}</p>
  return <div className="story-speech">
    <button disabled={!voices.length} onClick={() => { if (status === 'playing') { window.speechSynthesis.pause(); setStatus('paused') } else play() }}>{status === 'playing' ? tr('Ⅱ Pause', 'Ⅱ Pause') : status === 'paused' ? tr('▶ Fortsetzen', '▶ Resume') : tr('▶ Vorlesen', '▶ Read aloud')}</button>
    <button disabled={status === 'idle'} onClick={() => { cancel(); setStatus('idle') }}>{tr('■ Stopp', '■ Stop')}</button>
    <label>{tr('Tempo', 'Speed')} <select value={rate} onChange={e => { cancel(); setStatus('idle'); setRate(Number(e.target.value)) }}><option value={1}>1×</option><option value={0.75}>0.75×</option><option value={0.5}>0.5×</option><option value={0.25}>0.25×</option></select></label>
    <small>{tr('Tempo ändern startet beim nächsten Abspielen von vorne.', 'Changing speed restarts from the beginning on next play.')}</small>
    <span role="status">{!voices.length ? tr('Bitte eine japanische Stimme in den Systemeinstellungen installieren.', 'Please install a Japanese voice in your system settings.') : error ? tr('Vorlesen fehlgeschlagen. Bitte erneut versuchen.', 'Read aloud failed. Please try again.') : ''}</span>
  </div>
}
