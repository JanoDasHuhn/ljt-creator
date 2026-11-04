type Statistic = { data: { subject_id?: number; subject_type?: string; hidden?: boolean; meaning_incorrect?: number; reading_incorrect?: number } }
export function frequentMistakeIds(statistics: Statistic[], unlocked: number[]): number[] {
  const available = new Set(unlocked)
  const scores = new Map<number, number>()
  for (const { data: d } of statistics) {
    if (!d || !available.has(d.subject_id!) || d.hidden || !['vocabulary','kana_vocabulary'].includes(d.subject_type ?? '')) continue
    if (![d.meaning_incorrect,d.reading_incorrect].every(n => Number.isSafeInteger(n) && n! >= 0)) continue
    const score = d.meaning_incorrect! + d.reading_incorrect!
    if (score > 0 && Number.isSafeInteger(score)) scores.set(d.subject_id!, score)
  }
  return [...scores].sort((a,b) => b[1] - a[1] || a[0] - b[0]).slice(0,40).map(([id]) => id)
}
