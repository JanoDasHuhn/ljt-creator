import { useEffect, useState } from 'react'
export default function ReadingLoader({ english, progress, active = true }: { english: boolean; progress: number; active?: boolean }) {
  const [shown, setShown] = useState(progress)
  useEffect(() => {
    if (!active) { setShown(progress); return }
    setShown(previous => Math.max(previous, progress))
    if (progress >= 100) return
    const ceiling = 94
    const timer = window.setInterval(() => setShown(previous => Math.max(previous, Math.min(ceiling, previous + .3))), 600)
    return () => clearInterval(timer)
  }, [progress, active])
  return <div className={`reading-loader mascot-scene ${active ? 'is-running' : 'is-idle'}`} role="status" aria-live="polite">
    <div className="runner-track" aria-hidden="true"><div className="runner-position" style={{ left: active ? `calc(${shown}% - ${shown * 1.04}px)` : 'calc(50% - 52px)' }}><img className="idle-mascot" src={`${import.meta.env.BASE_URL}mascot/idle-front.png`} alt="" /><div className="loading-mascot" style={{ backgroundImage: `url(${import.meta.env.BASE_URL}mascot/run-frames.png)` }} /></div></div>
    <div className="loading-track" aria-hidden="true"><div className="loading-sweep" style={{ width: `${shown}%` }}/></div>
    <p>{active ? (english ? 'Your story is on its way…' : 'Deine Geschichte ist unterwegs…') : (english ? 'Ready when you are.' : 'Bereit, wenn du es bist.')}</p>
  </div>
}
