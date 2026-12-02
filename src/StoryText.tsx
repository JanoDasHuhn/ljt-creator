import type { Word } from './storyRules'
export default function StoryText({ paragraphs, targets }: { paragraphs: string[]; targets: Word[] }) {
  const words = [...targets].filter(w => w.word).sort((a,b) => b.word.length - a.word.length)
  const pattern = words.map(w => w.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  return <div className="story-text" lang="ja">{paragraphs.map((p,i) => <p key={i}>{pattern ? p.split(new RegExp(`(${pattern})`, 'g')).map((part,j) => {
    const word = words.find(w => w.word === part)
    return word ? <mark key={j} title={`${word.reading} · ${word.meaning}`}>{part}</mark> : part
  }) : p}</p>)}</div>
}
