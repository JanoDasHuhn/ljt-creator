export function generationError(error: unknown): string {
  const parts: string[] = []
  let current = error
  for (let depth = 0; depth < 3 && current; depth++) {
    if (typeof current === 'string') { parts.push(current); break }
    if (typeof current !== 'object') break
    const item = current as Record<string, unknown>
    for (const key of ['code', 'errorCode', 'status', 'message', 'name']) {
      if (typeof item[key] === 'string' || typeof item[key] === 'number') parts.push(String(item[key]).slice(0, 500))
    }
    current = item.error
  }
  const text = parts.join(' ').toLowerCase()
  if (/insufficient_funds|subscription_required|\b402\b/.test(text)) return 'credits'
  if (/auth_required|auth_failed|auth_canceled|invalid_token|\b401\b/.test(text)) return 'login'
  if (/rate_limit|\b429\b/.test(text)) return 'limit'
  if (/model_not_found|model_not_available/.test(text)) return 'model'
  if (/timeout|timed out/.test(text)) return 'timeout'
  if (/network|failed to fetch|connection_lost|offline/.test(text)) return 'network'
  if (/\bformat\b|\bempty\b/.test(text)) return 'format'
  return 'generation'
}
export const generationMessages: Record<string, [string, string]> = {
  credits: ['Dein Puter-Guthaben reicht gerade nicht aus. Prüfe dein Konto oder wähle ein sparsameres Modell.', 'Your Puter balance is insufficient. Check your account or choose a lower-usage model.'],
  login: ['Die Puter-Anmeldung wurde abgebrochen oder ist abgelaufen. Bitte melde dich erneut an.', 'Puter sign-in was cancelled or has expired. Please sign in again.'],
  limit: ['Puter erhält gerade zu viele Anfragen. Bitte warte kurz, bevor du es erneut versuchst.', 'Puter is receiving too many requests. Wait a little before trying again.'],
  model: ['Dieses Modell ist gerade nicht verfügbar. Bitte wähle ein anderes Modell.', 'This model is currently unavailable. Please choose another model.'],
  timeout: ['Die Antwort hat zu lange gedauert. Du kannst es erneut versuchen.', 'The response took too long. You can try again.'],
  network: ['Die Verbindung wurde unterbrochen. Prüfe deine Internetverbindung.', 'The connection was interrupted. Check your internet connection.'],
  sdk: ['Puter konnte nicht geladen werden. Prüfe deine Verbindung oder deinen Inhaltsblocker.', 'Puter could not load. Check your connection or content blocker.'],
  storage: ['Deine Einstellung konnte nicht gespeichert werden. Bitte erlaube Browser-Speicher.', 'Your preference could not be saved. Please allow browser storage.'],
  format: ['Die Antwort enthielt keinen lesbaren Text. Bitte versuche es erneut.', 'The response contained no readable story. Please try again.'],
  generation: ['Die Geschichte konnte nicht erstellt werden. Bitte versuche es erneut.', 'The story could not be created. Please try again.'],
}
