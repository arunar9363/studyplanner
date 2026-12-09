export async function requestStudy(mode, text, signal, track) {
  const response = await fetch('/api/study', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode, text, track }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(30_000)]),
  })
  const body = await response.json().catch(() => null)
  if (!response.ok || !body || !Object.hasOwn(body, 'result')) {
    throw new Error(body?.error || 'The study server is unavailable. Please try again.')
  }
  return body.result
}
