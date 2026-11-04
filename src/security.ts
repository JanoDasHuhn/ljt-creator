const API = 'https://api.wanikani.com/v2/'
export function wanikaniUrl(path: string) {
  const url = new URL(path, API)
  if (url.origin !== 'https://api.wanikani.com' || !/^\/v2\/(user|assignments|subjects|review_statistics)$/.test(url.pathname) || url.username || url.password || url.hash) throw new Error('response')
  return url
}
export async function readLimitedJson(response: Response, limit = 8_000_000): Promise<unknown> {
  if (!response.body) throw new Error('response')
  const reader = response.body.getReader(); const decoder = new TextDecoder()
  let size = 0; let text = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > limit) { await reader.cancel(); throw new Error('response') }
      text += decoder.decode(value, { stream: true })
    }
    return JSON.parse(text + decoder.decode())
  } finally { reader.releaseLock() }
}
export function validToken(token: string) { return /^[a-zA-Z0-9_-]{20,256}$/.test(token) }
