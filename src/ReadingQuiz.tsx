import { useState } from 'react'
import { emptyAnswers, type Question } from './quiz'
export default function ReadingQuiz({ questions, savedAnswers, onAnswers, english = false }: { english?: boolean; questions: Question[]; savedAnswers?: (number | null)[]; onAnswers?: (answers: (number | null)[]) => void }) {
  const [answers, setAnswers] = useState<(number | null)[]>(() => emptyAnswers(questions.length))
  const [mistakes, setMistakes] = useState(() => questions.map(() => 0))
  const [mood, setMood] = useState<'idle' | 'happy' | 'angry' | 'reallyangry' | 'sad'>('idle')
  const [celebration, setCelebration] = useState(0)
  const currentAnswers = questions.map((_, i) => (savedAnswers ?? answers)[i] ?? null)
  const solved = questions.map((q,i) => currentAnswers[i] === q.correctIndex)
  const complete = solved.every(Boolean)
  return <section className="reading-quiz" lang="ja" aria-labelledby="quiz-heading"><h3 id="quiz-heading">おはなしクイズ</h3>
    <div className="quiz-layout"><div className="quiz-intro"><span key={celebration} className={`quiz-mascot ${mood}`}><img src={`${import.meta.env.BASE_URL}mascot/${mood}.png`} alt={mood === 'angry' || mood === 'reallyangry' ? 'おこっている' : mood === 'sad' ? 'かなしい' : 'にこにこ'}/></span><p className="quiz-bubble">{mood === 'happy' ? <>やったー！ せいかい！<br/>すごいね！</> : (mood === 'angry' || mood === 'reallyangry') ? <>むむっ！<br/>もういちど よんでみよう。</> : mood === 'sad' ? <>えーん…<br/>だいじょうぶ。もういちど！</> : <>いっしょに かんがえよう！<br/>こたえを ひとつ えらんでね。</>}</p></div>
    <div className="quiz-content">{questions.map((q,i) => <fieldset key={i} className={solved[i] ? 'quiz-question solved' : 'quiz-question'}><legend>{i+1}. {q.question}</legend><div className="quiz-options">{q.options.map((option,j) => <button key={j} disabled={solved[i]} aria-pressed={currentAnswers[i] === j} onClick={() => { if (j === q.correctIndex) { setMood('happy'); setCelebration(n => n + 1) } else { const count = mistakes[i] + 1; setMistakes(old => old.map((n,k) => k === i ? count : n)); setMood(count >= 3 ? 'sad' : count === 2 ? 'reallyangry' : 'angry') } const next = currentAnswers.map((a,k) => k === i ? j : a); setAnswers(next); onAnswers?.(next) }}>{option}</button>)}</div><p className="quiz-feedback" role="status">{currentAnswers[i] !== null && (solved[i] ? 'せいかい！ ✓' : 'もういちど かんがえてみよう。')}</p>{solved[i] && q.evidence && <details className="quiz-evidence"><summary lang={english ? 'en' : 'de'}>{english ? 'Why is this correct?' : 'Warum ist das richtig?'}</summary><p lang={english ? 'en' : 'de'}>{english ? 'The supporting passage in the story:' : 'Die passende Stelle in der Geschichte:'}</p><blockquote lang="ja"><mark>{q.evidence}</mark></blockquote></details>}</fieldset>)}
    <button lang={english ? 'en' : 'de'} className="quiz-reset" onClick={() => { const next = emptyAnswers(questions.length); setAnswers(next); onAnswers?.(next); setMistakes(questions.map(() => 0)); setMood('idle') }}>{english ? 'Retake quiz' : 'Quiz wiederholen'}</button><div role="status" aria-live="polite">{complete && <div className="quiz-congratulations"><span aria-hidden="true">✦</span><h3>おめでとう！</h3><p>ぜんぶ せいかい！<br/>よく できました！</p></div>}</div>
    </div></div>
  </section>
}
