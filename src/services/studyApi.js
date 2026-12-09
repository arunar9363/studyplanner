async function sendStudyRequest(data, signal) {
  const response = await fetch('/api/study', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal: AbortSignal.any([signal, AbortSignal.timeout(30_000)]),
  })
  const body = await response.json().catch(() => null)
  if (!response.ok || !body || !Object.hasOwn(body, 'result')) {
    throw new Error(body?.error || 'The study server is unavailable. Please try again.')
  }
  return body.result
}

export function requestStudy(mode, text, signal, track) {
  return sendStudyRequest({ mode, text, track }, signal)
}

export function requestHandbookTutor(chapter, track, { action, text }, history, signal) {
  return sendStudyRequest({ mode: 'handbook', chapter, track, action, text, history }, signal)
}
