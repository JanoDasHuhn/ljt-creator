import { useRef, useState } from 'react'
import { BACKUP_LIMIT, decodeBackup, encodeBackup } from './storyBackup'
import type { SavedStory } from './savedStories'
export default function LibraryBackup({ stories, importStories, english }: { stories: SavedStory[]; importStories: (stories: SavedStory[]) => void; english: boolean }) {
  const input = useRef<HTMLInputElement>(null)
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState<SavedStory[] | null>(null)
  const tr = (de: string, en: string) => english ? en : de
  function download() {
    const encoded = encodeBackup(stories)
    if (stories.length > 500 || new TextEncoder().encode(encoded).length > BACKUP_LIMIT) { setNotice(tr('Die Sammlung ist zu groß für eine einzelne Sicherung (maximal 500 Geschichten / 5 MB).', 'The collection exceeds the backup limit (500 stories / 5 MB).')); return }
    const url = URL.createObjectURL(new Blob([encoded], { type: 'application/json' }))
    const link = document.createElement('a'); link.href = url; link.download = `ljt-stories-${new Date().toISOString().slice(0,10)}.json`; link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const additions = pending?.filter(s => !stories.some(old => old.id === s.id)) ?? []
  return <div className="library-backup"><div className="backup-actions"><button className="library-back" disabled={!stories.length} onClick={download}>{tr('Sammlung exportieren', 'Export collection')}</button><button className="library-back" onClick={() => input.current?.click()}>{tr('Sammlung importieren', 'Import collection')}</button></div>
    <input ref={input} type="file" accept=".json,application/json" hidden onChange={async event => {
      const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; setPending(null); setNotice('')
      if (!file) return
      try { if (file.size > BACKUP_LIMIT) throw new Error('size'); setPending(decodeBackup(await file.text())) }
      catch { setNotice(tr('Die Datei ist keine gültige LJT-Sicherung oder größer als 5 MB.', 'This file is not a valid LJT backup or exceeds 5 MB.')) }
    }}/>
    <p>{tr('Sichere Geschichten und Quizfortschritt als Datei. Zugangsdaten werden nicht exportiert.', 'Back up stories and quiz progress to a file. Credentials are never exported.')}</p>
    {pending && <div><p>{tr(`${additions.length} neue Geschichten. Vorhandene bleiben unverändert.`, `${additions.length} new stories. Existing stories remain unchanged.`)}</p><button className="library-back" disabled={!additions.length} onClick={() => { importStories(additions); setPending(null); setNotice(tr('Geschichten übernommen. Falls das Speichern scheitert, erscheint oben ein Hinweis.', 'Stories added. A warning above will appear if saving fails.')) }}>{tr('Import bestätigen', 'Confirm import')}</button> <button className="library-back" onClick={() => setPending(null)}>{tr('Abbrechen', 'Cancel')}</button></div>}
    <p role="status">{notice}</p>
  </div>
}
